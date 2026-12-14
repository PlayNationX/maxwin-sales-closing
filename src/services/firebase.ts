import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  Firestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { DailyClosing, AppSettings, Branch, UserAccount, Salesman, QuickExpenseTile } from '../types';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

// Built-in Default Firebase Configuration (Active for ALL devices out of the box)
export const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: "AIzaSyC3l8ys2JkSUKytdZuBkERTyWtbBES39mY",
  authDomain: "maxwin-sales-closing.firebaseapp.com",
  projectId: "maxwin-sales-closing",
  storageBucket: "maxwin-sales-closing.firebasestorage.app",
  messagingSenderId: "585203546961",
  appId: "1:585203546961:web:be300787eef2203da13170"
};

const FIREBASE_CONFIG_STORAGE_KEY = 'maxwin_firebase_config_v1';

// Read config: environment override -> localStorage override -> built-in DEFAULT
export function getFirebaseConfig(): FirebaseConfig {
  // 1. Check environment variables (e.g. if custom env is set in Netlify)
  if (import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID) {
    return {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_FIREBASE_CONFIG.authDomain,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || DEFAULT_FIREBASE_CONFIG.storageBucket,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || DEFAULT_FIREBASE_CONFIG.messagingSenderId,
      appId: import.meta.env.VITE_FIREBASE_APP_ID || DEFAULT_FIREBASE_CONFIG.appId
    };
  }

  // 2. Check localStorage for user-entered custom config
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(FIREBASE_CONFIG_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.apiKey && parsed.projectId) {
          return parsed as FirebaseConfig;
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  // 3. Default built-in configuration (Works on all devices automatically)
  return DEFAULT_FIREBASE_CONFIG;
}

export function saveCustomFirebaseConfig(config: FirebaseConfig): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(FIREBASE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  }
}

export function clearCustomFirebaseConfig(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(FIREBASE_CONFIG_STORAGE_KEY);
  }
}

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (appInstance) return appInstance;

  try {
    const apps = getApps();
    if (apps.length > 0) {
      appInstance = apps[0];
    } else {
      const config = getFirebaseConfig();
      appInstance = initializeApp(config);
    }
    return appInstance;
  } catch (error) {
    console.error('Failed to initialize Firebase App:', error);
    // Fallback initialize
    appInstance = initializeApp(DEFAULT_FIREBASE_CONFIG);
    return appInstance;
  }
}

export function getCloudFirestore(): Firestore {
  if (dbInstance) return dbInstance;
  const app = getFirebaseApp();
  dbInstance = getFirestore(app);
  return dbInstance;
}

export function isCloudConfigured(): boolean {
  // CRITICAL: Never connect to or mutate Cloud Firestore during automated unit tests
  if (typeof process !== 'undefined' && (process.env.NODE_ENV === 'test' || process.env.VITEST)) {
    return false;
  }
  return true;
}

// Collections in Cloud Firestore
const COLLECTIONS = {
  DAILY_CLOSINGS: 'daily_closings',
  SETTINGS: 'system_settings',
  BRANCHES: 'branches',
  USERS: 'users',
  SYSTEM_DATA: 'system_data',
  META: 'cloud_metadata'
};

// --- Daily Closings Cloud Sync ---
export async function saveClosingToCloud(closing: DailyClosing): Promise<{ success: boolean; error?: string }> {
  if (!isCloudConfigured()) return { success: true };
  try {
    const db = getCloudFirestore();
    // Feature 11: Cloud Sync Offline Queue Deduplication
    // Deterministic idempotent key guarantees zero duplicates on network drops or retries
    const docId = closing.id && closing.id.startsWith('closing-')
      ? closing.id
      : `closing-${closing.branch_id}-${closing.date}`;
    const docRef = doc(db, COLLECTIONS.DAILY_CLOSINGS, docId);
    // Sanitize undefined fields for Firestore
    const data = JSON.parse(JSON.stringify(closing));
    await setDoc(docRef, data, { merge: true });
    return { success: true };
  } catch (error: any) {
    console.error('Cloud save failed for closing:', closing.id, error);
    return { success: false, error: error?.message || 'Failed to save to cloud' };
  }
}

export async function getClosingsFromCloud(): Promise<DailyClosing[]> {
  if (!isCloudConfigured()) return [];
  try {
    const db = getCloudFirestore();
    const colRef = collection(db, COLLECTIONS.DAILY_CLOSINGS);
    const snapshot = await getDocs(colRef);
    const closings: DailyClosing[] = [];
    snapshot.forEach(docSnap => {
      closings.push(docSnap.data() as DailyClosing);
    });
    return closings;
  } catch (error) {
    console.error('Failed to fetch closings from Cloud Firestore:', error);
    return [];
  }
}

