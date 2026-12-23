import { sanitizeUploadedSvg } from '../utils/svgSanitizer';

export interface StoredLogoAsset {
  id: string;
  name: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/svg+xml';
  width: number;
  height: number;
  aspectRatio: number;
  sizeBytes: number;
  createdAtMs: number;
  /** Data URL stored strictly in IndexedDB (never inside Firestore documents). */
  dataUrl: string;
}

const DB_NAME = 'phifa_card_atelier_assets';
const DB_VERSION = 1;
const STORE_NAME = 'logos';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const memoryFallback = new Map<string, StoredLogoAsset>();
const assetCache = new Map<string, StoredLogoAsset>();
const listeners = new Set<() => void>();
let dbPromise: Promise<IDBDatabase | null> | null = null;
let hydrated = false;

function notify() {
  for (const fn of listeners) fn();
}

export function subscribeAssets(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function openAssetDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function loadAllAssets(): Promise<StoredLogoAsset[]> {
  const db = await openAssetDb();
  if (!db) {
    const items = Array.from(memoryFallback.values()).sort(
      (a, b) => b.createdAtMs - a.createdAtMs
    );
    items.forEach((item) => assetCache.set(item.id, item));
    hydrated = true;
    return items;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredLogoAsset[]) || [];
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        assetCache.clear();
        items.forEach((item) => assetCache.set(item.id, item));
        hydrated = true;
        resolve(items);
      };
      req.onerror = () => resolve(Array.from(assetCache.values()));
    } catch {
      resolve(Array.from(assetCache.values()));
    }
  });
}

export function getCachedAssets(): StoredLogoAsset[] {
  return Array.from(assetCache.values()).sort(
    (a, b) => b.createdAtMs - a.createdAtMs
  );
}

export function isAssetsHydrated(): boolean {
  return hydrated;
}

export function getCachedAssetById(
  assetId: string | undefined
): StoredLogoAsset | undefined {
  if (!assetId) return undefined;
  return assetCache.get(assetId);
}

export async function resolveAssetById(
  assetId: string | undefined
): Promise<StoredLogoAsset | undefined> {
  if (!assetId) return undefined;
  const cached = assetCache.get(assetId);
  if (cached) return cached;
  await loadAllAssets();
  return assetCache.get(assetId);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the selected SVG file.'));
    reader.readAsText(file);
  });
}

function measureImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number; aspectRatio: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 300;
      const h = img.naturalHeight || 300;
      resolve({
        width: w,
        height: h,
        aspectRatio: Math.max(0.15, Math.min(8, w / h)),
      });
    };
    img.onerror = () =>
      reject(new Error('The image file appears corrupted or unsupported.'));
    img.src = dataUrl;
  });
}

export async function saveUploadedLogo(file: File): Promise<StoredLogoAsset> {
  if (!file) throw new Error('No file selected.');
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Logo file is too large (max 5 MB).');
  }

  const nameLower = file.name.toLowerCase();
  const isPng = file.type === 'image/png' || nameLower.endsWith('.png');
  const isJpg =
    file.type === 'image/jpeg' ||
    nameLower.endsWith('.jpg') ||
    nameLower.endsWith('.jpeg');
  const isSvg = file.type === 'image/svg+xml' || nameLower.endsWith('.svg');

  if (!isPng && !isJpg && !isSvg) {
    throw new Error('Please upload a PNG, JPG, or clean SVG logo file.');
  }

  let dataUrl: string;
  let width: number;
  let height: number;
  let aspectRatio: number;
  let mimeType: StoredLogoAsset['mimeType'];

  if (isSvg) {
    const rawText = await readFileAsText(file);
    const sanitized = sanitizeUploadedSvg(rawText);
    dataUrl = sanitized.dataUrl;
    width = sanitized.width;
    height = sanitized.height;
    aspectRatio = sanitized.aspectRatio;
    mimeType = 'image/svg+xml';
  } else {
    // Preserve PNG alpha transparency completely (zero canvas/JPEG conversion)
    dataUrl = await readFileAsDataUrl(file);
    const dims = await measureImageDimensions(dataUrl);
    width = dims.width;
    height = dims.height;
    aspectRatio = dims.aspectRatio;
    mimeType = isPng ? 'image/png' : 'image/jpeg';
  }

  const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 64) || 'Logo';
  const id = `logo_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const asset: StoredLogoAsset = {
    id,
    name: cleanName,
    mimeType,
    width,
    height,
    aspectRatio,
    sizeBytes: file.size,
    createdAtMs: Date.now(),
    dataUrl,
  };

  assetCache.set(id, asset);
  const db = await openAssetDb();
  if (!db) {
    memoryFallback.set(id, asset);
  } else {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(asset);
        tx.oncomplete = () => resolve();
        tx.onerror = () => {
          memoryFallback.set(id, asset);
          resolve();
        };
      } catch {
        memoryFallback.set(id, asset);
        resolve();
      }
    });
  }

  notify();
  return asset;
}

export async function deleteLogoAsset(assetId: string): Promise<void> {
  assetCache.delete(assetId);
  memoryFallback.delete(assetId);
  const db = await openAssetDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(assetId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  notify();
}
