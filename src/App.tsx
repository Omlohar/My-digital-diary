import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  getEntry, 
  saveEntry, 
  deleteEntry, 
  getAllEntries, 
  getSavedSettings, 
  saveSettings,
  hasEntryContent
} from './utils/db';
import { DiaryEntry, DiarySettings } from './types';
import { DIARY_THEMES } from './utils/themes';
import { translations } from './utils/translations';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { DiaryPage } from './components/DiaryPage';
import { VoiceDictationBar } from './components/VoiceDictationBar';
import { EmojiPickerModal } from './components/EmojiPickerModal';
import { SearchModal } from './components/SearchModal';
import { CalendarModal } from './components/CalendarModal';
import { SettingsModal } from './components/SettingsModal';
import { PageJumpModal } from './components/PageJumpModal';
import { PhotoViewerModal } from './components/PhotoViewerModal';
import { LockModal } from './components/LockModal';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import { playClickSound, playPageTurnSound, playSuccessSound } from './utils/sound';
import { useSpeechDictation } from './utils/useSpeechDictation';
import { Check, Bookmark, Calendar, Sparkles } from 'lucide-react';
import { 
  auth, 
  signInWithGoogle, 
  signOutUser, 
  syncEntryToCloud, 
  deleteEntryFromCloud, 
  fetchAllCloudEntries, 
  syncSettingsToCloud, 
  fetchCloudSettings,
  testFirestoreConnection,
  checkRedirectAuthResult
} from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

const DEFAULT_SETTINGS: DiarySettings = {
  language: 'hi',
  themeId: 'royal',
  pageBg: '#fdfbf7', // warm ivory
  textColorAuto: true,
  fontFamily: 'kalam',
  fontSize: 'base',
  lineStyle: 'ruled',
  soundEnabled: true,
  pinLock: {
    enabled: false,
    pin: '',
  },
};

