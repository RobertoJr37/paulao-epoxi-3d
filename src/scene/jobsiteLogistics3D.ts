import * as THREE from 'three';
import type {
  JobsiteLogisticsState,
  ProtectedTarpBounds,
} from '../utils/scalePalletLogistics.ts';
import { createDetailedGallonMesh3D } from './gallon3DModel.ts';

export type SupplyOrderItemId =
  | 'resin_a'
  | 'hardener_b'
  | 'primer'
  | 'degreaser'
  | 'pigment_white'
  | 'pigment_gray'
  | 'pigment_black'
  | 'pigment_beige'
  | 'pigment_metallic';

export interface SupplyOrderLine {
  itemId: SupplyOrderItemId;
  quantity: number;
}

export interface CardboardBoxSpec {
  itemId: SupplyOrderItemId;
  w: number;
  h: number;
  d: number;
  label: string;
  shortLabel: string;
  accentHex: string;
  weightKg: number;
}

export const CARDBOARD_BOX_SPECS: Record<SupplyOrderItemId, CardboardBoxSpec> = {
  resin_a: {
    itemId: 'resin_a',
    w: 0.42,
    h: 0.44,
    d: 0.34,
    label: 'RESINA EPÓXI · COMP. A (12 KG)',
    shortLabel: 'Caixa Resina A',
    accentHex: '#f59e0b',
    weightKg: 12,
  },
  hardener_b: {
    itemId: 'hardener_b',
    w: 0.34,
    h: 0.36,
    d: 0.28,
    label: 'ENDURECEDOR · COMP. B (6 KG)',
    shortLabel: 'Caixa Endurecedor B',
    accentHex: '#38bdf8',
    weightKg: 6,
  },
  primer: {
    itemId: 'primer',
    w: 0.32,
    h: 0.38,
    d: 0.28,
    label: 'PRIMER / SELADOR EPÓXI',
    shortLabel: 'Caixa Primer',
    accentHex: '#a78bfa',
    weightKg: 4.5,
  },
  degreaser: {
    itemId: 'degreaser',
    w: 0.24,
    h: 0.28,
    d: 0.22,
    label: 'DESENGRAXANTE ALCALINO',
    shortLabel: 'Caixa Desengraxante',
    accentHex: '#22d3ee',
    weightKg: 2,
  },
  pigment_white: {
    itemId: 'pigment_white',
    w: 0.22,
    h: 0.24,
    d: 0.2,
    label: 'PIGMENTO SÓLIDO · BRANCO PURO',
    shortLabel: 'Caixa Pote Branco',
    accentHex: '#ffffff',
    weightKg: 1,
  },
  pigment_gray: {
    itemId: 'pigment_gray',
    w: 0.22,
    h: 0.24,
    d: 0.2,
    label: 'PIGMENTO SÓLIDO · CINZA CIMENTO',
    shortLabel: 'Caixa Pote Cinza',
    accentHex: '#6b7280',
    weightKg: 1,
  },
  pigment_black: {
    itemId: 'pigment_black',
    w: 0.22,
    h: 0.24,
    d: 0.2,
    label: 'PIGMENTO SÓLIDO · PRETO ÔNIX',
    shortLabel: 'Caixa Pote Preto',
    accentHex: '#111827',
    weightKg: 1,
  },
  pigment_beige: {
    itemId: 'pigment_beige',
    w: 0.22,
    h: 0.24,
    d: 0.2,
    label: 'PIGMENTO SÓLIDO · BEGE AREIA',
    shortLabel: 'Caixa Pote Bege',
    accentHex: '#d4b996',
    weightKg: 1,
  },
  pigment_metallic: {
    itemId: 'pigment_metallic',
    w: 0.22,
    h: 0.24,
    d: 0.2,
    label: 'PIGMENTO METÁLICO / PEROLADO',
    shortLabel: 'Caixa Pote Metálico',
    accentHex: '#38bdf8',
    weightKg: 1,
  },
};

export const MAX_ACTIVE_DELIVERY_BOXES = 12;
export const MAX_CART_BOX_SLOTS = 6;
export const CART_DECK_TOP_Y = 0.168;
export const CART_WHEEL_RADIUS = 0.058;
export const BOX_UNPACK_HOLD_SEC = 0.35;

export type R2TriggerPriorityMode = 'first_person_tool' | 'unpack_carried_box' | 'sprint';

export const FP_OPERABLE_TOOL_IDS: ReadonlySet<string> = new Set([
  'aspirador',
  'desempenadeira',
  'rodo_nivelador',
  'rodo_dentado',
  'rolo_quebra_bolhas',
  'drill_mixer',
  'pressure_washer',
  'orbital_sander',
  'degreaser_bottle',
  'rubber_mallet',
  'soprador_termico',
  'laser_meter',
  'manual_tape',
  'estilete',
]);

/**
 * Máquina de estados para o gatilho R2 / Clique Esquerdo:
 * 1) Com ferramenta operável equipada (em 1ª ou 3ª pessoa) -> aciona a ferramenta (inclui estilete).
 * 2) Segurando caixa lacrada com as duas mãos -> exige segurar R2 por 0.35s para abrir.
 * 3) Caso contrário -> fallback neutro.
 */
export function resolveR2TriggerMode(ctx: {
  isFirstPerson: boolean;
  equippedToolId: string | null | undefined;
  isCarryingSealedBoxTwoHanded: boolean;
}): R2TriggerPriorityMode {
  if (ctx.isFirstPerson && ctx.equippedToolId && FP_OPERABLE_TOOL_IDS.has(ctx.equippedToolId)) {
    return 'first_person_tool';
  }
  if (ctx.isCarryingSealedBoxTwoHanded) {
    return 'unpack_carried_box';
  }
  return 'sprint';
}

/**
 * Advances continuous R2 hold timer for opening a carried cardboard box (0.35s required).
 * Releasing R2 resets hold progress to 0 immediately so accidental taps never unpack a box.
 */
export function advanceBoxUnpackHoldTimer(
  currentHoldSec: number,
  isTriggerHeld: boolean,
  dtSec: number,
  thresholdSec: number = BOX_UNPACK_HOLD_SEC
): { nextHoldSec: number; progress01: number; shouldUnpack: boolean } {
  if (!isTriggerHeld) {
    return { nextHoldSec: 0, progress01: 0, shouldUnpack: false };
  }
  const safeThreshold = Math.max(0.05, thresholdSec);
  const nextHoldSec = Math.min(safeThreshold, Math.max(0, currentHoldSec) + Math.max(0, dtSec));
  const progress01 = Math.min(1, nextHoldSec / safeThreshold);
  return {
    nextHoldSec,
    progress01,
    shouldUnpack: nextHoldSec >= safeThreshold - 1e-6,
  };
}

export type CardboardBoxStatus =
  | 'sealed_floor'
  | 'sealed_carried'
  | 'sealed_on_cart'
  | 'opening'
  | 'empty_cardboard'
  | 'empty_carried'
  | 'empty_on_cart'
  | 'discarded';

export interface CardboardBoxEntity {
  id: string;
  itemId: SupplyOrderItemId;
  spec: CardboardBoxSpec;
  status: CardboardBoxStatus;
  openProgress01: number;
  unpackedItemSpawned: boolean;
  cartSlotIndex: number | null;
  root: THREE.Group;
  flapLeftPivot: THREE.Group;
  flapRightPivot: THREE.Group;
  flapFrontPivot: THREE.Group;
  flapBackPivot: THREE.Group;
  tapeMesh: THREE.Mesh;
}

const cardboardTextureCache = new Map<SupplyOrderItemId, THREE.CanvasTexture>();
let cachedBinLabelTexture: THREE.CanvasTexture | null = null;
let cachedCartDeckTexture: THREE.CanvasTexture | null = null;

function isSharedCachedTexture(tex: THREE.Texture | null | undefined): boolean {
  if (!tex) return false;
  if (tex === cachedBinLabelTexture || tex === cachedCartDeckTexture) return true;
  for (const cached of cardboardTextureCache.values()) {
    if (cached === tex) return true;
  }
  return false;
}

/**
 * Cleanly detaches an Object3D subtree from the scene graph and disposes all unique
 * BufferGeometries, Materials, and non-shared Textures to prevent GPU/RAM leaks.
 */
export function disposeObject3DResources(
  root: THREE.Object3D,
  options?: { preserveSharedTextures?: boolean }
): { geometriesDisposed: number; materialsDisposed: number } {
  const preserveShared = options?.preserveSharedTextures ?? true;
  root.parent?.remove(root);

  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  const disposeMaterialTextures = (mat: THREE.Material) => {
    const std = mat as THREE.MeshStandardMaterial;
    const maps: Array<THREE.Texture | null | undefined> = [
      std.map,
      std.normalMap,
      std.roughnessMap,
      std.metalnessMap,
      std.bumpMap,
      std.alphaMap,
      std.aoMap,
      std.emissiveMap,
    ];
    for (const tex of maps) {
      if (!tex || disposedTextures.has(tex)) continue;
      if (preserveShared && isSharedCachedTexture(tex)) continue;
      tex.dispose();
      disposedTextures.add(tex);
    }
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !disposedGeometries.has(mesh.geometry)) {
      mesh.geometry.dispose();
      disposedGeometries.add(mesh.geometry);
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) {
          if (m && !disposedMaterials.has(m)) {
            disposeMaterialTextures(m);
            m.dispose();
            disposedMaterials.add(m);
          }
        }
      } else if (!disposedMaterials.has(mesh.material)) {
        disposeMaterialTextures(mesh.material);
        mesh.material.dispose();
        disposedMaterials.add(mesh.material);
      }
    }
  });

  return {
    geometriesDisposed: disposedGeometries.size,
    materialsDisposed: disposedMaterials.size,
  };
}

export interface CardboardBoxPool {
  acquire: (id: string, itemId: SupplyOrderItemId) => CardboardBoxEntity;
  release: (box: CardboardBoxEntity) => 'pooled' | 'disposed';
  disposeAll: () => { geometriesDisposed: number; materialsDisposed: number };
  getPooledCount: (itemId?: SupplyOrderItemId) => number;
}

/**
 * Object pool for delivery cardboard boxes. Discarded boxes are removed from the scene graph
 * immediately and either recycled cleanly (zero WebGL reallocation on future orders) or
 * GPU-disposed once the per-item pool cap is reached.
 */
export function createCardboardBoxPool(maxPerItemType: number = 6): CardboardBoxPool {
  const buckets = new Map<SupplyOrderItemId, CardboardBoxEntity[]>();
  const cap = Math.max(0, Math.floor(maxPerItemType));

  const getBucket = (itemId: SupplyOrderItemId): CardboardBoxEntity[] => {
    let list = buckets.get(itemId);
    if (!list) {
      list = [];
      buckets.set(itemId, list);
    }
    return list;
  };

  return {
    acquire(id: string, itemId: SupplyOrderItemId): CardboardBoxEntity {
      const bucket = getBucket(itemId);
      const reused = bucket.pop();
      if (reused) {
        reused.id = id;
        reused.status = 'sealed_floor';
        reused.openProgress01 = 0;
        reused.unpackedItemSpawned = false;
        reused.cartSlotIndex = null;
        reused.root.name = `delivery_cardboard_box_${id}`;
        reused.root.userData.deliveryBoxId = id;
        reused.root.userData.supplyItemId = itemId;
        reused.root.position.set(0, 0, 0);
        reused.root.rotation.set(0, 0, 0);
        reused.root.scale.set(1, 1, 1);
        reused.root.visible = true;
        syncCardboardBoxFlaps(reused);
        return reused;
      }
      return createCardboardBox3D(id, itemId);
    },
    release(box: CardboardBoxEntity): 'pooled' | 'disposed' {
      box.root.parent?.remove(box.root);
      box.status = 'discarded';
      box.cartSlotIndex = null;
      box.openProgress01 = 0;
      box.unpackedItemSpawned = false;
      box.root.visible = false;
      const bucket = getBucket(box.itemId);
      if (bucket.length < cap) {
        if (!bucket.includes(box)) {
          bucket.push(box);
        }
        return 'pooled';
      }
      disposeObject3DResources(box.root, { preserveSharedTextures: true });
      return 'disposed';
    },
    disposeAll() {
      let geometriesDisposed = 0;
      let materialsDisposed = 0;
      for (const bucket of buckets.values()) {
        for (const box of bucket) {
          const res = disposeObject3DResources(box.root, { preserveSharedTextures: true });
          geometriesDisposed += res.geometriesDisposed;
          materialsDisposed += res.materialsDisposed;
        }
        bucket.length = 0;
      }
      buckets.clear();
      return { geometriesDisposed, materialsDisposed };
    },
    getPooledCount(itemId?: SupplyOrderItemId): number {
      if (itemId) return getBucket(itemId).length;
      let total = 0;
      for (const bucket of buckets.values()) total += bucket.length;
      return total;
    },
  };
}

function createCardboardSideTexture(spec: CardboardBoxSpec): THREE.CanvasTexture | null {
  const cached = cardboardTextureCache.get(spec.itemId);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Kraft corrugated base
  ctx.fillStyle = '#b98d5c';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal corrugated ribbing + recycled fiber flecks
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(92, 62, 32, 0.08)' : 'rgba(255, 240, 215, 0.05)';
    ctx.fillRect(0, y, 512, 3);
  }
  for (let i = 0; i < 420; i++) {
    const fx = ((i * 97) % 512);
    const fy = ((i * 53) % 512);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(72, 46, 22, 0.14)' : 'rgba(226, 194, 152, 0.14)';
    ctx.fillRect(fx, fy, 4 + (i % 5), 2);
  }

  // Border framing crease
  ctx.strokeStyle = 'rgba(78, 52, 26, 0.35)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 492);

  // Colored accent product band
  ctx.fillStyle = spec.accentHex;
  ctx.fillRect(28, 72, 456, 36);

  // White industrial shipping label block
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(36, 134, 440, 168);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 134, 440, 168);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('EPOXIPRO LOGÍSTICA', 54, 174);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(spec.label, 54, 216);

  // Barcode stripes
  ctx.fillStyle = '#0f172a';
  for (let b = 0; b < 34; b++) {
    const bw = (b % 3 === 0 ? 5 : 2);
    ctx.fillRect(54 + b * 9, 244, bw, 40);
  }
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`${spec.weightKg.toFixed(1)} KG`, 382, 274);

  // "THIS SIDE UP" arrows stencil
  ctx.strokeStyle = '#3b2412';
  ctx.fillStyle = '#3b2412';
  ctx.lineWidth = 5;
  for (const ax of [74, 122]) {
    ctx.beginPath();
    ctx.moveTo(ax, 438);
    ctx.lineTo(ax, 382);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax, 368);
    ctx.lineTo(ax - 12, 390);
    ctx.lineTo(ax + 12, 390);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(54, 448, 88, 6);

  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('ESTE LADO P/ CIMA', 168, 438);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cardboardTextureCache.set(spec.itemId, tex);
  return tex;
}

