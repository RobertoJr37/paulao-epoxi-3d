import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  createConfiguredGLTFLoader,
  parseGltfWithDracoFallback,
} from '../utils/gltfLoaderFactory.ts';
import { registerUniversalCalibratableItem } from './devCalibration.ts';
import {
  fitGlbPalletIntoWoodenPalletGroup,
  restoreProceduralPalletInWoodenPalletGroup,
} from './jobsiteLogistics3D.ts';

export type GlbUsageMode = 'replace' | 'add';
export type GlbAddCategory = 'decorative' | 'interactive';

export interface GlbTransform3D {
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
}

export interface PersistedGlbModelEntry {
  id: string;
  name: string;
  fileName: string;
  fileSize: number;
  mode: GlbUsageMode;
  targetSceneId: string | null;
  category: GlbAddCategory;
  transform: GlbTransform3D;
  autoNormalizedV1?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GlbReplaceableSceneTargetDef {
  id: string;
  label: string;
  groupLabel: string;
}

export interface GlbRealSizeTargetSpec {
  targetSizeM: number;
  groundMinYToZero: boolean;
  labelHint: string;
}

export type DeliveryGlbRole =
  | 'delivery_man'
  | 'delivery_cart'
  | 'delivery_box_5kg'
  | 'delivery_box_12kg';

export interface DeliveryGlbTargetSpec {
  role: DeliveryGlbRole;
  mode: 'height' | 'box_fit';
  targetHeightM: number;
  maxWidthM: number;
  maxDepthM: number;
  labelHint: string;
}

/**
 * Metas físicas reais em metros para os modelos .glb de entrega pela porta.
 * Normalizados estritamente via THREE.Box3() sobre malhas visíveis com base em y = 0.
 */
export const DELIVERY_GLB_TARGET_SPECS: Readonly<Record<DeliveryGlbRole, DeliveryGlbTargetSpec>> = {
  delivery_man: {
    role: 'delivery_man',
    mode: 'height',
    targetHeightM: 1.78,
    maxWidthM: 1.05,
    maxDepthM: 0.95,
    labelHint: '~1.78 m (altura realista)',
  },
  delivery_cart: {
    role: 'delivery_cart',
    mode: 'height',
    targetHeightM: 1.2,
    maxWidthM: 1.05,
    maxDepthM: 1.25,
    labelHint: '~1.20 m (carrinho de carga)',
  },
  delivery_box_5kg: {
    role: 'delivery_box_5kg',
    mode: 'box_fit',
    targetHeightM: 0.25,
    maxWidthM: 0.28,
    maxDepthM: 0.28,
    labelHint: '~0.28 × 0.25 × 0.28 m',
  },
  delivery_box_12kg: {
    role: 'delivery_box_12kg',
    mode: 'box_fit',
    targetHeightM: 0.35,
    maxWidthM: 0.38,
    maxDepthM: 0.38,
    labelHint: '~0.38 × 0.35 × 0.38 m',
  },
};

export const DELIVERY_GLB_ROLES: ReadonlySet<string> = new Set<DeliveryGlbRole>([
  'delivery_man',
  'delivery_cart',
  'delivery_box_5kg',
  'delivery_box_12kg',
]);

/**
 * Normalização automática por Box3 em metros reais para ferramentas e EPIs importados via F9 (Modo A).
 * Lixeira (`trash_bin`) NÃO entra aqui para preservar 100% sua posição e escala atuais.
 */
export const GLB_REAL_SIZE_TARGET_SPECS: Readonly<Record<string, GlbRealSizeTargetSpec>> = {
  laser_meter: { targetSizeM: 0.09, groundMinYToZero: true, labelHint: '~0.09 m (9 cm)' },
  orbital_sander: { targetSizeM: 0.27, groundMinYToZero: true, labelHint: '~0.27 m (27 cm)' },
  espatula_acabamento: { targetSizeM: 0.22, groundMinYToZero: true, labelHint: '~0.22 m (22 cm)' },
  soprador_termico: { targetSizeM: 0.35, groundMinYToZero: true, labelHint: '~0.35 m (35 cm)' },
  estilete: { targetSizeM: 0.15, groundMinYToZero: false, labelHint: '~0.15 m (15 cm)' },
  oculos_protecao: { targetSizeM: 0.15, groundMinYToZero: true, labelHint: '~0.15 m (15 cm)' },
  luvas_limpas: { targetSizeM: 0.24, groundMinYToZero: true, labelHint: '~0.24 m (24 cm)' },
  luvas_sujas: { targetSizeM: 0.24, groundMinYToZero: true, labelHint: '~0.24 m (24 cm)' },
};

export const REPLACEABLE_SCENE_TARGETS: ReadonlyArray<GlbReplaceableSceneTargetDef> = [
  { id: 'trash_bin', label: 'Lixeira de Obra (200L)', groupLabel: 'Logística & Cenário' },
  { id: 'trash_bag_200l', label: 'Saco de Lixo 200L', groupLabel: 'Logística & Cenário' },
  { id: 'workbench', label: 'Bancada de Trabalho', groupLabel: 'Logística & Cenário' },
  { id: 'toolbox', label: 'Caixa de Ferramentas', groupLabel: 'Logística & Cenário' },
  { id: 'digital_scale', label: 'Balança Digital 2:1', groupLabel: 'Logística & Cenário' },
  { id: 'pallet_gallons', label: 'Palete de Galões', groupLabel: 'Logística & Cenário' },
  { id: 'jobsite_radio', label: 'Caixa Bluetooth / Rádio', groupLabel: 'Logística & Cenário' },
  { id: 'balde_resina', label: 'Galão Resina Epóxi (Comp. A)', groupLabel: 'Recipientes & Galões' },
  { id: 'catalyst_bottle', label: 'Galão Endurecedor (Comp. B)', groupLabel: 'Recipientes & Galões' },
  { id: 'primer_gallon', label: 'Galão Primer Epóxi', groupLabel: 'Recipientes & Galões' },
  { id: 'degreaser_bottle', label: 'Frasco Desengraxante', groupLabel: 'Recipientes & Galões' },
  { id: 'mixing_bucket', label: 'Balde Misturador (1)', groupLabel: 'Recipientes & Galões' },
  { id: 'bucket_2', label: 'Balde de Aplicação (2)', groupLabel: 'Recipientes & Galões' },
  { id: 'rodo_nivelador', label: 'Rodo Nivelador (Porcelanato)', groupLabel: 'Ferramentas' },
  { id: 'rodo_dentado', label: 'Rodo Dentado', groupLabel: 'Ferramentas' },
  { id: 'rolo_quebra_bolhas', label: 'Rolo Fura-Bolhas', groupLabel: 'Ferramentas' },
  { id: 'desempenadeira', label: 'Desempenadeira de Aço', groupLabel: 'Ferramentas' },
  { id: 'espatula_acabamento', label: 'Espátula de Acabamento (~0.22 m)', groupLabel: 'Ferramentas' },
  { id: 'drill_mixer', label: 'Furadeira / Misturador', groupLabel: 'Ferramentas' },
  { id: 'misturador_espiral', label: 'Haste Misturadora Espiral', groupLabel: 'Ferramentas' },
  { id: 'aspirador', label: 'Aspirador Industrial', groupLabel: 'Ferramentas' },
  { id: 'pressure_washer', label: 'Lavadora Vapo', groupLabel: 'Ferramentas' },
  { id: 'orbital_sander', label: 'Lixadeira Orbital (~0.27 m)', groupLabel: 'Ferramentas' },
  { id: 'soprador_termico', label: 'Soprador Térmico', groupLabel: 'Ferramentas' },
  { id: 'laser_meter', label: 'Trena Manual / Laser (~0.09 m)', groupLabel: 'Ferramentas' },
  { id: 'spirit_level', label: 'Nível Bolha', groupLabel: 'Ferramentas' },
  { id: 'rubber_mallet', label: 'Martelo de Borracha', groupLabel: 'Ferramentas' },
  { id: 'estilete', label: 'Estilete — Bolso do Paulão (~0.15 m)', groupLabel: 'EPI & Personagem' },
  { id: 'oculos_protecao', label: 'Óculos de Proteção — Bancada (~0.15 m)', groupLabel: 'EPI & Personagem' },
  { id: 'luvas_limpas', label: 'Luvas Limpas — Bancada (~0.24 m)', groupLabel: 'EPI & Personagem' },
  { id: 'luvas_sujas', label: 'Luvas Sujas de Epóxi (~0.24 m)', groupLabel: 'EPI & Personagem' },
  { id: 'delivery_man', label: 'Entregador — Porta (~1.78 m)', groupLabel: 'Logística de Entrega (Porta)' },
  { id: 'delivery_cart', label: 'Carrinho Entregador — Porta (~1.20 m)', groupLabel: 'Logística de Entrega (Porta)' },
  { id: 'delivery_box_5kg', label: 'Caixa 5 kg — Entrega (~0.28 m)', groupLabel: 'Logística de Entrega (Porta)' },
  { id: 'delivery_box_12kg', label: 'Caixa 12 kg — Entrega (~0.38 m)', groupLabel: 'Logística de Entrega (Porta)' },
];

export interface GlbSceneHost {
  scene: THREE.Scene;
  getReplaceTargetGroup: (targetId: string) => THREE.Group | null;
  onReplaceTargetVisualChanged?: (targetId: string) => void;
}

export interface GlbManagerUiSnapshot {
  entries: PersistedGlbModelEntry[];
  selectedEntryId: string | null;
  loadingIds: string[];
  hydrating: boolean;
  lastError: string | null;
}

const GLB_LOCAL_STORAGE_KEY = 'paulao_epoxi_glb_bindings_v1';
const GLB_IDB_DB_NAME = 'paulao_epoxi_glb_store_v1';
const GLB_IDB_STORE_NAME = 'glb_binaries';
const GLB_IDB_VERSION = 1;
const DEG_TO_RAD = Math.PI / 180;

interface StaticSceneTargetFallbackDef {
  targetSceneId: string;
  fileName: string;
  label: string;
}

const STATIC_SCENE_TARGET_FALLBACKS: ReadonlyArray<StaticSceneTargetFallbackDef> = [
  { targetSceneId: 'trash_bin', fileName: 'lixeira.glb', label: 'Lixeira de Obra (200L)' },
  { targetSceneId: 'pallet_gallons', fileName: 'palet_interior.glb', label: 'Palete de Galões' },
  { targetSceneId: 'primer_gallon', fileName: 'primer.glb', label: 'Galão Primer Epóxi' },
  { targetSceneId: 'orbital_sander', fileName: 'lixadeira.glb', label: 'Lixadeira Orbital' },
  { targetSceneId: 'laser_meter', fileName: 'trena_laser.glb', label: 'Trena Laser' },
  { targetSceneId: 'estilete', fileName: 'estilete.glb', label: 'Estilete' },
  { targetSceneId: 'luvas_limpas', fileName: 'luvas_limpas.glb', label: 'Luvas Limpas' },
  { targetSceneId: 'luvas_sujas', fileName: 'luvas_sujas.glb', label: 'Luvas Sujas' },
  { targetSceneId: 'delivery_man', fileName: 'entregador.glb', label: 'Entregador' },
  { targetSceneId: 'delivery_cart', fileName: 'carrinho_entregador.glb', label: 'Carrinho Entregador' },
  { targetSceneId: 'delivery_box_5kg', fileName: 'caixa_5kg.glb', label: 'Caixa 5 kg' },
  { targetSceneId: 'delivery_box_12kg', fileName: 'caixa_12KG.glb', label: 'Caixa 12 kg' },
];

async function fetchStaticGlbArrayBuffer(fileName: string): Promise<ArrayBuffer | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  const candidates = [`./models/${fileName}`, `/models/${fileName}`];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: 'default' });
      if (!res.ok) continue;
      const buffer = await res.arrayBuffer();
      if (!isValidGlbMagicHeader(buffer)) continue;
      return buffer;
    } catch {
      // Falha silenciosa: tenta próximo caminho ou retorna null sem quebrar a cena
    }
  }
  return null;
}

function hasPersistedOverrideForTarget(targetSceneId: string): boolean {
  return persistedEntries.some((entry) => {
    if (entry.mode === 'replace' && entry.targetSceneId === targetSceneId) return true;
    const deliveryRole = resolveDeliveryGlbRole(entry);
    return Boolean(deliveryRole && deliveryRole === targetSceneId);
  });
}

interface StoredIdbRecord {
  id: string;
  fileName: string;
  mimeType: string;
  buffer: ArrayBuffer;
  byteLength: number;
  updatedAt: number;
}

interface ActiveLiveInstance {
  entryId: string;
  mode: GlbUsageMode;
  targetSceneId: string | null;
  parsedRoot: THREE.Group;
  wrapperGroup: THREE.Group;
  replacedParentGroup: THREE.Group | null;
  hiddenChildrenOriginalVis: Map<THREE.Object3D, boolean>;
}

const finiteOr = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const sanitizeTransform = (raw?: Partial<GlbTransform3D> | null, mode?: GlbUsageMode): GlbTransform3D => {
  const defaultZ = mode === 'add' ? 1.5 : 0;
  return {
    posX: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.posX, 0), -12, 12) * 1000) / 1000,
    posY: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.posY, 0), -5, 8) * 1000) / 1000,
    posZ: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.posZ, defaultZ), -12, 12) * 1000) / 1000,
    rotX: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.rotX, 0), -180, 180) * 10) / 10,
    rotY: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.rotY, 0), -180, 180) * 10) / 10,
    rotZ: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.rotZ, 0), -180, 180) * 10) / 10,
    scale: Math.round(THREE.MathUtils.clamp(finiteOr(raw?.scale, 1), 0.005, 10) * 1000) / 1000,
  };
};

export function slugifyGlbItemId(raw: string, fallbackPrefix = 'custom_glb'): string {
  const cleaned = String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.length > 0 ? cleaned.slice(0, 48) : `${fallbackPrefix}_${Date.now().toString(36)}`;
}

// =========================================================================
// IndexedDB & localStorage Persistence
// =========================================================================

const memoryFallbackBuffers = new Map<string, ArrayBuffer>();

function openGlbIndexedDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(GLB_IDB_DB_NAME, GLB_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(GLB_IDB_STORE_NAME)) {
          db.createObjectStore(GLB_IDB_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveGlbBinaryToIdb(
  id: string,
  buffer: ArrayBuffer,
  fileName: string,
  mimeType: string
): Promise<void> {
  memoryFallbackBuffers.set(id, buffer);
  const db = await openGlbIndexedDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(GLB_IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(GLB_IDB_STORE_NAME);
      const record: StoredIdbRecord = {
        id,
        fileName,
        mimeType,
        buffer,
        byteLength: buffer.byteLength,
        updatedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function loadGlbBinaryFromIdb(id: string): Promise<ArrayBuffer | null> {
  const mem = memoryFallbackBuffers.get(id);
  if (mem) return mem;
  const db = await openGlbIndexedDb();
  if (!db) return null;
  return new Promise<ArrayBuffer | null>((resolve) => {
    try {
      const tx = db.transaction(GLB_IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(GLB_IDB_STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredIdbRecord | undefined;
        db.close();
        if (rec?.buffer) {
          memoryFallbackBuffers.set(id, rec.buffer);
          resolve(rec.buffer);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function deleteGlbBinaryFromIdb(id: string): Promise<void> {
  memoryFallbackBuffers.delete(id);
  const db = await openGlbIndexedDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(GLB_IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(GLB_IDB_STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function readPersistedEntriesFromLocalStorage(): PersistedGlbModelEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(GLB_LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: PersistedGlbModelEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<PersistedGlbModelEntry>;
      if (!obj.id || !obj.fileName) continue;
      const mode: GlbUsageMode = obj.mode === 'replace' ? 'replace' : 'add';
      valid.push({
        id: String(obj.id),
        name: String(obj.name || obj.id),
        fileName: String(obj.fileName),
        fileSize: finiteOr(obj.fileSize, 0),
        mode,
        targetSceneId: obj.targetSceneId ? String(obj.targetSceneId) : null,
        category: obj.category === 'interactive' ? 'interactive' : 'decorative',
        transform: sanitizeTransform(obj.transform, mode),
        autoNormalizedV1: obj.autoNormalizedV1 === true,
        createdAt: finiteOr(obj.createdAt, Date.now()),
        updatedAt: finiteOr(obj.updatedAt, Date.now()),
      });
    }
    return valid;
  } catch {
    return [];
  }
}

function writePersistedEntriesToLocalStorage(entries: PersistedGlbModelEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(GLB_LOCAL_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota/private-mode storage failure
  }
}

// =========================================================================
// Three.js GLTFLoader + Scene Graph Attachment
// =========================================================================

const { loader: sharedGltfLoader } = createConfiguredGLTFLoader();
let sceneHost: GlbSceneHost | null = null;
let addedObjectsRootGroup: THREE.Group | null = null;

let persistedEntries: PersistedGlbModelEntry[] = readPersistedEntriesFromLocalStorage();
let selectedEntryId: string | null = persistedEntries[0]?.id ?? null;
let isHydrating = false;
let lastErrorMsg: string | null = null;
const loadingIdsSet = new Set<string>();
const parsedModelsCache = new Map<string, THREE.Group>();
const parsedGltfScenesCache = new Map<string, THREE.Group>();
const parsedAnimationsCache = new Map<string, THREE.AnimationClip[]>();
const liveInstances = new Map<string, ActiveLiveInstance>();
const deliveryGlbRegistry = new Map<
  DeliveryGlbRole,
  {
    entryId: string;
    parsed: THREE.Group;
    rawGltfScene: THREE.Group;
    animations: THREE.AnimationClip[];
    entry: PersistedGlbModelEntry;
  }
>();
const listeners = new Set<() => void>();

interface BundledGlbAssetDef {
  canonicalId: string;
  candidateUrls: ReadonlyArray<string>;
  defaultRotateYRad?: number;
  /** Offset em metros aplicado após centralizar o Box3 (para encaixar empunhadura/solado na origem do socket) */
  defaultPivotOffset?: readonly [number, number, number];
}

// #region Prioridade Absoluta e Carga Automatica Local dos 6 .GLB Padrao (bundledDefaultModelsCache)
const DEFAULT_BUNDLED_GLB_ASSETS: ReadonlyArray<BundledGlbAssetDef> = [
  {
    canonicalId: 'espatula_acabamento',
    candidateUrls: ['/models/espatula.glb', './models/espatula.glb', '/assets/models/espatula.glb'],
    defaultRotateYRad: 0,
    defaultPivotOffset: [0, 0, 0.055],
  },
  {
    canonicalId: 'joelheira',
    candidateUrls: ['/models/joelheira.glb', './models/joelheira.glb', '/assets/models/joelheira.glb'],
    defaultRotateYRad: 0,
  },
  {
    canonicalId: 'oculos_protecao',
    candidateUrls: [
      '/models/oculos_protecao.glb',
      './models/oculos_protecao.glb',
      '/assets/models/oculos_protecao.glb',
    ],
    defaultRotateYRad: 0,
  },
  {
    canonicalId: 'sapato_prego',
    candidateUrls: [
      '/models/sapato_prego.glb',
      './models/sapato_prego.glb',
      '/assets/models/sapato_prego.glb',
    ],
    defaultRotateYRad: -Math.PI / 2,
    defaultPivotOffset: [0, 0.0186, 0],
  },
  {
    canonicalId: 'soprador_termico',
    candidateUrls: [
      '/models/soprador_termico.glb',
      './models/soprador_termico.glb',
      '/assets/models/soprador_termico.glb',
    ],
    defaultRotateYRad: Math.PI / 2,
    defaultPivotOffset: [0, 0.032, 0.018],
  },
  {
    canonicalId: 'spirit_level',
    candidateUrls: [
      '/models/regua_nivel.glb',
      './models/regua_nivel.glb',
      '/assets/models/regua_nivel.glb',
    ],
    defaultRotateYRad: 0,
  },
];

const BUNDLED_ASSET_BY_CANONICAL_ID = new Map<string, BundledGlbAssetDef>(
  DEFAULT_BUNDLED_GLB_ASSETS.map((def) => [def.canonicalId, def])
);

const BUNDLED_ALIAS_TO_CANONICAL_ID: Readonly<Record<string, string>> = {
  espatula_acabamento: 'espatula_acabamento',
  espatula: 'espatula_acabamento',
  manual_spatula: 'espatula_acabamento',
  spatu10: 'espatula_acabamento',
  spatu20: 'espatula_acabamento',
  joelheira: 'joelheira',
  joelheiras: 'joelheira',
  knee_pads: 'joelheira',
  oculos_protecao: 'oculos_protecao',
  oculos: 'oculos_protecao',
  safety_glasses: 'oculos_protecao',
  sapato_prego: 'sapato_prego',
  sapato_pregos: 'sapato_prego',
  spiked_shoes: 'sapato_prego',
  soprador_termico: 'soprador_termico',
  soprador: 'soprador_termico',
  heat_gun: 'soprador_termico',
  spirit_level: 'spirit_level',
  regua_nivel: 'spirit_level',
  regua_nivelamento: 'spirit_level',
};

const BUNDLED_CANONICAL_TO_NOTIFY_ALIASES: Readonly<Record<string, ReadonlyArray<string>>> = {
  espatula_acabamento: ['espatula_acabamento', 'espatula', 'manual_spatula', 'spatu10', 'spatu20'],
  joelheira: ['joelheira', 'knee_pads', 'joelheiras'],
  oculos_protecao: ['oculos_protecao', 'oculos', 'safety_glasses'],
  sapato_prego: ['sapato_prego', 'spiked_shoes', 'sapato_pregos'],
  soprador_termico: ['soprador_termico', 'soprador', 'heat_gun'],
  spirit_level: ['spirit_level', 'regua_nivel', 'regua_nivelamento'],
};

const bundledDefaultModelsCache = new Map<string, THREE.Group>();
const bundledLoadErrors = new Map<string, string>();
const bundledLoggedCloneFailureErrors = new Set<string>();
const pendingBundledCanonicalRequests = new Set<string>();
const pendingBundledAliasRequests = new Map<string, Set<string>>();
let bundledPreloadPromise: Promise<void> | null = null;
let bundledPreloadLastRetryAtMs = 0;
let bundledGlbReadyVersion = 0;
const BUNDLED_PRELOAD_RETRY_COOLDOWN_MS = 2500;

function recordPendingBundledRequest(canonicalId: string, requestedAlias: string): void {
  pendingBundledCanonicalRequests.add(canonicalId);
  let aliasSet = pendingBundledAliasRequests.get(canonicalId);
  if (!aliasSet) {
    aliasSet = new Set<string>();
    pendingBundledAliasRequests.set(canonicalId, aliasSet);
  }
  if (requestedAlias) {
    aliasSet.add(requestedAlias);
  }
}

function isCorruptedEspatulaEntry(entry: Pick<PersistedGlbModelEntry, 'id' | 'name' | 'fileName' | 'targetSceneId'>): boolean {
  const target = String(entry.targetSceneId || '').trim().toLowerCase();
  const id = String(entry.id || '').trim().toLowerCase();
  const fileName = String(entry.fileName || '').trim().toLowerCase();
  const isEspatulaTarget =
    BUNDLED_ALIAS_TO_CANONICAL_ID[target] === 'espatula_acabamento' ||
    BUNDLED_ALIAS_TO_CANONICAL_ID[id] === 'espatula_acabamento' ||
    /espatula|spatula/i.test(target) ||
    /espatula|spatula/i.test(id);
  if (!isEspatulaTarget) return false;
  parsedModelsCache.delete(entry.id);
  const hay = `${id} ${entry.name || ''} ${fileName} ${target}`;
  return /furadeira|misturador|mixer|drill|desempenadeira|haste|batedor/i.test(hay) || !/^espatula\.glb$/i.test(fileName) || target === 'espatula_acabamento';
}

function isValidGlbMagicHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new DataView(buffer);
  // 'glTF' little-endian magic = 0x46546c67
  return view.getUint32(0, true) === 0x46546c67;
}

function countMeshesInSubtree(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) count += 1;
  });
  return count;
}

function notifyBundledTargetChanged(canonicalId: string): void {
  const host = sceneHost;
  if (host) {
    const targetGroup = host.getReplaceTargetGroup?.(canonicalId);
    const syncEspatula = targetGroup?.userData?.syncBundledEspatulaGlbVisual as
      | (() => void)
      | undefined;
    if (typeof syncEspatula === 'function') {
      try {
        syncEspatula();
      } catch {
        // ignore callback error
      }
    }

    const aliases = BUNDLED_CANONICAL_TO_NOTIFY_ALIASES[canonicalId];
    if (aliases) {
      for (let i = 0; i < aliases.length; i++) {
        host.onReplaceTargetVisualChanged?.(aliases[i]);
      }
    } else {
      host.onReplaceTargetVisualChanged?.(canonicalId);
    }

    const requestedAliases = pendingBundledAliasRequests.get(canonicalId);
    if (requestedAliases) {
      requestedAliases.forEach((alias) => {
        if (!aliases || !aliases.includes(alias)) {
          host.onReplaceTargetVisualChanged?.(alias);
        }
      });
      requestedAliases.clear();
    }
    pendingBundledCanonicalRequests.delete(canonicalId);
  }
}

export function getBundledGlbReadyVersion(): number {
  return bundledGlbReadyVersion;
}

export function hasBundledDefaultGlb(itemId: string): boolean {
  const normalizedLower = String(itemId || '').trim().toLowerCase();
  const canonical = BUNDLED_ALIAS_TO_CANONICAL_ID[normalizedLower];
  if (!canonical) return false;
  if (bundledDefaultModelsCache.has(canonical)) return true;
  recordPendingBundledRequest(canonical, normalizedLower);
  void ensureDefaultBundledGlbsLoaded();
  return false;
}

export async function ensureDefaultBundledGlbsLoaded(): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return;
  }
  if (bundledDefaultModelsCache.size >= DEFAULT_BUNDLED_GLB_ASSETS.length) {
    return;
  }
  if (bundledPreloadPromise) {
    return bundledPreloadPromise;
  }
  const nowMs = Date.now();
  if (
    bundledPreloadLastRetryAtMs > 0 &&
    nowMs - bundledPreloadLastRetryAtMs < BUNDLED_PRELOAD_RETRY_COOLDOWN_MS
  ) {
    return;
  }

  bundledPreloadPromise = (async () => {
    let anyFailed = false;
    await Promise.allSettled(
      DEFAULT_BUNDLED_GLB_ASSETS.map(async (asset) => {
        try {
          if (bundledDefaultModelsCache.has(asset.canonicalId)) return;
          let lastFailureReason = 'URL não encontrada';
          let loaded = false;
          for (const url of asset.candidateUrls) {
            try {
              const res = await fetch(url, { cache: 'default' });
              if (!res.ok) {
                lastFailureReason = `HTTP ${res.status} (${url})`;
                continue;
              }
              const buffer = await res.arrayBuffer();
              if (!isValidGlbMagicHeader(buffer)) {
                lastFailureReason = `Cabeçalho GLB inválido (${url}, bytes=${buffer.byteLength})`;
                continue;
              }
              const parsedPayload = await parseGlbArrayBuffer(buffer, `bundled_${asset.canonicalId}`);
              const meshCount = countMeshesInSubtree(parsedPayload.root);
              if (meshCount === 0) {
                lastFailureReason = `0 malhas encontradas (${url})`;
                continue;
              }
              if (asset.canonicalId === 'soprador_termico') {
                prewarmHeatGunCordStripCache(parsedPayload.root);
              }
              bundledDefaultModelsCache.set(asset.canonicalId, parsedPayload.root);
              bundledLoadErrors.delete(asset.canonicalId);
              bundledLoggedCloneFailureErrors.delete(asset.canonicalId);
              bundledGlbReadyVersion += 1;
              console.info(`[GLB-BUNDLED] ${asset.canonicalId}: OK (${url}, meshes=${meshCount})`);
              notifyBundledTargetChanged(asset.canonicalId);
              emitGlbChange();
              loaded = true;
              break;
            } catch (err) {
              lastFailureReason =
                err instanceof Error ? err.message : String(err || 'erro desconhecido');
            }
          }
          if (!loaded) {
            anyFailed = true;
            bundledLoadErrors.set(asset.canonicalId, lastFailureReason);
            console.warn(`[GLB-BUNDLED] ${asset.canonicalId}: FAIL (${lastFailureReason})`);
          }
        } catch (unexpectedAssetErr) {
          anyFailed = true;
          const reason =
            unexpectedAssetErr instanceof Error
              ? unexpectedAssetErr.message
              : String(unexpectedAssetErr || 'erro inesperado');
          bundledLoadErrors.set(asset.canonicalId, reason);
          console.warn(`[GLB-BUNDLED] ${asset.canonicalId}: FAIL (${reason})`);
        }
      })
    );
    if (anyFailed) {
      bundledPreloadLastRetryAtMs = Date.now();
    }
  })().finally(() => {
    if (bundledDefaultModelsCache.size < DEFAULT_BUNDLED_GLB_ASSETS.length) {
      bundledPreloadPromise = null;
    }
  });

  return bundledPreloadPromise;
}

if (typeof window !== 'undefined') {
  void ensureDefaultBundledGlbsLoaded().catch(() => {
    // Isolamento seguro na inicialização automática do módulo no cliente
  });
}
// #endregion

function countSkinnedMeshesInSubtree(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      count += 1;
    }
  });
  return count;
}

function emitGlbChange(): void {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber errors
    }
  });
}

function normalizeLoadedGltfScene(gltfRoot: THREE.Group, entryId: string): THREE.Group {
  const container = new THREE.Group();
  container.name = `custom_glb_parsed_${entryId}`;
  gltfRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.visible = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        mat.visible = true;
        const stdMat = mat as THREE.MeshStandardMaterial;
        if (stdMat.isMeshStandardMaterial || (mat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
          if (!Number.isFinite(stdMat.envMapIntensity) || stdMat.envMapIntensity < 1.0) {
            stdMat.envMapIntensity = 1.0;
          }
          stdMat.needsUpdate = true;
        }
      }
    }
  });
  container.add(gltfRoot);
  return container;
}

// #region Limpeza Unica de Fio do Soprador Termico + Bateria 20V (Zero-GC no loop)
const HEAT_GUN_CORD_NAME_RE = /cord|cable|wire|plug|fio|cabo|tomada/i;
const HEAT_GUN_FP_ANCESTOR_RE =
  /first[_-]?person|view[_-]?model|\bfp[_-]?|[_-]fp\b|\b1p\b|fps[_-]?rig|fp[_-]?hand|fp[_-]?tool|camera[_-]?rig/i;

interface HeatGunStrippedGeoCacheEntry {
  geometry: THREE.BufferGeometry;
  droppedTriangles: number;
  handleBaseMinX: number;
  handleBaseMaxX: number;
  handleBaseMinY: number;
  handleBaseMinZ: number;
  handleBaseMaxZ: number;
  meshWidth: number;
  meshHeight: number;
  meshDepth: number;
  preStripMaxDim: number;
  gripCenterX: number;
  gripCenterY: number;
  gripCenterZ: number;
  hasValidHandleBase: boolean;
  hasValidGripAnchor: boolean;
}

const heatGunStrippedGeoCache = new WeakMap<THREE.BufferGeometry, HeatGunStrippedGeoCacheEntry>();
const _heatGunScratchMatInv = new THREE.Matrix4();
const _heatGunScratchMeshToRoot = new THREE.Matrix4();
const _heatGunScratchVec = new THREE.Vector3();
const _heatGunScratchBox = new THREE.Box3();