export async function deleteClosingFromCloud(id: string): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.DAILY_CLOSINGS, id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Failed to delete closing from cloud:', id, error);
  }
}

// --- Settings Cloud Sync ---
export async function saveSettingsToCloud(settings: AppSettings): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SETTINGS, 'default');
    const data = JSON.parse(JSON.stringify(settings));
    await setDoc(docRef, { ...data, updated_at: new Date().toISOString() }, { merge: true });
  } catch (error) {
    console.error('Failed to save settings to cloud:', error);
  }
}

export async function getSettingsFromCloud(): Promise<AppSettings | null> {
  if (!isCloudConfigured()) return null;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SETTINGS, 'default');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as AppSettings;
    }
  } catch (error) {
    console.error('Failed to get settings from cloud:', error);
  }
  return null;
}

export function subscribeToCloudSettings(
  onUpdate: (settings: AppSettings) => void,
  onError?: (error: any) => void
): () => void {
  if (!isCloudConfigured()) return () => {};
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SETTINGS, 'default');
    const unsubscribe = onSnapshot(
      docRef,
      snap => {
        if (snap.exists()) {
          onUpdate(snap.data() as AppSettings);
        }
      },
      err => {
        console.warn('Realtime cloud settings listener error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    if (onError) onError(e);
    return () => {};
  }
}

// --- Branches Cloud Sync ---
export async function saveBranchesToCloud(branches: Branch[]): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.BRANCHES, 'list');
    await setDoc(docRef, {
      branches: JSON.parse(JSON.stringify(branches)),
      updated_at: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Failed to save branches to cloud:', error);
  }
}

export async function getBranchesFromCloud(): Promise<Branch[] | null> {
  if (!isCloudConfigured()) return null;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.BRANCHES, 'list');
    const snap = await getDoc(docRef);
    if (snap.exists() && snap.data().branches) {
      return snap.data().branches as Branch[];
    }
  } catch (error) {
    console.error('Failed to get branches from cloud:', error);
  }
  return null;
}

export function subscribeToCloudBranches(
  onUpdate: (branches: Branch[]) => void,
  onError?: (error: any) => void
): () => void {
  if (!isCloudConfigured()) return () => {};
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.BRANCHES, 'list');
    const unsubscribe = onSnapshot(
      docRef,
      snap => {
        if (snap.exists() && snap.data().branches) {
          onUpdate(snap.data().branches as Branch[]);
        }
      },
      err => {
        console.warn('Realtime cloud branches listener error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    if (onError) onError(e);
    return () => {};
  }
}

// --- Salesmen Cloud Sync ---
export async function saveSalesmenToCloud(salesmen: Salesman[]): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'salesmen');
    await setDoc(docRef, {
      salesmen: JSON.parse(JSON.stringify(salesmen)),
      updated_at: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Failed to save salesmen to cloud:', error);
  }
}

export async function getSalesmenFromCloud(): Promise<Salesman[] | null> {
  if (!isCloudConfigured()) return null;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'salesmen');
    const snap = await getDoc(docRef);
    if (snap.exists() && snap.data().salesmen) {
      return snap.data().salesmen as Salesman[];
    }
  } catch (error) {
    console.error('Failed to get salesmen from cloud:', error);
  }
  return null;
}

export function subscribeToCloudSalesmen(
  onUpdate: (salesmen: Salesman[]) => void,
  onError?: (error: any) => void
): () => void {
  if (!isCloudConfigured()) return () => {};
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'salesmen');
    const unsubscribe = onSnapshot(
      docRef,
      snap => {
        if (snap.exists() && snap.data().salesmen) {
          onUpdate(snap.data().salesmen as Salesman[]);
        }
      },
      err => {
        console.warn('Realtime cloud salesmen listener error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    if (onError) onError(e);
    return () => {};
  }
}

// --- Quick-Expense Tiles Cloud Sync ---
export async function saveQuickExpensesToCloud(tiles: QuickExpenseTile[]): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'quick_expenses');
    await setDoc(docRef, {
      tiles: JSON.parse(JSON.stringify(tiles)),
      updated_at: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Failed to save quick expenses to cloud:', error);
  }
}

export async function getQuickExpensesFromCloud(): Promise<QuickExpenseTile[] | null> {
  if (!isCloudConfigured()) return null;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'quick_expenses');
    const snap = await getDoc(docRef);
    if (snap.exists() && snap.data().tiles) {
      return snap.data().tiles as QuickExpenseTile[];
    }
  } catch (error) {
    console.error('Failed to get quick expenses from cloud:', error);
  }
  return null;
}