function createTrashBinStencilTexture(): THREE.CanvasTexture | null {
  if (cachedBinLabelTexture) return cachedBinLabelTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 512, 256);

  // Caution diagonal stripe band top & bottom
  ctx.fillStyle = '#111827';
  for (let x = -64; x < 576; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 6, 32);
    ctx.lineTo(x - 18, 32);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, 224);
    ctx.lineTo(x + 24, 224);
    ctx.lineTo(x + 6, 256);
    ctx.lineTo(x - 18, 256);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = '900 46px sans-serif';
  ctx.fillText('LIXO DE OBRA', 256, 126);
  ctx.font = '700 24px sans-serif';
  ctx.fillText('PAPELÃO · EMBALAGENS · 200L', 256, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedBinLabelTexture = tex;
  return tex;
}

function createCartDeckTexture(): THREE.CanvasTexture | null {
  if (cachedCartDeckTexture) return cachedCartDeckTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#243547';
  ctx.fillRect(0, 0, 256, 256);

  // Anti-slip industrial diamond tread pattern
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.24)';
  ctx.lineWidth = 3;
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x - 8, y);
      ctx.lineTo(x, y - 4);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x, y + 4);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Yellow safety border stripe
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cachedCartDeckTexture = tex;
  return tex;
}

/**
 * Creates a composite multi-part 3D corrugated cardboard shipping box sized to the ordered item,
 * with bottom-center pivot (y=0) and 4 individually hinged top flaps that open on R2.
 */
export function createCardboardBox3D(id: string, itemId: SupplyOrderItemId): CardboardBoxEntity {
  const spec = CARDBOARD_BOX_SPECS[itemId];
  const { w, h, d } = spec;
  const wallT = 0.012;

  const root = new THREE.Group();
  root.name = `delivery_cardboard_box_${id}`;
  root.userData.deliveryBoxId = id;
  root.userData.supplyItemId = itemId;

  const sideTex = createCardboardSideTexture(spec);
  const outerKraftMat = new THREE.MeshStandardMaterial({
    color: 0xc89d6c,
    map: sideTex ?? undefined,
    roughness: 0.88,
    metalness: 0.02,
  });
  const plainKraftMat = new THREE.MeshStandardMaterial({
    color: 0xb68958,
    roughness: 0.9,
    metalness: 0.02,
  });
  const innerKraftMat = new THREE.MeshStandardMaterial({
    color: 0x7c5b37,
    roughness: 0.94,
    metalness: 0.01,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xd7b789,
    roughness: 0.42,
    metalness: 0.04,
  });

  // 1. Hollow composite box shell (bottom + 4 walls so interior cavity is real when opened)
  const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, d), plainKraftMat);
  bottomPlate.position.set(0, wallT * 0.5, 0);
  bottomPlate.castShadow = true;
  bottomPlate.receiveShadow = true;
  root.add(bottomPlate);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), outerKraftMat);
  frontWall.position.set(0, h * 0.5, d * 0.5 - wallT * 0.5);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  root.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), outerKraftMat);
  backWall.position.set(0, h * 0.5, -d * 0.5 + wallT * 0.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d - wallT * 2), outerKraftMat);
  leftWall.position.set(-w * 0.5 + wallT * 0.5, h * 0.5, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d - wallT * 2), outerKraftMat);
  rightWall.position.set(w * 0.5 - wallT * 0.5, h * 0.5, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  root.add(rightWall);

  // Dark inner floor liner for visual depth once unpacked
  const innerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(w - wallT * 2.2, d - wallT * 2.2),
    innerKraftMat
  );
  innerFloor.rotation.x = -Math.PI * 0.5;
  innerFloor.position.set(0, wallT + 0.002, 0);
  root.add(innerFloor);

  // 2. Four hinged top flaps pivoted along each top rim edge
  const flapT = 0.008;
  const flapLeftPivot = new THREE.Group();
  flapLeftPivot.position.set(-w * 0.5, h, 0);
  const flapLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.495, flapT, d - 0.006), plainKraftMat);
  flapLeftMesh.position.set(w * 0.2475, flapT * 0.5, 0);
  flapLeftMesh.castShadow = true;
  flapLeftPivot.add(flapLeftMesh);
  root.add(flapLeftPivot);

  const flapRightPivot = new THREE.Group();
  flapRightPivot.position.set(w * 0.5, h, 0);
  const flapRightMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.495, flapT, d - 0.006), plainKraftMat);
  flapRightMesh.position.set(-w * 0.2475, flapT * 0.5, 0);
  flapRightMesh.castShadow = true;
  flapRightPivot.add(flapRightMesh);
  root.add(flapRightPivot);

  const flapFrontPivot = new THREE.Group();
  flapFrontPivot.position.set(0, h - 0.005, d * 0.5);
  const flapFrontMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.022, flapT, d * 0.36), innerKraftMat);
  flapFrontMesh.position.set(0, 0, -d * 0.18);
  flapFrontPivot.add(flapFrontMesh);
  root.add(flapFrontPivot);

  const flapBackPivot = new THREE.Group();
  flapBackPivot.position.set(0, h - 0.005, -d * 0.5);
  const flapBackMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.022, flapT, d * 0.36), innerKraftMat);
  flapBackMesh.position.set(0, 0, d * 0.18);
  flapBackPivot.add(flapBackMesh);
  root.add(flapBackPivot);

  // 3. Central packing tape seal (splits & hides as box opens)
  const tapeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.004, d + 0.008), tapeMat);
  tapeMesh.position.set(0, h + flapT + 0.002, 0);
  root.add(tapeMesh);

  return {
    id,
    itemId,
    spec,
    status: 'sealed_floor',
    openProgress01: 0,
    unpackedItemSpawned: false,
    cartSlotIndex: null,
    root,
    flapLeftPivot,
    flapRightPivot,
    flapFrontPivot,
    flapBackPivot,
    tapeMesh,
  };
}

/**
 * Updates the hinged flap rotation and tape visibility from openProgress01 (0=sealed, 1=open).
 */
export function syncCardboardBoxFlaps(box: CardboardBoxEntity): void {
  const p = THREE.MathUtils.clamp(box.openProgress01, 0, 1);
  // Outer left/right flaps fold upward past vertical to ~135°
  const outerAngle = p * 2.28;
  box.flapLeftPivot.rotation.z = outerAngle;
  box.flapRightPivot.rotation.z = -outerAngle;
  // Inner front/back flaps lift outward to ~105°
  const innerAngle = Math.max(0, (p - 0.12) / 0.88) * 1.85;
  box.flapFrontPivot.rotation.x = innerAngle;
  box.flapBackPivot.rotation.x = -innerAngle;
  // Tape disappears once torn open
  box.tapeMesh.visible = p < 0.16;
}

/**
 * Computes non-overlapping floor positions (with neat 2nd-layer stacking if > 4 boxes)
 * around a door or delivery drop anchor.
 */
export function computeDeliveryBoxPositions(
  items: SupplyOrderItemId[],
  anchor: { x: number; y: number; z: number },
  inwardDir: { x: number; z: number }
): Array<{ x: number; y: number; z: number; rotY: number }> {
  const fwdLen = Math.hypot(inwardDir.x, inwardDir.z) || 1;
  const fx = inwardDir.x / fwdLen;
  const fz = inwardDir.z / fwdLen;
  const rx = -fz;
  const rz = fx;

  const baseOffsets: Array<{ right: number; fwd: number }> = [
    { right: -0.26, fwd: 0.12 },
    { right: 0.24, fwd: 0.14 },
    { right: -0.24, fwd: 0.56 },
    { right: 0.25, fwd: 0.58 },
    { right: -0.68, fwd: 0.22 },
    { right: 0.68, fwd: 0.24 },
  ];

  const colHeight = new Array<number>(baseOffsets.length).fill(0);
  const results: Array<{ x: number; y: number; z: number; rotY: number }> = [];

  for (let i = 0; i < items.length; i++) {
    const slot = i % baseOffsets.length;
    const off = baseOffsets[slot];
    const spec = CARDBOARD_BOX_SPECS[items[i]];
    const x = anchor.x + rx * off.right + fx * off.fwd;
    const z = anchor.z + rz * off.right + fz * off.fwd;
    const y = anchor.y + colHeight[slot];
    colHeight[slot] += spec.h;
    const yawJitter = ((i % 3) - 1) * 0.08;
    const baseYaw = Math.atan2(fx, fz);
    results.push({ x, y, z, rotY: baseYaw + yawJitter });
  }
  return results;
}

export interface ConstructionTrashBin3D {
  root: THREE.Group;
  lidPivot: THREE.Group;
  wasteStackGroup: THREE.Group;
  discardedCount: number;
  cardboardCount: number;
  radiusM: number;
  setPlacement: (x: number, y: number, z: number, rotY?: number) => void;
  addDiscardedWaste: (isCardboard: boolean) => number;
  update: (dt: number) => void;
  reset: () => void;
  getColliderBox: (target: THREE.Box3) => THREE.Box3;
}

/**
 * Builds a realistic composite 200L Heavy-Duty Construction Trash Bin (Lixeira de Obra)
 * with ribbed HDPE body, dual side handles, hinged lid, industrial caution label,
 * and dynamic internal cardboard/debris accumulation.
 */