function buildStrippedHeatGunGeometry(sourceGeo: THREE.BufferGeometry): HeatGunStrippedGeoCacheEntry {
  const cached = heatGunStrippedGeoCache.get(sourceGeo);
  if (cached) return cached;

  const posAttr = sourceGeo.getAttribute('position');
  if (!posAttr || posAttr.count < 9) {
    const emptyEntry: HeatGunStrippedGeoCacheEntry = {
      geometry: sourceGeo,
      droppedTriangles: 0,
      handleBaseMinX: 0,
      handleBaseMaxX: 0,
      handleBaseMinY: 0,
      handleBaseMinZ: 0,
      handleBaseMaxZ: 0,
      meshWidth: 0,
      meshHeight: 0,
      meshDepth: 0,
      preStripMaxDim: 0,
      gripCenterX: 0,
      gripCenterY: 0,
      gripCenterZ: 0,
      hasValidHandleBase: false,
      hasValidGripAnchor: false,
    };
    heatGunStrippedGeoCache.set(sourceGeo, emptyEntry);
    return emptyEntry;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const d = maxZ - minZ;
  if (!(w > 1e-6 && h > 1e-6 && d > 1e-6)) {
    const fallbackEntry: HeatGunStrippedGeoCacheEntry = {
      geometry: sourceGeo,
      droppedTriangles: 0,
      handleBaseMinX: minX,
      handleBaseMaxX: maxX,
      handleBaseMinY: minY,
      handleBaseMinZ: minZ,
      handleBaseMaxZ: maxZ,
      meshWidth: w,
      meshHeight: h,
      meshDepth: d,
      preStripMaxDim: Math.max(w, h, d),
      gripCenterX: (minX + maxX) * 0.5,
      gripCenterY: (minY + maxY) * 0.5,
      gripCenterZ: (minZ + maxZ) * 0.5,
      hasValidHandleBase: false,
      hasValidGripAnchor: false,
    };
    heatGunStrippedGeoCache.set(sourceGeo, fallbackEntry);
    return fallbackEntry;
  }

  // Faixa de referencia do eixo do punho (ny em [0.21, 0.26]) vs base inferior (ny < 0.16)
  let refMinX = Infinity;
  let refMaxX = -Infinity;
  let refMinZ = Infinity;
  let refMaxZ = -Infinity;
  let refCnt = 0;
  let botMinX = Infinity;
  let botMaxX = -Infinity;
  let botMinZ = Infinity;
  let botMaxZ = -Infinity;
  let botCnt = 0;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const ny = (y - minY) / h;
    if (ny >= 0.21 && ny <= 0.26) {
      refCnt += 1;
      if (x < refMinX) refMinX = x;
      if (x > refMaxX) refMaxX = x;
      if (z < refMinZ) refMinZ = z;
      if (z > refMaxZ) refMaxZ = z;
    } else if (ny < 0.16) {
      botCnt += 1;
      if (x < botMinX) botMinX = x;
      if (x > botMaxX) botMaxX = x;
      if (z < botMinZ) botMinZ = z;
      if (z > botMaxZ) botMaxZ = z;
    }
  }

  if (refCnt < 12) {
    refMinX = Infinity;
    refMaxX = -Infinity;
    refMinZ = Infinity;
    refMaxZ = -Infinity;
    refCnt = 0;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const ny = (y - minY) / h;
      if (ny >= 0.2 && ny <= 0.34) {
        refCnt += 1;
        if (x < refMinX) refMinX = x;
        if (x > refMaxX) refMaxX = x;
        if (z < refMinZ) refMinZ = z;
        if (z > refMaxZ) refMaxZ = z;
      }
    }
  }

  const refSpanX = refCnt > 0 ? refMaxX - refMinX : w;
  const refSpanZ = refCnt > 0 ? refMaxZ - refMinZ : d;
  const botSpanX = botCnt > 0 ? botMaxX - botMinX : 0;
  const botSpanZ = botCnt > 0 ? botMaxZ - botMinZ : 0;
  const hasCoiledFloorCord =
    refCnt >= 12 &&
    botCnt >= 12 &&
    (botSpanZ > refSpanZ * 1.45 ||
      botSpanX > refSpanX * 1.45 ||
      botMinZ < refMinZ - d * 0.15 ||
      botMaxZ > refMaxZ + d * 0.15);

  const padX = Math.max(w * 0.02, 0.015);
  const padZ = Math.max(d * 0.04, 0.015);
  const floorCutNy = hasCoiledFloorCord ? 0.175 : 0;

  const isCordVertex = (vi: number): boolean => {
    const x = posAttr.getX(vi);
    const y = posAttr.getY(vi);
    const z = posAttr.getZ(vi);
    const ny = (y - minY) / h;
    if (ny >= 0.24) return false;
    if (hasCoiledFloorCord && ny < floorCutNy) return true;
    return (
      x < refMinX - padX ||
      x > refMaxX + padX ||
      z < refMinZ - padZ ||
      z > refMaxZ + padZ
    );
  };

  const shouldDropTriangle = (a: number, b: number, c: number): boolean => {
    const ya = (posAttr.getY(a) - minY) / h;
    const yb = (posAttr.getY(b) - minY) / h;
    const yc = (posAttr.getY(c) - minY) / h;
    if (ya >= 0.24 && yb >= 0.24 && yc >= 0.24) return false;
    if (hasCoiledFloorCord && (ya < 0.165 || yb < 0.165 || yc < 0.165)) return true;
    const ca = isCordVertex(a);
    const cb = isCordVertex(b);
    const cc = isCordVertex(c);
    const cordCount = (ca ? 1 : 0) + (cb ? 1 : 0) + (cc ? 1 : 0);
    return cordCount === 3 || (cordCount >= 2 && (ya + yb + yc) / 3 < 0.24);
  };

  let handleBaseMinX = Infinity;
  let handleBaseMaxX = -Infinity;
  let handleBaseMinY = Infinity;
  let handleBaseMinZ = Infinity;
  let handleBaseMaxZ = -Infinity;
  let handleBaseVertCount = 0;

  const recordKeptVertex = (vi: number): void => {
    const y = posAttr.getY(vi);
    const ny = (y - minY) / h;
    if (ny < 0.24) {
      const x = posAttr.getX(vi);
      const z = posAttr.getZ(vi);
      if (x < handleBaseMinX) handleBaseMinX = x;
      if (x > handleBaseMaxX) handleBaseMaxX = x;
      if (y < handleBaseMinY) handleBaseMinY = y;
      if (z < handleBaseMinZ) handleBaseMinZ = z;
      if (z > handleBaseMaxZ) handleBaseMaxZ = z;
      handleBaseVertCount += 1;
    }
  };

  const idxAttr = sourceGeo.getIndex();
  let droppedTriangles = 0;
  let resultGeo = sourceGeo;

  if (idxAttr) {
    const totalTris = Math.floor(idxAttr.count / 3);
    const useUint32 = posAttr.count > 65535;
    const outIndices = useUint32 ? new Uint32Array(idxAttr.count) : new Uint16Array(idxAttr.count);
    let writeOffset = 0;

    for (let t = 0; t < totalTris; t++) {
      const base = t * 3;
      const a = idxAttr.getX(base);
      const b = idxAttr.getX(base + 1);
      const c = idxAttr.getX(base + 2);
      if (shouldDropTriangle(a, b, c)) {
        droppedTriangles += 1;
        continue;
      }
      outIndices[writeOffset++] = a;
      outIndices[writeOffset++] = b;
      outIndices[writeOffset++] = c;
      recordKeptVertex(a);
      recordKeptVertex(b);
      recordKeptVertex(c);
    }

    const keptTris = writeOffset / 3;
    if (droppedTriangles > 0 && keptTris >= totalTris * 0.35) {
      // Compacta vertices mantidos para que computeBoundingBox() e Box3.setFromObject()
      // reflitam exclusivamente o corpo limpo pos-strip (sem vertices orfaos do fio).
      const oldToNew = new Int32Array(posAttr.count);
      oldToNew.fill(-1);
      const newToOld = new Uint32Array(posAttr.count);
      let compactedVertCount = 0;
      const remappedIndices = useUint32
        ? new Uint32Array(writeOffset)
        : new Uint16Array(writeOffset);

      for (let i = 0; i < writeOffset; i++) {
        const oldIdx = outIndices[i];
        let newIdx = oldToNew[oldIdx];
        if (newIdx === -1) {
          newIdx = compactedVertCount++;
          oldToNew[oldIdx] = newIdx;
          newToOld[newIdx] = oldIdx;
        }
        remappedIndices[i] = newIdx;
      }

      const cloned = sourceGeo.clone();
      const attrNames = Object.keys(cloned.attributes);
      for (let ai = 0; ai < attrNames.length; ai++) {
        const attrName = attrNames[ai];
        const attr = cloned.getAttribute(attrName);
        if (!attr || !('array' in attr)) continue;
        const itemSize = attr.itemSize;
        const srcArr = attr.array as Float32Array | Uint16Array | Uint8Array;
        const TypedCtor = srcArr.constructor as new (len: number) => Float32Array;
        const nextArr = new TypedCtor(compactedVertCount * itemSize);
        for (let nv = 0; nv < compactedVertCount; nv++) {
          const srcOffset = newToOld[nv] * itemSize;
          const dstOffset = nv * itemSize;
          for (let k = 0; k < itemSize; k++) {
            nextArr[dstOffset + k] = srcArr[srcOffset + k];
          }
        }
        cloned.setAttribute(attrName, new THREE.BufferAttribute(nextArr, itemSize, attr.normalized));
      }
      cloned.setIndex(new THREE.BufferAttribute(remappedIndices, 1));
      cloned.clearGroups();
      cloned.setDrawRange(0, writeOffset);
      cloned.computeBoundingBox();
      cloned.computeBoundingSphere();
      resultGeo = cloned;
    } else {
      droppedTriangles = 0;
    }
  } else {
    const totalTris = Math.floor(posAttr.count / 3);
    const keepFlags = new Uint8Array(totalTris);
    let keptTris = 0;

    for (let t = 0; t < totalTris; t++) {
      const a = t * 3;
      const b = a + 1;
      const c = a + 2;
      if (shouldDropTriangle(a, b, c)) {
        droppedTriangles += 1;
        continue;
      }
      keepFlags[t] = 1;
      keptTris += 1;
      recordKeptVertex(a);
      recordKeptVertex(b);
      recordKeptVertex(c);
    }

    if (droppedTriangles > 0 && keptTris >= totalTris * 0.35) {
      const cloned = sourceGeo.clone();
      const attrNames = Object.keys(cloned.attributes);
      for (let ai = 0; ai < attrNames.length; ai++) {
        const attrName = attrNames[ai];
        const attr = cloned.getAttribute(attrName);
        if (!attr || !('array' in attr)) continue;
        const itemSize = attr.itemSize;
        const srcArr = attr.array as Float32Array | Uint16Array | Uint8Array;
        const TypedCtor = srcArr.constructor as new (len: number) => Float32Array;
        const nextArr = new TypedCtor(keptTris * 3 * itemSize);
        let dstVert = 0;
        for (let t = 0; t < totalTris; t++) {
          if (!keepFlags[t]) continue;
          const srcOffset = t * 3 * itemSize;
          const dstOffset = dstVert * itemSize;
          const span = 3 * itemSize;
          for (let k = 0; k < span; k++) {
            nextArr[dstOffset + k] = srcArr[srcOffset + k];
          }
          dstVert += 3;
        }
        cloned.setAttribute(attrName, new THREE.BufferAttribute(nextArr, itemSize, attr.normalized));
      }
      cloned.clearGroups();
      cloned.setDrawRange(0, keptTris * 3);
      cloned.computeBoundingBox();
      cloned.computeBoundingSphere();
      resultGeo = cloned;
    } else {
      droppedTriangles = 0;
    }
  }

  // Calcula o centro deterministico do eixo vertical da empunhadura (meio do cabo, abaixo do tubo termico)
  if (!resultGeo.boundingBox) {
    resultGeo.computeBoundingBox();
  }
  const keptBox = resultGeo.boundingBox;
  const keptPosAttr = resultGeo.getAttribute('position');
  let gripCenterX = handleBaseVertCount > 0 ? (handleBaseMinX + handleBaseMaxX) * 0.5 : (minX + maxX) * 0.5;
  let gripCenterY = handleBaseVertCount > 0 ? handleBaseMinY + h * 0.2 : (minY + maxY) * 0.5;
  let gripCenterZ = handleBaseVertCount > 0 ? (handleBaseMinZ + handleBaseMaxZ) * 0.5 : (minZ + maxZ) * 0.5;
  let hasValidGripAnchor = false;

  if (keptBox && !keptBox.isEmpty() && keptPosAttr && keptPosAttr.count > 0) {
    const kw = keptBox.max.x - keptBox.min.x;
    const kh = keptBox.max.y - keptBox.min.y;
    const kMidX = (keptBox.min.x + keptBox.max.x) * 0.5;
    if (kw > 1e-6 && kh > 1e-6) {
      let gxSum = 0;
      let gySum = 0;
      let gzSum = 0;
      let gCnt = 0;
      for (let i = 0; i < keptPosAttr.count; i++) {
        const vx = keptPosAttr.getX(i);
        const vy = keptPosAttr.getY(i);
        const kny = (vy - keptBox.min.y) / kh;
        if (kny >= 0.16 && kny <= 0.36 && vx > kMidX + kw * 0.2) {
          gxSum += vx;
          gySum += vy;
          gzSum += keptPosAttr.getZ(i);
          gCnt += 1;
        }
      }
      if (gCnt >= 12) {
        gripCenterX = gxSum / gCnt;
        gripCenterY = gySum / gCnt;
        gripCenterZ = gzSum / gCnt;
        hasValidGripAnchor = true;
      } else if (handleBaseVertCount >= 6) {
        gripCenterX = (handleBaseMinX + handleBaseMaxX) * 0.5;
        gripCenterY = keptBox.min.y + kh * 0.26;
        gripCenterZ = (handleBaseMinZ + handleBaseMaxZ) * 0.5;
        hasValidGripAnchor = true;
      }
    }
  }

  const entry: HeatGunStrippedGeoCacheEntry = {
    geometry: resultGeo,
    droppedTriangles,
    handleBaseMinX: handleBaseVertCount > 0 ? handleBaseMinX : refCnt > 0 ? refMinX : minX,
    handleBaseMaxX: handleBaseVertCount > 0 ? handleBaseMaxX : refCnt > 0 ? refMaxX : maxX,
    handleBaseMinY: handleBaseVertCount > 0 ? handleBaseMinY : minY,
    handleBaseMinZ: handleBaseVertCount > 0 ? handleBaseMinZ : refCnt > 0 ? refMinZ : minZ,
    handleBaseMaxZ: handleBaseVertCount > 0 ? handleBaseMaxZ : refCnt > 0 ? refMaxZ : maxZ,
    meshWidth: w,
    meshHeight: h,
    meshDepth: d,
    preStripMaxDim: Math.max(w, h, d),
    gripCenterX,
    gripCenterY,
    gripCenterZ,
    hasValidHandleBase: handleBaseVertCount >= 6 || refCnt >= 12,
    hasValidGripAnchor,
  };
  heatGunStrippedGeoCache.set(sourceGeo, entry);
  return entry;
}

function prewarmHeatGunCordStripCache(root: THREE.Object3D): void {
  let hasNamedCordSubmesh = false;
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (HEAT_GUN_CORD_NAME_RE.test(mesh.name || '')) {
      hasNamedCordSubmesh = true;
    }
    meshes.push(mesh);
  });
  if (hasNamedCordSubmesh) return;
  for (let i = 0; i < meshes.length; i++) {
    if (meshes[i].geometry) {
      buildStrippedHeatGunGeometry(meshes[i].geometry);
    }
  }
}

function createHeatGunBatteryPack(width: number, height: number, depth: number): THREE.Group {
  const pack = new THREE.Group();
  pack.name = 'heatGunBatteryPack';
  pack.userData.__isHeatGunBatteryPack = true;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.74,
    metalness: 0.14,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x26292f,
    roughness: 0.66,
    metalness: 0.18,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x15171a,
    roughness: 0.8,
    metalness: 0.12,
  });
  const yellowTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe0a81e,
    roughness: 0.42,
    metalness: 0.16,
  });

  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(width, height * 0.74, depth),
    bodyMat
  );
  mainBody.name = 'heatGunBatteryBody';
  mainBody.position.set(0, -height * 0.04, 0);

  const upperRail = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.88, height * 0.28, depth * 0.86),
    railMat
  );
  upperRail.name = 'heatGunBatteryMountRail';
  upperRail.position.set(0, height * 0.36, 0);

  const lowerChamfer = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, height * 0.14, depth * 0.9),
    baseMat
  );
  lowerChamfer.name = 'heatGunBatteryBottomLip';
  lowerChamfer.position.set(0, -height * 0.43, 0);

  const yellowBand = new THREE.Mesh(
    new THREE.BoxGeometry(width * 1.015, height * 0.18, depth * 1.015),
    yellowTrimMat
  );
  yellowBand.name = 'heatGunBatteryYellowTrim';
  yellowBand.position.set(0, -height * 0.12, 0);

  const releaseLatch = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.1, height * 0.24, depth * 0.44),
    yellowTrimMat
  );
  releaseLatch.name = 'heatGunBatteryLatch';
  releaseLatch.position.set(-width * 0.47, height * 0.12, 0);

  const parts = [mainBody, upperRail, lowerChamfer, yellowBand, releaseLatch];
  for (let i = 0; i < parts.length; i++) {
    parts[i].castShadow = true;
    parts[i].receiveShadow = true;
    parts[i].frustumCulled = false;
    pack.add(parts[i]);
  }

  return pack;
}

