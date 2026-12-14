/**
 * Persistent 100 MB+ Browser Storage Layer backed by IndexedDB.
 * Native window.localStorage is capped by browser engines (~5 MB), which causes QuotaExceededError
 * as multi-year daily statements accumulate. This module mirrors all storage keys to IndexedDB
 * (which supports 100+ MB per origin) and transparently hydrates the app on startup.
 */

export const STORAGE_QUOTA_LIMIT_BYTES = 100 * 1024 * 1024; // 100 MB

const IDB_NAME = 'maxwin_sales_closing_idb_v1';
const IDB_VERSION = 1;
const IDB_STORE = 'kv_store';

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('IndexedDB not available'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error || new Error('Failed to open IndexedDB'));
      };
    } catch (err) {
      dbPromise = null;
      reject(err);
    }
  });

  return dbPromise;
}

export async function idbSetItem(key: string, value: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB setItem warning:', key, e);
  }
}

export async function idbRemoveItem(key: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB removeItem warning:', key, e);
  }
}

export async function idbGetAllEntries(): Promise<Record<string, string>> {
  if (!isIndexedDbAvailable()) return {};
  try {
    const db = await openDb();
    return await new Promise<Record<string, string>>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const entries: Record<string, string> = {};
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
            entries[cursor.key] = cursor.value;
          }
          cursor.continue();
        } else {
          resolve(entries);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export async function idbClearAll(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('IndexedDB clearAll warning:', e);
  }
}

export async function getIndexedDbUsedBytes(): Promise<number> {
  const entries = await idbGetAllEntries();
  let bytes = 0;
  for (const [k, v] of Object.entries(entries)) {
    bytes += (k.length + v.length) * 2;
  }
  return bytes;
}
