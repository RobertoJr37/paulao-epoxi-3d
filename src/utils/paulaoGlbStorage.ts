const DB_NAME = 'Porcelanato3D_Assets';
const DB_VERSION = 1;
const STORE_NAME = 'models';
const PAULAO_GLB_KEY = 'paulao_glb';
const MISTURADOR_GLB_KEY = 'misturador_glb';
const GARAGE_SUV_GLB_KEY = 'garage_suv_glb';
const VAPO_GLB_KEY = 'vapo_pressure_washer_glb';
const TOOLBOX_GLB_KEY = 'toolbox_3d_glb';
const BUCKET_YELLOW_GLB_KEY = 'balde_amarelo_glb';
const BUCKET_BLUE_GLB_KEY = 'balde_azul_glb';
const GALLON_RESIN_GLB_KEY = 'galao_resina_a_glb';
const GALLON_HARDENER_GLB_KEY = 'galao_endurecedor_b_glb';
const VACUUM_GLB_KEY = 'aspirador_glb';

const STATIC_MODEL_FALLBACK_MAP: Record<string, string> = {
  [PAULAO_GLB_KEY]: 'paulao_3d.glb',
  [MISTURADOR_GLB_KEY]: 'misturador_3d.glb',
  [GARAGE_SUV_GLB_KEY]: 'suv_garagem_3d.glb',
  [VAPO_GLB_KEY]: 'vapo_3d.glb',
  [TOOLBOX_GLB_KEY]: 'caixa_ferramentas_3d.glb',
  [BUCKET_YELLOW_GLB_KEY]: 'balde_amarelo_3d.glb',
  [BUCKET_BLUE_GLB_KEY]: 'balde_azul_3d.glb',
  [GALLON_RESIN_GLB_KEY]: 'galao_resina_a_3d.glb',
  [GALLON_HARDENER_GLB_KEY]: 'galao_endurecedor_b_3d.glb',
  [VACUUM_GLB_KEY]: 'aspirador_industrial_3d.glb',
};

export interface StoredPaulaoGlbRecord {
  blob: Blob;
  fileName: string;
  updatedAt: number;
}

function openAssetsDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Erro ao abrir IndexedDB.'));
  });
}

async function saveGlbByKey(
  storageKey: string,
  fileOrBlob: Blob,
  fileName: string
): Promise<void> {
  const db = await openAssetsDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: StoredPaulaoGlbRecord = {
      blob: fileOrBlob,
      fileName,
      updatedAt: Date.now(),
    };
    const req = store.put(record, storageKey);

    req.onerror = () => reject(req.error ?? new Error('Erro ao salvar modelo .GLB no IndexedDB.'));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Erro na transação de gravação do IndexedDB.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('Transação de gravação do IndexedDB abortada.'));
    };
  });
}

function hasValidGlbMagicHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const header = new Uint8Array(buffer, 0, 4);
  return header[0] === 0x67 && header[1] === 0x6c && header[2] === 0x54 && header[3] === 0x46;
}

async function loadStaticModelFallback(storageKey: string): Promise<StoredPaulaoGlbRecord | null> {
  if (typeof fetch === 'undefined') return null;
  const fileName = STATIC_MODEL_FALLBACK_MAP[storageKey];
  if (!fileName) return null;

  const candidates = [`./models/${fileName}`, `/models/${fileName}`];
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const buffer = await res.arrayBuffer();
      if (!hasValidGlbMagicHeader(buffer)) continue;
      return {
        blob: new Blob([buffer], { type: 'model/gltf-binary' }),
        fileName,
        updatedAt: 0,
      };
    } catch {
      // Silencioso: tenta o próximo caminho ou retorna null sem quebrar o app
    }
  }
  return null;
}

async function loadGlbFromIndexedDB(
  storageKey: string,
  defaultFileName: string
): Promise<StoredPaulaoGlbRecord | null> {
  const db = await openAssetsDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(storageKey);

    req.onsuccess = () => {
      const raw = req.result;
      if (!raw) {
        resolve(null);
        return;
      }
      if (raw instanceof Blob) {
        resolve({ blob: raw, fileName: defaultFileName, updatedAt: Date.now() });
        return;
      }
      if (raw instanceof ArrayBuffer) {
        resolve({
          blob: new Blob([raw], { type: 'model/gltf-binary' }),
          fileName: defaultFileName,
          updatedAt: Date.now(),
        });
        return;
      }
      if (typeof raw === 'object' && raw !== null && 'blob' in raw) {
        const rec = raw as { blob?: unknown; fileName?: unknown; updatedAt?: unknown };
        if (rec.blob instanceof Blob) {
          resolve({
            blob: rec.blob,
            fileName: typeof rec.fileName === 'string' && rec.fileName ? rec.fileName : defaultFileName,
            updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
          });
          return;
        }
        if (rec.blob instanceof ArrayBuffer) {
          resolve({
            blob: new Blob([rec.blob], { type: 'model/gltf-binary' }),
            fileName: typeof rec.fileName === 'string' && rec.fileName ? rec.fileName : defaultFileName,
            updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
          });
          return;
        }
      }
      resolve(null);
    };

    req.onerror = () => reject(req.error ?? new Error('Erro ao ler modelo .GLB do IndexedDB.'));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
    tx.onabort = () => db.close();
  });
}