function stripHeatGunPowerCord(root: THREE.Object3D): void {
  if (root.userData.__heatGunCordStripped) return;
  root.userData.__heatGunCordStripped = true;

  let hiddenCordSubmeshCount = 0;
  const candidateMeshes: THREE.Mesh[] = [];
  let hasExistingBatteryPack = false;

  root.traverse((obj) => {
    if (obj.name === 'heatGunBatteryPack' || obj.userData?.__isHeatGunBatteryPack) {
      hasExistingBatteryPack = true;
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (HEAT_GUN_CORD_NAME_RE.test(mesh.name || '')) {
      mesh.visible = false;
      mesh.userData.__strippedHeatGunCord = true;
      hiddenCordSubmeshCount += 1;
      return;
    }
    candidateMeshes.push(mesh);
  });

  let primaryMesh: THREE.Mesh | null = null;
  let primaryEntry: HeatGunStrippedGeoCacheEntry | null = null;
  let maxVerts = -1;

  for (let i = 0; i < candidateMeshes.length; i++) {
    const mesh = candidateMeshes[i];
    const vertCount = mesh.geometry?.getAttribute('position')?.count ?? 0;
    if (vertCount > maxVerts) {
      maxVerts = vertCount;
      primaryMesh = mesh;
    }
  }

  // Caso B (mesh unico fundido): filtra triangulos do fio na geometria clonada (1x via WeakMap)
  if (hiddenCordSubmeshCount === 0) {
    for (let i = 0; i < candidateMeshes.length; i++) {
      const mesh = candidateMeshes[i];
      if (!mesh.geometry) continue;
      const entry = buildStrippedHeatGunGeometry(mesh.geometry);
      if (entry.droppedTriangles > 0 && entry.geometry !== mesh.geometry) {
        mesh.geometry = entry.geometry;
      }
      if (mesh === primaryMesh) {
        primaryEntry = entry;
      }
    }
  }

  root.userData.__heatGunCordStripCase = hiddenCordSubmeshCount > 0 ? 'A' : 'B';

  if (hasExistingBatteryPack || !primaryMesh) return;

  root.updateMatrixWorld(true);
  _heatGunScratchMatInv.copy(root.matrixWorld).invert();
  _heatGunScratchMeshToRoot.multiplyMatrices(_heatGunScratchMatInv, primaryMesh.matrixWorld);

  _heatGunScratchBox.makeEmpty();
  let bodyH = 0;
  let bodyMaxDim = 0;

  if (primaryEntry && primaryEntry.hasValidHandleBase) {
    const xs = [primaryEntry.handleBaseMinX, primaryEntry.handleBaseMaxX];
    const ys = [primaryEntry.handleBaseMinY, primaryEntry.handleBaseMinY + primaryEntry.meshHeight * 0.04];
    const zs = [primaryEntry.handleBaseMinZ, primaryEntry.handleBaseMaxZ];
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let iz = 0; iz < 2; iz++) {
          _heatGunScratchVec.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(_heatGunScratchMeshToRoot);
          _heatGunScratchBox.expandByPoint(_heatGunScratchVec);
        }
      }
    }
    const sx = primaryEntry.meshWidth;
    const sy = primaryEntry.meshHeight;
    const sz = primaryEntry.meshDepth;
    // Converte dimensoes do mesh para espaco local do root (respeitando escala interna do mesh)
    const rootScaleEst = _heatGunScratchMeshToRoot.getMaxScaleOnAxis() || 1;
    bodyH = sy * rootScaleEst;
    bodyMaxDim = Math.max(sx, sy, sz) * rootScaleEst;
  } else {
    primaryMesh.geometry.computeBoundingBox();
    const gBox = primaryMesh.geometry.boundingBox;
    if (gBox && !gBox.isEmpty()) {
      const xs = [gBox.min.x, gBox.max.x];
      const ys = [gBox.min.y, gBox.max.y];
      const zs = [gBox.min.z, gBox.max.z];
      for (let ix = 0; ix < 2; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          for (let iz = 0; iz < 2; iz++) {
            _heatGunScratchVec.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(_heatGunScratchMeshToRoot);
            _heatGunScratchBox.expandByPoint(_heatGunScratchVec);
          }
        }
      }
      bodyH = _heatGunScratchBox.max.y - _heatGunScratchBox.min.y;
      bodyMaxDim = Math.max(
        _heatGunScratchBox.max.x - _heatGunScratchBox.min.x,
        bodyH,
        _heatGunScratchBox.max.z - _heatGunScratchBox.min.z
      );
    }
  }

  if (_heatGunScratchBox.isEmpty() || bodyMaxDim <= 1e-5) return;

  const baseW = _heatGunScratchBox.max.x - _heatGunScratchBox.min.x;
  const baseD = _heatGunScratchBox.max.z - _heatGunScratchBox.min.z;
  const baseCenterX = (_heatGunScratchBox.min.x + _heatGunScratchBox.max.x) * 0.5;
  const baseCenterZ = (_heatGunScratchBox.min.z + _heatGunScratchBox.max.z) * 0.5;
  const baseMinY = _heatGunScratchBox.min.y;

  const bw = THREE.MathUtils.clamp(baseW * 0.94, bodyMaxDim * 0.24, bodyMaxDim * 0.38);
  const bd = THREE.MathUtils.clamp(
    Math.max(baseD * 1.55, bodyMaxDim * 0.175),
    bodyMaxDim * 0.14,
    bodyMaxDim * 0.24
  );
  const bh = THREE.MathUtils.clamp(bodyH * 0.205, bodyMaxDim * 0.1, bodyMaxDim * 0.15);

  const batteryPack = createHeatGunBatteryPack(bw, bh, bd);
  batteryPack.position.set(baseCenterX, baseMinY - bh * 0.22, baseCenterZ);
  root.add(batteryPack);

  if (primaryEntry && primaryEntry.hasValidGripAnchor) {
    _heatGunScratchVec
      .set(primaryEntry.gripCenterX, primaryEntry.gripCenterY, primaryEntry.gripCenterZ)
      .applyMatrix4(_heatGunScratchMeshToRoot);
    root.userData.__heatGunGripAnchorLocal = [
      _heatGunScratchVec.x,
      _heatGunScratchVec.y,
      _heatGunScratchVec.z,
    ];
    const rootScaleEst = _heatGunScratchMeshToRoot.getMaxScaleOnAxis() || 1;
    root.userData.__heatGunPreStripMaxDim = primaryEntry.preStripMaxDim * rootScaleEst;
  }
}
// #endregion

// #region Injeção do Disco Abrasivo #b85d3b na Sapata da Lixadeira Orbital (Zero-GC no loop)
const _sanderDiscScratchInvMat = new THREE.Matrix4();
const _sanderDiscScratchMeshMat = new THREE.Matrix4();
const _sanderDiscScratchBox = new THREE.Box3();
const _sanderDiscScratchSubBox = new THREE.Box3();
const _sanderDiscScratchCenter = new THREE.Vector3();
const _sanderDiscScratchSize = new THREE.Vector3();
const _sanderDiscScratchVert = new THREE.Vector3();

export function attachOrbitalSanderDiscPivot(root: THREE.Object3D): THREE.Group {
  // Idempotente: se o pivô já foi acoplado neste root, apenas retorna sem gravar referências circulares em userData
  const existing = root.getObjectByName('orbital_sander_glb_disc_pivot') as THREE.Group | null;
  if (existing) {
    return existing;
  }

  // 1. Mede o Box3 local exato pelos vértices do corpo normalizado da orbital_sander (ignorando qualquer subárvore de disco anterior)
  root.updateMatrixWorld(true);
  _sanderDiscScratchInvMat.copy(root.matrixWorld).invert();
  _sanderDiscScratchBox.makeEmpty();

  const visitBody = (obj: THREE.Object3D): void => {
    if (obj !== root && (obj.name === 'orbital_sander_glb_disc_pivot' || obj.userData?.__isOrbitalSanderDiscPivot)) {
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      _sanderDiscScratchMeshMat.multiplyMatrices(_sanderDiscScratchInvMat, mesh.matrixWorld);
      const posAttr = mesh.geometry.getAttribute('position');
      if (posAttr && posAttr.count > 0) {
        const count = posAttr.count;
        for (let i = 0; i < count; i++) {
          _sanderDiscScratchVert
            .fromBufferAttribute(posAttr, i)
            .applyMatrix4(_sanderDiscScratchMeshMat);
          if (
            Number.isFinite(_sanderDiscScratchVert.x) &&
            Number.isFinite(_sanderDiscScratchVert.y) &&
            Number.isFinite(_sanderDiscScratchVert.z)
          ) {
            _sanderDiscScratchBox.expandByPoint(_sanderDiscScratchVert);
          }
        }
      } else {
        if (!mesh.geometry.boundingBox) {
          mesh.geometry.computeBoundingBox();
        }
        if (mesh.geometry.boundingBox && !mesh.geometry.boundingBox.isEmpty()) {
          _sanderDiscScratchSubBox
            .copy(mesh.geometry.boundingBox)
            .applyMatrix4(_sanderDiscScratchMeshMat);
          _sanderDiscScratchBox.union(_sanderDiscScratchSubBox);
        }
      }
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      visitBody(children[i]);
    }
  };
  visitBody(root);

  if (_sanderDiscScratchBox.isEmpty()) {
    _sanderDiscScratchBox.setFromObject(root);
    _sanderDiscScratchBox.applyMatrix4(_sanderDiscScratchInvMat);
  }

  _sanderDiscScratchBox.getCenter(_sanderDiscScratchCenter);
  _sanderDiscScratchBox.getSize(_sanderDiscScratchSize);

  const fallbackCenterX = Number.isFinite(_sanderDiscScratchCenter.x) ? _sanderDiscScratchCenter.x : 0;
  const minY = Number.isFinite(_sanderDiscScratchBox.min.y) ? _sanderDiscScratchBox.min.y : 0;
  const sizeY = Number.isFinite(_sanderDiscScratchSize.y) ? _sanderDiscScratchSize.y : 0;
  const fallbackCenterZ = Number.isFinite(_sanderDiscScratchCenter.z) ? _sanderDiscScratchCenter.z : 0;

  // Fallback legado caso nenhum vértice caia na fatia inferior da sapata
  const fallbackBaseSpan = Math.min(_sanderDiscScratchSize.x, _sanderDiscScratchSize.z);
  const fallbackDiscRadius =
    Number.isFinite(fallbackBaseSpan) && fallbackBaseSpan > 1e-4 ? fallbackBaseSpan * 0.46 : 0.06;

  // 2. Isola exclusivamente os vértices da fatia inferior da sapata circular (y <= minY + sizeY * 0.14)
  const padSliceMaxY = minY + sizeY * 0.14;
  let padMinX = Infinity;
  let padMaxX = -Infinity;
  let padMinZ = Infinity;
  let padMaxZ = -Infinity;
  let padVertexCount = 0;

  const visitPadSlice = (obj: THREE.Object3D): void => {
    if (obj !== root && (obj.name === 'orbital_sander_glb_disc_pivot' || obj.userData?.__isOrbitalSanderDiscPivot)) {
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const posAttr = mesh.geometry.getAttribute('position');
      if (posAttr && posAttr.count > 0) {
        _sanderDiscScratchMeshMat.multiplyMatrices(_sanderDiscScratchInvMat, mesh.matrixWorld);
        const count = posAttr.count;
        for (let i = 0; i < count; i++) {
          _sanderDiscScratchVert
            .fromBufferAttribute(posAttr, i)
            .applyMatrix4(_sanderDiscScratchMeshMat);
          const vx = _sanderDiscScratchVert.x;
          const vy = _sanderDiscScratchVert.y;
          const vz = _sanderDiscScratchVert.z;
          if (
            Number.isFinite(vx) &&
            Number.isFinite(vy) &&
            Number.isFinite(vz) &&
            vy <= padSliceMaxY
          ) {
            if (vx < padMinX) padMinX = vx;
            if (vx > padMaxX) padMaxX = vx;
            if (vz < padMinZ) padMinZ = vz;
            if (vz > padMaxZ) padMaxZ = vz;
            padVertexCount += 1;
          }
        }
      }
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      visitPadSlice(children[i]);
    }
  };
  visitPadSlice(root);

  const hasPadSlice =
    padVertexCount > 0 &&
    Number.isFinite(padMinX) &&
    Number.isFinite(padMaxX) &&
    Number.isFinite(padMinZ) &&
    Number.isFinite(padMaxZ);

  const padSpanX = hasPadSlice ? padMaxX - padMinX : 0;
  const padSpanZ = hasPadSlice ? padMaxZ - padMinZ : 0;
  const padMinSpan = Math.min(padSpanX, padSpanZ);

  const padCenterX = hasPadSlice ? (padMinX + padMaxX) * 0.5 : fallbackCenterX;
  const padCenterZ = hasPadSlice ? (padMinZ + padMaxZ) * 0.5 : fallbackCenterZ;
  const padRadius =
    hasPadSlice && Number.isFinite(padMinSpan) && padMinSpan > 1e-4
      ? padMinSpan * 0.49
      : fallbackDiscRadius;

  const discRadius = padRadius;
  const discThickness = 0.003;
  // Deslocamento interno +0.0005 mantém a face inferior exatamente em minY (y = minY + 0.001 + 0.0005 - 0.0015 = minY)
  // e o topo em minY + 0.003, sem jamais expandir o Box3 abaixo de minY nem deslocar a pegada.
  const discLocalCenterY = 0.0005;

  const discPivot = new THREE.Group();
  discPivot.name = 'orbital_sander_glb_disc_pivot';
  discPivot.userData.__isOrbitalSanderDiscPivot = true;
  discPivot.userData.padCenterX = padCenterX;
  discPivot.userData.padCenterZ = padCenterZ;
  discPivot.userData.padRadius = padRadius;
  discPivot.position.set(padCenterX, minY + 0.001, padCenterZ);

  const discGeo = new THREE.CylinderGeometry(discRadius, discRadius, discThickness, 24);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xb85d3b,
    roughness: 0.92,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const discMesh = new THREE.Mesh(discGeo, discMat);
  discMesh.name = 'orbital_sander_glb_disc_mesh';
  discMesh.position.y = discLocalCenterY;
  discMesh.castShadow = true;
  discMesh.receiveShadow = true;
  discMesh.frustumCulled = false;
  discPivot.add(discMesh);

  // 6 furos de aspiração + 6 entalhes/marcadores escuros (#3a1d12) na borda contidos em discRadius
  const notchMat = new THREE.MeshStandardMaterial({
    color: 0x3a1d12,
    roughness: 0.88,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const holeRadius = discRadius * 0.09;
  const holeGeo = new THREE.CylinderGeometry(holeRadius, holeRadius, discThickness, 12);
  const holeOrbitRadius = discRadius * 0.58;
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI * 2) / 6;
    const hole = new THREE.Mesh(holeGeo, notchMat);
    hole.name = `orbital_sander_dust_hole_${i}`;
    hole.position.set(
      Math.cos(angle) * holeOrbitRadius,
      discLocalCenterY,
      Math.sin(angle) * holeOrbitRadius
    );
    hole.frustumCulled = false;
    discPivot.add(hole);
  }

  const notchWidth = discRadius * 0.14;
  const notchRadialLength = discRadius * 0.22;
  const notchGeo = new THREE.BoxGeometry(notchRadialLength, discThickness, notchWidth);
  const notchOrbitRadius = discRadius * 0.88;
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI * 2) / 6;
    const notch = new THREE.Mesh(notchGeo, notchMat);
    notch.name = `orbital_sander_edge_notch_${i}`;
    notch.position.set(
      Math.cos(angle) * notchOrbitRadius,
      discLocalCenterY,
      Math.sin(angle) * notchOrbitRadius
    );
    notch.rotation.y = -angle;
    notch.castShadow = true;
    notch.receiveShadow = true;
    notch.frustumCulled = false;
    discPivot.add(notch);
  }

  // Marcador assimétrico contido na borda para evitar ilusão estroboscópica em alta rotação
  const asymNotch = new THREE.Mesh(
    new THREE.BoxGeometry(notchRadialLength * 1.15, discThickness, notchWidth * 1.3),
    notchMat
  );
  asymNotch.name = 'orbital_sander_asym_notch';
  const asymAngle = Math.PI * 0.42;
  asymNotch.position.set(
    Math.cos(asymAngle) * (discRadius * 0.84),
    discLocalCenterY,
    Math.sin(asymAngle) * (discRadius * 0.84)
  );
  asymNotch.rotation.y = -asymAngle;
  asymNotch.frustumCulled = false;
  discPivot.add(asymNotch);

  root.add(discPivot);
  return discPivot;
}
// #endregion

function prepareParsedGlbAnimations(
  gltfScene: THREE.Group,
  rawClips: ReadonlyArray<THREE.AnimationClip>
): THREE.AnimationClip[] {
  const clips = Array.isArray(rawClips) ? rawClips.filter(Boolean) : [];
  if (clips.length === 0) return [];

  const uuidToNode = new Map<string, THREE.Object3D>();
  const usedNames = new Set<string>();
  gltfScene.traverse((obj) => {
    uuidToNode.set(obj.uuid, obj);
    if (obj.name) usedNames.add(obj.name);
  });

  let synthSeq = 0;
  const ensureNamedNode = (node: THREE.Object3D): string => {
    if (node.name) return node.name;
    let candidate = `__glb_anim_node_${synthSeq++}`;
    while (usedNames.has(candidate)) {
      candidate = `__glb_anim_node_${synthSeq++}`;
    }
    node.name = candidate;
    usedNames.add(candidate);
    return candidate;
  };

  return clips.map((clip) => {
    let clonedClip: THREE.AnimationClip | null = null;
    for (let i = 0; i < clip.tracks.length; i++) {
      const trackName = clip.tracks[i].name;
      const parsed = THREE.PropertyBinding.parseTrackName(trackName);
      const nodeKey = parsed?.nodeName;
      if (nodeKey && uuidToNode.has(nodeKey)) {
        const node = uuidToNode.get(nodeKey)!;
        if (!node.name) {
          const newName = ensureNamedNode(node);
          const targetClip = clonedClip ?? (clonedClip = clip.clone());
          targetClip.tracks[i].name = trackName.replace(nodeKey, newName);
        }
      }
    }
    return clonedClip ?? clip;
  });
}

async function parseGlbArrayBuffer(
  buffer: ArrayBuffer,
  entryId: string
): Promise<{ root: THREE.Group; gltfScene: THREE.Group; animations: THREE.AnimationClip[] }> {
  try {
    const gltf = await parseGltfWithDracoFallback(
      sharedGltfLoader,
      buffer,
      '',
      `GlbModelManager:${entryId}`
    );
    const gltfScene = gltf.scene || new THREE.Group();
    const animations = prepareParsedGlbAnimations(gltfScene, gltf.animations ?? []);
    const root = normalizeLoadedGltfScene(gltfScene, entryId);
    return { root, gltfScene, animations };
  } catch (err) {
    throw err instanceof Error ? err : new Error(String(err || 'Falha ao processar .glb'));
  }
}

function disposeObjectSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.aoMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      }
    }
  });
}

function shouldKeepOriginalChildVisibleDuringReplace(child: THREE.Object3D): boolean {
  const n = child.name || '';
  if (n.endsWith('_hitbox') || n.includes('hitbox')) return true;
  if (n.includes('HandAnchor') || n.includes('handAnchor') || n.includes('Anchor')) return true;
  if (n === 'custom_glb_override_anchor') return true;
  if (n.startsWith('toolbox_socket_')) return true;
  if (
    n === 'trash_bin_inner_black_lining' ||
    n === 'trash_bin_inner_black_floor' ||
    n === 'trash_bin_bag_folded_rim' ||
    n === 'trash_bin_bag_outer_skirt' ||
    n === 'trash_bin_waste_stack'
  ) {
    return true;
  }
  if (child.userData?.isPalletGallonSlot === true || n.startsWith('pallet_gallon_slot_')) return true;
  const mesh = child as THREE.Mesh;
  if (mesh.isMesh) {
    const mat = mesh.material as THREE.MeshBasicMaterial | undefined;
    if (mat && mat.visible === false) return true;
  }
  return false;
}

function isLikelyPalletGlbEntry(entry: PersistedGlbModelEntry): boolean {
  if (entry.targetSceneId === 'pallet_gallons') return true;
  const haystack = `${entry.id} ${entry.name} ${entry.fileName}`;
  return /palet|pallet|estrado|europal/i.test(haystack);
}

function inferAutoMigrateToolTargetId(entry: PersistedGlbModelEntry): string | null {
  const haystack = `${entry.id} ${entry.name} ${entry.fileName}`;
  if (/\btrena\b|trena[_.-]|laser_meter/i.test(haystack)) return 'laser_meter';
  if (/\blixadeira\b|lixadeira[_.-]|orbital_sander/i.test(haystack)) return 'orbital_sander';
  if (/\bespatula\b|espatula[_.-]|espatula_acabamento/i.test(haystack)) return 'espatula_acabamento';
  if (/\bestilete\b|estilete[_.-]|utility_knife/i.test(haystack)) return 'estilete';
  if (/\boculos\b|oculos[_.-]|safety_glasses/i.test(haystack)) return 'oculos_protecao';
  if (/\bjoelheira\b|joelheira[_.-]|knee[_.-]?pads?/i.test(haystack)) return 'knee_pads';
  if (/\bsoprador\b|soprador[_.-]|heat[_.-]?gun/i.test(haystack)) return 'soprador_termico';
  if (/luvas?_suj|gloves?_dirty/i.test(haystack)) return 'luvas_sujas';
  if (/luvas?_limp|gloves?_clean/i.test(haystack)) return 'luvas_limpas';
  return null;
}

/**
 * Identifica se um modelo .glb pertence ao conjunto exclusivo de entrega pela porta
 * (`entregador`, `carrinho`/`carrinho_entregador`, `caixa_5kg`, `caixa_12KG`).
 */
export function resolveDeliveryGlbRole(
  entry: Pick<PersistedGlbModelEntry, 'id' | 'name' | 'fileName' | 'targetSceneId'>
): DeliveryGlbRole | null {
  if (entry.targetSceneId && DELIVERY_GLB_ROLES.has(entry.targetSceneId)) {
    return entry.targetSceneId as DeliveryGlbRole;
  }
  const normalized = `${entry.id} ${entry.name} ${entry.fileName}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  // Nunca interceptar objetos da oficina/cenário principal
  if (
    /ferramenta|toolbox|lixeira|trash|bancada|workbench|palet|pallet|balanca|radio|bluetooth|galao|balde|resina_galao/.test(
      normalized
    )
  ) {
    return null;
  }

  if (/carrinho[_.\s-]*entreg|delivery[_.\s-]*cart|hand[_.\s-]*truck|carrinho/.test(normalized)) {
    return 'delivery_cart';
  }
  if (/entregador|delivery[_.\s-]*man|motoboy/.test(normalized)) {
    return 'delivery_man';
  }
  if (/caixa[_.\s-]*12\s*kg|box[_.\s-]*12\s*kg|12\s*kg/.test(normalized)) {
    return 'delivery_box_12kg';
  }
  if (/caixa[_.\s-]*5\s*kg|box[_.\s-]*5\s*kg|5\s*kg/.test(normalized)) {
    return 'delivery_box_5kg';
  }
  return null;
}

/**
 * Identifica modelos .glb soltos de EPIs (`joelheira` / `sapato de pregos`) que NÃO devem ficar
 * renderizados gigantes no meio da sala, pois seus equivalentes procedurais já vivem na Gaveta 6
 * da Caixa de Ferramentas e nos sockets do Paulão.
 */
export function isSuppressedLooseEpiGlbEntry(
  entry: Pick<PersistedGlbModelEntry, 'id' | 'name' | 'fileName' | 'targetSceneId'>
): boolean {
  if (entry.targetSceneId && (DELIVERY_GLB_ROLES.has(entry.targetSceneId) || entry.targetSceneId !== '')) {
    if (entry.targetSceneId !== 'knee_pads' && entry.targetSceneId !== 'spiked_shoes') {
      return false;
    }
  }
  const normalized = `${entry.id} ${entry.name} ${entry.fileName}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (
    /ferramenta|toolbox|lixeira|trash|bancada|workbench|palet|pallet|balanca|radio|bluetooth|galao|balde|desengraxante|degreaser|primer|entregador|carrinho|trena|lixadeira|espatula|estilete|oculos|luva/.test(
      normalized
    )
  ) {
    return false;
  }

  return /joelheira|knee[_.\s-]*pad|sapato[_.\s-]*(?:de[_.\s-]*)?prego|\bsapato\b|sapato[_.-]|spiked[_.\s-]*shoe|shoe[_.\s-]*spike/.test(
    normalized
  );
}

const _visBoxTmpMeshBox = new THREE.Box3();

/**
 * Calcula THREE.Box3() estritamente sobre malhas visíveis (respeitando visibilidade dos ancestrais
 * e ignorando hitboxes/materiais invisíveis), evitando distorção de escala por helpers/ossos ocultos.
 */
export function computeVisibleMeshesBox3(
  root: THREE.Object3D,
  target: THREE.Box3 = new THREE.Box3()
): THREE.Box3 {
  target.makeEmpty();
  root.updateMatrixWorld(true);

  const visit = (obj: THREE.Object3D) => {
    if (!obj.visible) return;
    if (obj.name === 'orbital_sander_glb_disc_pivot' || obj.userData?.__isOrbitalSanderDiscPivot) {
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const n = (mesh.name || '').toLowerCase();
      if (!n.includes('hitbox')) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const hasVisibleMat =
          mats.length === 0 ||
          mats.some((m) => {
            if (!m) return true;
            const bm = m as THREE.MeshBasicMaterial;
            if (bm.visible === false) return false;
            if (bm.transparent === true && typeof bm.opacity === 'number' && bm.opacity <= 0.01) {
              return false;
            }
            return true;
          });
        if (hasVisibleMat) {
          const skinned = mesh as THREE.SkinnedMesh;
          if (skinned.isSkinnedMesh && typeof skinned.computeBoundingBox === 'function') {
            skinned.computeBoundingBox();
            if (skinned.boundingBox && !skinned.boundingBox.isEmpty()) {
              _visBoxTmpMeshBox.copy(skinned.boundingBox).applyMatrix4(mesh.matrixWorld);
              target.union(_visBoxTmpMeshBox);
            }
          } else {
            if (!mesh.geometry.boundingBox) {
              mesh.geometry.computeBoundingBox();
            }
            if (mesh.geometry.boundingBox && !mesh.geometry.boundingBox.isEmpty()) {
              _visBoxTmpMeshBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
              target.union(_visBoxTmpMeshBox);
            }
          }
        }
      }
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      visit(children[i]);
    }
  };

  visit(root);

  if (target.isEmpty()) {
    target.setFromObject(root);
  }
  return target;
}

/**
 * Normaliza um modelo .glb de entrega para metros reais conforme `DELIVERY_GLB_TARGET_SPECS`,
 * calculando Box3 exclusivamente sobre malhas visíveis, centralizando X/Z em 0 e apoiando base em y = 0.
 */
export function normalizeDeliveryGlbSubtree(
  modelRoot: THREE.Object3D,
  role: DeliveryGlbRole
): { box: THREE.Box3; size: THREE.Vector3; scaleFactor: number } {
  const spec = DELIVERY_GLB_TARGET_SPECS[role];
  const prevParent = modelRoot.parent;
  if (prevParent) {
    prevParent.remove(modelRoot);
  }

  modelRoot.position.set(0, 0, 0);
  modelRoot.rotation.set(0, 0, 0);
  modelRoot.scale.set(1, 1, 1);
  modelRoot.visible = true;
  modelRoot.updateMatrixWorld(true);

  const rawBox = computeVisibleMeshesBox3(modelRoot, new THREE.Box3());
  const rawSize = rawBox.getSize(new THREE.Vector3());

  let scaleFactor = 1;
  if (!rawBox.isEmpty()) {
    const sx = Math.max(rawSize.x, 1e-4);
    const sy = Math.max(rawSize.y, 1e-4);
    const sz = Math.max(rawSize.z, 1e-4);
    if (spec.mode === 'height') {
      scaleFactor = spec.targetHeightM / sy;
      // Garante que largura/profundidade nunca fiquem absurdamente grandes em modelos deitados/largos
      const maxFitX = spec.maxWidthM / sx;
      const maxFitZ = spec.maxDepthM / sz;
      const footprintLimit = Math.min(maxFitX, maxFitZ);
      if (Number.isFinite(footprintLimit) && footprintLimit > 0 && scaleFactor > footprintLimit * 1.35) {
        scaleFactor = footprintLimit * 1.25;
      }
    } else {
      // box_fit: escala uniforme preservando proporção dentro do envelope físico realista (ex.: 0.38 × 0.35 × 0.38 m)
      const fitX = spec.maxWidthM / sx;
      const fitY = spec.targetHeightM / sy;
      const fitZ = spec.maxDepthM / sz;
      scaleFactor = Math.min(fitX, fitY, fitZ);
    }
    if (!Number.isFinite(scaleFactor) || scaleFactor <= 1e-6) {
      scaleFactor = 1;
    }
  }

  modelRoot.scale.setScalar(scaleFactor);
  modelRoot.updateMatrixWorld(true);

  const scaledBox = computeVisibleMeshesBox3(modelRoot, new THREE.Box3());
  if (!scaledBox.isEmpty()) {
    const center = scaledBox.getCenter(new THREE.Vector3());
    modelRoot.position.set(-center.x, -scaledBox.min.y, -center.z);
    modelRoot.updateMatrixWorld(true);
  }

  const finalBox = computeVisibleMeshesBox3(modelRoot, new THREE.Box3());
  const finalSize = finalBox.getSize(new THREE.Vector3());

  if (prevParent) {
    prevParent.add(modelRoot);
  }

  return { box: finalBox, size: finalSize, scaleFactor };
}

/**
 * Mede o Box3 local do modelo GLB importado e normaliza sua maior dimensão exatamente para
 * `spec.targetSizeM` metros (compensando eventual escala do nó pai), centralizando X/Z em 0
 * e apoiando a base exatamente em min.y = 0 quando `spec.groundMinYToZero` está ativo.
 */
export function normalizeGlbObjectToTargetMeters(
  parsedRoot: THREE.Object3D,
  spec: GlbRealSizeTargetSpec,
  parentWorldScale = 1
): { scaleFactor: number; rawMaxDim: number; normalizedMaxDim: number; minY: number } {
  const prevParent = parsedRoot.parent;
  if (prevParent) {
    prevParent.remove(parsedRoot);
  }

  parsedRoot.position.set(0, 0, 0);
  parsedRoot.rotation.set(0, 0, 0);
  parsedRoot.scale.set(1, 1, 1);
  parsedRoot.updateMatrixWorld(true);

  const rawBox = computeVisibleMeshesBox3(parsedRoot, new THREE.Box3());
  if (rawBox.isEmpty()) {
    if (prevParent) prevParent.add(parsedRoot);
    return { scaleFactor: 1, rawMaxDim: 0, normalizedMaxDim: 0, minY: 0 };
  }

  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawMaxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
  if (!Number.isFinite(rawMaxDim) || rawMaxDim <= 1e-6) {
    if (prevParent) prevParent.add(parsedRoot);
    return { scaleFactor: 1, rawMaxDim: 0, normalizedMaxDim: 0, minY: 0 };
  }

  const safeParentScale = Math.abs(parentWorldScale) > 1e-4 ? Math.abs(parentWorldScale) : 1;
  const scaleFactor = spec.targetSizeM / (rawMaxDim * safeParentScale);
  parsedRoot.scale.setScalar(scaleFactor);
  parsedRoot.updateMatrixWorld(true);

  const scaledBox = computeVisibleMeshesBox3(parsedRoot, new THREE.Box3());
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  const offsetY = spec.groundMinYToZero ? -scaledBox.min.y : -scaledCenter.y;
  parsedRoot.position.set(-scaledCenter.x, offsetY, -scaledCenter.z);
  parsedRoot.updateMatrixWorld(true);

  const finalBox = computeVisibleMeshesBox3(parsedRoot, new THREE.Box3());
  const finalSize = finalBox.getSize(new THREE.Vector3());

  if (prevParent) {
    prevParent.add(parsedRoot);
  }

  return {
    scaleFactor,
    rawMaxDim,
    normalizedMaxDim: Math.max(finalSize.x, finalSize.y, finalSize.z),
    minY: finalBox.min.y,
  };
}

function applyRealSizeAutoNormalizationIfNeeded(
  parsed: THREE.Group,
  targetSceneId: string | null,
  targetGroup: THREE.Group | null
): void {
  const spec = targetSceneId ? GLB_REAL_SIZE_TARGET_SPECS[targetSceneId] : undefined;
  if (!spec) {
    if (parsed.userData.__autoNormalizedTargetId) {
      parsed.position.set(0, 0, 0);
      parsed.rotation.set(0, 0, 0);
      parsed.scale.set(1, 1, 1);
      delete parsed.userData.__autoNormalizedTargetId;
    }
    return;
  }

  let parentScale = 1;
  if (targetGroup) {
    targetGroup.updateMatrixWorld(true);
    const ws = new THREE.Vector3();
    targetGroup.getWorldScale(ws);
    const avgScale = (Math.abs(ws.x) + Math.abs(ws.y) + Math.abs(ws.z)) / 3;
    if (Number.isFinite(avgScale) && avgScale > 1e-4) {
      parentScale = avgScale;
    }
  }

  // STRIP PRIMEIRO, NORMALIZAR DEPOIS: remove o fio e acopla bateria 20V antes do Box3 de 0.35m reais
  if (targetSceneId === 'soprador_termico') {
    parsed.position.set(0, 0, 0);
    parsed.rotation.set(0, 0, 0);
    parsed.scale.set(1, 1, 1);
    parsed.updateMatrixWorld(true);
    stripHeatGunPowerCord(parsed);
  }
  normalizeGlbObjectToTargetMeters(parsed, spec, parentScale);
  parsed.userData.__autoNormalizedTargetId = targetSceneId;
}

function applyWrapperTransform(wrapper: THREE.Group, t: GlbTransform3D): void {
  wrapper.position.set(finiteOr(t.posX, 0), finiteOr(t.posY, 0), finiteOr(t.posZ, 0));
  wrapper.rotation.set(
    finiteOr(t.rotX, 0) * DEG_TO_RAD,
    finiteOr(t.rotY, 0) * DEG_TO_RAD,
    finiteOr(t.rotZ, 0) * DEG_TO_RAD
  );
  const s = THREE.MathUtils.clamp(finiteOr(t.scale, 1), 0.005, 10);
  wrapper.scale.setScalar(s);
}

function detachLiveInstance(entryId: string, opts?: { disposeParsed?: boolean }): void {
  const inst = liveInstances.get(entryId);
  if (!inst) return;

  // Restaura visibilidade original se estava substituindo um item da cena
  if (inst.replacedParentGroup) {
    inst.hiddenChildrenOriginalVis.forEach((origVis, child) => {
      child.visible = origVis;
    });
    inst.hiddenChildrenOriginalVis.clear();
    if (inst.targetSceneId === 'pallet_gallons') {
      restoreProceduralPalletInWoodenPalletGroup(inst.replacedParentGroup);
    }
  }

  inst.wrapperGroup.removeFromParent();
  if (opts?.disposeParsed) {
    disposeObjectSubtree(inst.wrapperGroup);
    parsedModelsCache.delete(entryId);
    parsedGltfScenesCache.delete(entryId);
    parsedAnimationsCache.delete(entryId);
  }
  liveInstances.delete(entryId);

  if (inst.mode === 'replace' && inst.targetSceneId && sceneHost?.onReplaceTargetVisualChanged) {
    sceneHost.onReplaceTargetVisualChanged(inst.targetSceneId);
  }
}

