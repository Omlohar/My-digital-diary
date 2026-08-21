import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  getEntry, 
  saveEntry, 
  deleteEntry, 
  getAllEntries, 
  getSavedSettings, 
  saveSettings 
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
  testFirestoreConnection 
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
  const t = translations[settings.language];

  const currentTheme = DIARY_THEMES.find((th) => th.id === settings.themeId) || DIARY_THEMES[0];

  // Refresh counts
  const refreshStats = useCallback(async () => {
    try {
      const all = await getAllEntries();
      const written = all.filter((e) => (e.text && e.text.trim().length > 0) || (e.title && e.title.trim().length > 0) || (e.photos && e.photos.length > 0));
      const favs = all.filter((e) => e.isFavorite);
      setWrittenCount(written.length);
      setFavoriteCount(favs.length);
    } catch (err) {
      console.warn('Stats fetch error:', err);
    }
  }, []);

  // Load a page
  const loadPageData = useCallback(async (pageNum: number) => {
    try {
      const data = await getEntry(pageNum);
      if (data) {
        setEntry(data);
      } else {
        setEntry({
          pageNum,
          text: '',
          photos: [],
          entryDate: new Date().toISOString().split('T')[0],
          updatedAt: Date.now(),
          createdAt: Date.now(),
        });
      }
      localStorage.setItem('diary_last_opened_page', pageNum.toString());
    } catch (err) {
      console.error('Failed to load page data:', err);
    }
  }, []);

  // Initial load & connection test + PWA shortcuts handling
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    loadPageData(currentPage);
    refreshStats();

    // Check PWA Shortcuts / Share Target URL params
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const sharedText = params.get('text');
    const sharedTitle = params.get('title');

    if (action === 'search') {
      setIsSearchOpen(true);
    } else if (action === 'calendar') {
      setIsCalendarOpen(true);
    } else if (action === 'new' || action === 'new_entry') {
      // Focus textarea
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 300);
    }

    if (sharedText || sharedTitle) {
      const appended = [sharedTitle, sharedText].filter(Boolean).join('\n\n');
      handleUpdateEntry({
        text: entry.text ? `${entry.text}\n\n${appended}` : appended,
        title: entry.title || sharedTitle || ''
      });
      showToast('📥 साझा की गई सामग्री डायरी में जोड़ी गई');
    }
  }, [currentPage, loadPageData, refreshStats]);

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        showToast(`☁️ Firebase सिंक सक्रिय (${user.displayName || user.email})`);
        // Sync cloud settings
        try {
          const cloudSettings = await fetchCloudSettings(user.uid);
          if (cloudSettings) {
            handleUpdateSettings(cloudSettings);
          }
          // Fetch cloud entries and merge
          const cloudEntries = await fetchAllCloudEntries(user.uid);
          if (cloudEntries.length > 0) {
            for (const cEntry of cloudEntries) {
              await saveEntry(cEntry);
            }
            loadPageData(currentPage);
            refreshStats();
          }
        } catch (err) {
          console.warn('Cloud sync error on auth change:', err);
        }
      }
    });

    return () => unsubscribe();
  }, [currentPage, loadPageData, refreshStats]);

  // Persist Settings
  const handleUpdateSettings = (partial: Partial<DiarySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      if (currentUser) {
        syncSettingsToCloud(currentUser.uid, next).catch(console.warn);
      }
      return next;
    });
  };

  // Toast Notification
  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification('');
    }, 2500);
  };

  // Debounced auto-save on entry change
  const handleUpdateEntry = (partial: Partial<DiaryEntry>) => {
    const updated: DiaryEntry = {
      ...entry,
      ...partial,
      pageNum: currentPage,
      updatedAt: Date.now(),
    };
    setEntry(updated);
    setSaveStatus(t.saving);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      await saveEntry(updated);
      if (currentUser) {
        syncEntryToCloud(currentUser.uid, updated).catch(console.warn);
      }
      setSaveStatus(t.saved);
      refreshStats();
      setTimeout(() => {
        setSaveStatus('');
      }, 2000);
    }, 800);
  };

  // Direct page change
  const handlePageChange = async (newPage: number) => {
    if (newPage < 1 || newPage > 1000 || newPage === currentPage) return;
    
    // Save current immediately before switching
    if (entry.text || entry.title || (entry.photos && entry.photos.length > 0)) {
      await saveEntry(entry);
      if (currentUser) {
        syncEntryToCloud(currentUser.uid, entry).catch(console.warn);
      }
    }
    setCurrentPage(newPage);
  };

  // Clear current page
  const handleClearCurrentPage = async () => {
    await deleteEntry(currentPage);
    if (currentUser) {
      deleteEntryFromCloud(currentUser.uid, currentPage).catch(console.warn);
    }
    setEntry({
      pageNum: currentPage,
      text: '',
      title: '',
      photos: [],
      entryDate: new Date().toISOString().split('T')[0],
      isFavorite: false,
      mood: undefined,
      weather: undefined,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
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
      showToast(t.syncError);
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

  // Sync all local entries to Cloud manually
  const handleSyncAllToCloud = async () => {
    if (!currentUser) {
      await handleGoogleSignIn();
      return;
    }
    try {
      const all = await getAllEntries();
      for (const e of all) {
        if (e.text || e.title || (e.photos && e.photos.length > 0)) {
          await syncEntryToCloud(currentUser.uid, e);
        }
      }
      await syncSettingsToCloud(currentUser.uid, settings);
      showToast(t.syncSuccess);
      playSuccessSound(settings.soundEnabled);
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
        saveEntry(entry).then(() => {
          if (currentUser) {
            syncEntryToCloud(currentUser.uid, entry).catch(console.warn);
          }
          setSaveStatus(t.saved);
          showToast(t.saved);
          playSuccessSound(settings.soundEnabled);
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
