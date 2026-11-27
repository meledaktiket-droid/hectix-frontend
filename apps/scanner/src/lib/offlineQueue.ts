import type { GateScanResult } from '../types/scanner';

export interface QueuedGateScan {
  id: string;
  action: 'in' | 'out';
  code: string;
  eventId: string;
  sessionId: string;
  queuedAt: string;
  status?: 'pending' | 'accepted' | 'rejected';
  displayCode?: string;
  result?: Pick<GateScanResult, 'outcome' | 'title' | 'message' | 'timestamp'>;
}

const DB_NAME = 'hectix_scanner_offline';
const STORE_NAME = 'scan_queue';
const DB_VERSION = 1;
const QUEUE_EVENT = 'hectix-offline-queue-change';

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function notifyQueueChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(QUEUE_EVENT));
  }
}

export function subscribeQueueChange(listener: () => void): () => void {
  window.addEventListener(QUEUE_EVENT, listener);
  return () => window.removeEventListener(QUEUE_EVENT, listener);
}

export async function enqueueOfflineScan(
  scan: Omit<QueuedGateScan, 'id' | 'queuedAt'>
): Promise<QueuedGateScan> {
  const item: QueuedGateScan = {
    ...scan,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
    status: 'pending',
  };

  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notifyQueueChange();
  return item;
}

export async function listOfflineScans(): Promise<QueuedGateScan[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openQueueDb();
  const items = await new Promise<QueuedGateScan[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as QueuedGateScan[]) ?? []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return items.sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
}

async function saveOfflineScan(item: QueuedGateScan): Promise<void> {
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notifyQueueChange();
}

export async function clearOfflineScanResults(): Promise<void> {
  const db = await openQueueDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      for (const item of req.result as QueuedGateScan[]) {
        if (item.status === 'accepted' || item.status === 'rejected') {
          store.delete(item.id);
        }
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notifyQueueChange();
}

function maskCode(code: string): string {
  return code.length > 4 ? `••••${code.slice(-4)}` : '••••';
}

export async function flushOfflineQueue(
  syncFn: (item: QueuedGateScan) => Promise<GateScanResult>
): Promise<{
  synced: number;
  rejected: number;
  remaining: number;
  blocked: boolean;
  blockedMessage: string | null;
}> {
  const items = await listOfflineScans();
  let synced = 0;
  let rejected = 0;
  let blocked = false;
  let blockedMessage: string | null = null;

  for (const item of items) {
    if (item.status === 'accepted' || item.status === 'rejected') continue;

    try {
      const result = await syncFn(item);
      if (result.outcome === 'unverified' || result.outcome === 'queued') {
        blocked = true;
        blockedMessage = result.message;
        break;
      }

      const accepted = result.outcome === 'approved_in' || result.outcome === 'approved_out';
      await saveOfflineScan({
        ...item,
        code: '',
        displayCode: maskCode(item.code),
        status: accepted ? 'accepted' : 'rejected',
        result: {
          outcome: result.outcome,
          title: result.title,
          message: result.message,
          timestamp: result.timestamp,
        },
      });
      if (accepted) synced += 1;
      else rejected += 1;
    } catch {
      blocked = true;
      blockedMessage = 'Sinkronisasi terhenti. Scan tetap tersimpan di perangkat.';
      break;
    }
  }

  const remaining = (await listOfflineScans()).filter(
    (item) => item.status !== 'accepted' && item.status !== 'rejected'
  ).length;
  return { synced, rejected, remaining, blocked, blockedMessage };
}