function recomputeBestDeliveryEntryForRole(role: DeliveryGlbRole): void {
  const candidates: Array<{
    entryId: string;
    parsed: THREE.Group;
    rawGltfScene: THREE.Group;
    animations: THREE.AnimationClip[];
    skinnedCount: number;
    entry: PersistedGlbModelEntry;
  }> = [];

  for (const candidate of persistedEntries) {
    if (resolveDeliveryGlbRole(candidate) !== role) continue;
    const parsed = parsedModelsCache.get(candidate.id);
    if (!parsed) continue;
    const rawGltfScene =
      parsedGltfScenesCache.get(candidate.id) ??
      ((parsed.children[0] as THREE.Group | undefined) || parsed);
    const animations = parsedAnimationsCache.get(candidate.id) ?? [];
    const skinnedCount = countSkinnedMeshesInSubtree(rawGltfScene);
    candidates.push({
      entryId: candidate.id,
      parsed,
      rawGltfScene,
      animations,
      skinnedCount,
      entry: candidate,
    });
  }

  // Para o entregador: caso exista ao menos um modelo com animações, descarta completamente
  // qualquer modelo estático antigo sem animações.
  const pool =
    role === 'delivery_man' && candidates.some((c) => c.animations.length > 0)
      ? candidates.filter((c) => c.animations.length > 0)
      : candidates;

  let bestScore = -Infinity;
  let bestRec: {
    entryId: string;
    parsed: THREE.Group;
    rawGltfScene: THREE.Group;
    animations: THREE.AnimationClip[];
    entry: PersistedGlbModelEntry;
  } | null = null;

  for (const item of pool) {
    let score = 0;
    if (role === 'delivery_man') {
      if (item.animations.length > 0) score += 10000 + item.animations.length * 100;
      if (item.skinnedCount > 0) score += 2000;
    }
    if (item.entry.mode === 'replace' && item.entry.targetSceneId === role) {
      score += 500;
    }
    const ts = item.entry.updatedAt || item.entry.createdAt || 0;
    score += ts / 1e13;

    if (score > bestScore) {
      bestScore = score;
      bestRec = {
        entryId: item.entryId,
        parsed: item.parsed,
        rawGltfScene: item.rawGltfScene,
        animations: item.animations,
        entry: item.entry,
      };
    }
  }

  if (bestRec) {
    deliveryGlbRegistry.set(role, bestRec);
  } else {
    deliveryGlbRegistry.delete(role);
  }
  sceneHost?.onReplaceTargetVisualChanged?.(role);
}

function unregisterDeliveryRoleForEntry(entryId: string): void {
  const affectedRoles: DeliveryGlbRole[] = [];
  for (const [role, rec] of deliveryGlbRegistry.entries()) {
    if (rec.entryId === entryId) {
      affectedRoles.push(role);
    }
  }
  for (const role of affectedRoles) {
    recomputeBestDeliveryEntryForRole(role);
  }
}

function syncEntryToLiveScene(entry: PersistedGlbModelEntry): void {
  const parsed = parsedModelsCache.get(entry.id);
  if (!sceneHost || !parsed) return;

  // INTERCEPTAÇÃO DE LOGÍSTICA DE ENTREGA PELA PORTA:
  // `entregador`, `carrinho`/`carrinho_entregador`, `caixa_5kg` e `caixa_12KG`
  // NUNCA ficam visíveis soltos no meio da sala — são normalizados em metros via Box3
  // e registrados sob demanda exclusivamente para o controlador de entrega na porta.
  const deliveryRole = resolveDeliveryGlbRole(entry);
  if (deliveryRole) {
    if (liveInstances.has(entry.id)) {
      detachLiveInstance(entry.id, { disposeParsed: false });
    }
    parsed.removeFromParent();
    parsed.visible = false;
    recomputeBestDeliveryEntryForRole(deliveryRole);
    return;
  }
  unregisterDeliveryRoleForEntry(entry.id);

  // Suprime qualquer joelheira ou sapato de pregos solto no meio da sala (Modo B/antigos),
  // mantendo exclusivamente os itens procedurais dentro da Gaveta 6 e nos sockets do Paulão.
  if (isSuppressedLooseEpiGlbEntry(entry)) {
    if (liveInstances.has(entry.id)) {
      detachLiveInstance(entry.id, { disposeParsed: false });
    }
    parsed.removeFromParent();
    parsed.visible = false;
    return;
  }

  const existing = liveInstances.get(entry.id);
  const expectedReplaceTarget =
    entry.mode === 'replace' && entry.targetSceneId
      ? sceneHost.getReplaceTargetGroup(entry.targetSceneId)
      : null;
  const parentChanged =
    entry.mode === 'replace' &&
    Boolean(existing) &&
    existing!.replacedParentGroup !== expectedReplaceTarget;
  const modeChanged =
    !existing ||
    existing.mode !== entry.mode ||
    existing.targetSceneId !== entry.targetSceneId ||
    parentChanged;

  if (!modeChanged && existing) {
    applyWrapperTransform(existing.wrapperGroup, entry.transform);
    if (
      entry.mode === 'replace' &&
      entry.targetSceneId === 'pallet_gallons' &&
      existing.replacedParentGroup
    ) {
      fitGlbPalletIntoWoodenPalletGroup(
        existing.replacedParentGroup,
        existing.wrapperGroup,
        parsed
      );
    }
    if (entry.mode === 'add' && entry.category === 'interactive') {
      registerUniversalCalibratableItem(entry.id, {
        label: `${entry.name} (.glb)`,
        category: 'generic',
      });
    }
    if (entry.mode === 'replace' && entry.targetSceneId) {
      sceneHost.onReplaceTargetVisualChanged?.(entry.targetSceneId);
    }
    return;
  }

  // Se havia instância anterior com outro modo/alvo, desanexa limpando o estado anterior
  if (existing) {
    detachLiveInstance(entry.id, { disposeParsed: false });
  }

  // Se Modo A substituindo targetSceneId, remove qualquer outra substituição concorrente no mesmo alvo
  if (entry.mode === 'replace' && entry.targetSceneId) {
    for (const [otherId, otherInst] of liveInstances.entries()) {
      if (otherId !== entry.id && otherInst.mode === 'replace' && otherInst.targetSceneId === entry.targetSceneId) {
        detachLiveInstance(otherId, { disposeParsed: false });
      }
    }
  }

  const wrapper = new THREE.Group();
  wrapper.name =
    entry.mode === 'replace' ? 'custom_glb_override_anchor' : `custom_glb_scene_obj_${entry.id}`;

  if (entry.mode === 'replace' && entry.targetSceneId) {
    const targetGroup = expectedReplaceTarget;
    if (targetGroup) {
      applyRealSizeAutoNormalizationIfNeeded(parsed, entry.targetSceneId, targetGroup);
      wrapper.add(parsed);
      if (entry.targetSceneId === 'orbital_sander') {
        try {
          wrapper.updateMatrixWorld(true);
          const discPivot = attachOrbitalSanderDiscPivot(wrapper);
          if (discPivot && wrapper?.userData) {
            wrapper.userData.sandingDiscPivot = discPivot;
          }
        } catch {
          // Protege a montagem da orbital_sander contra qualquer exceção no disco
        }
      }
      applyWrapperTransform(wrapper, entry.transform);
      const hiddenMap = new Map<THREE.Object3D, boolean>();
      for (const child of targetGroup.children) {
        if (shouldKeepOriginalChildVisibleDuringReplace(child)) continue;
        hiddenMap.set(child, child.visible);
        child.visible = false;
      }
      targetGroup.add(wrapper);
      if (entry.targetSceneId === 'pallet_gallons') {
        fitGlbPalletIntoWoodenPalletGroup(targetGroup, wrapper, parsed);
      }
      liveInstances.set(entry.id, {
        entryId: entry.id,
        mode: 'replace',
        targetSceneId: entry.targetSceneId,
        parsedRoot: parsed,
        wrapperGroup: wrapper,
        replacedParentGroup: targetGroup,
        hiddenChildrenOriginalVis: hiddenMap,
      });
      sceneHost.onReplaceTargetVisualChanged?.(entry.targetSceneId);
      return;
    }
  }

  applyRealSizeAutoNormalizationIfNeeded(parsed, null, null);
  wrapper.add(parsed);
  if (entry.targetSceneId === 'orbital_sander' || entry.id === 'orbital_sander') {
    try {
      wrapper.updateMatrixWorld(true);
      const discPivot = attachOrbitalSanderDiscPivot(wrapper);
      if (discPivot && wrapper?.userData) {
        wrapper.userData.sandingDiscPivot = discPivot;
      }
    } catch {
      // Protege a montagem da orbital_sander contra qualquer exceção no disco
    }
  }
  applyWrapperTransform(wrapper, entry.transform);

  // Modo B (Adicionar novo objeto no apartamento) — ou fallback se target não existir
  if (!addedObjectsRootGroup || addedObjectsRootGroup.parent !== sceneHost.scene) {
    addedObjectsRootGroup = new THREE.Group();
    addedObjectsRootGroup.name = 'f9_custom_glb_added_objects_root';
    sceneHost.scene.add(addedObjectsRootGroup);
  }
  addedObjectsRootGroup.add(wrapper);
  liveInstances.set(entry.id, {
    entryId: entry.id,
    mode: entry.mode,
    targetSceneId: entry.targetSceneId,
    parsedRoot: parsed,
    wrapperGroup: wrapper,
    replacedParentGroup: null,
    hiddenChildrenOriginalVis: new Map(),
  });

  if (entry.mode === 'add' && entry.category === 'interactive') {
    registerUniversalCalibratableItem(entry.id, {
      label: `${entry.name} (.glb)`,
      category: 'generic',
    });
  }
}

// =========================================================================
// Public API for Engine & DevCalibrationPanel
// =========================================================================

