import { DiaryEntry } from '../types';

const DB_NAME = 'DigitalDiaryDB_v2';
const DB_VERSION = 2;
const STORE_NAME = 'diaryEntries';
const SETTINGS_KEY = 'digital_diary_settings_v2';

let dbInstance: IDBDatabase | null = null;

// Initialize IndexedDB
export async function getDB(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;

  return new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.warn('IndexedDB open failed, using fallback storage:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        dbInstance = request.result;
        resolve(dbInstance);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'pageNum' });
          store.createIndex('entryDate', 'entryDate', { unique: false });
          store.createIndex('isFavorite', 'isFavorite', { unique: false });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
    } catch (err) {
      reject(err);
    }
  });
}

// Helper: check whether an entry has any meaningful user content
export function hasEntryContent(entry?: DiaryEntry | null): boolean {
  if (!entry) return false;
  return Boolean(
    (entry.text && entry.text.trim().length > 0) ||
    (entry.title && entry.title.trim().length > 0) ||
    (entry.photos && entry.photos.length > 0) ||
    Boolean(entry.audioNote)
  );
}

// Helper: pick the freshest/richest version of two copies of the same page
function pickBetterEntry(a: DiaryEntry | null, b: DiaryEntry | null): DiaryEntry | null {
  if (!a) return b;
  if (!b) return a;

  const aHas = hasEntryContent(a);
  const bHas = hasEntryContent(b);
  if (aHas && !bHas) return a;
  if (bHas && !aHas) return b;

  const aTime = typeof a.updatedAt === 'number' ? a.updatedAt : 0;
  const bTime = typeof b.updatedAt === 'number' ? b.updatedAt : 0;

  if (bTime > aTime) return b;
  if (aTime > bTime) return a;

  // Same timestamp: prefer the copy that retains media (photos/audioNote)
  const aMedia = (a.photos?.length || 0) + (a.audioNote ? 1 : 0);
  const bMedia = (b.photos?.length || 0) + (b.audioNote ? 1 : 0);
  return bMedia > aMedia ? b : a;
}

// Fallback to localStorage if IndexedDB is blocked or disabled
const LOCAL_STORAGE_PREFIX = 'diary_page_';

function getLocalStorageEntry(pageNum: number): DiaryEntry | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PREFIX + pageNum);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalStorageEntry(entry: DiaryEntry): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_PREFIX + entry.pageNum, JSON.stringify(entry));
  } catch (e) {
    // If storage quota is full (e.g., due to large photos/audio), still mirror text safely
    try {
      const liteEntry: DiaryEntry = {
        ...entry,
        photos: [],
        audioNote: undefined,
      };
      localStorage.setItem(LOCAL_STORAGE_PREFIX + entry.pageNum, JSON.stringify(liteEntry));
    } catch {
      console.warn('LocalStorage write failed:', e);
    }
  }
}

function deleteLocalStorageEntry(pageNum: number): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_PREFIX + pageNum);
  } catch {}
}

function getAllLocalStorageEntries(): DiaryEntry[] {
  const entries: DiaryEntry[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(LOCAL_STORAGE_PREFIX)) {
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.pageNum === 'number') {
              entries.push(parsed);
            }
          } catch {}
        }
      }
    }
  } catch {}
  return entries.sort((a, b) => a.pageNum - b.pageNum);
}

// Read-only scan of any legacy v1 IndexedDB database names (if present)
async function getLegacyIDBEntries(): Promise<DiaryEntry[]> {
  try {
    if (typeof indexedDB === 'undefined' || !('databases' in indexedDB)) {
      return [];
    }
    const dbs = await indexedDB.databases();
    const legacyDbs = dbs.filter(
      (info) => info.name && info.name !== DB_NAME && /diary/i.test(info.name)
    );
    const recovered: DiaryEntry[] = [];

    for (const info of legacyDbs) {
      if (!info.name) continue;
      await new Promise<void>((resolve) => {
        try {
          const req = indexedDB.open(info.name!);
          req.onerror = () => resolve();
          req.onsuccess = () => {
            const legacyDb = req.result;
            const storeNames = Array.from(legacyDb.objectStoreNames);
            if (storeNames.length === 0) {
              legacyDb.close();
              resolve();
              return;
            }
            let pending = storeNames.length;
            storeNames.forEach((sName) => {
              try {
                const tx = legacyDb.transaction([sName], 'readonly');
                const getAllReq = tx.objectStore(sName).getAll();
                getAllReq.onsuccess = () => {
                  const items = getAllReq.result || [];
                  items.forEach((item: any) => {
                    if (item && typeof item.pageNum === 'number' && hasEntryContent(item)) {
                      recovered.push(item as DiaryEntry);
                    }
                  });
                  if (--pending === 0) {
                    legacyDb.close();
                    resolve();
                  }
                };
                getAllReq.onerror = () => {
                  if (--pending === 0) {
                    legacyDb.close();
                    resolve();
                  }
                };
              } catch {
                if (--pending === 0) {
                  legacyDb.close();
                  resolve();
                }
              }
            });
          };
        } catch {
          resolve();
        }
      });
    }
    return recovered;
  } catch {
    return [];
  }
}

