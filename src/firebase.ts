import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut as fbSignOut, 
  onAuthStateChanged,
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
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { DiaryEntry, DiarySettings } from './types';

// Initialize Firebase with exact database configuration
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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
  console.warn('Firestore Operation notice: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Connection gracefully on startup
export async function testFirestoreConnection(): Promise<boolean> {
  if (!navigator.onLine) {
    return false;
  }
  try {
    if (auth.currentUser) {
      await getDoc(doc(db, 'users', auth.currentUser.uid, 'settings', 'config'));
    }
    return true;
  } catch (error) {
    return false;
  }
}

// Auth helpers
export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error('Sign-in error:', error);
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  try {
    await fbSignOut(auth);
  } catch (error) {
    console.error('Sign-out error:', error);
    throw error;
  }
}

// Sync entry to Firestore
export async function syncEntryToCloud(userId: string, entry: DiaryEntry): Promise<void> {
  const path = `users/${userId}/entries/page_${entry.pageNum}`;
  try {
    const docRef = doc(db, 'users', userId, 'entries', `page_${entry.pageNum}`);
    const dataToSave: any = {
      pageNum: entry.pageNum,
      text: entry.text || '',
      entryDate: entry.entryDate || new Date().toISOString().split('T')[0],
      userId: userId,
      updatedAt: entry.updatedAt || Date.now(),
      createdAt: entry.createdAt || Date.now(),
    };

    if (entry.title) dataToSave.title = entry.title;
    if (entry.mood) dataToSave.mood = entry.mood;
    if (entry.weather) dataToSave.weather = entry.weather;
    if (entry.color) dataToSave.color = entry.color;
    if (entry.textColor) dataToSave.textColor = entry.textColor;
    if (entry.isFavorite !== undefined) dataToSave.isFavorite = entry.isFavorite;
    if (entry.fontFamily) dataToSave.fontFamily = entry.fontFamily;
    if (entry.fontSize) dataToSave.fontSize = entry.fontSize;
    if (entry.photos && entry.photos.length > 0) dataToSave.photos = entry.photos.slice(0, 4);
    if (entry.tags && entry.tags.length > 0) dataToSave.tags = entry.tags.slice(0, 20);

    await setDoc(docRef, dataToSave);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Delete entry from Firestore
export async function deleteEntryFromCloud(userId: string, pageNum: number): Promise<void> {
  const path = `users/${userId}/entries/page_${pageNum}`;
  try {
    const docRef = doc(db, 'users', userId, 'entries', `page_${pageNum}`);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Fetch all entries for a user from Firestore
export async function fetchAllCloudEntries(userId: string): Promise<DiaryEntry[]> {
  const path = `users/${userId}/entries`;
  try {
    const entriesCol = collection(db, 'users', userId, 'entries');
    const snapshot = await getDocs(entriesCol);
    const entries: DiaryEntry[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      entries.push({
        pageNum: data.pageNum,
        title: data.title,
        text: data.text,
        photos: data.photos || [],
        entryDate: data.entryDate,
        mood: data.mood,
        weather: data.weather,
        tags: data.tags || [],
        isFavorite: data.isFavorite,
        color: data.color,
        textColor: data.textColor,
        fontFamily: data.fontFamily,
        fontSize: data.fontSize,
        updatedAt: data.updatedAt || Date.now(),
        createdAt: data.createdAt || Date.now(),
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
    const dataToSave: any = {
      userId,
      language: settings.language,
      themeId: settings.themeId,
      pageBg: settings.pageBg,
      textColorAuto: settings.textColorAuto,
      fontFamily: settings.fontFamily,
      fontSize: settings.fontSize,
      lineStyle: settings.lineStyle,
      soundEnabled: settings.soundEnabled,
      updatedAt: Date.now()
    };
    if (settings.customTextColor) {
      dataToSave.customTextColor = settings.customTextColor;
    }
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