export function subscribeGlbModels(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getGlbManagerSnapshot(): GlbManagerUiSnapshot {
  return {
    entries: persistedEntries.map((e) => ({
      ...e,
      transform: { ...e.transform },
    })),
    selectedEntryId,
    loadingIds: Array.from(loadingIdsSet),
    hydrating: isHydrating,
    lastError: lastErrorMsg,
  };
}

export function setSelectedGlbEntryId(id: string | null): void {
  selectedEntryId = id;
  emitGlbChange();
}

export function registerGlbSceneHost(host: GlbSceneHost): void {
  sceneHost = host;
  if (!addedObjectsRootGroup) {
    addedObjectsRootGroup = new THREE.Group();
    addedObjectsRootGroup.name = 'f9_custom_glb_added_objects_root';
  }
  if (addedObjectsRootGroup.parent !== host.scene) {
    host.scene.add(addedObjectsRootGroup);
  }
  // Re-anexa quaisquer modelos já em cache caso o engine seja recriado
  for (const entry of persistedEntries) {
    if (parsedModelsCache.has(entry.id)) {
      syncEntryToLiveScene(entry);
    }
  }
  // #region Notificacao Imediata dos .GLB Padrao ja em Cache no Registro do Host
  if (bundledDefaultModelsCache.size > 0) {
    bundledDefaultModelsCache.forEach((_model, canonicalId) => {
      notifyBundledTargetChanged(canonicalId);
    });
    emitGlbChange();
  }
  void ensureDefaultBundledGlbsLoaded();
  // #endregion
}

export function unregisterGlbSceneHost(): void {
  for (const entryId of Array.from(liveInstances.keys())) {
    detachLiveInstance(entryId, { disposeParsed: false });
  }
  addedObjectsRootGroup?.removeFromParent();
  addedObjectsRootGroup = null;
  sceneHost = null;
}

export function reapplyGlbReplaceTargetIfPresent(targetSceneId: string): void {
  if (!sceneHost) return;
  for (const entry of persistedEntries) {
    if (entry.mode === 'replace' && entry.targetSceneId === targetSceneId) {
      if (parsedModelsCache.has(entry.id)) {
        syncEntryToLiveScene(entry);
      }
    }
  }
}

export async function hydratePersistedGlbModelsFromStorage(): Promise<void> {
  const rawPersisted = readPersistedEntriesFromLocalStorage();
  const corruptedEspatulas = rawPersisted.filter((e) => isCorruptedEspatulaEntry(e));
  if (corruptedEspatulas.length > 0) {
    const corruptedSet = new Set(corruptedEspatulas.map((e) => e.id));
    persistedEntries = rawPersisted.filter((e) => !corruptedSet.has(e.id));
    writePersistedEntriesToLocalStorage(persistedEntries);
    for (const bad of corruptedEspatulas) {
      await deleteGlbBinaryFromIdb(bad.id);
    }
  } else {
    persistedEntries = rawPersisted;
  }

  void ensureDefaultBundledGlbsLoaded();

  if (persistedEntries.length === 0) {
    selectedEntryId = null;
  }

  // Reaproveita qualquer palete GLB solto no meio do piso (Modo B) para substituir
  // diretamente o palete procedural sob os galões ('pallet_gallons') e elimina duplicatas soltas.
  const existingPalletReplace = persistedEntries.find(
    (e) => e.mode === 'replace' && e.targetSceneId === 'pallet_gallons'
  );
  const looseFloorPallets = persistedEntries.filter(
    (e) => e.mode === 'add' && isLikelyPalletGlbEntry(e)
  );
  if (looseFloorPallets.length > 0) {
    let migrated = false;
    let keeperId = existingPalletReplace?.id ?? null;
    if (!keeperId) {
      const primaryLoose = looseFloorPallets[looseFloorPallets.length - 1];
      keeperId = primaryLoose.id;
      persistedEntries = persistedEntries.map((e) =>
        e.id === primaryLoose.id
          ? {
              ...e,
              mode: 'replace' as const,
              targetSceneId: 'pallet_gallons',
              transform: sanitizeTransform(
                { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 },
                'replace'
              ),
              updatedAt: Date.now(),
            }
          : e
      );
      migrated = true;
    }
    const extraLooseIds = looseFloorPallets
      .filter((e) => e.id !== keeperId)
      .map((e) => e.id);
    if (extraLooseIds.length > 0) {
      const extraSet = new Set(extraLooseIds);
      persistedEntries = persistedEntries.filter((e) => !extraSet.has(e.id));
      for (const extraId of extraLooseIds) {
        detachLiveInstance(extraId, { disposeParsed: true });
        await deleteGlbBinaryFromIdb(extraId);
      }
      migrated = true;
    }
    if (migrated) {
      writePersistedEntriesToLocalStorage(persistedEntries);
    }
  }

  // Migração única de auto-normalização por Box3 para ferramentas/EPIs já importados anteriormente
  // (corrige trena.glb / lixadeira.glb / espatula.glb / estilete.glb que estavam gigantes ou no Modo B)
  let normalizedMigrated = false;
  const occupiedReplaceTargets = new Set(
    persistedEntries
      .filter((e) => e.mode === 'replace' && Boolean(e.targetSceneId))
      .map((e) => e.targetSceneId!)
  );
  persistedEntries = persistedEntries.map((entry) => {
    if (entry.mode === 'replace' && entry.targetSceneId && GLB_REAL_SIZE_TARGET_SPECS[entry.targetSceneId]) {
      if (!entry.autoNormalizedV1) {
        normalizedMigrated = true;
        return {
          ...entry,
          transform: sanitizeTransform(
            { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 },
            'replace'
          ),
          autoNormalizedV1: true,
          updatedAt: Date.now(),
        };
      }
      return entry;
    }
    if (entry.mode === 'add' && !entry.autoNormalizedV1) {
      const inferredTarget = inferAutoMigrateToolTargetId(entry);
      if (inferredTarget && !occupiedReplaceTargets.has(inferredTarget)) {
        occupiedReplaceTargets.add(inferredTarget);
        normalizedMigrated = true;
        return {
          ...entry,
          mode: 'replace' as const,
          targetSceneId: inferredTarget,
          transform: sanitizeTransform(
            { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 },
            'replace'
          ),
          autoNormalizedV1: true,
          updatedAt: Date.now(),
        };
      }
    }
    return entry;
  });
  if (normalizedMigrated) {
    writePersistedEntriesToLocalStorage(persistedEntries);
  }

  if (!selectedEntryId || !persistedEntries.some((e) => e.id === selectedEntryId)) {
    selectedEntryId = persistedEntries[0]?.id ?? null;
  }
  isHydrating = true;
  lastErrorMsg = null;
  emitGlbChange();

  for (const entry of persistedEntries) {
    if (entry.mode === 'add' && entry.category === 'interactive' && !isSuppressedLooseEpiGlbEntry(entry)) {
      registerUniversalCalibratableItem(entry.id, {
        label: `${entry.name} (.glb)`,
        category: 'generic',
      });
    }
    try {
      let parsed = parsedModelsCache.get(entry.id);
      if (!parsed) {
        const buffer = await loadGlbBinaryFromIdb(entry.id);
        if (!buffer) continue;
        const parsedPayload = await parseGlbArrayBuffer(buffer, entry.id);
        parsed = parsedPayload.root;
        parsedModelsCache.set(entry.id, parsedPayload.root);
        parsedGltfScenesCache.set(entry.id, parsedPayload.gltfScene);
        parsedAnimationsCache.set(entry.id, parsedPayload.animations);
      }
      syncEntryToLiveScene(entry);
    } catch (err) {
      lastErrorMsg =
        err instanceof Error ? `Erro ao restaurar ${entry.fileName}: ${err.message}` : 'Erro ao restaurar .glb';
    }
  }

  // Fallback estático em public/models/ para alvos sem override salvo no IndexedDB
  await Promise.allSettled(
    STATIC_SCENE_TARGET_FALLBACKS.map(async (spec) => {
      try {
        if (hasPersistedOverrideForTarget(spec.targetSceneId)) return;
        const buffer = await fetchStaticGlbArrayBuffer(spec.fileName);
        if (!buffer) return;
        if (hasPersistedOverrideForTarget(spec.targetSceneId)) return;

        const fallbackId = `static_fallback_${spec.targetSceneId}`;
        const parsedPayload = await parseGlbArrayBuffer(buffer, fallbackId);
        parsedModelsCache.set(fallbackId, parsedPayload.root);
        parsedGltfScenesCache.set(fallbackId, parsedPayload.gltfScene);
        parsedAnimationsCache.set(fallbackId, parsedPayload.animations);

        const fallbackEntry: PersistedGlbModelEntry = {
          id: fallbackId,
          name: spec.label,
          fileName: spec.fileName,
          fileSize: buffer.byteLength,
          mode: 'replace',
          targetSceneId: spec.targetSceneId,
          category: 'interactive',
          transform: sanitizeTransform(
            { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 },
            'replace'
          ),
          autoNormalizedV1: Boolean(GLB_REAL_SIZE_TARGET_SPECS[spec.targetSceneId]),
          createdAt: 0,
          updatedAt: 0,
        };
        persistedEntries = [...persistedEntries, fallbackEntry];
        syncEntryToLiveScene(fallbackEntry);
      } catch {
        // Falha silenciosa: mantém o modelo procedural caso o fallback não possa ser aplicado
      }
    })
  );

  isHydrating = false;
  emitGlbChange();
}

export interface ImportGlbOptions {
  mode: GlbUsageMode;
  targetSceneId: string | null;
  customName?: string;
  category?: GlbAddCategory;
}

export async function importGlbFileFromDisk(
  file: File,
  options: ImportGlbOptions
): Promise<PersistedGlbModelEntry> {
  lastErrorMsg = null;
  const rawName = options.customName?.trim() || file.name.replace(/\.(glb|gltf)$/i, '');
  const baseSlug = slugifyGlbItemId(rawName, 'glb_obj');

  // Garante ID único para Modo B; no Modo A gera id único se já existir outro
  let candidateId =
    options.mode === 'add'
      ? baseSlug
      : `replace_${options.targetSceneId || baseSlug}_${Date.now().toString(36)}`;
  if (options.mode === 'add') {
    let suffix = 2;
    while (persistedEntries.some((e) => e.id === candidateId)) {
      candidateId = `${baseSlug}_${suffix}`;
      suffix++;
    }
  }

  loadingIdsSet.add(candidateId);
  emitGlbChange();

  try {
    const buffer = await file.arrayBuffer();
    const parsedPayload = await parseGlbArrayBuffer(buffer, candidateId);
    const parsedRoot = parsedPayload.root;

    // Se Modo A substituindo o mesmo alvo já ocupado, remove entrada antiga daquele alvo para evitar conflito
    if (options.mode === 'replace' && options.targetSceneId) {
      const prevOnTarget = persistedEntries.filter(
        (e) => e.mode === 'replace' && e.targetSceneId === options.targetSceneId
      );
      for (const old of prevOnTarget) {
        detachLiveInstance(old.id, { disposeParsed: true });
        await deleteGlbBinaryFromIdb(old.id);
      }
      persistedEntries = persistedEntries.filter(
        (e) => !(e.mode === 'replace' && e.targetSceneId === options.targetSceneId)
      );
    }

    await saveGlbBinaryToIdb(
      candidateId,
      buffer,
      file.name,
      file.type || 'model/gltf-binary'
    );

    const addOffsetIdx = persistedEntries.filter((e) => e.mode === 'add').length;
    const now = Date.now();
    const entry: PersistedGlbModelEntry = {
      id: candidateId,
      name: rawName || file.name,
      fileName: file.name,
      fileSize: file.size,
      mode: options.mode,
      targetSceneId: options.mode === 'replace' ? options.targetSceneId : null,
      category: options.mode === 'add' && options.category === 'interactive' ? 'interactive' : 'decorative',
      transform:
        options.mode === 'add'
          ? sanitizeTransform(
              {
                posX: (addOffsetIdx % 4) * 0.55 - 0.55,
                posY: 0,
                posZ: 1.5 + Math.floor(addOffsetIdx / 4) * 0.6,
                rotX: 0,
                rotY: 0,
                rotZ: 0,
                scale: 1,
              },
              'add'
            )
          : sanitizeTransform({ posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 }, 'replace'),
      autoNormalizedV1: Boolean(
        options.mode === 'replace' && options.targetSceneId && GLB_REAL_SIZE_TARGET_SPECS[options.targetSceneId]
      ),
      createdAt: now,
      updatedAt: now,
    };

    parsedModelsCache.set(entry.id, parsedRoot);
    parsedGltfScenesCache.set(entry.id, parsedPayload.gltfScene);
    parsedAnimationsCache.set(entry.id, parsedPayload.animations);
    persistedEntries = [...persistedEntries, entry];
    selectedEntryId = entry.id;
    writePersistedEntriesToLocalStorage(persistedEntries);
    syncEntryToLiveScene(entry);

    // Em Modo B (e Modo A), já apoia a base automaticamente em Y=0 na inserção inicial
    // (exceto modelos de entrega pela porta, que ficam ocultos e normalizados no registro da porta)
    if (options.mode === 'add' && !resolveDeliveryGlbRole(entry) && !isSuppressedLooseEpiGlbEntry(entry)) {
      snapGlbModelToFloor(entry.id);
    }

    loadingIdsSet.delete(candidateId);
    emitGlbChange();
    return entry;
  } catch (err) {
    loadingIdsSet.delete(candidateId);
    lastErrorMsg = err instanceof Error ? err.message : 'Erro ao importar arquivo .glb';
    emitGlbChange();
    throw err;
  }
}

export function updateGlbEntryTransform(
  id: string,
  patch: Partial<GlbTransform3D>
): void {
  const idx = persistedEntries.findIndex((e) => e.id === id);
  if (idx < 0) return;
  const curr = persistedEntries[idx];
  const next: PersistedGlbModelEntry = {
    ...curr,
    transform: sanitizeTransform({ ...curr.transform, ...patch }, curr.mode),
    updatedAt: Date.now(),
  };
  persistedEntries = [
    ...persistedEntries.slice(0, idx),
    next,
    ...persistedEntries.slice(idx + 1),
  ];
  writePersistedEntriesToLocalStorage(persistedEntries);
  syncEntryToLiveScene(next);
  emitGlbChange();
}

export function updateGlbEntryMeta(
  id: string,
  patch: Partial<Pick<PersistedGlbModelEntry, 'name' | 'mode' | 'targetSceneId' | 'category'>>
): void {
  const idx = persistedEntries.findIndex((e) => e.id === id);
  if (idx < 0) return;
  const curr = persistedEntries[idx];
  const nextMode = patch.mode ?? curr.mode;
  const nextTargetSceneId =
    nextMode === 'replace'
      ? patch.targetSceneId !== undefined
        ? patch.targetSceneId
        : curr.targetSceneId ?? REPLACEABLE_SCENE_TARGETS[0].id
      : null;
  const targetSwitchedToAutoNormalized =
    nextMode === 'replace' &&
    Boolean(nextTargetSceneId && GLB_REAL_SIZE_TARGET_SPECS[nextTargetSceneId]) &&
    (curr.mode !== 'replace' || curr.targetSceneId !== nextTargetSceneId);
  const next: PersistedGlbModelEntry = {
    ...curr,
    name: patch.name !== undefined ? patch.name : curr.name,
    mode: nextMode,
    targetSceneId: nextTargetSceneId,
    category: patch.category ?? curr.category,
    transform: targetSwitchedToAutoNormalized
      ? sanitizeTransform({ posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1 }, 'replace')
      : curr.transform,
    autoNormalizedV1: targetSwitchedToAutoNormalized ? true : curr.autoNormalizedV1,
    updatedAt: Date.now(),
  };
  persistedEntries = [
    ...persistedEntries.slice(0, idx),
    next,
    ...persistedEntries.slice(idx + 1),
  ];
  writePersistedEntriesToLocalStorage(persistedEntries);
  syncEntryToLiveScene(next);
  emitGlbChange();
}

const _floorSnapBox = new THREE.Box3();
const _floorSnapParentPos = new THREE.Vector3();
const _floorSnapParentScale = new THREE.Vector3();

/**
 * Calcula a Box3 mundial do .glb e ajusta posY para que a base inferior encoste
 * exatamente em Y = 0 (ou na superfície do suporte pai no Modo A) sem flutuar nem afundar.
 */
export function snapGlbModelToFloor(id: string): number | null {
  const entry = persistedEntries.find((e) => e.id === id);
  const inst = liveInstances.get(id);
  if (!entry || !inst) return null;

  inst.wrapperGroup.updateMatrixWorld(true);
  computeVisibleMeshesBox3(inst.wrapperGroup, _floorSnapBox);
  if (_floorSnapBox.isEmpty() || !Number.isFinite(_floorSnapBox.min.y)) {
    return null;
  }

  let targetBaseWorldY = 0;
  let parentScaleY = 1;
  if (inst.replacedParentGroup) {
    inst.replacedParentGroup.updateMatrixWorld(true);
    inst.replacedParentGroup.getWorldPosition(_floorSnapParentPos);
    inst.replacedParentGroup.getWorldScale(_floorSnapParentScale);
    parentScaleY = Math.abs(_floorSnapParentScale.y) > 1e-4 ? _floorSnapParentScale.y : 1;
    // Se o item pai está no chão (y <= 0.05), força Y = 0 absoluto; se está sobre bancada/palete, apoia na origem do suporte
    targetBaseWorldY = _floorSnapParentPos.y <= 0.05 ? 0 : _floorSnapParentPos.y;
  }

  const deltaWorldY = targetBaseWorldY - _floorSnapBox.min.y;
  const nextPosY = entry.transform.posY + deltaWorldY / parentScaleY;
  updateGlbEntryTransform(id, { posY: nextPosY });
  return nextPosY;
}

export async function removeGlbEntry(id: string): Promise<void> {
  const target = persistedEntries.find((e) => e.id === id);
  if (!target) return;

  detachLiveInstance(id, { disposeParsed: true });
  parsedModelsCache.delete(id);
  parsedGltfScenesCache.delete(id);
  parsedAnimationsCache.delete(id);
  await deleteGlbBinaryFromIdb(id);

  persistedEntries = persistedEntries.filter((e) => e.id !== id);
  unregisterDeliveryRoleForEntry(id);
  if (selectedEntryId === id) {
    selectedEntryId = persistedEntries[0]?.id ?? null;
  }
  writePersistedEntriesToLocalStorage(persistedEntries);
  emitGlbChange();
}

export function hasNormalizedDeliveryGlb(role: DeliveryGlbRole): boolean {
  return deliveryGlbRegistry.has(role);
}

/**
 * Clona e normaliza em metros reais (Box3 apenas em malhas visíveis, base em y = 0, centro XZ em 0)
 * um modelo .glb de entrega (`entregador`, `carrinho`, `caixa_5kg` ou `caixa_12KG`).
 * Utiliza `SkeletonUtils.clone` diretamente sobre `gltf.scene` preservando a raiz exata para o AnimationMixer.
 */
export function cloneNormalizedDeliveryGlb(role: DeliveryGlbRole): {
  group: THREE.Group;
  animRoot: THREE.Group;
  modelRoot: THREE.Object3D;
  assetId: string;
  assetName: string;
  fileName: string;
  skinnedMeshCount: number;
  box: THREE.Box3;
  size: THREE.Vector3;
  animations: THREE.AnimationClip[];
  hasSkinnedMesh: boolean;
} | null {
  const rec = deliveryGlbRegistry.get(role);
  if (!rec) return null;

  const sourceScene = rec.rawGltfScene;
  const skinnedCount = countSkinnedMeshesInSubtree(sourceScene);
  const animRoot = (
    skinnedCount > 0 || rec.animations.length > 0
      ? SkeletonUtils.clone(sourceScene)
      : sourceScene.clone(true)
  ) as THREE.Group;

  animRoot.visible = true;
  animRoot.position.set(0, 0, 0);
  animRoot.rotation.set(0, 0, 0);
  animRoot.scale.set(1, 1, 1);

  let clonedSkinnedCount = 0;
  animRoot.updateMatrixWorld(true);
  animRoot.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
      const sm = m as THREE.SkinnedMesh;
      if (sm.isSkinnedMesh) {
        clonedSkinnedCount += 1;
        sm.frustumCulled = false;
        if (sm.skeleton) {
          sm.skeleton.update();
        }
      }
    }
  });

  // Normalização em metros fica no wrapper externo, preservando `animRoot` limpo para o AnimationMixer
  const fitWrapper = new THREE.Group();
  fitWrapper.name = `delivery_norm_fit_${role}`;
  fitWrapper.add(animRoot);
  normalizeDeliveryGlbSubtree(fitWrapper, role);

  const root = new THREE.Group();
  root.name = `normalized_delivery_glb_${role}`;
  root.add(fitWrapper);

  // Orientação padrão Mixamo (+Z) respeitando eventual ajuste manual de rotação Y feito no F9
  const rotYDeg = finiteOr(rec.entry.transform.rotY, 0);
  if (Math.abs(rotYDeg) > 0.1) {
    fitWrapper.rotation.y = rotYDeg * DEG_TO_RAD;
    fitWrapper.updateMatrixWorld(true);
    const rotatedBox = computeVisibleMeshesBox3(fitWrapper, new THREE.Box3());
    if (!rotatedBox.isEmpty()) {
      const center = rotatedBox.getCenter(new THREE.Vector3());
      fitWrapper.position.x -= center.x;
      fitWrapper.position.y -= rotatedBox.min.y;
      fitWrapper.position.z -= center.z;
    }
  }

  root.updateMatrixWorld(true);
  const finalBox = computeVisibleMeshesBox3(root, new THREE.Box3());
  const finalSize = finalBox.getSize(new THREE.Vector3());
  return {
    group: root,
    animRoot,
    modelRoot: animRoot,
    assetId: rec.entryId,
    assetName: rec.entry.name,
    fileName: rec.entry.fileName,
    skinnedMeshCount: clonedSkinnedCount,
    box: finalBox,
    size: finalSize,
    animations: rec.animations,
    hasSkinnedMesh: clonedSkinnedCount > 0,
  };
}

/**
 * Clona o modelo .glb ativo (se o item foi substituído no Modo A ou adicionado como Interativo no Modo B)
 * para acoplamento direto nos sockets de mão do Paulão / Calibrador Universal.
 */
const HAND_SOCKET_EXTRA_REAL_SIZE_SPECS: Record<string, GlbRealSizeTargetSpec> = {
  soprador_termico: { targetSizeM: 0.35, groundMinYToZero: false, labelHint: '~0.35 m (35 cm)' },
  knee_pads: { targetSizeM: 0.16, groundMinYToZero: false, labelHint: '~0.16 m (16 cm)' },
  joelheira: { targetSizeM: 0.16, groundMinYToZero: false, labelHint: '~0.16 m (16 cm)' },
  sapato_prego: { targetSizeM: 0.305, groundMinYToZero: false, labelHint: '~0.305 m (30.5 cm)' },
  spiked_shoes: { targetSizeM: 0.305, groundMinYToZero: false, labelHint: '~0.305 m (30.5 cm)' },
};

const HAND_SOCKET_ALIAS_MAP: Record<string, string[]> = {
  oculos_protecao: ['oculos_protecao', 'oculos', 'safety_glasses'],
  knee_pads: ['knee_pads', 'joelheira', 'joelheiras'],
  joelheira: ['knee_pads', 'joelheira', 'joelheiras'],
  sapato_prego: ['sapato_prego', 'sapato_pregos', 'spiked_shoes'],
  spiked_shoes: ['sapato_prego', 'sapato_pregos', 'spiked_shoes'],
  espatula_acabamento: ['espatula_acabamento', 'espatula', 'manual_spatula', 'spatu10', 'spatu20'],
  soprador_termico: ['soprador_termico', 'soprador', 'heat_gun'],
  spirit_level: ['spirit_level', 'regua_nivel'],
  orbital_sander: ['orbital_sander', 'lixadeira'],
  lixadeira: ['orbital_sander', 'lixadeira'],
};