// Get single page entry (merges IndexedDB & localStorage so newer/richer copy wins)
export async function getEntry(pageNum: number): Promise<DiaryEntry | null> {
  const lsEntry = getLocalStorageEntry(pageNum);
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(pageNum);
      request.onsuccess = () => {
        const idbEntry: DiaryEntry | null = request.result || null;
        resolve(pickBetterEntry(idbEntry, lsEntry));
      };
      request.onerror = () => {
        resolve(lsEntry);
      };
    });
  } catch {
    return lsEntry;
  }
}

// Save entry
export async function saveEntry(entry: DiaryEntry): Promise<void> {
  saveLocalStorageEntry(entry); // keep mirror in localStorage for redundancy
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(entry);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // If DB fails, local storage mirror is already updated
  }
}

// Delete entry (clear page)
export async function deleteEntry(pageNum: number): Promise<void> {
  deleteLocalStorageEntry(pageNum);
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(pageNum);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {}
}

// Get all entries (merges IndexedDB, localStorage, and any legacy Diary DB)
export async function getAllEntries(): Promise<DiaryEntry[]> {
  const mergedMap = new Map<number, DiaryEntry>();

  const addToMap = (entry: DiaryEntry) => {
    if (!entry || typeof entry.pageNum !== 'number') return;
    const existing = mergedMap.get(entry.pageNum) || null;
    const winner = pickBetterEntry(existing, entry);
    if (winner) {
      mergedMap.set(entry.pageNum, winner);
    }
  };

  getAllLocalStorageEntries().forEach(addToMap);

  try {
    const db = await getDB();
    const idbList: DiaryEntry[] = await new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
    idbList.forEach(addToMap);
  } catch {}

  // Only scan legacy DBs if current merged store is empty (avoid overhead once populated)
  if (mergedMap.size === 0) {
    const legacy = await getLegacyIDBEntries();
    for (const item of legacy) {
      addToMap(item);
      await saveEntry(item);
    }
  }

  return Array.from(mergedMap.values()).sort((a, b) => a.pageNum - b.pageNum);
}

// Search across all entries (includes pages with only photos or voice notes)
export async function searchEntries(query: string): Promise<DiaryEntry[]> {
  const all = await getAllEntries();
  if (!query.trim()) {
    return all.filter((e) => hasEntryContent(e));
  }
  
  const q = query.toLowerCase();
  return all.filter(entry => {
    const matchText = entry.text && entry.text.toLowerCase().includes(q);
    const matchTitle = entry.title && entry.title.toLowerCase().includes(q);
    const matchDate = entry.entryDate && entry.entryDate.includes(q);
    const matchPage = entry.pageNum.toString() === q || `page ${entry.pageNum}`.includes(q) || `पृष्ठ ${entry.pageNum}`.includes(q);
    const matchMood = entry.mood && entry.mood.includes(q);
    const matchTag = entry.tags && entry.tags.some(t => t.toLowerCase().includes(q));
    return matchText || matchTitle || matchDate || matchPage || matchMood || matchTag;
  });
}

// Export backup to JSON
export async function exportDiaryJSON(): Promise<void> {
  const entries = await getAllEntries();
  const backup = {
    app: 'Premium Digital Diary (प्रीमियम डिजिटल डायरी)',
    version: '3.0',
    exportDate: new Date().toISOString(),
    totalWrittenPages: entries.filter((e) => hasEntryContent(e)).length,
    entries: entries,
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `diary_backup_${new Date().toISOString().split('T')[0]}_${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Export all pages as readable Text/Markdown file
export async function exportDiaryMarkdown(): Promise<void> {
  const entries = await getAllEntries();
  const filtered = entries.filter((e) => hasEntryContent(e));
  
  let md = `# प्रीमियम डिजिटल डायरी | Digital Diary\nExported on: ${new Date().toLocaleString()}\nTotal Pages: ${filtered.length}\n\n---\n\n`;

  filtered.forEach(e => {
    md += `## पृष्ठ ${e.pageNum} (Page ${e.pageNum}) - ${e.entryDate || 'No date'}\n`;
    if (e.title) md += `### ${e.title}\n`;
    if (e.mood || e.weather) md += `**Mood:** ${e.mood || '-'} | **Weather:** ${e.weather || '-'}\n\n`;
    if (e.text) md += `${e.text}\n\n`;
    if (e.photos && e.photos.length > 0) md += `*(Attached Photos: ${e.photos.length})*\n\n`;
    if (e.audioNote) md += `*(Attached Voice Note: ${e.audioDuration || 0}s)*\n\n`;
    md += `---\n\n`;
  });

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `my_diary_notes_${new Date().toISOString().split('T')[0]}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Print / PDF View
export async function printCurrentDiary(): Promise<void> {
  window.print();
}

// Settings persistence
export function getSavedSettings(): any {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
    // Check legacy v1 key just in case
    const legacyRaw = localStorage.getItem('digital_diary_settings');
    return legacyRaw ? JSON.parse(legacyRaw) : null;
  } catch {
    return null;
  }
}

export function saveSettings(settings: any): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}
