import { Customer } from '../types/retention';

const DB_NAME = 'retainai_workspace_db';
const DB_VERSION = 1;
const STORE_NAME = 'customer_datasets';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveDatasetForOrg(orgId: string, customers: Customer[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(customers, orgId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback to localStorage for small datasets if IndexedDB fails
    try {
      if (customers.length <= 250) {
        localStorage.setItem(`retainai_dataset_${orgId}`, JSON.stringify(customers));
      }
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function loadDatasetForOrg(orgId: string): Promise<Customer[] | null> {
  try {
    const db = await openDatabase();
    const result = await new Promise<Customer[] | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(orgId);
      req.onsuccess = () => {
        const val = req.result;
        resolve(Array.isArray(val) && val.length > 0 ? val : null);
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch {
    // Fall through to localStorage check
  }

  try {
    const raw = localStorage.getItem(`retainai_dataset_${orgId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore parse error
  }

  return null;
}

export async function clearDatasetForOrg(orgId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(orgId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }

  try {
    localStorage.removeItem(`retainai_dataset_${orgId}`);
  } catch {
    // Ignore
  }
}