async function loadGlbByKey(
  storageKey: string,
  defaultFileName: string
): Promise<StoredPaulaoGlbRecord | null> {
  try {
    const stored = await loadGlbFromIndexedDB(storageKey, defaultFileName);
    if (stored) {
      return stored;
    }
  } catch {
    // Se o IndexedDB falhar ou estiver indisponível, tenta o fallback estático
  }
  return loadStaticModelFallback(storageKey);
}

export async function savePaulaoGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'paulao_3d.glb'
): Promise<void> {
  return saveGlbByKey(PAULAO_GLB_KEY, fileOrBlob, fileName);
}

export async function loadPaulaoGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(PAULAO_GLB_KEY, 'paulao_3d.glb');
}

export async function saveMisturadorGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'misturador_3d.glb'
): Promise<void> {
  return saveGlbByKey(MISTURADOR_GLB_KEY, fileOrBlob, fileName);
}

export async function loadMisturadorGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(MISTURADOR_GLB_KEY, 'misturador_3d.glb');
}

export async function saveGarageSuvGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'suv_garagem_3d.glb'
): Promise<void> {
  return saveGlbByKey(GARAGE_SUV_GLB_KEY, fileOrBlob, fileName);
}

export async function loadGarageSuvGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(GARAGE_SUV_GLB_KEY, 'suv_garagem_3d.glb');
}

async function deleteGlbByKey(storageKey: string): Promise<void> {
  const db = await openAssetsDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(storageKey);

    req.onerror = () => reject(req.error ?? new Error('Erro ao remover modelo .GLB do IndexedDB.'));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Erro na transação de remoção do IndexedDB.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('Transação de remoção do IndexedDB abortada.'));
    };
  });
}

export async function deleteGarageSuvGlbFromIndexedDB(): Promise<void> {
  return deleteGlbByKey(GARAGE_SUV_GLB_KEY);
}

export async function saveVapoGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'vapo_3d.glb'
): Promise<void> {
  return saveGlbByKey(VAPO_GLB_KEY, fileOrBlob, fileName);
}

export async function loadVapoGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(VAPO_GLB_KEY, 'vapo_3d.glb');
}

export async function saveToolboxGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'caixa_ferramentas_3d.glb'
): Promise<void> {
  return saveGlbByKey(TOOLBOX_GLB_KEY, fileOrBlob, fileName);
}

export async function loadToolboxGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(TOOLBOX_GLB_KEY, 'caixa_ferramentas_3d.glb');
}

export async function saveBucketYellowGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'balde_amarelo_3d.glb'
): Promise<void> {
  return saveGlbByKey(BUCKET_YELLOW_GLB_KEY, fileOrBlob, fileName);
}

export async function loadBucketYellowGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(BUCKET_YELLOW_GLB_KEY, 'balde_amarelo_3d.glb');
}

export async function saveBucketBlueGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'balde_azul_3d.glb'
): Promise<void> {
  return saveGlbByKey(BUCKET_BLUE_GLB_KEY, fileOrBlob, fileName);
}

export async function loadBucketBlueGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(BUCKET_BLUE_GLB_KEY, 'balde_azul_3d.glb');
}

export async function saveGallonResinGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'galao_resina_a_3d.glb'
): Promise<void> {
  return saveGlbByKey(GALLON_RESIN_GLB_KEY, fileOrBlob, fileName);
}

export async function loadGallonResinGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(GALLON_RESIN_GLB_KEY, 'galao_resina_a_3d.glb');
}

export async function saveGallonHardenerGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'galao_endurecedor_b_3d.glb'
): Promise<void> {
  return saveGlbByKey(GALLON_HARDENER_GLB_KEY, fileOrBlob, fileName);
}

export async function loadGallonHardenerGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(GALLON_HARDENER_GLB_KEY, 'galao_endurecedor_b_3d.glb');
}

export async function saveVacuumGlbToIndexedDB(
  fileOrBlob: Blob,
  fileName = 'aspirador_industrial_3d.glb'
): Promise<void> {
  return saveGlbByKey(VACUUM_GLB_KEY, fileOrBlob, fileName);
}

export async function loadVacuumGlbFromIndexedDB(): Promise<StoredPaulaoGlbRecord | null> {
  return loadGlbByKey(VACUUM_GLB_KEY, 'aspirador_industrial_3d.glb');
}