export function subscribeToCloudQuickExpenses(
  onUpdate: (tiles: QuickExpenseTile[]) => void,
  onError?: (error: any) => void
): () => void {
  if (!isCloudConfigured()) return () => {};
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'quick_expenses');
    const unsubscribe = onSnapshot(
      docRef,
      snap => {
        if (snap.exists() && snap.data().tiles) {
          onUpdate(snap.data().tiles as QuickExpenseTile[]);
        }
      },
      err => {
        console.warn('Realtime cloud quick expenses listener error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    if (onError) onError(e);
    return () => {};
  }
}

// --- Customer Directory & Active Status Guard Cloud Sync ---
export async function saveCustomersToCloud(
  savedCustomers: string[],
  inactiveCustomers: string[]
): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'customers');
    await setDoc(docRef, {
      savedCustomers: JSON.parse(JSON.stringify(savedCustomers)),
      inactiveCustomers: JSON.parse(JSON.stringify(inactiveCustomers)),
      updated_at: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Failed to save customers to cloud:', error);
  }
}

export async function getCustomersFromCloud(): Promise<{
  savedCustomers: string[];
  inactiveCustomers: string[];
} | null> {
  if (!isCloudConfigured()) return null;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'customers');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        savedCustomers: Array.isArray(data.savedCustomers) ? data.savedCustomers : [],
        inactiveCustomers: Array.isArray(data.inactiveCustomers) ? data.inactiveCustomers : []
      };
    }
  } catch (error) {
    console.error('Failed to get customers from cloud:', error);
  }
  return null;
}

export function subscribeToCloudCustomers(
  onUpdate: (data: { savedCustomers: string[]; inactiveCustomers: string[] }) => void,
  onError?: (error: any) => void
): () => void {
  if (!isCloudConfigured()) return () => {};
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'customers');
    const unsubscribe = onSnapshot(
      docRef,
      snap => {
        if (snap.exists()) {
          const d = snap.data();
          onUpdate({
            savedCustomers: Array.isArray(d.savedCustomers) ? d.savedCustomers : [],
            inactiveCustomers: Array.isArray(d.inactiveCustomers) ? d.inactiveCustomers : []
          });
        }
      },
      err => {
        console.warn('Realtime cloud customers listener error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    if (onError) onError(e);
    return () => {};
  }
}

// --- Suppliers Cloud Sync ---
export async function saveSuppliersToCloud(suppliers: string[]): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'suppliers');
    await setDoc(docRef, {
      suppliers: JSON.parse(JSON.stringify(suppliers)),
      updated_at: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Failed to save suppliers to cloud:', error);
  }
}

export async function getSuppliersFromCloud(): Promise<string[] | null> {
  if (!isCloudConfigured()) return null;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'suppliers');
    const snap = await getDoc(docRef);
    if (snap.exists() && snap.data().suppliers) {
      return snap.data().suppliers as string[];
    }
  } catch (error) {
    console.error('Failed to get suppliers from cloud:', error);
  }
  return null;
}

export function subscribeToCloudSuppliers(
  onUpdate: (suppliers: string[]) => void,
  onError?: (error: any) => void
): () => void {
  if (!isCloudConfigured()) return () => {};
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'suppliers');
    const unsubscribe = onSnapshot(
      docRef,
      snap => {
        if (snap.exists() && snap.data().suppliers) {
          onUpdate(snap.data().suppliers as string[]);
        }
      },
      err => {
        console.warn('Realtime cloud suppliers listener error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    if (onError) onError(e);
    return () => {};
  }
}

// --- Users Cloud Sync ---
export async function saveUsersToCloud(users: UserAccount[]): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    // 1. Save each user document in users collection
    for (const user of users) {
      const docRef = doc(db, COLLECTIONS.USERS, user.id);
      await setDoc(docRef, JSON.parse(JSON.stringify(user)), { merge: true });
    }
    // 2. Also save atomic registry in system_data for guaranteed multi-user consistency
    const registryRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'users_registry');
    await setDoc(registryRef, {
      users: JSON.parse(JSON.stringify(users)),
      updated_at: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Failed to save users to cloud:', error);
  }
}

export async function getUsersFromCloud(): Promise<UserAccount[]> {
  if (!isCloudConfigured()) return [];
  try {
    const db = getCloudFirestore();
    // 1. Check atomic users_registry first (authoritative across add/edit/delete)
    const regRef = doc(db, COLLECTIONS.SYSTEM_DATA, 'users_registry');
    const regSnap = await getDoc(regRef);
    if (regSnap.exists() && Array.isArray(regSnap.data().users) && regSnap.data().users.length > 0) {
      return regSnap.data().users as UserAccount[];
    }

    // 2. Fallback to users collection
    const colRef = collection(db, COLLECTIONS.USERS);
    const snapshot = await getDocs(colRef);
    const users: UserAccount[] = [];
    snapshot.forEach(docSnap => {
      users.push(docSnap.data() as UserAccount);
    });
    return users;
  } catch (error) {
    console.error('Failed to fetch users from cloud:', error);
    return [];
  }
}

