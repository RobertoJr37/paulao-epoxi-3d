import * as THREE from 'three';

export type ShowroomRoomPresetId = 'living_room' | 'kitchen' | 'bathroom' | 'garage';

export type ShowroomLightingPreset = 'daylight' | 'warm_spots' | 'cool_light';

export type ShowroomCameraViewMode = 'orbit' | 'first_person';

export type ShowroomCustomSurfaceTarget = 'floor' | 'wall';

export type ShowroomRotationDeg = 0 | 90 | 180 | 270;

export interface ShowroomCustomTextureSettings {
  enabled: boolean;
  dataUrl: string | null;
  fileName: string;
  zoom: number; // 0.5 to 3.0 (1.0 = full panel/floor fit)
  rotationDeg: ShowroomRotationDeg;
  offsetX: number; // -0.5 to 0.5
  offsetY: number; // -0.5 to 0.5
  glossLevel: number; // 0.0 (Acetinado) to 1.0 (Alto Brilho Espelhado)
}

export interface ShowroomPersistedState {
  floorUpload: ShowroomCustomTextureSettings;
  wallUpload: ShowroomCustomTextureSettings;
  glossLevel: number;
  lightingPreset: ShowroomLightingPreset;
  roomPreset: ShowroomRoomPresetId;
}

export interface ShowroomRoomPresetMeta {
  id: ShowroomRoomPresetId;
  label: string;
  shortLabel: string;
  areaM2: number;
  defaultAreaM2: number;
  defaultFinish: string;
  defaultWallId: string;
  description: string;
}

export const SHOWROOM_ROOM_PRESETS: ShowroomRoomPresetMeta[] = [
  {
    id: 'living_room',
    label: 'Sala de Estar',
    shortLabel: 'Sala',
    areaM2: 45,
    defaultAreaM2: 45,
    defaultFinish: 'carrara',
    defaultWallId: 'off_white',
    description: 'Ambiente amplo integrado com luz natural e reflexo espelhado contínuo.'
  },
  {
    id: 'kitchen',
    label: 'Cozinha Moderna',
    shortLabel: 'Cozinha',
    areaM2: 24,
    defaultAreaM2: 24,
    defaultFinish: 'calacatta',
    defaultWallId: 'warm_beige',
    description: 'Ilha gourmet em granito e pendentes quentes destacando o brilho da resina.'
  },
  {
    id: 'bathroom',
    label: 'Banheiro / Suíte',
    shortLabel: 'Banheiro',
    areaM2: 12,
    defaultAreaM2: 12,
    defaultFinish: 'ocean',
    defaultWallId: 'slate_blue',
    description: 'Suíte master ideal para Piso 3D e Parede 3D encapsulada sem rejuntes.'
  },
  {
    id: 'garage',
    label: 'Garagem Studio',
    shortLabel: 'Garagem',
    areaM2: 25,
    defaultAreaM2: 25,
    defaultFinish: 'onix',
    defaultWallId: 'burnt_cement',
    description: 'Vão livre de alta resistência com iluminação linear de estúdio.'
  }
];

export const DEFAULT_CUSTOM_TEXTURE_SETTINGS: ShowroomCustomTextureSettings = {
  enabled: false,
  dataUrl: null,
  fileName: '',
  zoom: 1.0,
  rotationDeg: 0,
  offsetX: 0,
  offsetY: 0,
  glossLevel: 0.96
};

export function createDefaultCustomTextureSettings(): ShowroomCustomTextureSettings {
  return { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS };
}

export const DEFAULT_SHOWROOM_PERSISTED_STATE: ShowroomPersistedState = {
  floorUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS },
  wallUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS },
  glossLevel: 1.0,
  lightingPreset: 'daylight',
  roomPreset: 'living_room'
};

export function createDefaultShowroomState(): ShowroomPersistedState {
  return {
    ...DEFAULT_SHOWROOM_PERSISTED_STATE,
    floorUpload: createDefaultCustomTextureSettings(),
    wallUpload: createDefaultCustomTextureSettings()
  };
}

export function normalizeCustomTextureSettings(
  input: Partial<ShowroomCustomTextureSettings>
): ShowroomCustomTextureSettings {
  const zoom = Number.isFinite(input.zoom)
    ? Math.max(0.5, Math.min(3.0, Number(input.zoom)))
    : 1.0;
  const offsetX = Number.isFinite(input.offsetX)
    ? Math.max(-0.5, Math.min(0.5, Number(input.offsetX)))
    : 0;
  const offsetY = Number.isFinite(input.offsetY)
    ? Math.max(-0.5, Math.min(0.5, Number(input.offsetY)))
    : 0;
  const rotationDeg: ShowroomRotationDeg =
    input.rotationDeg === 90 || input.rotationDeg === 180 || input.rotationDeg === 270
      ? input.rotationDeg
      : 0;
  const dataUrl = typeof input.dataUrl === 'string' && input.dataUrl.length > 0 ? input.dataUrl : null;
  return {
    enabled: Boolean(input.enabled && dataUrl),
    dataUrl,
    fileName: typeof input.fileName === 'string' ? input.fileName : '',
    zoom,
    rotationDeg,
    offsetX,
    offsetY,
    glossLevel: clampGlossLevel(input.glossLevel ?? 1.0)
  };
}