export function createConstructionTrashBin3D(): ConstructionTrashBin3D {
  const root = new THREE.Group();
  root.name = 'jobsite_construction_trash_bin_200l';

  const bodyHeight = 0.86;
  const bottomRadius = 0.255;
  const topRadius = 0.305;

  const hdpeBodyMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15, // Corpo plástico amarelo industrial de obra
    roughness: 0.52,
    metalness: 0.05,
    side: THREE.FrontSide, // Exterior amarelo vibrante
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xca8a04, // Costelas/anéis estruturais de reforço amarelos
    roughness: 0.48,
    metalness: 0.06,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.82,
    metalness: 0.05,
  });
  // Saco de lixo preto reforçado (#121212, rugosidade ~0.68) com polygonOffset seguro contra z-fighting
  const blackBagMat = new THREE.MeshStandardMaterial({
    color: 0x121212,
    roughness: 0.68,
    metalness: 0.03,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  // 1. Corpo cilíndrico cônico amarelo externo (aberto no topo e base, apenas face frontal externa)
  const outerBody = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius, bottomRadius, bodyHeight, 32, 1, true),
    hdpeBodyMat
  );
  outerBody.name = 'trash_bin_outer_yellow_body';
  outerBody.position.y = bodyHeight * 0.5 + 0.015;
  outerBody.castShadow = true;
  outerBody.receiveShadow = true;
  root.add(outerBody);

  // Revestimento interno 100% preto escuro (#121212) — continuidade do saco de lixo
  const innerCavity = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(
    new THREE.CylinderGeometry(topRadius - 0.007, bottomRadius - 0.007, bodyHeight - 0.006, 32, 1, true),
    blackBagMat
  );
  innerCavity.name = 'trash_bin_inner_black_lining';
  innerCavity.position.y = bodyHeight * 0.5 + 0.018;
  innerCavity.renderOrder = 2;
  innerCavity.receiveShadow = true;
  root.add(innerCavity);

  // Fundo interno revestido pelo saco preto (#121212)
  const innerFloor = new THREE.Mesh(
    new THREE.CircleGeometry(bottomRadius - 0.006, 32),
    blackBagMat
  );
  innerFloor.name = 'trash_bin_inner_black_floor';
  innerFloor.rotation.x = -Math.PI * 0.5;
  innerFloor.position.y = 0.026;
  innerFloor.renderOrder = 2;
  innerFloor.receiveShadow = true;
  root.add(innerFloor);

  // Base externa inferior estrutural preta
  const binFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(bottomRadius, bottomRadius, 0.025, 32),
    handleMat
  );
  binFloor.position.y = 0.0125;
  binFloor.receiveShadow = true;
  root.add(binFloor);

  // 2. Três anéis de reforço estruturais amarelos externos
  for (const frac of [0.28, 0.56, 0.84]) {
    const r = THREE.MathUtils.lerp(bottomRadius, topRadius, frac) + 0.008;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 8, 32), rimMat);
    rib.rotation.x = Math.PI * 0.5;
    rib.position.y = 0.015 + bodyHeight * frac;
    rib.castShadow = true;
    root.add(rib);
  }

  // 3. Saco de lixo preto dobrado na borda superior (colarinho e aba drapeada externa)
  const topCollar = new THREE.Mesh(new THREE.TorusGeometry(topRadius + 0.012, 0.026, 14, 32), blackBagMat);
  topCollar.name = 'trash_bin_bag_folded_rim';
  topCollar.rotation.x = Math.PI * 0.5;
  topCollar.position.y = bodyHeight + 0.015;
  topCollar.castShadow = true;
  root.add(topCollar);

  // Aba externa do saco dobrada cerca de 6.5 cm para fora sobre a carcaça amarela
  const bagOuterSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius + 0.022, topRadius + 0.015, 0.068, 32, 1, true),
    blackBagMat
  );
  bagOuterSkirt.name = 'trash_bin_bag_outer_skirt';
  bagOuterSkirt.position.y = bodyHeight + 0.015 - 0.032;
  bagOuterSkirt.castShadow = true;
  root.add(bagOuterSkirt);

  // 4. Dual heavy-duty side grip handles
  for (const side of [-1, 1]) {
    const handleGroup = new THREE.Group();
    handleGroup.position.set(side * (topRadius + 0.018), bodyHeight * 0.78, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.14), handleMat);
    const strutA = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 0.024), handleMat);
    strutA.position.set(-side * 0.02, 0, -0.056);
    const strutB = strutA.clone();
    strutB.position.z = 0.056;
    handleGroup.add(bar, strutA, strutB);
    root.add(handleGroup);
  }

  // 5. Industrial "LIXO DE OBRA" curved front caution stencil plate
  const labelTex = createTrashBinStencilTexture();
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: labelTex ?? undefined,
    roughness: 0.45,
    metalness: 0.05,
  });
  const labelArc = new THREE.Mesh(
    new THREE.CylinderGeometry(
      THREE.MathUtils.lerp(bottomRadius, topRadius, 0.62) + 0.012,
      THREE.MathUtils.lerp(bottomRadius, topRadius, 0.42) + 0.012,
      0.19,
      20,
      1,
      true,
      -Math.PI * 0.28,
      Math.PI * 0.56
    ),
    labelMat
  );
  labelArc.position.y = bodyHeight * 0.52;
  root.add(labelArc);

  // 6. Hinged lid assembly pivoted at the back rim (-Z) — mantida semi-aberta para revelar sempre o saco preto interno
  const lidPivot = new THREE.Group();
  lidPivot.name = 'trash_bin_lid_pivot';
  lidPivot.position.set(0, bodyHeight + 0.028, -topRadius - 0.01);
  lidPivot.rotation.x = -1.32;
  root.add(lidPivot);

  const lidBody = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius * 0.94, topRadius + 0.022, 0.055, 28),
    [rimMat, rimMat, handleMat]
  );
  lidBody.position.set(0, 0.025, topRadius + 0.01);
  lidBody.castShadow = true;
  lidPivot.add(lidBody);

  const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.028), handleMat);
  lidHandle.position.set(0, 0.068, topRadius + 0.01);
  lidHandle.castShadow = true;
  lidPivot.add(lidHandle);

  // 7. Dynamic internal waste pile (folded kraft cardboard panels + jobsite waste items)
  const wasteStackGroup = new THREE.Group();
  wasteStackGroup.name = 'trash_bin_waste_stack';
  wasteStackGroup.position.set(0, 0.16, 0);
  wasteStackGroup.visible = false;
  root.add(wasteStackGroup);

  const foldedCardboardMat = new THREE.MeshStandardMaterial({
    color: 0xb68652,
    roughness: 0.92,
    metalness: 0.02,
  });
  const wastePlasticMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.68,
    metalness: 0.08,
  });

  const wasteMeshes: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) {
    const isCardboardPiece = i % 2 === 0;
    const piece = isCardboardPiece
      ? new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.24), foldedCardboardMat)
      : new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), wastePlasticMat);
    const angle = i * 1.12;
    piece.position.set(
      Math.cos(angle) * 0.06,
      i * 0.075,
      Math.sin(angle) * 0.06
    );
    piece.rotation.set(0.35 + (i % 3) * 0.25, angle, (i % 2 === 0 ? 1 : -1) * 0.42);
    piece.visible = false;
    wasteStackGroup.add(piece);
    wasteMeshes.push(piece);
  }

  // 8. Soft contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(topRadius + 0.06, 24),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI * 0.5;
  shadowDisc.position.y = 0.002;
  root.add(shadowDisc);

  let lidOpen01 = 0.89;
  let lidHoldTimer = 0;
  let lastCalibratedGlbKey = '';

  const applyInwardCavityBlackGuardToGlb = (
    glbAnchor: THREE.Object3D,
    centerLocalX: number,
    centerLocalZ: number,
    innerBottomY: number,
    innerTopY: number,
    innerBottomR: number,
    innerTopR: number
  ) => {
    root.updateMatrixWorld(true);
    const rootWorldCenter = new THREE.Vector3(centerLocalX, 0, centerLocalZ);
    root.localToWorld(rootWorldCenter);

    glbAnchor.traverse((child) => {
      if (!(child instanceof THREE.Mesh) || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (
          !(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)
        ) {
          continue;
        }
        const ud = mat.userData || (mat.userData = {});
        if (ud.__trashBinInwardCavityGuardApplied) {
          if (ud.__trashBinUniforms) {
            ud.__trashBinUniforms.uBinAxisLocalXZ.value.set(centerLocalX, centerLocalZ);
            ud.__trashBinUniforms.uBinCavityYRange.value.set(innerBottomY, innerTopY);
            ud.__trashBinUniforms.uBinCavityRadii.value.set(innerBottomR, innerTopR);
          }
          continue;
        }
        ud.__trashBinInwardCavityGuardApplied = true;
        const uniforms = {
          uBinAxisLocalXZ: { value: new THREE.Vector2(centerLocalX, centerLocalZ) },
          uBinCavityYRange: { value: new THREE.Vector2(innerBottomY, innerTopY) },
          uBinCavityRadii: { value: new THREE.Vector2(innerBottomR, innerTopR) },
        };
        ud.__trashBinUniforms = uniforms;

        const prevOnBeforeCompile = mat.onBeforeCompile;
        mat.onBeforeCompile = (shader, renderer) => {
          if (typeof prevOnBeforeCompile === 'function') {
            prevOnBeforeCompile.call(mat, shader, renderer);
          }
          shader.uniforms.uBinAxisLocalXZ = uniforms.uBinAxisLocalXZ;
          shader.uniforms.uBinCavityYRange = uniforms.uBinCavityYRange;
          shader.uniforms.uBinCavityRadii = uniforms.uBinCavityRadii;

          shader.vertexShader =
            `varying vec3 vTrashMeshPos;\nvarying vec3 vTrashMeshNormal;\n` +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>\nvTrashMeshPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTrashMeshNormal = normalize(mat3(modelMatrix) * objectNormal);`
            );

          shader.fragmentShader =
            `uniform vec2 uBinAxisLocalXZ;\nuniform vec2 uBinCavityYRange;\nuniform vec2 uBinCavityRadii;\nvarying vec3 vTrashMeshPos;\nvarying vec3 vTrashMeshNormal;\n` +
            shader.fragmentShader.replace(
              '#include <dithering_fragment>',
              `
              // Proteção estrita da cavidade interna: SOMENTE escurece faces cuja normal aponta para DENTRO do eixo central
              // ou o fundo interno da cavidade. A parede externa amarela e a logo "PAULÃO" têm normal voltada para FORA (radialDot > 0) e NUNCA escurecem.
              vec2 relXZ = vTrashMeshPos.xz - uBinAxisLocalXZ;
              float radialDist = length(relXZ);
              vec2 radialDir = radialDist > 1e-4 ? (relXZ / radialDist) : vec2(0.0, 0.0);
              vec3 worldN = normalize(vTrashMeshNormal) * (gl_FrontFacing ? 1.0 : -1.0);
              float radialNormalDot = dot(radialDir, worldN.xz);
              float hFrac = clamp((vTrashMeshPos.y - uBinCavityYRange.x) / max(0.05, uBinCavityYRange.y - uBinCavityYRange.x), 0.0, 1.0);
              float expectedInnerR = mix(uBinCavityRadii.x, uBinCavityRadii.y, hFrac);
              bool isInVerticalCavity = vTrashMeshPos.y >= (uBinCavityYRange.x - 0.02) && vTrashMeshPos.y <= (uBinCavityYRange.y + 0.01);
              bool isInwardFacingWall = isInVerticalCavity && radialDist <= (expectedInnerR + 0.045) && radialNormalDot < -0.22;
              bool isInteriorBottomFloor = vTrashMeshPos.y >= (uBinCavityYRange.x - 0.025) && vTrashMeshPos.y <= (uBinCavityYRange.x + 0.12) && radialDist <= (uBinCavityRadii.x + 0.025) && worldN.y > 0.55;
              if (isInwardFacingWall || isInteriorBottomFloor) {
                gl_FragColor.rgb = vec3(0.0706, 0.0706, 0.0706); // #121212 fosco do saco de lixo preto
              }
              #include <dithering_fragment>
              `
            );
        };
        mat.customProgramCacheKey = () => 'trash_bin_inward_cavity_guard_v1';
        mat.needsUpdate = true;
      }
    });
  };

  const calibrateInnerBagToGlbIfNeeded = () => {
    const glbAnchor = root.getObjectByName('custom_glb_override_anchor');
    if (!glbAnchor || !glbAnchor.visible || glbAnchor.children.length === 0) {
      if (lastCalibratedGlbKey !== '') {
        lastCalibratedGlbKey = '';
        innerCavity.geometry.dispose();
        innerCavity.geometry = new THREE.CylinderGeometry(
          topRadius - 0.007,
          bottomRadius - 0.007,
          bodyHeight - 0.006,
          32,
          1,
          true
        );
        innerCavity.position.set(0, bodyHeight * 0.5 + 0.018, 0);
        innerFloor.geometry.dispose();
        innerFloor.geometry = new THREE.CircleGeometry(bottomRadius - 0.006, 32);
        innerFloor.position.set(0, 0.026, 0);
        topCollar.visible = true;
        bagOuterSkirt.visible = true;
      }
      return;
    }

    root.updateMatrixWorld(true);
    const glbMeshes: THREE.Mesh[] = [];
    glbAnchor.traverse((c) => {
      if (c instanceof THREE.Mesh && c.visible) {
        glbMeshes.push(c);
      }
    });
    if (glbMeshes.length === 0) return;

    const worldBox = new THREE.Box3();
    for (const m of glbMeshes) {
      worldBox.expandByObject(m);
    }
    if (worldBox.isEmpty()) return;

    const minLocal = root.worldToLocal(worldBox.min.clone());
    const maxLocal = root.worldToLocal(worldBox.max.clone());
    const minY = Math.min(minLocal.y, maxLocal.y);
    const maxY = Math.max(minLocal.y, maxLocal.y);
    const totalH = maxY - minY;
    if (!Number.isFinite(totalH) || totalH < 0.25) return;

    const cx = (minLocal.x + maxLocal.x) * 0.5;
    const cz = (minLocal.z + maxLocal.z) * 0.5;
    const key = `${glbMeshes.length}:${minY.toFixed(3)}:${maxY.toFixed(3)}:${cx.toFixed(3)}:${cz.toFixed(3)}:${root.position.x.toFixed(2)}:${root.position.z.toFixed(2)}`;

    // Atualiza uniformes do eixo no mundo mesmo se a geometria já estiver calibrada
    const worldAxisPt = new THREE.Vector3(cx, 0, cz);
    root.localToWorld(worldAxisPt);

    if (key === lastCalibratedGlbKey) {
      const cached = root.userData.__calibratedCavityParams as
        | { floorY: number; topY: number; bottomR: number; topR: number }
        | undefined;
      if (cached) {
        applyInwardCavityBlackGuardToGlb(
          glbAnchor,
          worldAxisPt.x,
          worldAxisPt.z,
          root.position.y + cached.floorY,
          root.position.y + cached.topY,
          cached.bottomR,
          cached.topR
        );
      }
      return;
    }
    lastCalibratedGlbKey = key;

    // 1. Raycast vertical descendente no centro da lixeira para achar o fundo interno real do .glb
    const raycaster = new THREE.Raycaster();
    const downOriginWorld = new THREE.Vector3(cx, minY + totalH * 0.78, cz);
    root.localToWorld(downOriginWorld);
    raycaster.set(downOriginWorld, new THREE.Vector3(0, -1, 0));
    raycaster.near = 0.01;
    raycaster.far = totalH * 1.1;
    const downHits = raycaster.intersectObjects(glbMeshes, false);
    let innerFloorLocalY = minY + 0.045;
    for (const h of downHits) {
      const ptLocal = root.worldToLocal(h.point.clone());
      if (ptLocal.y >= minY + 0.005 && ptLocal.y <= minY + totalH * 0.45) {
        innerFloorLocalY = ptLocal.y;
        break;
      }
    }

    // 2. Raycasts radiais do eixo central para fora em 7 cotas de altura para medir o raio interno exato da parede do .glb
    const sliceCount = 7;
    const sliceTopLocalY = minY + totalH * 0.88;
    const sliceBottomLocalY = innerFloorLocalY + 0.02;
    const maxHalfSpan = Math.max(
      Math.abs(maxLocal.x - minLocal.x),
      Math.abs(maxLocal.z - minLocal.z)
    ) * 0.5;
    const profilePoints: THREE.Vector2[] = [];
    const measuredRadii: number[] = [];

    for (let s = 0; s < sliceCount; s++) {
      const t = s / (sliceCount - 1);
      const yLocal = THREE.MathUtils.lerp(sliceBottomLocalY, sliceTopLocalY, t);
      const sampleSamples: number[] = [];
      const numDirs = 16;
      for (let d = 0; d < numDirs; d++) {
        const ang = (d / numDirs) * Math.PI * 2;
        const originLocal = new THREE.Vector3(cx, yLocal, cz);
        const targetLocal = new THREE.Vector3(
          cx + Math.cos(ang),
          yLocal,
          cz + Math.sin(ang)
        );
        const originWorld = root.localToWorld(originLocal);
        const targetWorld = root.localToWorld(targetLocal);
        const dirWorld = targetWorld.sub(originWorld).normalize();
        raycaster.set(originWorld, dirWorld);
        raycaster.near = 0.02;
        raycaster.far = Math.max(0.6, maxHalfSpan * 1.25);
        const hits = raycaster.intersectObjects(glbMeshes, false);
        if (hits.length > 0) {
          const hitLocal = root.worldToLocal(hits[0].point.clone());
          const rLocal = Math.hypot(hitLocal.x - cx, hitLocal.z - cz);
          if (rLocal > 0.06 && rLocal < maxHalfSpan * 0.98) {
            sampleSamples.push(rLocal);
          }
        }
      }
      sampleSamples.sort((a, b) => a - b);
      const fallbackR = THREE.MathUtils.lerp(bottomRadius * 0.82, topRadius * 0.82, t);
      // Usa o percentil 25% menor (parede interna real da cavidade, ignorando alças externas) com recuo interno de 6mm
      const rawInnerR =
        sampleSamples.length > 0
          ? sampleSamples[Math.floor(sampleSamples.length * 0.25)]
          : fallbackR;
      const safeBagR = Math.max(0.06, rawInnerR - 0.006);
      measuredRadii.push(rawInnerR);
      profilePoints.push(new THREE.Vector2(safeBagR, yLocal));
    }

    // Garante monotonicidade suave do perfil interno do saco preto (sem ressaltos)
    for (let i = 1; i < profilePoints.length; i++) {
      if (profilePoints[i].x < profilePoints[i - 1].x - 0.004) {
        profilePoints[i].x = profilePoints[i - 1].x - 0.004;
      }
    }

    innerCavity.geometry.dispose();
    innerCavity.geometry = new THREE.LatheGeometry(profilePoints, 32);
    innerCavity.position.set(cx, 0, cz);

    const bottomBagR = profilePoints[0]?.x ?? bottomRadius * 0.8;
    innerFloor.geometry.dispose();
    innerFloor.geometry = new THREE.CircleGeometry(bottomBagR + 0.003, 32);
    innerFloor.position.set(cx, innerFloorLocalY + 0.008, cz);

    // Oculta o colarinho e saia procedurais externos quando o .glb está ativo para não conflitar com as alças/borda do .glb
    topCollar.visible = false;
    bagOuterSkirt.visible = false;

    const minMeasuredR = measuredRadii[0] ?? bottomRadius * 0.85;
    const maxMeasuredR = measuredRadii[measuredRadii.length - 1] ?? topRadius * 0.85;
    root.userData.__calibratedCavityParams = {
      floorY: innerFloorLocalY,
      topY: sliceTopLocalY,
      bottomR: minMeasuredR,
      topR: maxMeasuredR,
    };

    applyInwardCavityBlackGuardToGlb(
      glbAnchor,
      worldAxisPt.x,
      worldAxisPt.z,
      root.position.y + innerFloorLocalY,
      root.position.y + sliceTopLocalY,
      minMeasuredR,
      maxMeasuredR
    );
  };

  const ensureBlackBagLiningConsistent = () => {
    blackBagMat.color.setHex(0x121212);
    innerCavity.visible = true;
    innerFloor.visible = true;
    calibrateInnerBagToGlbIfNeeded();
  };

  const bin: ConstructionTrashBin3D = {
    root,
    lidPivot,
    wasteStackGroup,
    discardedCount: 0,
    cardboardCount: 0,
    radiusM: 0.35,
    setPlacement(x, y, z, rotY = 0) {
      root.position.set(x, y, z);
      root.rotation.y = rotY;
    },
    addDiscardedWaste(isCardboard: boolean) {
      bin.discardedCount += 1;
      if (isCardboard) bin.cardboardCount += 1;
      lidHoldTimer = 1.15;
      ensureBlackBagLiningConsistent();
      wasteStackGroup.visible = true;
      const visiblePieces = Math.min(wasteMeshes.length, bin.discardedCount);
      for (let i = 0; i < wasteMeshes.length; i++) {
        wasteMeshes[i].visible = i < visiblePieces;
      }
      // Subtle lift as bin fills up
      wasteStackGroup.position.y = Math.min(0.46, 0.14 + bin.discardedCount * 0.045);
      return bin.discardedCount;
    },
    update(dt: number) {
      if (lidHoldTimer > 0) {
        lidHoldTimer = Math.max(0, lidHoldTimer - dt);
      }
      // Mantém a tampa articulada inclinada para trás em repouso (~0.89) para que a boca com o saco preto permaneça sempre visível
      const targetLid = lidHoldTimer > 0 ? 1.0 : 0.89;
      lidOpen01 = THREE.MathUtils.damp(lidOpen01, targetLid, targetLid > 0.9 ? 11 : 6.5, dt);
      lidPivot.rotation.x = -lidOpen01 * 1.48;
      ensureBlackBagLiningConsistent();
    },
    reset() {
      bin.discardedCount = 0;
      bin.cardboardCount = 0;
      lidHoldTimer = 0;
      lidOpen01 = 0.89;
      lidPivot.rotation.x = -lidOpen01 * 1.48;
      ensureBlackBagLiningConsistent();
      wasteStackGroup.visible = false;
      wasteStackGroup.position.y = 0.16;
      for (const m of wasteMeshes) m.visible = false;
    },
    getColliderBox(target: THREE.Box3) {
      const p = root.position;
      const r = 0.35;
      return target.set(
        new THREE.Vector3(p.x - r, p.y, p.z - r),
        new THREE.Vector3(p.x + r, p.y + 0.95, p.z + r)
      );
    },
  };

  return bin;
}

export interface PlatformTransportCart3D {
  root: THREE.Group;
  cargoAnchor: THREE.Group;
  frontWheels: THREE.Object3D[];
  rearCasterSwivels: THREE.Group[];
  handleWorldPos: (target: THREE.Vector3) => THREE.Vector3;
  loadedBoxIds: string[];
  slotBoxIds: Array<string | null>;
  isPushedByPaulao: boolean;
  halfWidthM: number;
  halfLengthM: number;
  setPose: (x: number, y: number, z: number, yawRad: number) => void;
  updateWheelKinematics: (linearSpeedMps: number, angularVelRadPerSec: number, dt: number) => void;
  findFirstFreeSlotIndex: () => number;
  attachBoxToSlot: (
    box: CardboardBoxEntity,
    allBoxes: ReadonlyArray<CardboardBoxEntity>,
    isOpened?: boolean
  ) => number;
  detachBoxFromSlot: (
    box: CardboardBoxEntity,
    allBoxes: ReadonlyArray<CardboardBoxEntity>
  ) => boolean;
  computeSlotLocalTransform: (
    slotIndex: number,
    spec: CardboardBoxSpec,
    existingBoxes: ReadonlyArray<CardboardBoxEntity>
  ) => { x: number; y: number; z: number; rotY: number };
  getColliderBox: (target: THREE.Box3) => THREE.Box3;
  reset: (x: number, y: number, z: number, yawRad: number) => void;
}

/**
 * Builds a realistic composite 4-wheel industrial platform transport cart (Carrinho Plataforma)
 * with anti-slip deck, rubber bumper trim, tubular steel push handlebar, foam grip,
 * 2 fixed front casters, and 2 swiveling rear casters.
 * Local +Z = forward push direction; handle is at local -Z so Paulão stands behind -Z pushing +Z.
 */
export function createPlatformTransportCart3D(): PlatformTransportCart3D {
  const root = new THREE.Group();
  root.name = 'jobsite_platform_transport_cart';

  const deckW = 0.56;
  const deckL = 0.84;
  const deckThick = 0.05;
  const deckCenterY = CART_DECK_TOP_Y - deckThick * 0.5;

  const deckTex = createCartDeckTexture();
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x2c4257,
    map: deckTex ?? undefined,
    roughness: 0.52,
    metalness: 0.42,
  });
  const bumperMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.88,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.26,
    metalness: 0.82,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.86,
    metalness: 0.02,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e2025,
    roughness: 0.9,
    metalness: 0.04,
  });
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.36,
    metalness: 0.22,
  });

  // 1. Main steel platform deck
  const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(deckW, deckThick, deckL), deckMat);
  deckMesh.position.set(0, deckCenterY, 0);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  root.add(deckMesh);

  // 2. Perimeter rubber impact bumper
  const bumperFront = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.024, 0.04, 0.024), bumperMat);
  bumperFront.position.set(0, deckCenterY, deckL * 0.5 + 0.008);
  const bumperBack = bumperFront.clone();
  bumperBack.position.z = -deckL * 0.5 - 0.008;
  const bumperLeft = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.04, deckL + 0.024), bumperMat);
  bumperLeft.position.set(-deckW * 0.5 - 0.008, deckCenterY, 0);
  const bumperRight = bumperLeft.clone();
  bumperRight.position.x = deckW * 0.5 + 0.008;
  root.add(bumperFront, bumperBack, bumperLeft, bumperRight);

  // 3. Tubular steel upright push handlebar at rear (-Z)
  const handleZ = -deckL * 0.5 + 0.045;
  const handleTopY = 0.94;
  const postHeight = handleTopY - CART_DECK_TOP_Y;
  const postSpacingX = deckW * 0.41;

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, postHeight, 12), steelMat);
    post.position.set(side * postSpacingX, CART_DECK_TOP_Y + postHeight * 0.5, handleZ);
    post.castShadow = true;
    root.add(post);

    // Base gusset bracket
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.08, 0.075), bumperMat);
    gusset.position.set(side * postSpacingX, CART_DECK_TOP_Y + 0.036, handleZ + 0.018);
    root.add(gusset);
  }

  // Horizontal mid cross-brace & top foam push grip
  const midBrace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, postSpacingX * 2, 10),
    steelMat
  );
  midBrace.rotation.z = Math.PI * 0.5;
  midBrace.position.set(0, CART_DECK_TOP_Y + postHeight * 0.52, handleZ);
  root.add(midBrace);

  const topBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, postSpacingX * 2 + 0.03, 12),
    steelMat
  );
  topBar.rotation.z = Math.PI * 0.5;
  topBar.position.set(0, handleTopY, handleZ);
  topBar.castShadow = true;
  root.add(topBar);

  const foamGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, postSpacingX * 1.65, 14),
    gripMat
  );
  foamGrip.rotation.z = Math.PI * 0.5;
  foamGrip.position.set(0, handleTopY, handleZ);
  foamGrip.castShadow = true;
  root.add(foamGrip);

  // 4. Four caster wheel assemblies (2 fixed front +Z, 2 swiveling rear -Z)
  const wheelMeshes: THREE.Object3D[] = [];
  const rearCasterPivots: THREE.Group[] = [];

  const wheelPositions: Array<{ x: number; z: number; swivel: boolean }> = [
    { x: -deckW * 0.37, z: deckL * 0.36, swivel: false },
    { x: deckW * 0.37, z: deckL * 0.36, swivel: false },
    { x: -deckW * 0.37, z: -deckL * 0.36, swivel: true },
    { x: deckW * 0.37, z: -deckL * 0.36, swivel: true },
  ];

  for (const wp of wheelPositions) {
    const casterPivot = new THREE.Group();
    casterPivot.position.set(wp.x, deckCenterY - deckThick * 0.5, wp.z);
    root.add(casterPivot);
    if (wp.swivel) rearCasterPivots.push(casterPivot);

    const forkPlate = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.012, 0.068), steelMat);
    forkPlate.position.set(0, -0.006, 0);
    casterPivot.add(forkPlate);

    for (const s of [-1, 1]) {
      const forkLeg = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.024), steelMat);
      forkLeg.position.set(s * 0.024, -0.042, 0);
      casterPivot.add(forkLeg);
    }

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, -(deckCenterY - deckThick * 0.5 - CART_WHEEL_RADIUS), 0);
    casterPivot.add(wheelGroup);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(CART_WHEEL_RADIUS, CART_WHEEL_RADIUS, 0.032, 18),
      tireMat
    );
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(CART_WHEEL_RADIUS * 0.54, CART_WHEEL_RADIUS * 0.54, 0.036, 14),
      hubMat
    );
    hub.rotation.z = Math.PI * 0.5;
    wheelGroup.add(hub);

    wheelMeshes.push(wheelGroup);
  }

  // 5. Cargo anchor directly on deck top surface (y = CART_DECK_TOP_Y)
  const cargoAnchor = new THREE.Group();
  cargoAnchor.name = 'cart_cargo_anchor';
  cargoAnchor.position.set(0, CART_DECK_TOP_Y, 0.04);
  root.add(cargoAnchor);

  // 6. Subtle contact shadow plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(deckW + 0.14, deckL + 0.14),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.y = 0.003;
  root.add(shadowPlane);

  const handleLocal = new THREE.Vector3(0, handleTopY, handleZ);
  let wheelSpinRad = 0;
  let rearSwivelYaw = 0;

  // 6 fixed hierarchical slots on deck: 2 columns (front +Z / rear -Z) × 3 clean stacked layers
  const slotBoxIds: Array<string | null> = new Array<string | null>(MAX_CART_BOX_SLOTS).fill(null);

  const computeSlotLocalTransform = (
    slotIndex: number,
    _spec: CardboardBoxSpec,
    existingBoxes: ReadonlyArray<CardboardBoxEntity>
  ): { x: number; y: number; z: number; rotY: number } => {
    const clampedIdx = Math.max(0, Math.min(MAX_CART_BOX_SLOTS - 1, slotIndex));
    const col = clampedIdx % 2; // 0 = front half (+Z), 1 = rear half (-Z)
    const layer = Math.floor(clampedIdx / 2); // 0, 1, 2
    const zCoord = col === 0 ? 0.19 : -0.19;

    // Exact stacked height from lower boxes occupying the same column (zero loose physics, zero jitter)
    let baseY = 0;
    for (let i = 0; i < existingBoxes.length; i++) {
      const b = existingBoxes[i];
      if (
        b.cartSlotIndex !== null &&
        b.cartSlotIndex % 2 === col &&
        Math.floor(b.cartSlotIndex / 2) < layer
      ) {
        baseY += b.spec.h;
      }
    }
    return {
      x: 0,
      y: baseY,
      z: zCoord,
      rotY: 0,
    };
  };

  const syncLoadedBoxIdsFromSlots = () => {
    cart.loadedBoxIds.length = 0;
    for (let i = 0; i < MAX_CART_BOX_SLOTS; i++) {
      const bid = slotBoxIds[i];
      if (bid) cart.loadedBoxIds.push(bid);
    }
  };

  const repackColumnSlots = (col: number, allBoxes: ReadonlyArray<CardboardBoxEntity>) => {
    const columnBoxes: CardboardBoxEntity[] = [];
    for (let layer = 0; layer < MAX_CART_BOX_SLOTS / 2; layer++) {
      const sIdx = layer * 2 + col;
      const bid = slotBoxIds[sIdx];
      slotBoxIds[sIdx] = null;
      if (!bid) continue;
      const found = allBoxes.find((b) => b.id === bid);
      if (found) columnBoxes.push(found);
    }

    let accumY = 0;
    const zCoord = col === 0 ? 0.19 : -0.19;
    for (let layer = 0; layer < columnBoxes.length; layer++) {
      const b = columnBoxes[layer];
      const nextSlot = layer * 2 + col;
      slotBoxIds[nextSlot] = b.id;
      b.cartSlotIndex = nextSlot;
      if (b.root.parent !== cargoAnchor) {
        b.root.parent?.remove(b.root);
        cargoAnchor.add(b.root);
      }
      b.root.position.set(0, accumY, zCoord);
      b.root.rotation.set(0, 0, 0);
      accumY += b.spec.h;
    }
    syncLoadedBoxIdsFromSlots();
  };

  const cart: PlatformTransportCart3D = {
    root,
    cargoAnchor,
    frontWheels: wheelMeshes.slice(0, 2),
    rearCasterSwivels: rearCasterPivots,
    handleWorldPos(target: THREE.Vector3) {
      root.updateWorldMatrix(true, false);
      return target.copy(handleLocal).applyMatrix4(root.matrixWorld);
    },
    loadedBoxIds: [],
    slotBoxIds,
    isPushedByPaulao: false,
    halfWidthM: deckW * 0.5 + 0.03,
    halfLengthM: deckL * 0.5 + 0.04,
    setPose(x, y, z, yawRad) {
      root.position.set(x, y, z);
      root.rotation.y = yawRad;
    },
    updateWheelKinematics(linearSpeedMps: number, angularVelRadPerSec: number, dt: number) {
      wheelSpinRad += (linearSpeedMps * dt) / CART_WHEEL_RADIUS;
      for (const w of wheelMeshes) {
        w.rotation.x = wheelSpinRad;
      }
      const targetSwivel = THREE.MathUtils.clamp(-angularVelRadPerSec * 0.28, -0.58, 0.58);
      rearSwivelYaw = THREE.MathUtils.damp(rearSwivelYaw, targetSwivel, 9.5, dt);
      for (const piv of rearCasterPivots) {
        piv.rotation.y = rearSwivelYaw;
      }
    },
    findFirstFreeSlotIndex(): number {
      for (let i = 0; i < MAX_CART_BOX_SLOTS; i++) {
        if (slotBoxIds[i] === null) return i;
      }
      return -1;
    },
    attachBoxToSlot(
      box: CardboardBoxEntity,
      allBoxes: ReadonlyArray<CardboardBoxEntity>,
      isOpened = false
    ): number {
      const slotIdx = cart.findFirstFreeSlotIndex();
      if (slotIdx < 0) return -1;

      const existingOnCart = allBoxes.filter(
        (b) => b.id !== box.id && b.cartSlotIndex !== null && slotBoxIds[b.cartSlotIndex] === b.id
      );
      const slotTr = computeSlotLocalTransform(slotIdx, box.spec, existingOnCart);
      box.root.parent?.remove(box.root);
      cargoAnchor.add(box.root);
      box.root.position.set(slotTr.x, slotTr.y, slotTr.z);
      box.root.rotation.set(0, slotTr.rotY, 0);
      box.cartSlotIndex = slotIdx;
      box.status = isOpened ? 'empty_on_cart' : 'sealed_on_cart';
      slotBoxIds[slotIdx] = box.id;
      syncLoadedBoxIdsFromSlots();
      return slotIdx;
    },
    detachBoxFromSlot(
      box: CardboardBoxEntity,
      allBoxes: ReadonlyArray<CardboardBoxEntity>
    ): boolean {
      let foundIdx = -1;
      for (let i = 0; i < MAX_CART_BOX_SLOTS; i++) {
        if (slotBoxIds[i] === box.id) {
          foundIdx = i;
          break;
        }
      }
      if (foundIdx < 0) {
        const legacyIdx = cart.loadedBoxIds.indexOf(box.id);
        if (legacyIdx >= 0) cart.loadedBoxIds.splice(legacyIdx, 1);
        box.cartSlotIndex = null;
        return legacyIdx >= 0;
      }
      const col = foundIdx % 2;
      slotBoxIds[foundIdx] = null;
      box.cartSlotIndex = null;
      repackColumnSlots(col, allBoxes);
      return true;
    },
    computeSlotLocalTransform,
    getColliderBox(target: THREE.Box3) {
      const p = root.position;
      const cosY = Math.abs(Math.cos(root.rotation.y));
      const sinY = Math.abs(Math.sin(root.rotation.y));
      const extX = cart.halfWidthM * cosY + cart.halfLengthM * sinY;
      const extZ = cart.halfWidthM * sinY + cart.halfLengthM * cosY;
      return target.set(
        new THREE.Vector3(p.x - extX, p.y, p.z - extZ),
        new THREE.Vector3(p.x + extX, p.y + 1.05, p.z + extZ)
      );
    },
    reset(x, y, z, yawRad) {
      slotBoxIds.fill(null);
      cart.loadedBoxIds.length = 0;
      cart.isPushedByPaulao = false;
      wheelSpinRad = 0;
      rearSwivelYaw = 0;
      for (const w of wheelMeshes) w.rotation.x = 0;
      for (const piv of rearCasterPivots) piv.rotation.y = 0;
      cart.setPose(x, y, z, yawRad);
    },
  };

  return cart;
}

export interface CartWallSlideParams {
  currentX: number;
  currentZ: number;
  targetX: number;
  targetZ: number;
  halfExtX: number;
  halfExtZ: number;
  floorY: number;
  cartHeight?: number;
  roomBounds?: { minX: number; maxX: number; minZ: number; maxZ: number } | null;
  clampWalkable?: ((x: number, z: number, hw: number, hd: number) => { x: number; z: number }) | null;
  colliders: ReadonlyArray<THREE.Box3>;
}

export interface CartWallSlideResult {
  x: number;
  z: number;
  collidedX: boolean;
  collidedZ: boolean;
}

const _cartSlideScratchBox = new THREE.Box3();

/**
 * Resolves smooth single-AABB collision with lateral wall-slide and corner push-out
 * for the platform cart + stacked cargo assembly so it glides cleanly past walls,
 * workbench corners, pallet edges, and trash bins without snagging or clipping.
 */
export function resolveCartWallSlideStep(params: CartWallSlideParams): CartWallSlideResult {
  const {
    currentX,
    currentZ,
    targetX,
    targetZ,
    halfExtX,
    halfExtZ,
    floorY,
    cartHeight = 1.02,
    roomBounds,
    clampWalkable,
    colliders,
  } = params;

  const clampPos = (x: number, z: number): { x: number; z: number } => {
    if (clampWalkable) {
      return clampWalkable(x, z, halfExtX, halfExtZ);
    }
    if (roomBounds) {
      const minX = roomBounds.minX + halfExtX;
      const maxX = roomBounds.maxX - halfExtX;
      const minZ = roomBounds.minZ + halfExtZ;
      const maxZ = roomBounds.maxZ - halfExtZ;
      return {
        x: minX <= maxX ? THREE.MathUtils.clamp(x, minX, maxX) : x,
        z: minZ <= maxZ ? THREE.MathUtils.clamp(z, minZ, maxZ) : z,
      };
    }
    return { x, z };
  };

  const overlapsAny = (cx: number, cz: number): THREE.Box3 | null => {
    _cartSlideScratchBox.min.set(cx - halfExtX, floorY + 0.04, cz - halfExtZ);
    _cartSlideScratchBox.max.set(cx + halfExtX, floorY + cartHeight, cz + halfExtZ);
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      if (!box || box.isEmpty()) continue;
      if (_cartSlideScratchBox.intersectsBox(box)) {
        return box;
      }
    }
    return null;
  };

  const clampedTarget = clampPos(targetX, targetZ);
  const clampedBoundX = Math.abs(clampedTarget.x - targetX) > 1e-4;
  const clampedBoundZ = Math.abs(clampedTarget.z - targetZ) > 1e-4;

  // 1. Direct diagonal step if completely unobstructed
  if (!overlapsAny(clampedTarget.x, clampedTarget.z)) {
    return {
      x: clampedTarget.x,
      z: clampedTarget.z,
      collidedX: clampedBoundX,
      collidedZ: clampedBoundZ,
    };
  }

  // 2. Axis-separated wall-slide (X first, then Z)
  let resolvedX = currentX;
  let resolvedZ = currentZ;
  let collidedX = clampedBoundX;
  let collidedZ = clampedBoundZ;

  const candX = clampPos(clampedTarget.x, resolvedZ);
  if (!overlapsAny(candX.x, resolvedZ)) {
    resolvedX = candX.x;
  } else {
    collidedX = true;
  }

  const candZ = clampPos(resolvedX, clampedTarget.z);
  if (!overlapsAny(resolvedX, candZ.z)) {
    resolvedZ = candZ.z;
  } else {
    collidedZ = true;
  }

  // 3. Gentle corner depenetration if both axes were pinched or cart rotated near a corner
  const hitBox = overlapsAny(resolvedX, resolvedZ);
  if (hitBox) {
    const cartMinX = resolvedX - halfExtX;
    const cartMaxX = resolvedX + halfExtX;
    const cartMinZ = resolvedZ - halfExtZ;
    const cartMaxZ = resolvedZ + halfExtZ;
    const pushLeft = hitBox.min.x - cartMaxX;
    const pushRight = hitBox.max.x - cartMinX;
    const pushNegZ = hitBox.min.z - cartMaxZ;
    const pushPosZ = hitBox.max.z - cartMinZ;
    const bestX = Math.abs(pushLeft) < Math.abs(pushRight) ? pushLeft : pushRight;
    const bestZ = Math.abs(pushNegZ) < Math.abs(pushPosZ) ? pushNegZ : pushPosZ;
    const eps = 0.008;

    let nudgedX = resolvedX;
    let nudgedZ = resolvedZ;
    if (Math.abs(bestX) < Math.abs(bestZ)) {
      nudgedX += bestX + Math.sign(bestX || 1) * eps;
    } else {
      nudgedZ += bestZ + Math.sign(bestZ || 1) * eps;
    }
    const clampedNudged = clampPos(nudgedX, nudgedZ);
    if (!overlapsAny(clampedNudged.x, clampedNudged.z)) {
      resolvedX = clampedNudged.x;
      resolvedZ = clampedNudged.z;
    }
  }

  return {
    x: resolvedX,
    z: resolvedZ,
    collidedX,
    collidedZ,
  };
}

// =============================================================================
// PALETE DE MADEIRA COM GALÕES 2:1 E LONA PRETA PROTETORA DA ÁREA DE RECUO
// =============================================================================

export interface WoodenPalletBuildResult {
  palletGroup: THREE.Group;
  slotGroups: Map<string, THREE.Group>;
  slotHitMeshes: THREE.Mesh[];
  baseHitMesh: THREE.Mesh;
}

const PALLET_DEFAULT_W = 1.72;
const PALLET_DEFAULT_D = 1.16;
const PALLET_DEFAULT_DECK_TOP_Y = 0.022 + 0.095 + 0.024;

export function createWoodenPalletWithGallons3D(
  logistics: JobsiteLogisticsState,
  opts?: {
    glbResinA?: THREE.Object3D | null;
    glbHardenerB?: THREE.Object3D | null;
  }
): WoodenPalletBuildResult {
  const palletGroup = new THREE.Group();
  palletGroup.name = 'wooden_pallet_gallons_group';

  const palletW = 1.72;
  const palletD = 1.16;
  const bottomRunnerH = 0.022;
  const blockH = 0.095;
  const topSlatH = 0.024;
  const deckTopY = bottomRunnerH + blockH + topSlatH;

  palletGroup.userData.palletW = palletW;
  palletGroup.userData.palletD = palletD;
  palletGroup.userData.defaultDeckTopY = deckTopY;
  palletGroup.userData.activeDeckTopY = deckTopY;

  // Estrutura procedural agrupada em subgrupo dedicado para remoção limpa quando o palete GLB é montado
  const proceduralStructure = new THREE.Group();
  proceduralStructure.name = 'procedural_wooden_pallet_structure';

  const woodMainMat = new THREE.MeshStandardMaterial({
    color: 0xa47b4e,
    roughness: 0.86,
    metalness: 0.02,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x856039,
    roughness: 0.9,
    metalness: 0.02,
  });

  // 3 longarinas inferiores
  for (const rz of [-palletD * 0.42, 0, palletD * 0.42]) {
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(palletW, bottomRunnerH, 0.13),
      woodDarkMat
    );
    runner.position.set(0, bottomRunnerH * 0.5, rz);
    runner.castShadow = true;
    runner.receiveShadow = true;
    proceduralStructure.add(runner);
  }

  // 9 blocos estruturais de apoio (3 x 3)
  const blockXCoords = [-palletW * 0.43, 0, palletW * 0.43];
  const blockZCoords = [-palletD * 0.42, 0, palletD * 0.42];
  for (const bx of blockXCoords) {
    for (const bz of blockZCoords) {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, blockH, 0.13),
        woodDarkMat
      );
      block.position.set(bx, bottomRunnerH + blockH * 0.5, bz);
      block.castShadow = true;
      block.receiveShadow = true;
      proceduralStructure.add(block);
    }
  }

  // 7 ripas superiores do estrado
  const slatCount = 7;
  for (let i = 0; i < slatCount; i++) {
    const frac = slatCount > 1 ? i / (slatCount - 1) : 0.5;
    const sz = -palletD * 0.44 + frac * (palletD * 0.88);
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(palletW, topSlatH, 0.128),
      i % 2 === 0 ? woodMainMat : woodDarkMat
    );
    slat.position.set(0, bottomRunnerH + blockH + topSlatH * 0.5, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    proceduralStructure.add(slat);
  }
  palletGroup.add(proceduralStructure);

  // Galões organizados lado a lado: Comp. A no lado esquerdo (-X), Comp. B no lado direito (+X)
  const colPositionsX = [-0.56, 0.0, 0.56]; // Preserva referência
  const rowPositionsZ = [-0.34, 0.0, 0.34];
  const slotGroups = new Map<string, THREE.Group>();
  const slotHitMeshes: THREE.Mesh[] = [];

  for (const slot of logistics.palletSlots) {
    const isA = slot.component === 'A';
    // Lado a lado: Comp. A no lado esquerdo (-0.44m), Comp. B no lado direito (+0.44m)
    const px = isA ? -0.44 : 0.44;
    const pz = rowPositionsZ[slot.col] ?? 0;
    const builtGallon = createDetailedGallonMesh3D(slot.component, {
      glbModel: isA ? opts?.glbResinA ?? null : opts?.glbHardenerB ?? null,
      slotId: slot.id,
    });
    builtGallon.group.name = `pallet_gallon_slot_${slot.id}`;
    builtGallon.group.position.set(px, deckTopY, pz);
    builtGallon.group.visible = !slot.taken;
    builtGallon.group.userData.isPalletGallonSlot = true;
    builtGallon.group.userData.defaultDeckTopY = deckTopY;
    builtGallon.group.userData.palletSlotId = slot.id;
    builtGallon.group.userData.palletComponent = slot.component;
    builtGallon.hitMesh.userData.palletSlotId = slot.id;
    builtGallon.hitMesh.userData.palletComponent = slot.component;
    palletGroup.add(builtGallon.group);
    slotGroups.set(slot.id, builtGallon.group);
    slotHitMeshes.push(builtGallon.hitMesh);
  }

  const baseHitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(palletW, deckTopY + 0.08, palletD),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  baseHitMesh.name = 'wooden_pallet_base_hitbox';
  baseHitMesh.position.set(0, (deckTopY + 0.08) * 0.5, 0);
  palletGroup.add(baseHitMesh);

  return {
    palletGroup,
    slotGroups,
    slotHitMeshes,
    baseHitMesh,
  };
}

function computeLocalBox3RelativeTo(
  target: THREE.Object3D,
  relativeTo: THREE.Object3D
): THREE.Box3 {
  relativeTo.updateMatrixWorld(true);
  target.updateMatrixWorld(true);
  const invRef = new THREE.Matrix4().copy(relativeTo.matrixWorld).invert();
  const meshToRef = new THREE.Matrix4();
  const localBox = new THREE.Box3();
  const tmpMeshBox = new THREE.Box3();

  target.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundingBox) {
      mesh.geometry.computeBoundingBox();
    }
    if (!mesh.geometry.boundingBox || mesh.geometry.boundingBox.isEmpty()) return;
    meshToRef.multiplyMatrices(invRef, mesh.matrixWorld);
    tmpMeshBox.copy(mesh.geometry.boundingBox).applyMatrix4(meshToRef);
    localBox.union(tmpMeshBox);
  });

  return localBox;
}

/**
 * Encaixa um palete .GLB realista exatamente no lugar do palete procedural sob os galões:
 * - Oculta a estrutura procedural de madeira
 * - Ativa castShadow e receiveShadow em todas as malhas do .GLB
 * - Ajusta orientação, escala e base pela Box3 local (invariante à rotação da sala) para apoiar rente à lona preta
 * - Reposiciona todos os slots de galões exatamente no topo (Box3.max.y) sem flutuar nem afundar
 */
export function fitGlbPalletIntoWoodenPalletGroup(
  palletGroup: THREE.Group,
  glbWrapper: THREE.Group,
  glbRoot: THREE.Object3D
): number {
  const targetW =
    typeof palletGroup.userData.palletW === 'number' && palletGroup.userData.palletW > 0.2
      ? palletGroup.userData.palletW
      : PALLET_DEFAULT_W;
  const targetD =
    typeof palletGroup.userData.palletD === 'number' && palletGroup.userData.palletD > 0.2
      ? palletGroup.userData.palletD
      : PALLET_DEFAULT_D;
  const defaultDeckTopY =
    typeof palletGroup.userData.defaultDeckTopY === 'number'
      ? palletGroup.userData.defaultDeckTopY
      : PALLET_DEFAULT_DECK_TOP_Y;

  // Oculta completamente o palete procedural antigo
  const procStruct = palletGroup.getObjectByName('procedural_wooden_pallet_structure');
  if (procStruct) {
    procStruct.visible = false;
  }

  // Garante sombras realistas no palete GLB
  glbRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  // Usa subgrupo de encaixe interno ao wrapper para não interferir no transform manual do usuário
  let fitGroup = glbWrapper.getObjectByName('glb_pallet_box3_fit_group') as THREE.Group | undefined;
  if (!fitGroup) {
    fitGroup = new THREE.Group();
    fitGroup.name = 'glb_pallet_box3_fit_group';
    glbWrapper.add(fitGroup);
  }
  if (glbRoot.parent !== fitGroup) {
    fitGroup.add(glbRoot);
  }

  // Reseta transform do subgrupo de ajuste e mede a Box3 local bruta do modelo GLB
  fitGroup.position.set(0, 0, 0);
  fitGroup.rotation.set(0, 0, 0);
  fitGroup.scale.set(1, 1, 1);

  const rawBox = computeLocalBox3RelativeTo(glbRoot, fitGroup);
  const rawSize = rawBox.getSize(new THREE.Vector3());

  if (!rawBox.isEmpty() && rawSize.x > 1e-4 && rawSize.y > 1e-4 && rawSize.z > 1e-4) {
    // Alinha o lado maior do palete GLB com o eixo X (1.72m) e o menor com Z (1.16m)
    if (rawSize.z > rawSize.x * 1.08) {
      fitGroup.rotation.y = Math.PI * 0.5;
    }

    const orientedBox = computeLocalBox3RelativeTo(fitGroup, glbWrapper);
    const orientedSize = orientedBox.getSize(new THREE.Vector3());

    const horizontalMarginScale = 1.08;
    const baseScaleX = orientedSize.x > 1e-4 ? targetW / orientedSize.x : 1;
    const baseScaleZ = orientedSize.z > 1e-4 ? targetD / orientedSize.z : 1;
    const scaleX = baseScaleX * horizontalMarginScale;
    const scaleZ = baseScaleZ * horizontalMarginScale;
    const horizAvg = (baseScaleX + baseScaleZ) * 0.5;
    const projectedH = orientedSize.y * horizAvg;
    const clampedH = THREE.MathUtils.clamp(projectedH, 0.125, 0.175);
    const scaleY =
      projectedH >= 0.11 && projectedH <= 0.195
        ? horizAvg
        : orientedSize.y > 1e-4
          ? clampedH / orientedSize.y
          : horizAvg;

    fitGroup.scale.set(scaleX, scaleY, scaleZ);

    // Centraliza X/Z em (0, 0) e assenta a base exatamente sobre a superfície da lona (+0.007m)
    const localInWrapper = computeLocalBox3RelativeTo(fitGroup, glbWrapper);
    const localCenter = localInWrapper.getCenter(new THREE.Vector3());

    const tarpContactY = 0.007;
    fitGroup.position.set(
      -localCenter.x,
      tarpContactY - localInWrapper.min.y,
      -localCenter.z
    );
  }

  // Calcula o topo exato (Box3.max.y) no espaço local de palletGroup
  const localPalletBox = computeLocalBox3RelativeTo(glbWrapper, palletGroup);
  let deckTopY = defaultDeckTopY;
  if (!localPalletBox.isEmpty() && Number.isFinite(localPalletBox.max.y) && localPalletBox.max.y > 0.04) {
    deckTopY = THREE.MathUtils.clamp(localPalletBox.max.y, 0.04, 0.55);
  }

  palletGroup.userData.activeDeckTopY = deckTopY;

  // Reposiciona todos os 6 galões exatamente sobre o topo do palete GLB
  for (const child of palletGroup.children) {
    if (child.userData?.isPalletGallonSlot === true || child.name.startsWith('pallet_gallon_slot_')) {
      child.position.y = deckTopY;
    }
  }

  // Atualiza a hitbox base para acompanhar a altura real do palete GLB
  const baseHitMesh = palletGroup.getObjectByName('wooden_pallet_base_hitbox');
  if (baseHitMesh) {
    const baseH = deckTopY + 0.08;
    const defaultBaseH = defaultDeckTopY + 0.08;
    baseHitMesh.scale.y = defaultBaseH > 1e-4 ? baseH / defaultBaseH : 1;
    baseHitMesh.position.y = baseH * 0.5;
  }

  return deckTopY;
}

/**
 * Restaura o palete procedural e a altura padrão dos galões caso o palete GLB seja removido.
 */
export function restoreProceduralPalletInWoodenPalletGroup(palletGroup: THREE.Group): void {
  const defaultDeckTopY =
    typeof palletGroup.userData.defaultDeckTopY === 'number'
      ? palletGroup.userData.defaultDeckTopY
      : PALLET_DEFAULT_DECK_TOP_Y;

  const procStruct = palletGroup.getObjectByName('procedural_wooden_pallet_structure');
  if (procStruct) {
    procStruct.visible = true;
  }

  palletGroup.userData.activeDeckTopY = defaultDeckTopY;

  for (const child of palletGroup.children) {
    if (child.userData?.isPalletGallonSlot === true || child.name.startsWith('pallet_gallon_slot_')) {
      child.position.y = defaultDeckTopY;
    }
  }

  const baseHitMesh = palletGroup.getObjectByName('wooden_pallet_base_hitbox');
  if (baseHitMesh) {
    baseHitMesh.scale.y = 1;
    baseHitMesh.position.y = (defaultDeckTopY + 0.08) * 0.5;
  }
}

export function syncPalletGallonSlotsVisibility(
  slotGroups: Map<string, THREE.Group>,
  logistics: JobsiteLogisticsState
): void {
  for (const slot of logistics.palletSlots) {
    const grp = slotGroups.get(slot.id);
    if (grp) {
      grp.visible = !slot.taken;
    }
  }
}

// =============================================================================
// TEXTURAS PROCEDURAIS REALISTAS DE OBRA: LONA PRETA USADA & PAPELÃO KRAFT
// =============================================================================

interface ProceduralPbrTextureSet {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

let cachedWornTarpTextures: ProceduralPbrTextureSet | null = null;
let cachedKraftCardboardTextures: ProceduralPbrTextureSet | null = null;

function createSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createWornJobsiteTarpTextures(): ProceduralPbrTextureSet | null {
  if (typeof document === 'undefined') return null;
  if (cachedWornTarpTextures) return cachedWornTarpTextures;

  const size = 1024;
  const rand = createSeededRand(74219);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (!cCtx || !rCtx || !bCtx) return null;

  // 1. Base de polietileno preto fosco/acinzentado desgastado (sem preto chapado)
  cCtx.fillStyle = '#1f2227';
  cCtx.fillRect(0, 0, size, size);

  // Rugosidade base do plástico gasto (~0.55 => valor 140)
  rCtx.fillStyle = 'rgb(142, 142, 142)';
  rCtx.fillRect(0, 0, size, size);

  // Altura neutra no bump
  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, size, size);

  // 2. Variação orgânica de brilho/desgaste no plástico
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 70 + rand() * 190;
    const isLighter = rand() > 0.45;
    const cg = cCtx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    cg.addColorStop(0, isLighter ? 'rgba(54, 58, 65, 0.24)' : 'rgba(18, 20, 24, 0.22)');
    cg.addColorStop(1, 'rgba(31, 34, 39, 0)');
    cCtx.fillStyle = cg;
    cCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const rg = rCtx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    rg.addColorStop(0, isLighter ? 'rgba(128, 128, 128, 0.35)' : 'rgba(165, 165, 165, 0.30)');
    rg.addColorStop(1, 'rgba(142, 142, 142, 0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // 3. Vincos de dobra de fábrica (grade de dobras + vincos diagonais sutis)
  const vFolds = [0.20, 0.41, 0.62, 0.82];
  const hFolds = [0.25, 0.51, 0.77];

  const drawFoldCrease = (x1: number, y1: number, x2: number, y2: number, strength: number) => {
    // Sombra do sulco + filete de brilho na crista do vinco
    cCtx.save();
    cCtx.strokeStyle = `rgba(10, 12, 15, ${0.42 * strength})`;
    cCtx.lineWidth = 3.5;
    cCtx.beginPath();
    cCtx.moveTo(x1, y1);
    cCtx.lineTo(x2, y2);
    cCtx.stroke();

    cCtx.strokeStyle = `rgba(110, 116, 126, ${0.28 * strength})`;
    cCtx.lineWidth = 1.6;
    cCtx.beginPath();
    cCtx.moveTo(x1 + 2.5, y1 + 2.0);
    cCtx.lineTo(x2 + 2.5, y2 + 2.0);
    cCtx.stroke();
    cCtx.restore();

    // Bump: vale escuro + crista clara
    bCtx.save();
    bCtx.strokeStyle = `rgba(72, 72, 72, ${0.65 * strength})`;
    bCtx.lineWidth = 4.5;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();
    bCtx.strokeStyle = `rgba(198, 198, 198, ${0.58 * strength})`;
    bCtx.lineWidth = 2.4;
    bCtx.beginPath();
    bCtx.moveTo(x1 + 3, y1 + 2.5);
    bCtx.lineTo(x2 + 3, y2 + 2.5);
    bCtx.stroke();
    bCtx.restore();

    // Rugosidade ligeiramente menor no vinco plástico tensionado (~0.48)
    rCtx.save();
    rCtx.strokeStyle = `rgba(122, 122, 122, ${0.45 * strength})`;
    rCtx.lineWidth = 5;
    rCtx.beginPath();
    rCtx.moveTo(x1, y1);
    rCtx.lineTo(x2, y2);
    rCtx.stroke();
    rCtx.restore();
  };

  for (const fx of vFolds) {
    const px = fx * size;
    drawFoldCrease(px + (rand() - 0.5) * 14, 0, px + (rand() - 0.5) * 14, size, 0.9);
  }
  for (const fy of hFolds) {
    const py = fy * size;
    drawFoldCrease(0, py + (rand() - 0.5) * 14, size, py + (rand() - 0.5) * 14, 0.9);
  }
  // Pequenos vincos amassados diagonais
  for (let i = 0; i < 36; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const ang = rand() * Math.PI * 2;
    const len = 45 + rand() * 140;
    drawFoldCrease(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len, 0.42);
  }

  // 4. Poeira esbranquiçada reforçada de lixamento (mais densa na área central de trabalho e circulação)
  const centralDustZones: Array<{ cx: number; cy: number; rx: number; ry: number; a: number }> = [
    { cx: size * 0.50, cy: size * 0.54, rx: size * 0.34, ry: size * 0.28, a: 0.24 },
    { cx: size * 0.42, cy: size * 0.62, rx: size * 0.26, ry: size * 0.22, a: 0.21 },
    { cx: size * 0.62, cy: size * 0.48, rx: size * 0.24, ry: size * 0.20, a: 0.19 },
    { cx: size * 0.36, cy: size * 0.44, rx: size * 0.20, ry: size * 0.18, a: 0.16 },
  ];
  for (const cz of centralDustZones) {
    cCtx.save();
    cCtx.translate(cz.cx, cz.cy);
    cCtx.scale(1, cz.ry / cz.rx);
    const cg = cCtx.createRadialGradient(0, 0, cz.rx * 0.08, 0, 0, cz.rx);
    cg.addColorStop(0, `rgba(220, 216, 206, ${cz.a})`);
    cg.addColorStop(0.55, `rgba(198, 194, 186, ${cz.a * 0.52})`);
    cg.addColorStop(1, 'rgba(190, 187, 180, 0)');
    cCtx.fillStyle = cg;
    cCtx.beginPath();
    cCtx.arc(0, 0, cz.rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    rCtx.save();
    rCtx.translate(cz.cx, cz.cy);
    rCtx.scale(1, cz.ry / cz.rx);
    const rg = rCtx.createRadialGradient(0, 0, cz.rx * 0.08, 0, 0, cz.rx);
    rg.addColorStop(0, 'rgba(236, 236, 236, 0.86)');
    rg.addColorStop(0.65, 'rgba(222, 222, 222, 0.48)');
    rg.addColorStop(1, 'rgba(220, 220, 220, 0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(0, 0, cz.rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  for (let i = 0; i < 62; i++) {
    // Distribuição concentrada no miolo de circulação com espalhamento orgânico até as bordas
    const towardCenter = i < 40;
    const dx = towardCenter ? size * (0.16 + rand() * 0.68) : rand() * size;
    const dy = towardCenter ? size * (0.18 + rand() * 0.68) : rand() * size;
    const rx = 50 + rand() * 145;
    const ry = 38 + rand() * 115;
    const dustAlpha = (towardCenter ? 0.12 : 0.07) + rand() * (towardCenter ? 0.19 : 0.14);

    cCtx.save();
    cCtx.translate(dx, dy);
    cCtx.rotate(rand() * Math.PI);
    cCtx.scale(1, ry / rx);
    const dg = cCtx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    dg.addColorStop(0, `rgba(218, 214, 205, ${dustAlpha})`);
    dg.addColorStop(0.55, `rgba(192, 188, 180, ${dustAlpha * 0.52})`);
    dg.addColorStop(1, 'rgba(184, 181, 175, 0)');
    cCtx.fillStyle = dg;
    cCtx.beginPath();
    cCtx.arc(0, 0, rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    // Poeira aumenta a rugosidade para ~0.90–0.94 (rgb 232..240)
    rCtx.save();
    rCtx.translate(dx, dy);
    rCtx.rotate(rand() * Math.PI);
    rCtx.scale(1, ry / rx);
    const rg = rCtx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    rg.addColorStop(0, `rgba(236, 236, 236, ${Math.min(0.92, dustAlpha * 3.8)})`);
    rg.addColorStop(1, 'rgba(236, 236, 236, 0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(0, 0, rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  // 5. Marcas sutis de arraste de baldes / galões / ferramentas
  for (let i = 0; i < 62; i++) {
    const sx = size * (0.12 + rand() * 0.76);
    const sy = size * (0.14 + rand() * 0.74);
    const ang = (rand() - 0.5) * 1.6;
    const len = 35 + rand() * 155;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;
    const alpha = 0.08 + rand() * 0.14;

    cCtx.save();
    cCtx.strokeStyle = `rgba(196, 193, 186, ${alpha})`;
    cCtx.lineWidth = 1.4 + rand() * 3.0;
    cCtx.lineCap = 'round';
    cCtx.beginPath();
    cCtx.moveTo(sx, sy);
    cCtx.lineTo(ex, ey);
    cCtx.stroke();
    cCtx.restore();

    rCtx.save();
    rCtx.strokeStyle = `rgba(226, 226, 226, ${alpha * 2.4})`;
    rCtx.lineWidth = 2.6;
    rCtx.beginPath();
    rCtx.moveTo(sx, sy);
    rCtx.lineTo(ex, ey);
    rCtx.stroke();
    rCtx.restore();
  }

  // 6. Pegadas sutis de bota empoeirada de obra na rota de circulação
  const drawDustyBootPrint = (bx: number, by: number, rot: number, alpha: number) => {
    const stampOn = (ctx: CanvasRenderingContext2D, fill: string) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(0, -14, 13, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 18, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(31, 34, 39, 0.38)';
      ctx.lineWidth = 2.2;
      for (let ry = -28; ry <= 24; ry += 7) {
        ctx.beginPath();
        ctx.moveTo(-12, ry);
        ctx.lineTo(12, ry);
        ctx.stroke();
      }
      ctx.restore();
    };
    stampOn(cCtx, `rgba(212, 207, 198, ${alpha})`);
    stampOn(rCtx, `rgba(236, 236, 236, ${Math.min(0.90, alpha * 3.6)})`);
  };

  for (let i = 0; i < 12; i++) {
    drawDustyBootPrint(
      size * (0.18 + rand() * 0.64),
      size * (0.20 + rand() * 0.64),
      rand() * Math.PI * 2,
      0.11 + rand() * 0.13
    );
  }

  // 7. Micro-grãos finos de pó branco de lixamento (maior concentração no centro)
  for (let i = 0; i < 4200; i++) {
    const centered = i < 2800;
    const px = centered
      ? size * (0.5 + (rand() + rand() - 1) * 0.44)
      : rand() * size;
    const py = centered
      ? size * (0.52 + (rand() + rand() - 1) * 0.44)
      : rand() * size;
    const r = 0.7 + rand() * 1.9;
    const a = (centered ? 0.08 : 0.05) + rand() * (centered ? 0.22 : 0.15);
    cCtx.fillStyle = `rgba(224, 220, 212, ${a})`;
    cCtx.fillRect(px, py, r, r);
    if (i % 2 === 0) {
      rCtx.fillStyle = `rgba(236, 236, 236, ${Math.min(0.85, a * 2.4)})`;
      rCtx.fillRect(px, py, r * 1.5, r * 1.5);
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.ClampToEdgeWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 4;

  cachedWornTarpTextures = { colorMap, roughnessMap, bumpMap };
  return cachedWornTarpTextures;
}

export function createUsedKraftCardboardTextures(): ProceduralPbrTextureSet | null {
  if (typeof document === 'undefined') return null;
  if (cachedKraftCardboardTextures) return cachedKraftCardboardTextures;

  const size = 1024;
  const rand = createSeededRand(91823);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (!cCtx || !rCtx || !bCtx) return null;

  // 1. Base kraft reciclado fibroso (tom papelão natural, nunca MDF liso)
  cCtx.fillStyle = '#ad8457';
  cCtx.fillRect(0, 0, size, size);

  // Rugosidade alta fosca do papelão kraft (~0.87 => rgb 222)
  rCtx.fillStyle = 'rgb(222, 222, 222)';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128, 128, 128)';
  bCtx.fillRect(0, 0, size, size);

  // Variações orgânicas de polpa reciclada / manchas leves de uso
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 50 + rand() * 170;
    const g = cCtx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rand() > 0.48 ? 'rgba(138, 100, 62, 0.24)' : 'rgba(202, 166, 120, 0.20)');
    g.addColorStop(1, 'rgba(173, 132, 87, 0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // 2. Ranhuras de papelão ondulado (flutes paralelas nítidas no albedo e bump)
  for (let y = 0; y < size; y += 7) {
    cCtx.fillStyle = 'rgba(104, 72, 42, 0.17)';
    cCtx.fillRect(0, y, size, 2.5);
    cCtx.fillStyle = 'rgba(218, 184, 138, 0.12)';
    cCtx.fillRect(0, y + 3.5, size, 2.5);

    bCtx.fillStyle = 'rgba(92, 92, 92, 0.68)';
    bCtx.fillRect(0, y, size, 3);
    bCtx.fillStyle = 'rgba(166, 166, 166, 0.68)';
    bCtx.fillRect(0, y + 3.5, size, 3);
  }

  // 3. Vincos pronunciados de caixa de papelão desmontada e achatada + fenda central entre abas
  const drawScoreCrease = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    thickness: number,
    isSplitSeam = false
  ) => {
    cCtx.save();
    cCtx.strokeStyle = isSplitSeam ? 'rgba(48, 32, 18, 0.78)' : 'rgba(78, 52, 28, 0.56)';
    cCtx.lineWidth = thickness;
    cCtx.beginPath();
    cCtx.moveTo(x1, y1);
    cCtx.lineTo(x2, y2);
    cCtx.stroke();

    // Borda clara adjacente da dobra amassada do papel
    cCtx.strokeStyle = 'rgba(226, 198, 158, 0.34)';
    cCtx.lineWidth = Math.max(1.5, thickness * 0.45);
    cCtx.beginPath();
    cCtx.moveTo(x1 + 3, y1 + 3);
    cCtx.lineTo(x2 + 3, y2 + 3);
    cCtx.stroke();
    cCtx.restore();

    bCtx.save();
    bCtx.strokeStyle = isSplitSeam ? 'rgba(24, 24, 24, 0.92)' : 'rgba(54, 54, 54, 0.80)';
    bCtx.lineWidth = thickness + 2.5;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();
    bCtx.strokeStyle = 'rgba(196, 196, 196, 0.65)';
    bCtx.lineWidth = 2.5;
    bCtx.beginPath();
    bCtx.moveTo(x1 + 4, y1 + 4);
    bCtx.lineTo(x2 + 4, y2 + 4);
    bCtx.stroke();
    bCtx.restore();
  };

  // Dobras horizontais das abas da caixa achatada
  drawScoreCrease(0, size * 0.24, size, size * 0.24, 5.5, false);
  drawScoreCrease(0, size * 0.76, size, size * 0.76, 5.5, false);
  // Emenda central entre as duas abas superiores dobradas
  drawScoreCrease(size * 0.50, 0, size * 0.50, size, 4.5, true);
  // Vincos secundários de dobra/amassado nos cantos
  drawScoreCrease(size * 0.18, 0, size * 0.18, size, 3.0, false);
  drawScoreCrease(size * 0.82, 0, size * 0.82, size, 3.0, false);
  drawScoreCrease(0, size * 0.14, size * 0.14, 0, 3.2, false);
  drawScoreCrease(size * 0.86, size, size, size * 0.85, 3.2, false);

  // 4. Tiras de fita adesiva marrom/transparente (brilho especular ~0.28) e fita crepe nas emendas
  const drawPackingTapeStrip = (
    x: number,
    y: number,
    w: number,
    h: number,
    rotRad: number,
    kind: 'packing' | 'crepe'
  ) => {
    const paintStrip = (ctx: CanvasRenderingContext2D, fill: string, stroke?: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotRad);
      ctx.fillStyle = fill;
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
      }
      ctx.restore();
    };
    if (kind === 'packing') {
      paintStrip(cCtx, 'rgba(182, 138, 86, 0.52)', 'rgba(235, 206, 165, 0.34)');
      // Fita plástica de empacotamento tem rugosidade baixa (~0.28 => rgb 72) contrastando com o papelão fosco!
      paintStrip(rCtx, 'rgb(72, 72, 72)');
      paintStrip(bCtx, 'rgba(148, 148, 148, 0.45)');
    } else {
      paintStrip(cCtx, 'rgba(223, 210, 178, 0.90)', 'rgba(182, 168, 136, 0.55)');
      paintStrip(rCtx, 'rgb(206, 206, 206)');
      paintStrip(bCtx, 'rgba(156, 156, 156, 0.55)');
    }
  };

  // Fita adesiva longa selando parte da emenda central + tiras de fita crepe segurando dobras
  drawPackingTapeStrip(size * 0.50, size * 0.38, 68, size * 0.56, 0.015, 'packing');
  drawPackingTapeStrip(size * 0.50, size * 0.78, 155, 52, -0.06, 'crepe');
  drawPackingTapeStrip(size * 0.22, size * 0.24, 132, 46, 0.12, 'crepe');
  drawPackingTapeStrip(size * 0.80, size * 0.76, 126, 44, -0.18, 'crepe');

  // 5. Poeira fina de obra e fibras de celulose reciclada
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 36 + rand() * 115;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(220, 214, 204, 0.20)');
    g.addColorStop(1, 'rgba(220, 214, 204, 0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const rg = rCtx.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, 'rgba(238, 238, 238, 0.55)');
    rg.addColorStop(1, 'rgba(222, 222, 222, 0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 2600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(86, 58, 32, 0.22)' : 'rgba(228, 202, 164, 0.16)';
    cCtx.fillRect(px, py, 1.2 + rand() * 4.2, 1.1);
  }

  // 6. Estêncil discreto de embalagem de entrega desmontada
  cCtx.save();
  cCtx.strokeStyle = 'rgba(64, 44, 26, 0.28)';
  cCtx.fillStyle = 'rgba(64, 44, 26, 0.26)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(56, 62, 126, 62);
  cCtx.font = 'bold 20px sans-serif';
  cCtx.fillText('ESTE LADO', 66, 92);
  cCtx.fillText('P/ CIMA ▲▲', 66, 114);
  cCtx.font = 'bold 18px sans-serif';
  cCtx.fillText('PAPELÃO ONDULADO · OBRA', 580, 96);
  cCtx.restore();

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.ClampToEdgeWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 4;

  cachedKraftCardboardTextures = { colorMap, roughnessMap, bumpMap };
  return cachedKraftCardboardTextures;
}

export function populateProtectedTarpZone(
  tarpGroup: THREE.Group,
  bounds: ProtectedTarpBounds
): void {
  while (tarpGroup.children.length > 0) {
    const child = tarpGroup.children[0];
    tarpGroup.remove(child);
  }

  const createNaturalWrinkledTarpGeometry = (segX: number, segZ: number): THREE.PlaneGeometry => {
    const geo = new THREE.PlaneGeometry(bounds.width, bounds.depth, segX, segZ);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.getAttribute('position');
    if (pos) {
      const halfW = Math.max(0.1, bounds.width * 0.5);
      const halfD = Math.max(0.1, bounds.depth * 0.5);
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const edgeFadeX = 1 - Math.pow(Math.min(1, Math.abs(vx) / halfW), 4);
        const edgeFadeZ = 1 - Math.pow(Math.min(1, Math.abs(vz) / halfD), 4);
        const foldWave =
          Math.sin(vx * 3.4 + vz * 1.9) * 0.0038 +
          Math.cos(vx * 1.7 - vz * 4.2) * 0.0029 +
          Math.sin((vx + vz) * 6.1) * 0.0014;
        const organicHeight = 0.0045 + foldWave * edgeFadeX * edgeFadeZ;
        pos.setY(i, Math.max(0.002, Math.min(0.012, organicHeight)));
      }
      pos.needsUpdate = true;
    }
    geo.computeVertexNormals();
    return geo;
  };

  const wornTarpTex = createWornJobsiteTarpTextures();

  // Lona preta desgastada de obra (referência base color: 0x1d2024) com poeira branca reforçada de lixamento,
  // marcas sutis de arraste/pegadas, vincos de dobra e rugosidade mapeada (plástico ~0.55, poeira ~0.90)
  const roughnessRange = { min: 0.42, max: 0.62 };
  const tarpMat = new THREE.MeshStandardMaterial({
    color: wornTarpTex ? new THREE.Color(0xffffff) : new THREE.Color(0x1d2024),
    map: wornTarpTex?.colorMap ?? null,
    bumpMap: wornTarpTex?.bumpMap ?? null,
    bumpScale: 0.011,
    roughnessMap: wornTarpTex?.roughnessMap ?? null,
    roughness: wornTarpTex ? 1.0 : roughnessRange.min,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const tarpMesh = new THREE.Mesh(createNaturalWrinkledTarpGeometry(32, 32), tarpMat);
  tarpMesh.name = 'protected_black_plastic_tarp';
  tarpMesh.position.set(bounds.centerX, 0.002, bounds.centerZ);
  tarpMesh.receiveShadow = true;
  tarpGroup.add(tarpMesh);

  // Placas/folhas de papelão kraft ondulado usado sobre pontos estratégicos da lona
  // Elevadas acima dos vincos da lona (+0.003m+ com polygonOffset) para zero z-fighting
  const cardboardTex = createUsedKraftCardboardTextures();
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: cardboardTex ? 0xffffff : 0xad8457,
    map: cardboardTex?.colorMap ?? null,
    bumpMap: cardboardTex?.bumpMap ?? null,
    bumpScale: 0.006,
    roughnessMap: cardboardTex?.roughnessMap ?? null,
    roughness: cardboardTex ? 1.0 : 0.85,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const cardboardEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x765432,
    roughness: 0.92,
    metalness: 0.01,
  });

  const cardboardMatArray = [
    cardboardEdgeMat,
    cardboardEdgeMat,
    cardboardMat,
    cardboardEdgeMat,
    cardboardEdgeMat,
    cardboardEdgeMat,
  ];

  // Fita crepe bege fosca (#d8cca8, roughness: 0.92) nas 4 bordas + 4 reforços de canto + ancoragem no piso
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xd8cca8,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const anchorTapeMat = new THREE.MeshStandardMaterial({
    color: 0xdfd3b4,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const safeMarginX = 0.22;
  const safeMarginZ = 0.22;
  const usableW = Math.max(0.8, bounds.width - safeMarginX * 2);
  const usableD = Math.max(0.8, bounds.depth - safeMarginZ * 2);

  const cardboardSpecs: Array<{
    name: string;
    u: number;
    v: number;
    w: number;
    d: number;
    rotY: number;
    yLift: number;
    withSeamTape?: boolean;
  }> = [
    // 1. Folha grande na frente da bancada / área de mistura
    {
      name: 'jobsite_cardboard_sheet_workbench',
      u: 0.44,
      v: 0.70,
      w: Math.min(1.08, usableW * 0.28),
      d: Math.min(0.72, usableD * 0.34),
      rotY: 0.04,
      yLift: 0.0165,
      withSeamTape: true,
    },
    // 2. Folha média próxima ao palete de galões (levemente sobreposta e rotacionada)
    {
      name: 'jobsite_cardboard_sheet_pallet',
      u: 0.74,
      v: 0.66,
      w: Math.min(0.86, usableW * 0.23),
      d: Math.min(0.64, usableD * 0.30),
      rotY: -0.09,
      yLift: 0.0205,
      withSeamTape: true,
    },
    // 3. Folha na zona de equipamentos / ferramentas
    {
      name: 'jobsite_cardboard_sheet_equipment',
      u: 0.20,
      v: 0.58,
      w: Math.min(0.82, usableW * 0.22),
      d: Math.min(0.60, usableD * 0.28),
      rotY: 0.11,
      yLift: 0.0165,
      withSeamTape: true,
    },
    // 4. Retalho menor próximo à lateral da bancada
    {
      name: 'jobsite_cardboard_sheet_flap',
      u: 0.56,
      v: 0.36,
      w: Math.min(0.62, usableW * 0.17),
      d: Math.min(0.46, usableD * 0.22),
      rotY: -0.19,
      yLift: 0.0165,
    },
  ];

  const sheetThickness = 0.0038;
  for (const spec of cardboardSpecs) {
    const cx = THREE.MathUtils.clamp(
      bounds.minX + safeMarginX + usableW * spec.u,
      bounds.minX + spec.w * 0.52 + 0.08,
      bounds.maxX - spec.w * 0.52 - 0.08
    );
    const cz = THREE.MathUtils.clamp(
      bounds.minZ + safeMarginZ + usableD * spec.v,
      bounds.minZ + spec.d * 0.52 + 0.08,
      bounds.maxZ - spec.d * 0.52 - 0.08
    );

    const sheetGroup = new THREE.Group();
    sheetGroup.name = spec.name;
    sheetGroup.position.set(cx, spec.yLift, cz);
    sheetGroup.rotation.y = spec.rotY;

    const sheetMesh = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, sheetThickness, spec.d),
      cardboardMatArray
    );
    sheetMesh.position.y = sheetThickness * 0.5;
    sheetMesh.receiveShadow = true;
    sheetMesh.castShadow = false;
    sheetGroup.add(sheetMesh);

    if (spec.withSeamTape) {
      // Tiras de fita crepe prendendo os cantos/bordas da caixa achatada na lona
      const stripA = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.044), anchorTapeMat);
      stripA.rotation.x = -Math.PI * 0.5;
      stripA.rotation.z = 0.68;
      stripA.position.set(spec.w * 0.44, sheetThickness + 0.0012, spec.d * 0.42);
      stripA.receiveShadow = true;

      const stripB = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.042), anchorTapeMat);
      stripB.rotation.x = -Math.PI * 0.5;
      stripB.rotation.z = -0.74;
      stripB.position.set(-spec.w * 0.44, sheetThickness + 0.0012, -spec.d * 0.41);
      stripB.receiveShadow = true;

      const stripMid = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.042), anchorTapeMat);
      stripMid.rotation.x = -Math.PI * 0.5;
      stripMid.rotation.z = 0.04;
      stripMid.position.set(0, sheetThickness + 0.0013, spec.d * 0.48);
      stripMid.receiveShadow = true;

      sheetGroup.add(stripA, stripB, stripMid);
    }

    tarpGroup.add(sheetGroup);
  }

  const tapeW = 0.058;
  const tapeY = 0.0088;

  const tapeFront = new THREE.Mesh(new THREE.PlaneGeometry(bounds.width + 0.04, tapeW), tapeMat);
  tapeFront.rotation.x = -Math.PI * 0.5;
  tapeFront.position.set(bounds.centerX, tapeY, bounds.minZ);
  tapeFront.receiveShadow = true;

  const tapeBack = new THREE.Mesh(new THREE.PlaneGeometry(bounds.width + 0.04, tapeW), tapeMat);
  tapeBack.rotation.x = -Math.PI * 0.5;
  tapeBack.position.set(bounds.centerX, tapeY, bounds.maxZ);
  tapeBack.receiveShadow = true;

  const tapeLeft = new THREE.Mesh(new THREE.PlaneGeometry(tapeW, bounds.depth + 0.04), tapeMat);
  tapeLeft.rotation.x = -Math.PI * 0.5;
  tapeLeft.position.set(bounds.minX, tapeY, bounds.centerZ);
  tapeLeft.receiveShadow = true;

  const tapeRight = new THREE.Mesh(new THREE.PlaneGeometry(tapeW, bounds.depth + 0.04), tapeMat);
  tapeRight.rotation.x = -Math.PI * 0.5;
  tapeRight.position.set(bounds.maxX, tapeY, bounds.centerZ);
  tapeRight.receiveShadow = true;

  tarpGroup.add(tapeFront, tapeBack, tapeLeft, tapeRight);

  // Tiras transversais de fita crepe bege ao longo das bordas externas, prendendo a lona ao piso
  const addOuterEdgeAnchorStrips = (
    edge: 'front' | 'back' | 'left' | 'right',
    spanLen: number
  ) => {
    const count = Math.max(3, Math.floor(spanLen / 0.72));
    for (let i = 1; i <= count; i++) {
      const frac = i / (count + 1);
      const jitter = ((i * 37) % 11 - 5) * 0.016;
      const stripLen = 0.17 + ((i * 19) % 5) * 0.012;
      const stripW = 0.046;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(stripLen, stripW), anchorTapeMat);
      mesh.name = `masking_tape_outer_anchor_${edge}_${i}`;
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.receiveShadow = true;
      if (edge === 'front' || edge === 'back') {
        const px = bounds.minX + frac * bounds.width;
        const pz = edge === 'front' ? bounds.minZ - 0.012 : bounds.maxZ + 0.012;
        mesh.rotation.z = Math.PI * 0.5 + jitter;
        mesh.position.set(px, tapeY + 0.0016, pz);
      } else {
        const px = edge === 'left' ? bounds.minX - 0.012 : bounds.maxX + 0.012;
        const pz = bounds.minZ + frac * bounds.depth;
        mesh.rotation.z = jitter;
        mesh.position.set(px, tapeY + 0.0016, pz);
      }
      tarpGroup.add(mesh);
    }
  };

  addOuterEdgeAnchorStrips('front', bounds.width);
  addOuterEdgeAnchorStrips('back', bounds.width);
  addOuterEdgeAnchorStrips('left', bounds.depth);
  addOuterEdgeAnchorStrips('right', bounds.depth);

  const corners: Array<{ name: string; x: number; z: number; rotZ: number }> = [
    { name: 'masking_tape_corner_nw', x: bounds.minX + 0.04, z: bounds.minZ + 0.04, rotZ: Math.PI * 0.25 },
    { name: 'masking_tape_corner_ne', x: bounds.maxX - 0.04, z: bounds.minZ + 0.04, rotZ: -Math.PI * 0.25 },
    { name: 'masking_tape_corner_sw', x: bounds.minX + 0.04, z: bounds.maxZ - 0.04, rotZ: -Math.PI * 0.25 },
    { name: 'masking_tape_corner_se', x: bounds.maxX - 0.04, z: bounds.maxZ - 0.04, rotZ: Math.PI * 0.25 },
  ];
  for (const c of corners) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.054), tapeMat);
    patch.name = c.name;
    patch.rotation.x = -Math.PI * 0.5;
    patch.rotation.z = c.rotZ;
    patch.position.set(c.x, tapeY + 0.002, c.z);
    patch.receiveShadow = true;
    tarpGroup.add(patch);
  }
}

/**
 * Layout do ponto de apoio e limpeza do misturador elétrico sobre a lona preta,
 * posicionado ao lado da bancada/caixa de ferramentas (sem bloquear a circulação do Paulão
 * e 100% dentro dos limites da lona preta em todos os cômodos).
 */
export const MIXER_SUPPORT_STATION_LAYOUT = {
  cardboard: {
    x: -2.36,
    y: 0.008,
    z: -0.90,
    width: 0.54,
    thickness: 0.010,
    depth: 0.46,
    rotY: 0.08,
  },
  cleaningBucket: {
    x: -2.34,
    y: 0.008,
    z: -1.42,
    rotY: -0.25,
    radius: 0.148,
    height: 0.295,
  },
} as const;

export const MIXER_CARDBOARD_TOP_LOCAL_Y =
  MIXER_SUPPORT_STATION_LAYOUT.cardboard.y + MIXER_SUPPORT_STATION_LAYOUT.cardboard.thickness;

let cachedSolventBucketLabelTexture: THREE.CanvasTexture | null = null;

function createSolventBucketLabelTexture(): THREE.CanvasTexture | null {
  if (cachedSolventBucketLabelTexture) return cachedSolventBucketLabelTexture;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fundo cinza-chumbo industrial com faixa de aviso laranja-segurança
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 512, 52);
  ctx.fillRect(0, 224, 512, 32);

  // Moldura de alerta lateral
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 66, 480, 144);

  // Losango pictograma de solvente/limpeza à esquerda
  ctx.save();
  ctx.translate(78, 138);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-30, -30, 60, 60);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.strokeRect(-30, -30, 60, 60);
  ctx.restore();

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 78, 140);

  // Tipografia principal nítida
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESTAÇÃO DE LIMPEZA', 256, 28);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('SOLVENTE', 136, 118);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('LIMPEZA DE HÉLICE / EPÓXI', 136, 162);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('USO TÉCNICO • MANTER LONGE DE RESINA A/B', 136, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedSolventBucketLabelTexture = tex;
  return tex;
}

/**
 * Cria o pedaço retangular de papelão kraft ondulado apoiado sobre a lona preta
 * para servir de base limpa ao misturador elétrico de ponta-cabeça.
 * Origem no centro inferior (`y = 0`), topo exato em `y = MIXER_SUPPORT_STATION_LAYOUT.cardboard.thickness` (0.010 m).
 */
export function createMixerCardboardPad3D(): THREE.Group {
  const pad = new THREE.Group();
  pad.name = 'mixer_cardboard_pad';

  const { width, thickness, depth } = MIXER_SUPPORT_STATION_LAYOUT.cardboard;
  const kraftTex = createUsedKraftCardboardTextures();

  const topMat = new THREE.MeshStandardMaterial({
    color: kraftTex ? 0xffffff : 0xad8457,
    map: kraftTex?.colorMap ?? null,
    bumpMap: kraftTex?.bumpMap ?? null,
    bumpScale: 0.0065,
    roughnessMap: kraftTex?.roughnessMap ?? null,
    roughness: kraftTex ? 1.0 : 0.87,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x735230,
    roughness: 0.94,
    metalness: 0.01,
  });

  const boardMats = [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat];
  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, depth), boardMats);
  boardMesh.name = 'mixer_cardboard_pad_board';
  boardMesh.position.set(0, thickness * 0.5, 0);
  boardMesh.castShadow = true;
  boardMesh.receiveShadow = true;
  pad.add(boardMesh);

  // Vinco sutil de dobra de caixa desmontada cruzando a placa
  const creaseMat = new THREE.MeshStandardMaterial({
    color: 0x8b6742,
    roughness: 0.92,
    metalness: 0.01,
  });
  const creaseStrip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.02, 0.0014, 0.008), creaseMat);
  creaseStrip.name = 'mixer_cardboard_crease';
  creaseStrip.position.set(0, thickness + 0.0005, 0.06);
  creaseStrip.receiveShadow = true;
  pad.add(creaseStrip);

  // Tiras de fita crepe bege nos cantos prendendo o papelão na lona preta
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xd8cca8,
    roughness: 0.90,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const tapeCorners: Array<{ x: number; z: number; rotZ: number; name: string }> = [
    { x: -width * 0.45, z: -depth * 0.44, rotZ: Math.PI * 0.25, name: 'mixer_pad_tape_nw' },
    { x: width * 0.45, z: depth * 0.44, rotZ: Math.PI * 0.25, name: 'mixer_pad_tape_se' },
  ];
  for (const tc of tapeCorners) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.036), tapeMat);
    strip.name = tc.name;
    strip.rotation.x = -Math.PI * 0.5;
    strip.rotation.z = tc.rotZ;
    strip.position.set(tc.x, thickness + 0.0012, tc.z);
    strip.receiveShadow = true;
    pad.add(strip);
  }

  // Gotas discretas de resina já curada/úmida no papelão (indicação visual de uso real em obra)
  const dripMat = new THREE.MeshPhysicalMaterial({
    color: 0xb47b3a,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const drips: Array<[number, number, number]> = [
    [0.12, -0.09, 0.024],
    [-0.14, 0.08, 0.017],
    [0.05, 0.13, 0.013],
  ];
  for (let i = 0; i < drips.length; i++) {
    const [dx, dz, rad] = drips[i];
    const drip = new THREE.Mesh(new THREE.CircleGeometry(rad, 16), dripMat);
    drip.name = `mixer_pad_resin_drip_${i}`;
    drip.rotation.x = -Math.PI * 0.5;
    drip.position.set(dx, thickness + 0.001, dz);
    pad.add(drip);
  }

  return pad;
}

/**
 * Cria o Balde Plástico Industrial de Limpeza com Solvente no interior,
 * visualmente distinto dos galões de resina e dos baldes de mistura 2:1.
 * Origem no centro da base inferior (`y = 0`), pronto para futuras mecânicas de limpeza da hélice.
 */
export function createMixerCleaningBucket3D(): THREE.Group {
  const bucket = new THREE.Group();
  bucket.name = 'mixer_cleaning_bucket';

  const bucketBodyMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.58,
    metalness: 0.08,
  });
  const bucketInnerMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.06,
  });
  const safetyCollarMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.44,
    metalness: 0.06,
  });
  const steelWireMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.88,
  });
  const gripRubberMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.86,
    metalness: 0.05,
  });

  // 1. Corpo oco cônico em HDPE industrial via LatheGeometry (base r=0.118m, topo r=0.146m, h=0.295m)
  const latheProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.121, 0.014),
    new THREE.Vector2(0.138, 0.245),
    new THREE.Vector2(0.148, 0.268),
    new THREE.Vector2(0.148, 0.295),
    new THREE.Vector2(0.136, 0.295),
    new THREE.Vector2(0.134, 0.260),
    new THREE.Vector2(0.112, 0.018),
    new THREE.Vector2(0.0, 0.018),
  ];
  const shellGeo = new THREE.LatheGeometry(latheProfile, 32);
  const shellMesh = new THREE.Mesh(shellGeo, bucketBodyMat);
  shellMesh.name = 'cleaning_bucket_shell';
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  bucket.add(shellMesh);

  // 2. Anel/colarinho superior laranja-segurança (diferenciação instantânea dos baldes de resina)
  const collarRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1495, 0.145, 0.032, 32, 1, true),
    safetyCollarMat
  );
  collarRing.name = 'cleaning_bucket_safety_collar';
  collarRing.position.set(0, 0.275, 0);
  collarRing.castShadow = true;
  collarRing.receiveShadow = true;
  bucket.add(collarRing);

  const topLipTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.144, 0.0075, 10, 32),
    safetyCollarMat
  );
  topLipTorus.rotation.x = Math.PI * 0.5;
  topLipTorus.position.set(0, 0.292, 0);
  topLipTorus.castShadow = true;
  bucket.add(topLipTorus);

  // 3. Fundo escuro interno e camada profunda de solvente
  const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(0.111, 24), bucketInnerMat);
  innerFloor.rotation.x = -Math.PI * 0.5;
  innerFloor.position.set(0, 0.020, 0);
  bucket.add(innerFloor);

  const solventDepthMat = new THREE.MeshStandardMaterial({
    color: 0x1d3557,
    roughness: 0.25,
    metalness: 0.08,
    transparent: true,
    opacity: 0.72,
  });
  const solventDepthDisc = new THREE.Mesh(new THREE.CircleGeometry(0.125, 28), solventDepthMat);
  solventDepthDisc.name = 'cleaning_bucket_solvent_depth';
  solventDepthDisc.rotation.x = -Math.PI * 0.5;
  solventDepthDisc.position.set(0, 0.184, 0);
  bucket.add(solventDepthDisc);

  // 4. Superfície líquida translúcida brilhante de solvente de limpeza (~67% cheio) + menisco úmido
  const solventSurfaceMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.80,
    ior: 1.38,
  });
  const solventSurface = new THREE.Mesh(new THREE.CircleGeometry(0.128, 32), solventSurfaceMat);
  solventSurface.name = 'cleaning_bucket_solvent_surface';
  solventSurface.rotation.x = -Math.PI * 0.5;
  solventSurface.position.set(0, 0.198, 0);
  solventSurface.receiveShadow = true;
  bucket.add(solventSurface);

  const meniscusRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.1275, 0.0032, 8, 32),
    solventSurfaceMat
  );
  meniscusRing.name = 'cleaning_bucket_solvent_meniscus';
  meniscusRing.rotation.x = Math.PI * 0.5;
  meniscusRing.position.set(0, 0.199, 0);
  bucket.add(meniscusRing);

  // 5. Orelhas laterais e alça metálica em arame galvanizado descansando lateralmente na borda
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.028, 0.022), safetyCollarMat);
    ear.position.set(sx * 0.152, 0.272, 0);
    ear.castShadow = true;
    bucket.add(ear);
  }

  const bailCurvePoints: THREE.Vector3[] = [];
  const bailSegments = 18;
  for (let i = 0; i <= bailSegments; i++) {
    const t = i / bailSegments;
    const angle = Math.PI * t;
    const bx = Math.cos(angle) * 0.154;
    const bz = Math.sin(angle) * 0.154;
    bailCurvePoints.push(new THREE.Vector3(bx, 0, bz));
  }
  const bailCurve = new THREE.CatmullRomCurve3(bailCurvePoints);
  const bailGroup = new THREE.Group();
  bailGroup.name = 'cleaning_bucket_wire_handle';
  bailGroup.position.set(0, 0.272, 0);
  bailGroup.rotation.x = 0.72; // Descansando naturalmente sobre a lateral do balde

  const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(bailCurve, 24, 0.0028, 8, false), steelWireMat);
  wireMesh.castShadow = true;
  bailGroup.add(wireMesh);

  const gripSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0085, 0.088, 12),
    gripRubberMat
  );
  gripSleeve.rotation.z = Math.PI * 0.5;
  gripSleeve.position.set(0, 0, 0.154);
  gripSleeve.castShadow = true;
  bailGroup.add(gripSleeve);
  bucket.add(bailGroup);

  // 6. Rótulo técnico frontal curvo ("SOLVENTE · LIMPEZA DE HÉLICE")
  const labelTex = createSolventBucketLabelTexture();
  const labelMat = new THREE.MeshStandardMaterial({
    color: labelTex ? 0xffffff : 0xea580c,
    map: labelTex ?? null,
    roughness: 0.48,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1365, 0.1285, 0.115, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    labelMat
  );
  labelMesh.name = 'cleaning_bucket_label';
  labelMesh.position.set(0, 0.148, 0);
  labelMesh.rotation.y = Math.PI; // Voltado para o lado frontal (-Z) do operador
  bucket.add(labelMesh);

  // 7. Hitbox invisível para futuras interações de limpeza da hélice
  const hitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.14, 0.31, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.name = 'mixer_cleaning_bucket_hitbox';
  hitBox.position.set(0, 0.155, 0);
  bucket.add(hitBox);

  bucket.userData.isSolventCleaningBucket = true;
  bucket.userData.solventLevel01 = 0.67;

  return bucket;
}