function markSharedGlbCloneSubtree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    obj.userData.__isSharedGlbCacheClone = true;
  });
}

// #region Scratch Objects Zero-GC & Prioridade Absoluta do Cache Bundled em cloneCustomGlbForHandSocket
const _handSocketScratchBox = new THREE.Box3();
const _handSocketScratchCenter = new THREE.Vector3();
const _handSocketScratchSize = new THREE.Vector3();

export function cloneCustomGlbForHandSocket(
  itemId: string,
  options?: { viewMode?: '1p' | '3p' | 'world' }
): THREE.Group | null {
  const normalized = String(itemId || '').trim();
  if (!normalized) return null;
  const normalizedLower = normalized.toLowerCase();

  const candidateIds =
    HAND_SOCKET_ALIAS_MAP[normalized] ?? HAND_SOCKET_ALIAS_MAP[normalizedLower] ?? [normalized];

  const matchingEntry =
    persistedEntries.find(
      (e) =>
        e.mode === 'replace' &&
        Boolean(e.targetSceneId && candidateIds.includes(e.targetSceneId)) &&
        !isCorruptedEspatulaEntry(e)
    ) ??
    persistedEntries.find(
      (e) =>
        e.mode === 'add' &&
        e.category === 'interactive' &&
        candidateIds.includes(e.id) &&
        !isCorruptedEspatulaEntry(e)
    );

  const canonicalBundledId = BUNDLED_ALIAS_TO_CANONICAL_ID[normalizedLower] ?? null;
  const cachedUserParsed = matchingEntry ? parsedModelsCache.get(matchingEntry.id) : undefined;
  const cachedBundledParsed = canonicalBundledId
    ? bundledDefaultModelsCache.get(canonicalBundledId)
    : undefined;

  // Os 6 .glb oficiais em public/models/ sempre têm prioridade absoluta quando presentes no cache bundled,
  // evitando que entradas antigas ou fallback procedural bloqueiem espatula, joelheira, oculos_protecao, sapato_prego, soprador_termico e regua_nivel.
  const sourceModel = cachedBundledParsed ?? cachedUserParsed;
  if (!sourceModel) {
    if (canonicalBundledId) {
      recordPendingBundledRequest(canonicalBundledId, normalized);
      if (normalizedLower !== normalized) {
        recordPendingBundledRequest(canonicalBundledId, normalizedLower);
      }
      if (canonicalBundledId === 'sapato_prego') {
        const loadErr = bundledLoadErrors.get('sapato_prego');
        if (loadErr && !bundledLoggedCloneFailureErrors.has('sapato_prego')) {
          bundledLoggedCloneFailureErrors.add('sapato_prego');
          console.warn('[EPI-GLB] Aviso sapato_prego:', `cache indisponível (${loadErr})`);
        }
      }
      void ensureDefaultBundledGlbsLoaded();
    }
    return null;
  }

  const usingBundledDefault = Boolean(cachedBundledParsed);
  const bundledDef =
    usingBundledDefault && canonicalBundledId
      ? BUNDLED_ASSET_BY_CANONICAL_ID.get(canonicalBundledId)
      : undefined;

  const isOrbitalSanderHandSocket =
    normalizedLower === 'orbital_sander' ||
    normalizedLower === 'lixadeira' ||
    normalizedLower === 'lixadeira_orbital' ||
    matchingEntry?.targetSceneId === 'orbital_sander' ||
    matchingEntry?.id === 'orbital_sander';

  let clonedModel: THREE.Group;
  try {
    clonedModel = sourceModel.clone(true) as THREE.Group;
  } catch (err) {
    if (canonicalBundledId === 'sapato_prego') {
      console.warn('[EPI-GLB] Aviso sapato_prego:', err);
    }
    return null;
  }

  clonedModel.visible = true;
  clonedModel.position.set(0, 0, 0);
  clonedModel.rotation.set(0, 0, 0);
  clonedModel.scale.set(1, 1, 1);
  if (isOrbitalSanderHandSocket && clonedModel.userData?.sandingDiscPivot) {
    delete clonedModel.userData.sandingDiscPivot;
  }

  const isSapatoPrego = canonicalBundledId === 'sapato_prego';
  let visibleMeshCount = 0;
  clonedModel.traverse((obj) => {
    obj.visible = true;
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      visibleMeshCount += 1;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        mat.visible = true;
        if (isSapatoPrego) {
          mat.side = THREE.DoubleSide;
          mat.depthTest = true;
          if (!mat.transparent) {
            mat.depthWrite = true;
          }
        }
        const stdMat = mat as THREE.MeshStandardMaterial;
        if (stdMat.isMeshStandardMaterial || (mat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
          const minEnvIntensity = isSapatoPrego ? 1.15 : 1.0;
          if (!Number.isFinite(stdMat.envMapIntensity) || stdMat.envMapIntensity < minEnvIntensity) {
            stdMat.envMapIntensity = minEnvIntensity;
          }
          stdMat.needsUpdate = true;
        }
      }
    }
  });

  if (visibleMeshCount === 0) {
    if (isSapatoPrego) {
      console.warn('[EPI-GLB] Aviso sapato_prego:', 'clone retornou 0 malhas visíveis');
    }
    return null;
  }

  const targetSpec =
    HAND_SOCKET_EXTRA_REAL_SIZE_SPECS[normalized] ??
    HAND_SOCKET_EXTRA_REAL_SIZE_SPECS[normalizedLower] ??
    GLB_REAL_SIZE_TARGET_SPECS[normalized] ??
    GLB_REAL_SIZE_TARGET_SPECS[normalizedLower] ??
    (canonicalBundledId
      ? HAND_SOCKET_EXTRA_REAL_SIZE_SPECS[canonicalBundledId] ??
        GLB_REAL_SIZE_TARGET_SPECS[canonicalBundledId]
      : undefined) ??
    (matchingEntry?.mode === 'replace' && matchingEntry.targetSceneId
      ? HAND_SOCKET_EXTRA_REAL_SIZE_SPECS[matchingEntry.targetSceneId] ??
        GLB_REAL_SIZE_TARGET_SPECS[matchingEntry.targetSceneId]
      : undefined);

  // Centraliza o pivô do clone via Box3 dentro de um Group intermediário antes de escalar para metros reais (Zero-GC)
  const centeredWrap = new THREE.Group();
  centeredWrap.name = `centered_glb_wrap_${canonicalBundledId ?? normalized}`;
  centeredWrap.add(clonedModel);
  centeredWrap.updateMatrixWorld(true);

  const isHeatGunHandSocket =
    canonicalBundledId === 'soprador_termico' ||
    normalizedLower === 'soprador_termico' ||
    normalizedLower === 'soprador' ||
    normalizedLower === 'heat_gun' ||
    matchingEntry?.targetSceneId === 'soprador_termico';

  // STRIP PRIMEIRO, NORMALIZAR DEPOIS para o soprador_termico:
  // mede preStripMaxDim antes de remover os 7.233 triangulos do fio, aplica strip + bateria 20V
  // e so entao calcula o Box3 limpo exclusivo de pistola + bateria para 0.35m reais.
  let preStripMaxDim = 0;
  let postStripMaxDim = 0;
  let cordShrinkRatio = 1;
  if (isHeatGunHandSocket) {
    const cachedPreDim = Number(clonedModel.userData?.__heatGunPreStripMaxDim);
    if (Number.isFinite(cachedPreDim) && cachedPreDim > 1e-6) {
      preStripMaxDim = cachedPreDim;
    } else {
      _handSocketScratchBox.setFromObject(clonedModel);
      if (!_handSocketScratchBox.isEmpty()) {
        _handSocketScratchBox.getSize(_handSocketScratchSize);
        preStripMaxDim = Math.max(
          _handSocketScratchSize.x,
          _handSocketScratchSize.y,
          _handSocketScratchSize.z
        );
      }
    }
    stripHeatGunPowerCord(clonedModel);
    centeredWrap.updateMatrixWorld(true);
  }

  if (isOrbitalSanderHandSocket) {
    computeVisibleMeshesBox3(clonedModel, _handSocketScratchBox);
    if (_handSocketScratchBox.isEmpty()) {
      _handSocketScratchBox.setFromObject(clonedModel);
    }
  } else {
    _handSocketScratchBox.setFromObject(clonedModel);
  }
  if (_handSocketScratchBox.isEmpty()) {
    if (isSapatoPrego) {
      console.warn('[EPI-GLB] Aviso sapato_prego:', 'THREE.Box3 do clone está vazia');
    }
    return null;
  }

  const rawGripAnchor = isHeatGunHandSocket
    ? (clonedModel.userData?.__heatGunGripAnchorLocal as [number, number, number] | undefined)
    : undefined;
  const hasHeatGunGripAnchor =
    Array.isArray(rawGripAnchor) &&
    rawGripAnchor.length === 3 &&
    Number.isFinite(rawGripAnchor[0]) &&
    Number.isFinite(rawGripAnchor[1]) &&
    Number.isFinite(rawGripAnchor[2]);

  if (hasHeatGunGripAnchor) {
    // Re-ancora (0, 0, 0) diretamente no eixo vertical da empunhadura (meio do cabo, abaixo do tubo termico)
    clonedModel.position.set(-rawGripAnchor[0], -rawGripAnchor[1], -rawGripAnchor[2]);
  } else {
    _handSocketScratchBox.getCenter(_handSocketScratchCenter);
    clonedModel.position.set(
      -_handSocketScratchCenter.x,
      -_handSocketScratchCenter.y,
      -_handSocketScratchCenter.z
    );
  }
  clonedModel.updateMatrixWorld(true);

  if (targetSpec && Number.isFinite(targetSpec.targetSizeM) && targetSpec.targetSizeM > 0) {
    _handSocketScratchBox.getSize(_handSocketScratchSize);
    const rawMaxDim = Math.max(
      _handSocketScratchSize.x,
      _handSocketScratchSize.y,
      _handSocketScratchSize.z
    );
    if (Number.isFinite(rawMaxDim) && rawMaxDim > 1e-6) {
      postStripMaxDim = rawMaxDim;
      const scaleFactor = targetSpec.targetSizeM / rawMaxDim;
      centeredWrap.scale.setScalar(scaleFactor);
      if (isHeatGunHandSocket && preStripMaxDim > 1e-6) {
        cordShrinkRatio = THREE.MathUtils.clamp(postStripMaxDim / preStripMaxDim, 0.25, 1);
      }
    }
  }

  const pivot = new THREE.Group();
  pivot.name = usingBundledDefault
    ? `bundled_glb_hand_socket_${canonicalBundledId}`
    : `custom_glb_hand_socket_${matchingEntry!.id}`;
  const transformWrap = new THREE.Group();
  transformWrap.add(centeredWrap);

  let baseTransformScale = 1;
  if (usingBundledDefault) {
    transformWrap.scale.setScalar(1);
    transformWrap.rotation.set(0, bundledDef?.defaultRotateYRad ?? 0, 0);
    if (hasHeatGunGripAnchor) {
      // Pivô ja ancorado no eixo do punho pos-strip (elimina o offset legado [0, 0.032, 0.018] do Box3 com fio)
      transformWrap.position.set(0, 0, 0);
    } else {
      const offX = bundledDef?.defaultPivotOffset?.[0] ?? 0;
      const offY = bundledDef?.defaultPivotOffset?.[1] ?? 0;
      const offZ = bundledDef?.defaultPivotOffset?.[2] ?? 0;
      transformWrap.position.set(offX, offY, offZ);
    }
  } else {
    const rawScale = finiteOr(matchingEntry!.transform.scale, 1);
    baseTransformScale = targetSpec
      ? THREE.MathUtils.clamp(rawScale, 0.75, 1.25)
      : THREE.MathUtils.clamp(rawScale, 0.005, 10);
    transformWrap.scale.setScalar(baseTransformScale);
    transformWrap.rotation.set(
      finiteOr(matchingEntry!.transform.rotX, 0) * DEG_TO_RAD,
      finiteOr(matchingEntry!.transform.rotY, 0) * DEG_TO_RAD,
      finiteOr(matchingEntry!.transform.rotZ, 0) * DEG_TO_RAD
    );
  }

  // Protecao Zero-GC da escala 0.56x em 1a pessoa:
  // mantem 0.35m reais em 3P/chao e compensa via cordShrinkRatio quando acoplado ao rig/camera 1P.
  if (isHeatGunHandSocket) {
    pivot.userData.__heatGunPreStripMaxDim = preStripMaxDim;
    pivot.userData.__heatGunPostStripMaxDim = postStripMaxDim;
    pivot.userData.__heatGunCordShrinkRatio = cordShrinkRatio;
    if (hasHeatGunGripAnchor) {
      pivot.userData.__heatGunGripAnchorLocal = [
        rawGripAnchor[0],
        rawGripAnchor[1],
        rawGripAnchor[2],
      ];
    }

    if (cordShrinkRatio < 0.999) {
      let fpScaleCompensated = false;
      let fpCheckedOnFirstRender = false;
      const syncFirstPersonScaleIfNeeded = (): boolean => {
        if (fpScaleCompensated) return false;
        let isFirstPersonRig = options?.viewMode === '1p';
        if (!isFirstPersonRig) {
          let ancestor: THREE.Object3D | null = pivot.parent;
          while (ancestor) {
            if (
              (ancestor as THREE.Camera).isCamera ||
              ancestor.userData?.isFirstPerson === true ||
              ancestor.userData?.is1P === true ||
              ancestor.userData?.viewMode === '1p' ||
              HEAT_GUN_FP_ANCESTOR_RE.test(ancestor.name || '')
            ) {
              isFirstPersonRig = true;
              break;
            }
            ancestor = ancestor.parent;
          }
        }
        if (isFirstPersonRig) {
          fpScaleCompensated = true;
          transformWrap.scale.setScalar(baseTransformScale * cordShrinkRatio);
          transformWrap.updateMatrixWorld(true);
          return true;
        }
        return false;
      };

      if (options?.viewMode === '1p') {
        syncFirstPersonScaleIfNeeded();
      } else {
        pivot.addEventListener('added', () => {
          syncFirstPersonScaleIfNeeded();
        });
        let firstMesh: THREE.Mesh | null = null;
        clonedModel.traverse((obj) => {
          if (!firstMesh && (obj as THREE.Mesh).isMesh && obj.visible) {
            firstMesh = obj as THREE.Mesh;
          }
        });
        if (firstMesh) {
          const trackedMesh = firstMesh as THREE.Mesh;
          const prevOnBeforeRender = trackedMesh.onBeforeRender;
          trackedMesh.onBeforeRender = function (
            renderer,
            scene,
            camera,
            geometry,
            material,
            group
          ) {
            if (!fpCheckedOnFirstRender) {
              fpCheckedOnFirstRender = true;
              if (syncFirstPersonScaleIfNeeded()) {
                trackedMesh.modelViewMatrix.multiplyMatrices(
                  camera.matrixWorldInverse,
                  trackedMesh.matrixWorld
                );
              }
            }
            if (prevOnBeforeRender) {
              prevOnBeforeRender.call(this, renderer, scene, camera, geometry, material, group);
            }
          };
        }
      }
    }
  }

  // Somente após concluir toda a normalização (Box3, centro, escala e pivô) do corpo .glb:
  // acopla orbital_sander_glb_disc_pivot em transformWrap (espaço métrico normalizado) sem expandir Box3 nem deslocar pegada.
  if (isOrbitalSanderHandSocket) {
    try {
      transformWrap.updateMatrixWorld(true);
      const directPivot =
        (transformWrap.getObjectByName('orbital_sander_glb_disc_pivot') as THREE.Group | null) ??
        attachOrbitalSanderDiscPivot(transformWrap);
      if (directPivot) {
        if (clonedModel?.userData) clonedModel.userData.sandingDiscPivot = directPivot;
        if (centeredWrap?.userData) centeredWrap.userData.sandingDiscPivot = directPivot;
        if (transformWrap?.userData) transformWrap.userData.sandingDiscPivot = directPivot;
        if (pivot?.userData) pivot.userData.sandingDiscPivot = directPivot;
      }
    } catch {
      // Falha defensiva no disco nunca impede a entrega do clone .glb em 1P ou 3P
    }
  }

  pivot.add(transformWrap);
  pivot.updateMatrixWorld(true);

  if (isOrbitalSanderHandSocket && pivot?.userData) {
    const cloneOwnedPivot = pivot.getObjectByName('orbital_sander_glb_disc_pivot') as THREE.Group | null;
    if (cloneOwnedPivot) {
      pivot.userData.sandingDiscPivot = cloneOwnedPivot;
    }
  }

  markSharedGlbCloneSubtree(pivot);
  return pivot;
}
// #endregion

export function buildGlbPositionsExportJson(): string {
  const payload = persistedEntries.map((e) => ({
    id: e.id,
    name: e.name,
    fileName: e.fileName,
    publicModelPath: `public/models/${e.fileName}`,
    mode: e.mode,
    targetSceneId: e.targetSceneId,
    category: e.mode === 'add' ? e.category : null,
    transform: { ...e.transform },
  }));
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      models: payload,
    },
    null,
    2
  );
}