const LOCAL_STORAGE_META_KEY = 'porcelanato_showroom_state_v2';
const LOCAL_STORAGE_FLOOR_IMG_KEY = 'porcelanato_showroom_floor_img_v2';
const LOCAL_STORAGE_WALL_IMG_KEY = 'porcelanato_showroom_wall_img_v2';

const IDB_NAME = 'PorcelanatoShowroomDB';
const IDB_STORE = 'custom_images';

export function clampGlossLevel(gloss: number): number {
  if (!Number.isFinite(gloss)) return 0.96;
  return Math.max(0, Math.min(1, gloss));
}

export function clampZoomLevel(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1.0;
  return Math.max(0.25, Math.min(4.0, zoom));
}

export function clampUvOffset(offset: number): number {
  if (!Number.isFinite(offset)) return 0;
  return Math.max(-1.0, Math.min(1.0, offset));
}

export function normalizeRotationDeg(deg: number): ShowroomRotationDeg {
  const mod = ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
  if (mod === 90 || mod === 180 || mod === 270) return mod;
  return 0;
}

/**
 * Computes physical material parameters from a normalized Resin Gloss slider (0 = Acetinado, 1 = Alto Brilho Espelhado).
 */
export function computeResinGlossPhysicalParams(gloss01: number): {
  clearcoat: number;
  clearcoatRoughness: number;
  roughness: number;
  envMapIntensity: number;
  reflectivity: number;
  reflectorOpacity: number;
} {
  const g = clampGlossLevel(gloss01);
  return {
    clearcoat: 0.4 + g * 0.6, // 0.40 (Acetinado) -> 1.00 (Alto Brilho)
    clearcoatRoughness: (1 - g) * 0.28 + 0.008, // 0.288 -> 0.008
    roughness: (1 - g) * 0.24 + 0.014, // 0.254 -> 0.014
    envMapIntensity: 0.55 + g * 1.15, // 0.55 -> 1.70
    reflectivity: 0.45 + g * 0.55, // 0.45 -> 1.00
    reflectorOpacity: g * 0.95 // Smoothly fades planar mirror reflection when satin
  };
}

/**
 * Computes UV transform values (repeat, offset, rotation in radians) for a custom 3D floor or wall texture.
 */
export function computeCustomTextureUvTransform(
  settings: Pick<ShowroomCustomTextureSettings, 'zoom' | 'rotationDeg' | 'offsetX' | 'offsetY'>,
  baseRepeatX = 1,
  baseRepeatY = 1
): {
  repeatX: number;
  repeatY: number;
  offsetX: number;
  offsetY: number;
  rotationRad: number;
} {
  const z = clampZoomLevel(settings.zoom);
  const rotDeg = normalizeRotationDeg(settings.rotationDeg);
  const offX = clampUvOffset(settings.offsetX);
  const offY = clampUvOffset(settings.offsetY);
  return {
    repeatX: baseRepeatX / z,
    repeatY: baseRepeatY / z,
    offsetX: offX,
    offsetY: offY,
    rotationRad: (rotDeg * Math.PI) / 180
  };
}

/**
 * Applies UV scale (zoom), rotation (0/90/180/270), and X/Y alignment to a Three.js Texture.
 */
export function applyUvTransformToTexture(
  tex: THREE.Texture,
  settings: Pick<ShowroomCustomTextureSettings, 'zoom' | 'rotationDeg' | 'offsetX' | 'offsetY'>,
  baseRepeatX = 1,
  baseRepeatY = 1
): void {
  const uv = computeCustomTextureUvTransform(settings, baseRepeatX, baseRepeatY);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.center.set(0.5, 0.5);
  tex.rotation = uv.rotationRad;
  tex.repeat.set(uv.repeatX, uv.repeatY);
  tex.offset.set(uv.offsetX, uv.offsetY);
  tex.needsUpdate = true;
}

function openShowroomIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveIdbImage(key: string, dataUrl: string | null): Promise<void> {
  const db = await openShowroomIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (dataUrl) {
        store.put(dataUrl, key);
      } else {
        store.delete(key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function loadIdbImage(key: string): Promise<string | null> {
  const db = await openShowroomIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Loads saved Showroom state synchronously from localStorage, and hydrates large images from IndexedDB if needed.
 */
export function loadShowroomStateSync(): ShowroomPersistedState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      ...DEFAULT_SHOWROOM_PERSISTED_STATE,
      floorUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS },
      wallUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS }
    };
  }
  try {
    const rawMeta = window.localStorage.getItem(LOCAL_STORAGE_META_KEY);
    const floorImg = window.localStorage.getItem(LOCAL_STORAGE_FLOOR_IMG_KEY);
    const wallImg = window.localStorage.getItem(LOCAL_STORAGE_WALL_IMG_KEY);

    if (!rawMeta) {
      return {
        ...DEFAULT_SHOWROOM_PERSISTED_STATE,
        floorUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS },
        wallUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS }
      };
    }

    const parsed = JSON.parse(rawMeta) as Partial<ShowroomPersistedState>;
    const glossLevel = clampGlossLevel(parsed.glossLevel ?? 0.96);

    const floorUpload: ShowroomCustomTextureSettings = {
      ...DEFAULT_CUSTOM_TEXTURE_SETTINGS,
      ...(parsed.floorUpload || {}),
      dataUrl: floorImg || parsed.floorUpload?.dataUrl || null,
      zoom: clampZoomLevel(parsed.floorUpload?.zoom ?? 1.0),
      rotationDeg: normalizeRotationDeg(parsed.floorUpload?.rotationDeg ?? 0),
      offsetX: clampUvOffset(parsed.floorUpload?.offsetX ?? 0),
      offsetY: clampUvOffset(parsed.floorUpload?.offsetY ?? 0),
      glossLevel
    };
    if (!floorUpload.dataUrl) floorUpload.enabled = false;

    const wallUpload: ShowroomCustomTextureSettings = {
      ...DEFAULT_CUSTOM_TEXTURE_SETTINGS,
      ...(parsed.wallUpload || {}),
      dataUrl: wallImg || parsed.wallUpload?.dataUrl || null,
      zoom: clampZoomLevel(parsed.wallUpload?.zoom ?? 1.0),
      rotationDeg: normalizeRotationDeg(parsed.wallUpload?.rotationDeg ?? 0),
      offsetX: clampUvOffset(parsed.wallUpload?.offsetX ?? 0),
      offsetY: clampUvOffset(parsed.wallUpload?.offsetY ?? 0),
      glossLevel
    };
    if (!wallUpload.dataUrl) wallUpload.enabled = false;

    const lightingPreset: ShowroomLightingPreset =
      parsed.lightingPreset === 'warm_spots' || parsed.lightingPreset === 'cool_light'
        ? parsed.lightingPreset
        : 'daylight';

    const roomPreset: ShowroomRoomPresetId =
      parsed.roomPreset === 'kitchen' || parsed.roomPreset === 'bathroom' || parsed.roomPreset === 'garage'
        ? parsed.roomPreset
        : 'living_room';

    return {
      floorUpload,
      wallUpload,
      glossLevel,
      lightingPreset,
      roomPreset
    };
  } catch {
    return {
      ...DEFAULT_SHOWROOM_PERSISTED_STATE,
      floorUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS },
      wallUpload: { ...DEFAULT_CUSTOM_TEXTURE_SETTINGS }
    };
  }
}

export async function hydrateShowroomImagesFromIdb(
  currentState: ShowroomPersistedState
): Promise<ShowroomPersistedState> {
  const [idbFloor, idbWall] = await Promise.all([
    loadIdbImage('floor'),
    loadIdbImage('wall')
  ]);
  const nextFloorUrl = currentState.floorUpload.dataUrl || idbFloor;
  const nextWallUrl = currentState.wallUpload.dataUrl || idbWall;
  return {
    ...currentState,
    floorUpload: {
      ...currentState.floorUpload,
      dataUrl: nextFloorUrl,
      enabled: Boolean(nextFloorUrl && currentState.floorUpload.enabled)
    },
    wallUpload: {
      ...currentState.wallUpload,
      dataUrl: nextWallUrl,
      enabled: Boolean(nextWallUrl && currentState.wallUpload.enabled)
    }
  };
}

export function saveShowroomState(state: ShowroomPersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const metaOnly: ShowroomPersistedState = {
      ...state,
      floorUpload: { ...state.floorUpload, dataUrl: null },
      wallUpload: { ...state.wallUpload, dataUrl: null }
    };
    window.localStorage.setItem(LOCAL_STORAGE_META_KEY, JSON.stringify(metaOnly));
  } catch {
    // ignore quota error on metadata
  }

  try {
    if (state.floorUpload.dataUrl) {
      window.localStorage.setItem(LOCAL_STORAGE_FLOOR_IMG_KEY, state.floorUpload.dataUrl);
    } else {
      window.localStorage.removeItem(LOCAL_STORAGE_FLOOR_IMG_KEY);
    }
  } catch {
    // Fallback to IndexedDB when image exceeds localStorage quota
  }

  try {
    if (state.wallUpload.dataUrl) {
      window.localStorage.setItem(LOCAL_STORAGE_WALL_IMG_KEY, state.wallUpload.dataUrl);
    } else {
      window.localStorage.removeItem(LOCAL_STORAGE_WALL_IMG_KEY);
    }
  } catch {
    // Fallback to IndexedDB when image exceeds localStorage quota
  }

  void saveIdbImage('floor', state.floorUpload.dataUrl);
  void saveIdbImage('wall', state.wallUpload.dataUrl);
}