export async function deleteUserFromCloud(userId: string): Promise<void> {
  if (!isCloudConfigured()) return;
  try {
    const db = getCloudFirestore();
    const docRef = doc(db, COLLECTIONS.USERS, userId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Failed to delete user from cloud:', error);
  }
}

// Clear all data from Cloud Firestore (High Security, Admin-only operation)
export async function clearAllCloudData(keepRootAdmin: boolean = true): Promise<{ success: boolean; deletedCount: number; message: string }> {
  if (!isCloudConfigured()) {
    return { success: true, deletedCount: 0, message: 'Cloud disabled in test mode.' };
  }
  try {
    const db = getCloudFirestore();
    let count = 0;

    // 1. Delete all daily closing statements
    const closingsSnap = await getDocs(collection(db, COLLECTIONS.DAILY_CLOSINGS));
    for (const d of closingsSnap.docs) {
      await deleteDoc(d.ref);
      count++;
    }

    // 2. Delete all user accounts (root admin will be re-seeded cleanly if keepRootAdmin is true)
    const usersSnap = await getDocs(collection(db, COLLECTIONS.USERS));
    for (const d of usersSnap.docs) {
      await deleteDoc(d.ref);
      count++;
    }

    // 3. Reset settings
    const settingsSnap = await getDocs(collection(db, COLLECTIONS.SETTINGS));
    for (const d of settingsSnap.docs) {
      await deleteDoc(d.ref);
      count++;
    }

    // 4. Delete custom branches
    const branchesSnap = await getDocs(collection(db, COLLECTIONS.BRANCHES));
    for (const d of branchesSnap.docs) {
      await deleteDoc(d.ref);
      count++;
    }

    // 5. Delete all system_data (customers, suppliers, salesmen, quick_expenses, users_registry)
    const sysDataSnap = await getDocs(collection(db, COLLECTIONS.SYSTEM_DATA));
    for (const d of sysDataSnap.docs) {
      await deleteDoc(d.ref);
      count++;
    }

    return {
      success: true,
      deletedCount: count,
      message: `Successfully wiped ${count} records from Cloud Firestore.${keepRootAdmin ? ' Default admin restored.' : ''}`
    };
  } catch (error: any) {
    console.error('Failed to clear cloud data:', error);
    return {
      success: false,
      deletedCount: 0,
      message: error?.message || 'Failed to clear cloud data.'
    };
  }
}

// Test Cloud Connection
export async function testCloudConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const db = getCloudFirestore();
    const metaRef = doc(db, COLLECTIONS.META, 'healthcheck');
    await setDoc(metaRef, {
      timestamp: new Date().toISOString(),
      appName: 'MAXWIN Sales Closing Pro'
    });
    return {
      success: true,
      message: 'Cloud Firestore is online and connected successfully!'
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Failed to connect to Cloud Firestore.'
    };
  }
}

// Real-time Cloud Closings Subscription (Live Sync)
export function subscribeToCloudClosings(
  onUpdate: (closings: DailyClosing[]) => void,
  onError?: (error: any) => void
): () => void {
  try {
    const db = getCloudFirestore();
    const colRef = collection(db, COLLECTIONS.DAILY_CLOSINGS);
    const unsubscribe = onSnapshot(
      colRef,
      snapshot => {
        const closings: DailyClosing[] = [];
        snapshot.forEach(docSnap => {
          closings.push(docSnap.data() as DailyClosing);
        });
        onUpdate(closings);
      },
      error => {
        console.warn('Realtime cloud closings listener error:', error);
        if (onError) onError(error);
      }
    );
    return unsubscribe;
  } catch (e) {
    console.warn('Could not establish realtime cloud listener:', e);
    if (onError) onError(e);
    return () => {};
  }
}

// Real-time Cloud Users Subscription (Live Sync)
export function subscribeToCloudUsers(
  onUpdate: (users: UserAccount[]) => void,
  onError?: (error: any) => void
): () => void {
  try {
    const db = getCloudFirestore();
    const colRef = collection(db, COLLECTIONS.USERS);
    const unsubscribe = onSnapshot(
      colRef,
      snapshot => {
        const users: UserAccount[] = [];
        snapshot.forEach(docSnap => {
          users.push(docSnap.data() as UserAccount);
        });
        onUpdate(users);
      },
      error => {
        console.warn('Realtime cloud users listener error:', error);
        if (onError) onError(error);
      }
    );
    return unsubscribe;
  } catch (e) {
    console.warn('Could not establish realtime cloud users listener:', e);
    if (onError) onError(e);
    return () => {};
  }
}
