import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  getRedirectResult,
  signOut as fbSignOut, 
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  collection, 
  getDocs, 
  getDocFromServer,
  query,
  limit
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { DiaryEntry, DiarySettings } from './types';

// Initialize Firebase with exact database configuration
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Ensure Google Provider asks for account selection
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Safe threshold below Firestore's 1 MiB (1,048,576 byte) document limit
export const FIRESTORE_SAFE_DOC_BYTES = 950000;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Connection gracefully on startup
export async function testFirestoreConnection(): Promise<boolean> {
  if (!navigator.onLine) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

// Check redirect auth result on app startup (if any prior redirect flow completed)
export async function checkRedirectAuthResult(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    if (result && result.user) {
      return result.user;
    }
  } catch (error: any) {
    console.warn('Redirect auth result warning:', error?.code || error);
  }
  return null;
}

// Auth helper (prefer signInWithPopup per AI Studio environment requirements)
export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  try {
    await fbSignOut(auth);
  } catch (error) {
    console.error('Sign-out error:', error);
    throw error;
  }
}

function estimateDocBytes(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return JSON.stringify(obj).length;
  }
}

// Build blueprint-compliant Firestore document payload
function buildCloudEntryPayload(userId: string, entry: DiaryEntry): Record<string, any> {
  const pageNum = Math.max(1, Math.min(1000, Math.round(Number(entry.pageNum) || 1)));
  const safeDate =
    typeof entry.entryDate === 'string' && entry.entryDate.trim().length > 0
      ? entry.entryDate.trim().slice(0, 30)
      : new Date().toISOString().split('T')[0];

  const dataToSave: Record<string, any> = {
    pageNum,
    text: (entry.text || '').slice(0, 50000),
    entryDate: safeDate,
    userId,
    updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now(),
    createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
  };

  if (entry.title) dataToSave.title = String(entry.title).slice(0, 200);
  if (entry.mood) dataToSave.mood = String(entry.mood).slice(0, 50);
  if (entry.weather) dataToSave.weather = String(entry.weather).slice(0, 50);
  if (entry.color) dataToSave.color = String(entry.color).slice(0, 30);
  if (entry.textColor) dataToSave.textColor = String(entry.textColor).slice(0, 30);
  if (typeof entry.isFavorite === 'boolean') dataToSave.isFavorite = entry.isFavorite;
  if (typeof entry.isBold === 'boolean') dataToSave.isBold = entry.isBold;
  if (typeof entry.isItalic === 'boolean') dataToSave.isItalic = entry.isItalic;
  if (entry.fontFamily && ['kalam', 'caveat', 'yatra', 'dancing', 'sans', 'serif'].includes(entry.fontFamily)) {
    dataToSave.fontFamily = entry.fontFamily;
  }
  if (entry.fontSize && ['sm', 'base', 'lg', 'xl'].includes(entry.fontSize)) {
    dataToSave.fontSize = entry.fontSize;
  }
  if (Array.isArray(entry.photos) && entry.photos.length > 0) {
    dataToSave.photos = entry.photos.slice(0, 4);
  }
  if (Array.isArray(entry.tags) && entry.tags.length > 0) {
    dataToSave.tags = entry.tags.slice(0, 20);
  }
  if (entry.audioNote && typeof entry.audioNote === 'string' && entry.audioNote.length <= 900000) {
    dataToSave.audioNote = entry.audioNote;
    if (typeof entry.audioDuration === 'number' && !isNaN(entry.audioDuration)) {
      dataToSave.audioDuration = Math.max(0, Math.round(entry.audioDuration));
    }
  }

  return dataToSave;
}

// Sync entry to Firestore
export async function syncEntryToCloud(userId: string, entry: DiaryEntry): Promise<void> {
  const pageNum = Math.max(1, Math.min(1000, Math.round(Number(entry.pageNum) || 1)));
  const path = `users/${userId}/entries/page_${pageNum}`;
  const dataToSave = buildCloudEntryPayload(userId, entry);

  // Guard against Firestore's hard 1 MiB document limit before sending
  const docBytes = estimateDocBytes(dataToSave);
  if (docBytes > FIRESTORE_SAFE_DOC_BYTES) {
    const err = new Error(`DOC_TOO_LARGE:${pageNum}:${docBytes}`);
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  try {
    const docRef = doc(db, 'users', userId, 'entries', `page_${pageNum}`);
    await setDoc(docRef, dataToSave);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Delete entry from Firestore
export async function deleteEntryFromCloud(userId: string, pageNum: number): Promise<void> {
  const safePageNum = Math.max(1, Math.min(1000, Math.round(Number(pageNum) || 1)));
  const path = `users/${userId}/entries/page_${safePageNum}`;
  try {
    const docRef = doc(db, 'users', userId, 'entries', `page_${safePageNum}`);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Fetch all entries for a user from Firestore (bounded to 1000 max diary pages)
export async function fetchAllCloudEntries(userId: string): Promise<DiaryEntry[]> {
  const path = `users/${userId}/entries`;
  try {
    const entriesQuery = query(collection(db, 'users', userId, 'entries'), limit(1000));
    const snapshot = await getDocs(entriesQuery);
    const entries: DiaryEntry[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      entries.push({
        pageNum: data.pageNum,
        title: data.title,
        text: data.text || '',
        photos: Array.isArray(data.photos) ? data.photos : [],
        entryDate: data.entryDate || new Date().toISOString().split('T')[0],
        mood: data.mood,
        weather: data.weather,
        tags: Array.isArray(data.tags) ? data.tags : [],
        isFavorite: data.isFavorite,
        color: data.color,
        textColor: data.textColor,
        fontFamily: data.fontFamily,
        fontSize: data.fontSize,
        isBold: data.isBold,
        isItalic: data.isItalic,
        audioNote: data.audioNote,
        audioDuration: data.audioDuration,
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
        createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
      });
    });
    return entries;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Sync settings to Firestore
export async function syncSettingsToCloud(userId: string, settings: DiarySettings): Promise<void> {
  const path = `users/${userId}/settings/config`;
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'config');
    const dataToSave: Record<string, any> = {
      userId,
      language: settings.language,
      themeId: String(settings.themeId || 'royal').slice(0, 50),
      pageBg: String(settings.pageBg || '#fdfbf7').slice(0, 30),
      textColorAuto: Boolean(settings.textColorAuto),
      fontFamily: settings.fontFamily,
      fontSize: settings.fontSize,
      lineStyle: settings.lineStyle,
      soundEnabled: Boolean(settings.soundEnabled),
      updatedAt: Date.now()
    };
    if (settings.customTextColor) {
      dataToSave.customTextColor = String(settings.customTextColor).slice(0, 30);
    }
    if (typeof settings.isBold === 'boolean') dataToSave.isBold = settings.isBold;
    if (typeof settings.isItalic === 'boolean') dataToSave.isItalic = settings.isItalic;
    await setDoc(docRef, dataToSave);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Fetch settings from Firestore
export async function fetchCloudSettings(userId: string): Promise<Partial<DiarySettings> | null> {
  const path = `users/${userId}/settings/config`;
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'config');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as Partial<DiarySettings>;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