export default function App() {
  const [settings, setSettings] = useState<DiarySettings>(() => {
    const saved = getSavedSettings();
    return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
  });

  const [currentPage, setCurrentPage] = useState<number>(() => {
    const lastPage = localStorage.getItem('diary_last_opened_page');
    return lastPage ? Math.max(1, Math.min(1000, parseInt(lastPage, 10))) : 1;
  });

  const [entry, setEntry] = useState<DiaryEntry>({
    pageNum: 1,
    text: '',
    photos: [],
    entryDate: new Date().toISOString().split('T')[0],
    updatedAt: Date.now(),
    createdAt: Date.now(),
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [writtenCount, setWrittenCount] = useState<number>(0);
  const [favoriteCount, setFavoriteCount] = useState<number>(0);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [notification, setNotification] = useState<string>('');
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const saved = getSavedSettings();
    return Boolean(saved?.pinLock?.enabled && saved.pinLock.pin);
  });

  // Modal visibility states
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isPageJumpOpen, setIsPageJumpOpen] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [photoViewerUrl, setPhotoViewerUrl] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimeoutRef = useRef<any>(null);
  const entryRef = useRef<DiaryEntry>(entry);
  const currentPageRef = useRef<number>(currentPage);
  const currentUserRef = useRef<User | null>(null);
  const t = translations[settings.language];
  const tRef = useRef(t);

  useEffect(() => {
    entryRef.current = entry;
  }, [entry]);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const currentTheme = DIARY_THEMES.find((th) => th.id === settings.themeId) || DIARY_THEMES[0];

  // Toast Notification
  const showToast = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification('');
    }, 3200);
  }, []);

  // Helper: sync one entry to cloud and report real errors (never pretend it saved!)
  const pushEntryToCloudSafely = useCallback(async (userId: string, targetEntry: DiaryEntry): Promise<boolean> => {
    try {
      await syncEntryToCloud(userId, targetEntry);
      return true;
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg.includes('DOC_TOO_LARGE')) {
        showToast(
          settings.language === 'hi'
            ? `⚠️ पृष्ठ #${targetEntry.pageNum} फ़ोन में सेव है, पर फोटो/ऑडियो 1MB से बड़ा होने से क्लाउड में नहीं गया।`
            : `⚠️ Page #${targetEntry.pageNum} saved locally, but photos/audio exceed Firebase's 1MB limit.`
        );
      } else {
        showToast(
          settings.language === 'hi'
            ? `⚠️ पृष्ठ #${targetEntry.pageNum} फ़ोन में सेव है, क्लाउड सिंक अभी बाकी है।`
            : `⚠️ Page #${targetEntry.pageNum} saved locally; cloud sync pending.`
        );
      }
      return false;
    }
  }, [settings.language, showToast]);

  // Refresh counts (includes pages with only photos or voice notes)
  const refreshStats = useCallback(async () => {
    try {
      const all = await getAllEntries();
      const written = all.filter((e) => hasEntryContent(e));
      const favs = all.filter((e) => e.isFavorite);
      setWrittenCount(written.length);
      setFavoriteCount(favs.length);
    } catch (err) {
      console.warn('Stats fetch error:', err);
    }
  }, []);

  // Load a page from merged local storage
  const loadPageData = useCallback(async (pageNum: number) => {
    try {
      const data = await getEntry(pageNum);
      if (data) {
        setEntry(data);
        entryRef.current = data;
      } else {
        const blank: DiaryEntry = {
          pageNum,
          text: '',
          photos: [],
          entryDate: new Date().toISOString().split('T')[0],
          updatedAt: 0,
          createdAt: Date.now(),
        };
        setEntry(blank);
        entryRef.current = blank;
      }
      localStorage.setItem('diary_last_opened_page', pageNum.toString());
    } catch (err) {
      console.error('Failed to load page data:', err);
    }
  }, []);

  // Load active page whenever currentPage changes
  useEffect(() => {
    loadPageData(currentPage);
    refreshStats();
  }, [currentPage, loadPageData, refreshStats]);

  // One-time startup effect: connection test, redirect check, PWA shortcuts / share target
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    checkRedirectAuthResult().then((user) => {
      if (user) {
        showToast(`🎉 ${tRef.current.cloudSynced} (${user.displayName || user.email})`);
      }
    }).catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const sharedText = params.get('text');
    const sharedTitle = params.get('title');

    if (action === 'search') {
      setIsSearchOpen(true);
    } else if (action === 'calendar') {
      setIsCalendarOpen(true);
    } else if (action === 'new' || action === 'new_entry') {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 300);
    }

    if (sharedText || sharedTitle) {
      const appended = [sharedTitle, sharedText].filter(Boolean).join('\n\n');
      const targetPage = currentPageRef.current;
      // Load existing page FIRST so shared text never overwrites saved content
      getEntry(targetPage).then(async (existing) => {
        const base: DiaryEntry = existing || {
          pageNum: targetPage,
          text: '',
          photos: [],
          entryDate: new Date().toISOString().split('T')[0],
          updatedAt: Date.now(),
          createdAt: Date.now(),
        };
        const merged: DiaryEntry = {
          ...base,
          text: base.text ? `${base.text}\n\n${appended}` : appended,
          title: base.title || sharedTitle || '',
          updatedAt: Date.now(),
        };
        await saveEntry(merged);
        setEntry(merged);
        entryRef.current = merged;
        if (currentUserRef.current) {
          await pushEntryToCloudSafely(currentUserRef.current.uid, merged);
        }
        refreshStats();
        showToast('📥 साझा की गई सामग्री डायरी में जोड़ी गई');
      });
      // Strip query params so refreshing or turning pages never re-appends
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [pushEntryToCloudSafely, refreshStats, showToast]);

  // Auth State Listener — subscribed ONCE so turning pages never re-fetches/overwrites local edits
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      currentUserRef.current = user;
      if (!user) return;

      showToast(`☁️ Firebase सिंक सक्रिय (${user.displayName || user.email})`);
      try {
        // 1. Load cloud settings safely without triggering a redundant write back
        const cloudSettings = await fetchCloudSettings(user.uid);
        if (cloudSettings) {
          setSettings((prev) => {
            const next = { ...prev, ...cloudSettings };
            saveSettings(next);
            return next;
          });
        }

        // 2. Smart two-way merge: compare timestamps so local-only or newer local docs are NEVER lost
        const [cloudEntries, localEntries] = await Promise.all([
          fetchAllCloudEntries(user.uid),
          getAllEntries(),
        ]);

        const cloudMap = new Map<number, DiaryEntry>();
        cloudEntries.forEach((ce) => {
          if (ce && typeof ce.pageNum === 'number') {
            cloudMap.set(ce.pageNum, ce);
          }
        });

        const localMap = new Map<number, DiaryEntry>();
        localEntries.forEach((le) => {
          if (le && typeof le.pageNum === 'number') {
            localMap.set(le.pageNum, le);
          }
        });

        const allPageNums = new Set<number>([...cloudMap.keys(), ...localMap.keys()]);
        let pulledCount = 0;
        let pushedCount = 0;
        let failedPushCount = 0;

        for (const pNum of allPageNums) {
          const cEntry = cloudMap.get(pNum);
          const lEntry = localMap.get(pNum);

          if (cEntry && !lEntry) {
            await saveEntry(cEntry);
            pulledCount++;
          } else if (lEntry && !cEntry) {
            if (hasEntryContent(lEntry)) {
              const ok = await pushEntryToCloudSafely(user.uid, lEntry);
              if (ok) pushedCount++;
              else failedPushCount++;
            }
          } else if (cEntry && lEntry) {
            const cHas = hasEntryContent(cEntry);
            const lHas = hasEntryContent(lEntry);
            const cTime = typeof cEntry.updatedAt === 'number' ? cEntry.updatedAt : 0;
            const lTime = typeof lEntry.updatedAt === 'number' ? lEntry.updatedAt : 0;

            if ((cHas && !lHas) || (cHas && cTime > lTime)) {
              await saveEntry(cEntry);
              pulledCount++;
            } else if ((lHas && !cHas) || (lHas && lTime > cTime)) {
              const ok = await pushEntryToCloudSafely(user.uid, lEntry);
              if (ok) pushedCount++;
              else failedPushCount++;
            }
          }
        }

        if (pulledCount > 0) {
          await loadPageData(currentPageRef.current);
        }
        await refreshStats();

        if (failedPushCount > 0) {
          showToast(`⚠️ ${failedPushCount} पृष्ठ क्लाउड में सिंक नहीं हुए (साइज़ या नेटवर्क जांचें)`);
        } else if (pulledCount > 0 || pushedCount > 0) {
          showToast(`☁️ सिंक पूर्ण: ${pulledCount} लोड, ${pushedCount} अपलोड`);
        }
      } catch (err) {
        console.warn('Cloud sync error on auth change:', err);
        showToast(tRef.current.syncError);
      }
    });

    return () => unsubscribe();
  }, [loadPageData, pushEntryToCloudSafely, refreshStats, showToast]);

  // Persist Settings
  const handleUpdateSettings = useCallback((partial: Partial<DiarySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      if (currentUserRef.current) {
        syncSettingsToCloud(currentUserRef.current.uid, next).catch(console.warn);
      }
      return next;
    });
  }, []);

  // Debounced auto-save on entry change (uses functional updater + ref to prevent stale overwrites)
  const handleUpdateEntry = useCallback((partial: Partial<DiaryEntry>) => {
    const activePage = currentPageRef.current;
    const baseEntry =
      entryRef.current.pageNum === activePage
        ? entryRef.current
        : {
            pageNum: activePage,
            text: '',
            photos: [],
            entryDate: new Date().toISOString().split('T')[0],
            updatedAt: Date.now(),
            createdAt: Date.now(),
          };

    const updated: DiaryEntry = {
      ...baseEntry,
      ...partial,
      pageNum: activePage,
      updatedAt: Date.now(),
    };
    entryRef.current = updated;
    setEntry(updated);
    setSaveStatus(tRef.current.saving);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      await saveEntry(updated);
      let cloudOk = true;
      if (currentUserRef.current) {
        cloudOk = await pushEntryToCloudSafely(currentUserRef.current.uid, updated);
      }
      setSaveStatus(cloudOk ? tRef.current.saved : 'फ़ोन में सहेजा (क्लाउड बाकी)');
      refreshStats();
      setTimeout(() => {
        setSaveStatus('');
      }, 2200);
    }, 800);
  }, [pushEntryToCloudSafely, refreshStats]);

  // Direct page change (flushes pending debounce immediately so nothing is lost)
  const handlePageChange = async (newPage: number) => {
    if (newPage < 1 || newPage > 1000 || newPage === currentPage) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    const latest = entryRef.current;
    if (hasEntryContent(latest)) {
      await saveEntry(latest);
      if (currentUserRef.current) {
        await pushEntryToCloudSafely(currentUserRef.current.uid, latest);
      }
    }
    setCurrentPage(newPage);
  };

  // Clear current page
  const handleClearCurrentPage = async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    await deleteEntry(currentPage);
    if (currentUserRef.current) {
      deleteEntryFromCloud(currentUserRef.current.uid, currentPage).catch(console.warn);
    }
    const cleared: DiaryEntry = {
      pageNum: currentPage,
      text: '',
      title: '',
      photos: [],
      audioNote: undefined,
      audioDuration: undefined,
      entryDate: new Date().toISOString().split('T')[0],
      isFavorite: false,
      mood: undefined,
      weather: undefined,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    };
    entryRef.current = cleared;
    setEntry(cleared);
    playSuccessSound(settings.soundEnabled);
    showToast(t.pageCleared);
    refreshStats();
  };

  // Google Login Handler
  const handleGoogleSignIn = async () => {
    try {
      playClickSound(settings.soundEnabled);
      const user = await signInWithGoogle();
      if (user) {
        showToast(`🎉 ${t.cloudSynced} (${user.displayName || user.email})`);
        playSuccessSound(settings.soundEnabled);
      }
    } catch (err: any) {
      console.error('Google Sign In failed:', err);
      if (err.code === 'auth/unauthorized-domain') {
        alert(
          `Firebase Auth Domain Authorization Required:\n\n` +
          `इस डोमेन (${window.location.hostname}) पर लॉगिन करने के लिए, Firebase Console में जाकर:\n` +
          `Authentication > Settings > Authorized Domains में "${window.location.hostname}" जोड़ें।`
        );
        showToast('⚠️ Domain Authorization Required');
      } else if (err.code === 'auth/popup-blocked') {
        showToast('⚠️ कृपया ब्राउज़र में पॉप-अप (Pop-up) की अनुमति दें');
      } else if (err.code === 'auth/network-request-failed') {
        showToast('⚠️ इंटरनेट कनेक्शन की जांच करें');
      } else if (err.code === 'auth/cancelled-popup-request' || err.code === 'auth/popup-closed-by-user') {
        showToast('लॉगिन रद्द किया गया');
      } else {
        showToast(err.message || t.syncError);
      }
    }
  };

  // Google Sign Out Handler
  const handleGoogleSignOut = async () => {
    try {
      playClickSound(settings.soundEnabled);
      await signOutUser();
      showToast('लॉगआउट सफल (Logged out)');
    } catch (err) {
      console.error('Sign Out failed:', err);
    }
  };

  // Sync all local entries to Cloud manually (per-doc error handling so 1 large doc never aborts the rest)
  const handleSyncAllToCloud = async () => {
    const activeUser = currentUserRef.current || currentUser;
    if (!activeUser) {
      await handleGoogleSignIn();
      return;
    }
    try {
      const all = await getAllEntries();
      let synced = 0;
      let failed = 0;
      for (const e of all) {
        if (hasEntryContent(e)) {
          try {
            await syncEntryToCloud(activeUser.uid, e);
            synced++;
          } catch {
            failed++;
          }
        }
      }
      await syncSettingsToCloud(activeUser.uid, settings);
      if (failed > 0) {
        showToast(`⚠️ ${synced} सिंक हुए, ${failed} पृष्ठ बड़े/त्रुटि के कारण सिर्फ फ़ोन में सुरक्षित हैं।`);
      } else {
        showToast(`${t.syncSuccess} (${synced})`);
        playSuccessSound(settings.soundEnabled);
      }
    } catch (err) {
      console.error('Manual sync failed:', err);
      showToast(t.syncError);
    }
  };

  // Toggle Bullet List in textarea
  const handleToggleBulletList = () => {
    playClickSound(settings.soundEnabled);
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const current = textarea.value;

    if (start !== end) {
      // If lines are selected, toggle bullet points for all selected lines
      const before = current.substring(0, start);
      const selected = current.substring(start, end);
      const after = current.substring(end);

      const lines = selected.split('\n');
      const allBulleted = lines.every((l) => l.trim() === '' || l.trim().startsWith('• ') || l.trim().startsWith('- '));
      const newLines = lines.map((l) => {
        if (allBulleted) {
          return l.replace(/^\s*[•\-]\s*/, '');
        } else {
          return l.trim() ? `• ${l.replace(/^\s*[•\-]\s*/, '')}` : l;
        }
      });
      const replaced = newLines.join('\n');
      const newText = before + replaced + after;
      handleUpdateEntry({ text: newText });
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = start;
        textarea.selectionEnd = start + replaced.length;
      }, 0);
    } else {
      // Single cursor: insert bullet on current line or new line
      const before = current.substring(0, start);
      const after = current.substring(start);
      const lastNewline = before.lastIndexOf('\n');
      const currentLineStart = lastNewline === -1 ? 0 : lastNewline + 1;
      const currentLine = before.substring(currentLineStart);

      let newText = '';
      let newCursorPos = start;
      if (currentLine.trim() === '') {
        newText = before + '• ' + after;
        newCursorPos = start + 2;
      } else {
        newText = before + '\n• ' + after;
        newCursorPos = start + 3;
      }
      handleUpdateEntry({ text: newText });
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = newCursorPos;
      }, 0);
    }
  };

  // Voice-to-Text Dictation handlers
  const handleVoiceTranscript = useCallback((chunk: string) => {
    if (!chunk) return;
    if (!textareaRef.current) {
      setEntry((prev) => {
        const current = prev.text || '';
        const space = current && !current.endsWith(' ') && !current.endsWith('\n') ? ' ' : '';
        const updated = {
          ...prev,
          text: current + space + chunk,
          updatedAt: Date.now(),
        };
        entryRef.current = updated;
        saveEntry(updated);
        return updated;
      });
      return;
    }

    const textarea = textareaRef.current;
    const start = textarea.selectionStart || textarea.value.length;
    const end = textarea.selectionEnd || textarea.value.length;
    const current = textarea.value;

    const before = current.substring(0, start);
    const after = current.substring(end);
    const needSpace = before.length > 0 && !before.endsWith(' ') && !before.endsWith('\n');
    const insertion = (needSpace ? ' ' : '') + chunk;
    const newText = before + insertion + after;

    handleUpdateEntry({ text: newText });

    setTimeout(() => {
      if (textareaRef.current) {
        const newPos = start + insertion.length;
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = newPos;
        textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
      }
    }, 0);
  }, [handleUpdateEntry]);

  const handleVoiceNewline = useCallback(() => {
    playClickSound(settings.soundEnabled);
    if (!textareaRef.current) {
      handleUpdateEntry({ text: (entry.text || '') + '\n' });
      return;
    }
    const textarea = textareaRef.current;
    const start = textarea.selectionStart || textarea.value.length;
    const end = textarea.selectionEnd || textarea.value.length;
    const current = textarea.value;
    const newText = current.substring(0, start) + '\n' + current.substring(end);
    handleUpdateEntry({ text: newText });
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 1;
      }
    }, 0);
  }, [entry.text, handleUpdateEntry, settings.soundEnabled]);

  const {
    isListening,
    interimTranscript,
    voiceLang,
    toggleListening,
    changeVoiceLang,
  } = useSpeechDictation({
    initialLanguage: settings.language,
    soundEnabled: settings.soundEnabled,
    onTranscriptReceived: handleVoiceTranscript,
    onShowToast: showToast,
  });

  // Insert markdown tag in textarea
  const handleInsertMarkdown = (prefix: string, suffix = '') => {
    playClickSound(settings.soundEnabled);
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const current = textarea.value;

    const selectedText = current.substring(start, end);
    const replacement = `${prefix}${selectedText || 'text'}${suffix}`;
    const newText = current.substring(0, start) + replacement + current.substring(end);

    handleUpdateEntry({ text: newText });

    setTimeout(() => {
      textarea.focus();
      textarea.selectionStart = start + prefix.length;
      textarea.selectionEnd = start + prefix.length + (selectedText.length || 4);
    }, 0);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;

      // Ctrl + S: Force Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
          saveTimeoutRef.current = null;
        }
        const latest = entryRef.current;
        saveEntry(latest).then(async () => {
          let cloudOk = true;
          if (currentUserRef.current) {
            cloudOk = await pushEntryToCloudSafely(currentUserRef.current.uid, latest);
          }
          setSaveStatus(cloudOk ? t.saved : 'फ़ोन में सहेजा (क्लाउड बाकी)');
          if (cloudOk) {
            showToast(t.saved);
            playSuccessSound(settings.soundEnabled);
          }
          refreshStats();
        });
      }

      // Ctrl + K or Ctrl + F: Open Search
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'f')) {
        e.preventDefault();
        setIsSearchOpen(true);
      }

      // Page Navigation with Alt + Arrows
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentPage > 1) {
          playPageTurnSound(settings.soundEnabled);
          handlePageChange(currentPage - 1);
        }
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentPage < 1000) {
          playPageTurnSound(settings.soundEnabled);
          handlePageChange(currentPage + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, entry, currentPage, currentUser, settings.soundEnabled, t]);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 select-text">
      {/* Toast Notification Alert */}
      {notification && (
        <div className="fixed top-5 z-50 bg-emerald-600 text-white px-5 py-2.5 rounded-2xl shadow-xl font-bold text-xs sm:text-sm flex items-center gap-2 border border-emerald-400 animate-in slide-in-from-top-4 fade-in">
          <Check className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Main Digital Diary Book Container */}
      <main 
        id="digital-diary-book"
        className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border-2 border-slate-700/50 flex flex-col min-h-[92vh] transition-all duration-300 relative"
      >
        {/* Header */}
        <Header
          settings={settings}
          theme={currentTheme}
          writtenCount={writtenCount}
          favoriteCount={favoriteCount}
          currentUser={currentUser}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenCalendar={() => setIsCalendarOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onToggleSound={() => handleUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          onToggleLanguage={() => handleUpdateSettings({ language: settings.language === 'hi' ? 'en' : 'hi' })}
          onLockApp={() => setIsLocked(true)}
          onSignInGoogle={handleGoogleSignIn}
          onSignOutGoogle={handleGoogleSignOut}
        />

        {/* Toolbar */}
        <Toolbar
          currentPage={currentPage}
          entry={entry}
          settings={settings}
          isListening={isListening}
          onToggleVoice={toggleListening}
          onOpenWhatsAppModal={() => setIsWhatsAppOpen(true)}
          onPageChange={handlePageChange}
          onOpenPageJumpModal={() => setIsPageJumpOpen(true)}
          onUpdateEntry={handleUpdateEntry}
          onUpdateSettings={handleUpdateSettings}
          onClearPage={handleClearCurrentPage}
          onInsertMarkdown={handleInsertMarkdown}
          onToggleBulletList={handleToggleBulletList}
        />

        {/* Active Diary Page View */}
        <DiaryPage
          entry={entry}
          settings={settings}
          isListening={isListening}
          onToggleVoice={toggleListening}
          onOpenWhatsAppModal={() => setIsWhatsAppOpen(true)}
          onUpdateEntry={handleUpdateEntry}
          onOpenEmojiModal={() => setIsEmojiOpen(true)}
          onOpenPhotoViewer={(url) => setPhotoViewerUrl(url)}
          textareaRef={textareaRef}
        />

        {/* Floating Voice Dictation Dock */}
        <VoiceDictationBar
          isListening={isListening}
          interimTranscript={interimTranscript}
          voiceLang={voiceLang}
          language={settings.language}
          onToggleListening={toggleListening}
          onChangeVoiceLang={changeVoiceLang}
          onInsertNewline={handleVoiceNewline}
        />

        {/* Bottom Status & Info Bar */}
        <footer className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800/90 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              {t.statsWritten}: <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{writtenCount}</strong> / 1000
            </span>
            {favoriteCount > 0 && (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Bookmark className="w-3 h-3 fill-amber-400" />
                <strong>{favoriteCount}</strong> {t.statsFavorites}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {saveStatus && (
              <span className="text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                {saveStatus}
              </span>
            )}
            <span>•</span>
            <span>{t.branding} © 2026</span>
          </div>
        </footer>
      </main>

      {/* Modals */}
      <EmojiPickerModal
        isOpen={isEmojiOpen}
        language={settings.language}
        onClose={() => setIsEmojiOpen(false)}
        onSelectEmoji={(emoji) => {
          if (!textareaRef.current) return;
          const textarea = textareaRef.current;
          const start = textarea.selectionStart || 0;
          const end = textarea.selectionEnd || 0;
          const current = textarea.value;
          const newText = current.substring(0, start) + emoji + current.substring(end);
          handleUpdateEntry({ text: newText });
          setTimeout(() => {
            textarea.focus();
            textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
          }, 0);
        }}
      />

      <SearchModal
        isOpen={isSearchOpen}
        language={settings.language}
        onClose={() => setIsSearchOpen(false)}
        onSelectPage={(page) => handlePageChange(page)}
      />

      <CalendarModal
        isOpen={isCalendarOpen}
        language={settings.language}
        onClose={() => setIsCalendarOpen(false)}
        onSelectPage={(page) => handlePageChange(page)}
      />

      <PageJumpModal
        isOpen={isPageJumpOpen}
        currentPage={currentPage}
        language={settings.language}
        soundEnabled={settings.soundEnabled}
        onClose={() => setIsPageJumpOpen(false)}
        onJumpToPage={(page) => handlePageChange(page)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        currentUser={currentUser}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onReloadEntries={() => {
          loadPageData(currentPage);
          refreshStats();
        }}
        onSignInGoogle={handleGoogleSignIn}
        onSignOutGoogle={handleGoogleSignOut}
        onSyncAllToCloud={handleSyncAllToCloud}
      />

      <PhotoViewerModal
        photoUrl={photoViewerUrl}
        language={settings.language}
        onClose={() => setPhotoViewerUrl(null)}
      />

      <WhatsAppShareModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        entry={entry}
        settings={settings}
        onShowToast={showToast}
      />

      <LockModal
        isLocked={isLocked}
        correctPin={settings.pinLock?.pin || ''}
        language={settings.language}
        soundEnabled={settings.soundEnabled}
        onUnlock={() => setIsLocked(false)}
      />
    </div>
  );
}
