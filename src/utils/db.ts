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
    console.error('LocalStorage write failed:', e);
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
            entries.push(JSON.parse(raw));
          } catch {}
        }
      }
    }
  } catch {}
  return entries.sort((a, b) => a.pageNum - b.pageNum);
}

// Get single page entry
export async function getEntry(pageNum: number): Promise<DiaryEntry | null> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(pageNum);
      request.onsuccess = () => {
        resolve(request.result || getLocalStorageEntry(pageNum) || null);
      };
      request.onerror = () => {
        resolve(getLocalStorageEntry(pageNum));
      };
    });
  } catch {
    return getLocalStorageEntry(pageNum);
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

// Get all entries
export async function getAllEntries(): Promise<DiaryEntry[]> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const list = request.result || [];
        if (list.length === 0) {
          resolve(getAllLocalStorageEntries());
        } else {
          resolve(list.sort((a, b) => a.pageNum - b.pageNum));
        }
      };
      request.onerror = () => {
        resolve(getAllLocalStorageEntries());
      };
    });
  } catch {
    return getAllLocalStorageEntries();
  }
}

// Search across all entries
export async function searchEntries(query: string): Promise<DiaryEntry[]> {
  const all = await getAllEntries();
  if (!query.trim()) return all.filter(e => (e.text && e.text.trim().length > 0) || (e.title && e.title.trim().length > 0));
  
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
    totalWrittenPages: entries.length,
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
  const filtered = entries.filter(e => (e.text && e.text.trim().length > 0) || (e.title && e.title.trim().length > 0));
  
  let md = `# प्रीमियम डिजिटल डायरी | Digital Diary\nExported on: ${new Date().toLocaleString()}\nTotal Pages: ${filtered.length}\n\n---\n\n`;

  filtered.forEach(e => {
    md += `## पृष्ठ ${e.pageNum} (Page ${e.pageNum}) - ${e.entryDate || 'No date'}\n`;
    if (e.title) md += `### ${e.title}\n`;
    if (e.mood || e.weather) md += `**Mood:** ${e.mood || '-'} | **Weather:** ${e.weather || '-'}\n\n`;
    md += `${e.text}\n\n`;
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
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSettings(settings: any): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}
