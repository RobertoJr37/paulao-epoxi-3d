import * as THREE from 'three';
import type { EnvironmentId } from '../types.ts';
import type { RoomBuildResult } from './room.ts';
import {
  CLOSED_ROOM_ARCHITECTURE_SPECS,
  type ClosedInteriorRoomId,
  type WallSide,
} from '../utils/ceramicArchitectureSpec.ts';
import {
  createWallWithDoorOpeningGeometry,
  createWallWithWindowOpeningGeometry,
} from './roomArchitecture3D.ts';
import { generateWallpaper3DTexture } from './textures.ts';

export type WallSideId = WallSide;
export type WallSurfaceMode = 'resin' | 'wallpaper_3d';
export type WallResinStage = 'primer' | 'color' | 'varnish';
export type WallResinStyle = 'marble' | 'burnt_cement' | 'metallic' | 'solid';
export type WallWallpaperPatternId =
  | 'geo_3d'
  | 'brick_stone_3d'
  | 'slats_waves_3d'
  | 'marble_3d';
export type WallWallpaperStage = 'strips' | 'smoothing';

export interface WallResinColorPreset {
  id: string;
  label: string;
  hex: string;
  veinHex: string;
}

export interface WallWallpaperPatternPreset {
  id: WallWallpaperPatternId;
  label: string;
  subtitle: string;
  swatchHex: string;
  accentHex: string;
  normalStrength: number;
  baseRoughness: number;
  clearcoat: number;
}

export const WALL_RESIN_COLORS: WallResinColorPreset[] = [
  { id: 'carrara', label: 'Branco Carrara', hex: '#eceae4', veinHex: '#9aa3ad' },
  { id: 'sand', label: 'Areia Mineral', hex: '#d7c7b2', veinHex: '#9a846b' },
  { id: 'cement', label: 'Cinza Urbano', hex: '#8b949e', veinHex: '#59616b' },
  { id: 'graphite', label: 'Grafite Ônix', hex: '#2c3440', veinHex: '#c7a76c' },
  { id: 'emerald', label: 'Verde Esmeralda', hex: '#265c55', veinHex: '#9ad1c2' },
  { id: 'ocean', label: 'Azul Oceano', hex: '#284c7a', veinHex: '#9dc5ea' },
  { id: 'champagne', label: 'Champanhe Gold', hex: '#c7a76c', veinHex: '#f5e6c5' },
];

export const WALL_RESIN_STYLES: Array<{
  id: WallResinStyle;
  label: string;
  desc: string;
}> = [
  { id: 'marble', label: 'Marmorizado', desc: 'Veios orgânicos contínuos' },
  { id: 'burnt_cement', label: 'Cimento Queimado', desc: 'Nuances minerais espatuladas' },
  { id: 'metallic', label: 'Metálico', desc: 'Pigmento perolado com brilho' },
  { id: 'solid', label: 'Liso Monocromático', desc: 'Acabamento acetinado uniforme' },
];

export const WALL_WALLPAPER_PATTERNS: WallWallpaperPatternPreset[] = [
  {
    id: 'geo_3d',
    label: 'Geometria 3D',
    subtitle: 'Prismas em relevo arquitetônico',
    swatchHex: '#e7ebf0',
    accentHex: '#94a3b8',
    normalStrength: 1.35,
    baseRoughness: 0.52,
    clearcoat: 0.14,
  },
  {
    id: 'brick_stone_3d',
    label: 'Tijolinho / Pedra 3D',
    subtitle: 'Blocos minerais com junta funda',
    swatchHex: '#c8b49b',
    accentHex: '#8d735b',
    normalStrength: 1.55,
    baseRoughness: 0.72,
    clearcoat: 0.06,
  },
  {
    id: 'slats_waves_3d',
    label: 'Ripado / Ondas 3D',
    subtitle: 'Relevo escultural linear e fluido',
    swatchHex: '#d5c1a6',
    accentHex: '#7d5b3e',
    normalStrength: 1.45,
    baseRoughness: 0.46,
    clearcoat: 0.18,
  },
  {
    id: 'marble_3d',
    label: 'Marmorizado 3D',
    subtitle: 'Placas lapidadas com veios nobres',
    swatchHex: '#e5e3de',
    accentHex: '#b99b5b',
    normalStrength: 1.15,
    baseRoughness: 0.24,
    clearcoat: 0.62,
  },
];

export interface WallApplicationConfig {
  surfaceMode: WallSurfaceMode;
  resinStage: WallResinStage;
  resinStyle: WallResinStyle;
  resinColorId: string;
  wallpaperPatternId: WallWallpaperPatternId;
  wallpaperStage: WallWallpaperStage;
  brushSizeM: number;
}

export interface WallSlotTelemetry {
  id: WallSideId;
  label: string;
  widthM: number;
  heightM: number;
  usableAreaM2: number;
  hasDoorCutout: boolean;
  hasWindowCutout: boolean;
  appliedMode: WallSurfaceMode | null;
  coveragePct: number;
  primerPct: number;
  colorPct: number;
  varnishPct: number;
  stripsApplied: number;
  totalStrips: number;
  bubblesTotal: number;
  bubblesRemaining: number;
  smoothingPct: number;
  distanceM: number;
}

export interface WallApplicationHudState {
  enabled: boolean;
  envId: EnvironmentId;
  hasApplicableWalls: boolean;
  config: WallApplicationConfig;
  selectedWallId: WallSideId | null;
  lockedWallId: WallSideId | null;
  hoveredWallId: WallSideId | null;
  isApplyingNow: boolean;
  walls: WallSlotTelemetry[];
  activeWall: WallSlotTelemetry | null;
}

export interface WallApplication3DSystem {
  setEnvironment: (envId: EnvironmentId) => void;
  setVisible: (visible: boolean) => void;
  setModeEnabled: (enabled: boolean) => void;
  isModeEnabled: () => boolean;
  setConfig: (partial: Partial<WallApplicationConfig>) => void;
  selectWall: (wallId: WallSideId | null) => void;
  resetSelectedWall: () => void;
  applyQuickStep: () => void;
  tryStartPointerStroke: (ndcX: number, ndcY: number, camera: THREE.Camera) => boolean;
  handlePointerMove: (
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
    isPointerStrokeActive: boolean
  ) => void;
  endPointerStroke: () => void;
  isPointerStrokeActive: () => boolean;
  update: (
    delta: number,
    paulaoPos: THREE.Vector3,
    paulaoRotY: number,
    camera: THREE.Camera,
    isActionHeld: boolean
  ) => void;
  getState: () => WallApplicationHudState;
  subscribe: (listener: (state: WallApplicationHudState) => void) => () => void;
  dispose: () => void;
}

interface OpeningUvRect {
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
}

interface WallpaperBubble {
  u: number;
  v: number;
  radiusPx: number;
  stripIndex: number;
  smoothed: number; // 0 = intact bubble, 1 = flattened
}

interface WallRuntimeSlot {
  id: WallSideId;
  label: string;
  envId: EnvironmentId;
  widthM: number;
  heightM: number;
  usableAreaM2: number;
  hasDoorCutout: boolean;
  hasWindowCutout: boolean;
  openings: OpeningUvRect[];
  worldNormal: THREE.Vector3;
  worldCenter: THREE.Vector3;
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  borderLine: THREE.LineSegments;
  borderMat: THREE.LineBasicMaterial;
  gridCols: number;
  gridRows: number;
  validMask: Uint8Array;
  validCellCount: number;
  primerGrid: Uint8Array;
  colorGrid: Uint8Array;
  varnishGrid: Uint8Array;
  appliedMode: WallSurfaceMode | null;
  lastResinStyle: WallResinStyle;
  lastResinColorId: string;
  lastWallpaperPatternId: WallWallpaperPatternId;
  stripCount: number;
  stripProgress: Float32Array; // 0..1 per vertical strip
  bubbles: WallpaperBubble[];
  distanceM: number;
  dirtyCanvas: boolean;
}

interface PatternAssets {
  albedoCanvas: HTMLCanvasElement;
  normalTexture: THREE.CanvasTexture;
}

const WALL_OVERLAY_OFFSET_M = 0.014;
const WALL_CANVAS_W = 1024;
const WALL_CANVAS_H = 512;
const GRID_COLS = 40;
const GRID_ROWS = 20;

const WALL_LABELS: Record<WallSideId, string> = {
  back: 'Parede Fundo',
  right: 'Parede Direita',
  left: 'Parede Esquerda',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createDeterministicRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildNormalTextureFromHeightCanvas(
  heightCanvas: HTMLCanvasElement,
  strength: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = dz * invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildWallpaperPatternAssets(patternId: WallWallpaperPatternId): PatternAssets {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;

  if (patternId === 'geo_3d') {
    // Reuses and refines the project's existing 3D geometric wallpaper visual DNA
    const existingGeoTex = generateWallpaper3DTexture('geo');
    const existingImg = existingGeoTex.image as HTMLCanvasElement;
    ctx.drawImage(existingImg, 0, 0, size, size);
    existingGeoTex.dispose();

    // Subtle warm-champagne bevel crispness
    const cell = 128;
    hCtx.fillStyle = '#303030';
    hCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const cx = x + cell * 0.5;
        const cy = y + cell * 0.5;
        const g = hCtx.createRadialGradient(cx, cy, 4, cx, cy, cell * 0.72);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.7, '#9a9a9a');
        g.addColorStop(1, '#222222');
        hCtx.fillStyle = g;
        hCtx.fillRect(x, y, cell, cell);

        // Sharp pyramid ridge lines
        hCtx.strokeStyle = '#181818';
        hCtx.lineWidth = 3;
        hCtx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
    return {
      albedoCanvas: albedo,
      normalTexture: buildNormalTextureFromHeightCanvas(heightCanvas, 2.8),
    };
  }

  if (patternId === 'brick_stone_3d') {
    const rand = createDeterministicRng(73109);
    // Deep mortar base
    ctx.fillStyle = '#8b8378';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#1a1a1a';
    hCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rowH = size / rows;
    const colW = size / cols;
    const mortar = 6;

    for (let r = 0; r < rows; r++) {
      const offsetX = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offsetX + mortar * 0.5;
        const y = r * rowH + mortar * 0.5;
        const w = colW - mortar;
        const h = rowH - mortar;

        const shade = 0.88 + rand() * 0.22;
        const warm = (rand() - 0.5) * 18;
        const cr = Math.round(clamp(202 * shade + warm, 140, 232));
        const cg = Math.round(clamp(183 * shade + warm * 0.6, 128, 218));
        const cb = Math.round(clamp(160 * shade - warm * 0.3, 110, 198));

        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, `rgb(${Math.min(245, cr + 16)},${Math.min(240, cg + 14)},${Math.min(235, cb + 12)})`);
        grad.addColorStop(0.55, `rgb(${cr},${cg},${cb})`);
        grad.addColorStop(1, `rgb(${Math.max(85, cr - 22)},${Math.max(78, cg - 20)},${Math.max(70, cb - 18)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        // Mineral grain speckles
        for (let s = 0; s < 16; s++) {
          const sx = x + rand() * w;
          const sy = y + rand() * h;
          ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,48,38,0.14)';
          ctx.fillRect(sx, sy, 2 + rand() * 4, 1 + rand() * 3);
        }

        // Height bevel for real 3D stone relief
        const elev = Math.round(175 + rand() * 65);
        hCtx.fillStyle = `rgb(${elev},${elev},${elev})`;
        hCtx.fillRect(x + 3, y + 3, Math.max(4, w - 6), Math.max(4, h - 6));
        hCtx.strokeStyle = `rgb(${Math.max(60, elev - 70)},${Math.max(60, elev - 70)},${Math.max(60, elev - 70)})`;
        hCtx.lineWidth = 4;
        hCtx.strokeRect(x + 2, y + 2, Math.max(4, w - 4), Math.max(4, h - 4));
      }
    }

    return {
      albedoCanvas: albedo,
      normalTexture: buildNormalTextureFromHeightCanvas(heightCanvas, 3.4),
    };
  }

  if (patternId === 'slats_waves_3d') {
    // Sculptural vertical fluted slats + subtle wave modulation
    ctx.fillStyle = '#5a4332';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#181818';
    hCtx.fillRect(0, 0, size, size);

    const slatCount = 16;
    const pitch = size / slatCount;
    const gap = 6;
    const slatW = pitch - gap;

    for (let i = 0; i < slatCount; i++) {
      const x = i * pitch + gap * 0.5;
      const woodShift = Math.sin(i * 1.7) * 10;
      const grad = ctx.createLinearGradient(x, 0, x + slatW, 0);
      grad.addColorStop(0, `rgb(${Math.round(172 + woodShift)},${Math.round(136 + woodShift * 0.8)},${Math.round(101 + woodShift * 0.6)})`);
      grad.addColorStop(0.32, `rgb(${Math.round(218 + woodShift)},${Math.round(182 + woodShift * 0.8)},${Math.round(142 + woodShift * 0.6)})`);
      grad.addColorStop(0.75, `rgb(${Math.round(196 + woodShift)},${Math.round(158 + woodShift * 0.8)},${Math.round(120 + woodShift * 0.6)})`);
      grad.addColorStop(1, `rgb(${Math.round(138 + woodShift)},${Math.round(104 + woodShift * 0.8)},${Math.round(76 + woodShift * 0.6)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, slatW, size);

      // Subtle vertical wood grain
      ctx.strokeStyle = 'rgba(72,46,26,0.14)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 3; g++) {
        const gx = x + (g + 0.5) * (slatW / 3);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        for (let y = 0; y <= size; y += 32) {
          ctx.lineTo(gx + Math.sin(y * 0.03 + i + g) * 2.2, y);
        }
        ctx.stroke();
      }

      // Rounded-crest slat profile in heightmap with subtle wave modulation
      const hGrad = hCtx.createLinearGradient(x, 0, x + slatW, 0);
      hGrad.addColorStop(0, '#444444');
      hGrad.addColorStop(0.25, '#dcdcdc');
      hGrad.addColorStop(0.5, '#ffffff');
      hGrad.addColorStop(0.75, '#dcdcdc');
      hGrad.addColorStop(1, '#444444');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(x, 0, slatW, size);
    }

    // Subtle sculptural horizontal wave sheen overlay (reusing wave aesthetic)
    const waveTex = generateWallpaper3DTexture('waves');
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.drawImage(waveTex.image as HTMLCanvasElement, 0, 0, size, size);
    ctx.restore();
    waveTex.dispose();

    return {
      albedoCanvas: albedo,
      normalTexture: buildNormalTextureFromHeightCanvas(heightCanvas, 3.2),
    };
  }

  // 'marble_3d': Architectural beveled marble panels with golden & charcoal veins
  const rand = createDeterministicRng(99241);
  ctx.fillStyle = '#ece9e3';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#dcdcdc';
  hCtx.fillRect(0, 0, size, size);

  // Soft cloudy marble backdrop
  for (let i = 0; i < 24; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 55 + rand() * 110;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, 'rgba(180,174,164,0.16)');
    g.addColorStop(1, 'rgba(236,233,227,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic diagonal marble veins (grey + warm champagne gold)
  for (let v = 0; v < 14; v++) {
    const isGold = v % 3 === 0;
    ctx.strokeStyle = isGold ? 'rgba(186, 152, 86, 0.44)' : 'rgba(104, 112, 124, 0.34)';
    ctx.lineWidth = isGold ? 1.5 + rand() * 2.2 : 1.0 + rand() * 3.0;
    ctx.beginPath();
    let vx = rand() * size;
    let vy = rand() * size;
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 14; s++) {
      vx += 18 + rand() * 28;
      vy += (rand() - 0.35) * 32;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Beveled 3D architectural diamond/panel grooves
  const step = 128;
  ctx.strokeStyle = 'rgba(110, 102, 90, 0.35)';
  ctx.lineWidth = 2;
  hCtx.strokeStyle = '#323232';
  hCtx.lineWidth = 5;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
      hCtx.strokeRect(x + 2, y + 2, step - 4, step - 4);
      // Diagonal chamfer highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(x + 3, y + step - 3);
      ctx.lineTo(x + 3, y + 3);
      ctx.lineTo(x + step - 3, y + 3);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 102, 90, 0.35)';
    }
  }

  return {
    albedoCanvas: albedo,
    normalTexture: buildNormalTextureFromHeightCanvas(heightCanvas, 2.2),
  };
}

function buildResinStylePatternCanvas(
  style: WallResinStyle,
  colorPreset: WallResinColorPreset
): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createDeterministicRng(
    style.charCodeAt(0) * 911 + colorPreset.id.charCodeAt(0) * 353
  );

  ctx.fillStyle = colorPreset.hex;
  ctx.fillRect(0, 0, size, size);

  if (style === 'solid') {
    // Subtle micro-silk variation so it never looks flat CG
    for (let i = 0; i < 20; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 60 + rand() * 120;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  if (style === 'burnt_cement') {
    // Troweled mineral clouds + dark/light plaster patches
    for (let i = 0; i < 65; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rx = 28 + rand() * 88;
      const ry = 18 + rand() * 54;
      const rot = rand() * Math.PI;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const isLight = rand() > 0.48;
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.085)' : 'rgba(22,28,36,0.095)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Fine trowel streaks
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.beginPath();
      ctx.arc(x, y, 24 + rand() * 60, rand() * 3, rand() * 3 + 1.1);
      ctx.stroke();
    }
    return c;
  }

  if (style === 'metallic') {
    // Swirling pearlescent resin ribbons
    for (let i = 0; i < 36; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 36 + rand() * 110;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.45, colorPreset.veinHex + '55');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let s = 0; s < 16; s++) {
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(255,255,255,0.24)' : colorPreset.veinHex + '88';
      ctx.lineWidth = 2 + rand() * 5;
      ctx.beginPath();
      let sx = rand() * size;
      let sy = rand() * size;
      ctx.moveTo(sx, sy);
      for (let k = 0; k < 8; k++) {
        const nx = sx + (rand() - 0.35) * 80;
        const ny = sy + (rand() - 0.45) * 65;
        ctx.quadraticCurveTo(sx + 20, sy - 15, nx, ny);
        sx = nx;
        sy = ny;
      }
      ctx.stroke();
    }
    return c;
  }

  // 'marble' vertical resin
  for (let i = 0; i < 26; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 50 + rand() * 120;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(20,24,30,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let v = 0; v < 20; v++) {
    ctx.strokeStyle = v % 4 === 0 ? 'rgba(255,255,255,0.34)' : colorPreset.veinHex + '77';
    ctx.lineWidth = 1.0 + rand() * 3.4;
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let seg = 0; seg < 12; seg++) {
      x += 22 + rand() * 34;
      y += (rand() - 0.42) * 38;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return c;
}

function buildSoftResinNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;
  const rand = createDeterministicRng(44117);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 34;
    const g = hCtx.createRadialGradient(x, y, 1, x, y, r);
    const val = i % 2 === 0 ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)';
    g.addColorStop(0, val);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = g;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();
  }
  return buildNormalTextureFromHeightCanvas(hCanvas, 0.45);
}

function createWallBorderLine(width: number, height: number): {
  line: THREE.LineSegments;
  mat: THREE.LineBasicMaterial;
} {
  const hw = width * 0.5 - 0.03;
  const hh = height * 0.5 - 0.03;
  const z = 0.012;
  const pts = [
    new THREE.Vector3(-hw, -hh, z),
    new THREE.Vector3(hw, -hh, z),
    new THREE.Vector3(hw, -hh, z),
    new THREE.Vector3(hw, hh, z),
    new THREE.Vector3(hw, hh, z),
    new THREE.Vector3(-hw, hh, z),
    new THREE.Vector3(-hw, hh, z),
    new THREE.Vector3(-hw, -hh, z),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.75,
    depthTest: true,
  });
  const line = new THREE.LineSegments(geo, mat);
  line.visible = false;
  line.renderOrder = 14;
  return { line, mat };
}

function isClosedInteriorRoom(envId: EnvironmentId): envId is ClosedInteriorRoomId {
  return (
    envId === 'living_room' ||
    envId === 'kitchen' ||
    envId === 'bathroom' ||
    envId === 'school'
  );
}

export function createWallApplication3DSystem(
  scene: THREE.Scene,
  room: RoomBuildResult
): WallApplication3DSystem {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'wallApplication3DRoot';
  scene.add(rootGroup);

  const envGroups: Partial<Record<EnvironmentId, THREE.Group>> = {};
  const wallsByEnv: Partial<Record<EnvironmentId, WallRuntimeSlot[]>> = {};

  // Shared pattern asset caches (lazily created & cleanly disposed)
  const wallpaperAssetCache = new Map<WallWallpaperPatternId, PatternAssets>();
  const resinCanvasCache = new Map<string, HTMLCanvasElement>();
  const softResinNormalTex = buildSoftResinNormalTexture();

  const getWallpaperAssets = (id: WallWallpaperPatternId): PatternAssets => {
    let cached = wallpaperAssetCache.get(id);
    if (!cached) {
      cached = buildWallpaperPatternAssets(id);
      wallpaperAssetCache.set(id, cached);
    }
    return cached;
  };

  const getResinPatternCanvas = (
    style: WallResinStyle,
    colorId: string
  ): HTMLCanvasElement => {
    const key = `${style}:${colorId}`;
    let cached = resinCanvasCache.get(key);
    if (!cached) {
      const preset =
        WALL_RESIN_COLORS.find((c) => c.id === colorId) ?? WALL_RESIN_COLORS[0];
      cached = buildResinStylePatternCanvas(style, preset);
      resinCanvasCache.set(key, cached);
    }
    return cached;
  };

  // Aim / brush 3D reticle on the wall surface
  const cursorGroup = new THREE.Group();
  cursorGroup.name = 'wallAppAimCursor';
  cursorGroup.visible = false;
  cursorGroup.renderOrder = 18;

  const cursorRingGeo = new THREE.RingGeometry(0.24, 0.285, 32);
  const cursorRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  const cursorRingMesh = new THREE.Mesh(cursorRingGeo, cursorRingMat);
  cursorGroup.add(cursorRingMesh);

  const cursorDotGeo = new THREE.CircleGeometry(0.032, 16);
  const cursorDotMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  const cursorDotMesh = new THREE.Mesh(cursorDotGeo, cursorDotMat);
  cursorGroup.add(cursorDotMesh);

  const stripGuideGeo = new THREE.PlaneGeometry(1, 1);
  const stripGuideMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const stripGuideMesh = new THREE.Mesh(stripGuideGeo, stripGuideMat);
  stripGuideMesh.visible = false;
  stripGuideMesh.renderOrder = 15;
  rootGroup.add(cursorGroup, stripGuideMesh);

  // Build interactive wall overlays for every indoor room
  const buildWallsForEnv = (envId: EnvironmentId) => {
    const env = room.environments[envId];
    if (!env || envId === 'backyard') {
      wallsByEnv[envId] = [];
      return;
    }

    const group = new THREE.Group();
    group.name = `wallAppEnv_${envId}`;
    group.visible = false;
    rootGroup.add(group);
    envGroups[envId] = group;

    const slots: WallRuntimeSlot[] = [];
    const closedSpec = isClosedInteriorRoom(envId)
      ? CLOSED_ROOM_ARCHITECTURE_SPECS[envId]
      : null;

    const roomW = closedSpec ? closedSpec.roomWidth : env.widthM;
    const roomD = closedSpec ? closedSpec.roomDepth : env.depthM;
    const roomH = closedSpec ? closedSpec.roomHeight : env.wallHeightM;

    const sidesToBuild: WallSideId[] = closedSpec
      ? ['back', 'right', 'left']
      : ['back', 'right'];

    for (const side of sidesToBuild) {
      const wallWidth = side === 'back' ? roomW : roomD;
      const wallHeight = roomH;
      let hasDoorCutout = false;
      let hasWindowCutout = false;
      let openingAreaM2 = 0;
      const openings: OpeningUvRect[] = [];

      let geo: THREE.BufferGeometry;
      const coordSign = side === 'left' ? -1 : 1;

      if (closedSpec && closedSpec.door.wall === side) {
        hasDoorCutout = true;
        const localCenterX = closedSpec.door.alongCoord * coordSign;
        geo = createWallWithDoorOpeningGeometry(
          wallWidth,
          wallHeight,
          localCenterX,
          closedSpec.door.width,
          closedSpec.door.height
        );
        openingAreaM2 += closedSpec.door.width * closedSpec.door.height;
        const uMin = clamp((localCenterX - closedSpec.door.width * 0.5 + wallWidth * 0.5) / wallWidth, 0, 1);
        const uMax = clamp((localCenterX + closedSpec.door.width * 0.5 + wallWidth * 0.5) / wallWidth, 0, 1);
        const vMin = 0;
        const vMax = clamp(closedSpec.door.height / wallHeight, 0, 1);
        openings.push({ uMin, uMax, vMin, vMax });
      } else if (closedSpec && closedSpec.window.wall === side) {
        hasWindowCutout = true;
        const localCenterX = closedSpec.window.alongCoord * coordSign;
        geo = createWallWithWindowOpeningGeometry(
          wallWidth,
          wallHeight,
          localCenterX,
          closedSpec.window.centerY,
          closedSpec.window.width,
          closedSpec.window.height
        );
        openingAreaM2 += closedSpec.window.width * closedSpec.window.height;
        const uMin = clamp((localCenterX - closedSpec.window.width * 0.5 + wallWidth * 0.5) / wallWidth, 0, 1);
        const uMax = clamp((localCenterX + closedSpec.window.width * 0.5 + wallWidth * 0.5) / wallWidth, 0, 1);
        const vMin = clamp((closedSpec.window.centerY - closedSpec.window.height * 0.5) / wallHeight, 0, 1);
        const vMax = clamp((closedSpec.window.centerY + closedSpec.window.height * 0.5) / wallHeight, 0, 1);
        openings.push({ uMin, uMax, vMin, vMax });
      } else {
        geo = new THREE.PlaneGeometry(wallWidth, wallHeight);
      }

      const canvas = document.createElement('canvas');
      canvas.width = WALL_CANVAS_W;
      canvas.height = WALL_CANVAS_H;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, WALL_CANVAS_W, WALL_CANVAS_H);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.anisotropy = 4;
      texture.needsUpdate = true;

      const material = new THREE.MeshPhysicalMaterial({
        map: texture,
        color: 0xffffff,
        transparent: true,
        opacity: 1.0,
        alphaTest: 0.04,
        roughness: 0.65,
        metalness: 0.04,
        clearcoat: 0.1,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.15,
        side: THREE.FrontSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });

      const mesh = new THREE.Mesh(geo, material);
      mesh.name = `interactive_wall_overlay_${envId}_${side}`;
      mesh.receiveShadow = true;
      mesh.renderOrder = 3;

      const worldNormal = new THREE.Vector3();
      const worldCenter = new THREE.Vector3();
      if (side === 'back') {
        mesh.position.set(0, wallHeight * 0.5, -roomD * 0.5 + WALL_OVERLAY_OFFSET_M);
        mesh.rotation.y = 0;
        worldNormal.set(0, 0, 1);
        worldCenter.copy(mesh.position);
      } else if (side === 'right') {
        mesh.position.set(roomW * 0.5 - WALL_OVERLAY_OFFSET_M, wallHeight * 0.5, 0);
        mesh.rotation.y = -Math.PI / 2;
        worldNormal.set(-1, 0, 0);
        worldCenter.copy(mesh.position);
      } else {
        mesh.position.set(-roomW * 0.5 + WALL_OVERLAY_OFFSET_M, wallHeight * 0.5, 0);
        mesh.rotation.y = Math.PI / 2;
        worldNormal.set(1, 0, 0);
        worldCenter.copy(mesh.position);
      }

      const { line: borderLine, mat: borderMat } = createWallBorderLine(wallWidth, wallHeight);
      mesh.add(borderLine);
      group.add(mesh);

      // Build coverage valid mask excluding door/window openings
      const validMask = new Uint8Array(GRID_COLS * GRID_ROWS);
      let validCellCount = 0;
      for (let r = 0; r < GRID_ROWS; r++) {
        const vCenter = (r + 0.5) / GRID_ROWS;
        for (let c = 0; c < GRID_COLS; c++) {
          const uCenter = (c + 0.5) / GRID_COLS;
          const insideOpening = openings.some(
            (op) =>
              uCenter >= op.uMin &&
              uCenter <= op.uMax &&
              vCenter >= op.vMin &&
              vCenter <= op.vMax
          );
          const idx = r * GRID_COLS + c;
          if (!insideOpening) {
            validMask[idx] = 1;
            validCellCount++;
          }
        }
      }

      const stripCount = Math.max(4, Math.min(12, Math.round(wallWidth / 0.95)));
      const usableAreaM2 = Math.max(1.0, Number((wallWidth * wallHeight - openingAreaM2).toFixed(1)));

      const slot: WallRuntimeSlot = {
        id: side,
        label: WALL_LABELS[side],
        envId,
        widthM: wallWidth,
        heightM: wallHeight,
        usableAreaM2,
        hasDoorCutout,
        hasWindowCutout,
        openings,
        worldNormal,
        worldCenter,
        mesh,
        material,
        canvas,
        ctx,
        texture,
        borderLine,
        borderMat,
        gridCols: GRID_COLS,
        gridRows: GRID_ROWS,
        validMask,
        validCellCount: Math.max(1, validCellCount),
        primerGrid: new Uint8Array(GRID_COLS * GRID_ROWS),
        colorGrid: new Uint8Array(GRID_COLS * GRID_ROWS),
        varnishGrid: new Uint8Array(GRID_COLS * GRID_ROWS),
        appliedMode: null,
        lastResinStyle: 'marble',
        lastResinColorId: 'carrara',
        lastWallpaperPatternId: 'geo_3d',
        stripCount,
        stripProgress: new Float32Array(stripCount),
        bubbles: [],
        distanceM: 0,
        dirtyCanvas: false,
      };
      mesh.userData.wallSlot = slot;
      slots.push(slot);
    }

    wallsByEnv[envId] = slots;
  };

  (Object.keys(room.environments) as EnvironmentId[]).forEach((envId) => {
    buildWallsForEnv(envId);
  });

  // Controller State
  let activeEnvId: EnvironmentId = room.getActiveEnvironment().id;
  let isRootVisible = true;
  let modeEnabled = false;
  let lockedWallId: WallSideId | null = null;
  let selectedWallId: WallSideId | null = null;
  let hoveredWallId: WallSideId | null = null;
  let pointerStrokeActive = false;
  let isApplyingNow = false;
  let hasPointerNdc = false;
  let lastStrokeUv: { u: number; v: number; wallId: WallSideId } | null = null;

  const config: WallApplicationConfig = {
    surfaceMode: 'resin',
    resinStage: 'primer',
    resinStyle: 'marble',
    resinColorId: 'carrara',
    wallpaperPatternId: 'geo_3d',
    wallpaperStage: 'strips',
    brushSizeM: 0.72,
  };

  const listeners = new Set<(state: WallApplicationHudState) => void>();
  let lastEmitSignature = '';
  let emitThrottleAccum = 0;

  // Pre-allocated math objects (zero allocations in render loop)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const aimOrigin = new THREE.Vector3();
  const aimDir = new THREE.Vector3();
  const tempVec = new THREE.Vector3();
  const tempNormal = new THREE.Vector3();
  const tempQuat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  const getActiveSlots = (): WallRuntimeSlot[] => wallsByEnv[activeEnvId] ?? [];

  const getSlotById = (id: WallSideId | null): WallRuntimeSlot | null => {
    if (!id) return null;
    return getActiveSlots().find((s) => s.id === id) ?? null;
  };

  const syncEnvVisibility = () => {
    rootGroup.visible = isRootVisible;
    (Object.keys(envGroups) as EnvironmentId[]).forEach((id) => {
      const grp = envGroups[id];
      if (grp) {
        grp.visible = id === activeEnvId;
      }
    });
  };
  syncEnvVisibility();

  const computeSlotTelemetry = (slot: WallRuntimeSlot): WallSlotTelemetry => {
    let primerCount = 0;
    let colorCount = 0;
    let varnishCount = 0;
    const len = slot.validMask.length;
    for (let i = 0; i < len; i++) {
      if (!slot.validMask[i]) continue;
      if (slot.primerGrid[i]) primerCount++;
      if (slot.colorGrid[i]) colorCount++;
      if (slot.varnishGrid[i]) varnishCount++;
    }
    const primerPct = Math.round((primerCount / slot.validCellCount) * 100);
    const colorPct = Math.round((colorCount / slot.validCellCount) * 100);
    const varnishPct = Math.round((varnishCount / slot.validCellCount) * 100);

    let stripSum = 0;
    let stripsApplied = 0;
    for (let i = 0; i < slot.stripCount; i++) {
      stripSum += slot.stripProgress[i];
      if (slot.stripProgress[i] >= 0.96) stripsApplied++;
    }
    const stripAvgPct = Math.round((stripSum / Math.max(1, slot.stripCount)) * 100);

    const bubblesTotal = slot.bubbles.length;
    const bubblesRemaining = slot.bubbles.filter((b) => b.smoothed < 0.92).length;
    const smoothingPct =
      bubblesTotal > 0
        ? Math.round(((bubblesTotal - bubblesRemaining) / bubblesTotal) * 100)
        : stripsApplied > 0
          ? 100
          : 0;

    let coveragePct = 0;
    if (slot.appliedMode === 'wallpaper_3d') {
      coveragePct = stripAvgPct;
    } else if (slot.appliedMode === 'resin') {
      coveragePct = Math.max(primerPct, colorPct, varnishPct);
    }

    return {
      id: slot.id,
      label: slot.label,
      widthM: Number(slot.widthM.toFixed(1)),
      heightM: Number(slot.heightM.toFixed(1)),
      usableAreaM2: slot.usableAreaM2,
      hasDoorCutout: slot.hasDoorCutout,
      hasWindowCutout: slot.hasWindowCutout,
      appliedMode: slot.appliedMode,
      coveragePct,
      primerPct,
      colorPct,
      varnishPct,
      stripsApplied,
      totalStrips: slot.stripCount,
      bubblesTotal,
      bubblesRemaining,
      smoothingPct,
      distanceM: Number(slot.distanceM.toFixed(1)),
    };
  };

  const buildHudState = (): WallApplicationHudState => {
    const slots = getActiveSlots();
    const walls = slots.map(computeSlotTelemetry);
    const activeWall =
      walls.find((w) => w.id === selectedWallId) ?? walls[0] ?? null;
    return {
      enabled: modeEnabled,
      envId: activeEnvId,
      hasApplicableWalls: slots.length > 0,
      config: { ...config },
      selectedWallId: activeWall ? activeWall.id : null,
      lockedWallId,
      hoveredWallId,
      isApplyingNow,
      walls,
      activeWall,
    };
  };

  const emitState = (force = false) => {
    const state = buildHudState();
    const sig = JSON.stringify({
      e: state.enabled,
      env: state.envId,
      cfg: state.config,
      sel: state.selectedWallId,
      lock: state.lockedWallId,
      hov: state.hoveredWallId,
      app: state.isApplyingNow,
      w: state.walls.map((x) => [
        x.id,
        x.appliedMode,
        x.coveragePct,
        x.primerPct,
        x.colorPct,
        x.varnishPct,
        x.stripsApplied,
        x.bubblesRemaining,
      ]),
    });
    if (!force && sig === lastEmitSignature) return;
    lastEmitSignature = sig;
    listeners.forEach((fn) => fn(state));
  };

  const updateSlotMaterialPbr = (slot: WallRuntimeSlot) => {
    const mat = slot.material;
    if (slot.appliedMode === 'wallpaper_3d') {
      const patternPreset =
        WALL_WALLPAPER_PATTERNS.find((p) => p.id === slot.lastWallpaperPatternId) ??
        WALL_WALLPAPER_PATTERNS[0];
      const assets = getWallpaperAssets(patternPreset.id);
      const repX = Math.max(1.5, slot.widthM / 1.45);
      const repY = Math.max(1.2, slot.heightM / 1.45);

      if (mat.normalMap !== assets.normalTexture) {
        mat.normalMap = assets.normalTexture;
      }
      assets.normalTexture.repeat.set(repX, repY);

      const bubblesRemaining = slot.bubbles.filter((b) => b.smoothed < 0.92).length;
      const smoothBoost = slot.bubbles.length > 0 && bubblesRemaining === 0 ? 1.0 : 0.86;
      mat.normalScale.set(
        patternPreset.normalStrength * smoothBoost,
        patternPreset.normalStrength * smoothBoost
      );
      mat.roughness = patternPreset.baseRoughness;
      mat.metalness = patternPreset.id === 'marble_3d' ? 0.08 : 0.02;
      mat.clearcoat = patternPreset.clearcoat;
      mat.clearcoatRoughness = patternPreset.id === 'marble_3d' ? 0.14 : 0.35;
      mat.envMapIntensity = patternPreset.id === 'marble_3d' ? 1.3 : 1.05;
      mat.needsUpdate = true;
      return;
    }

    // Resin Vertical PBR progression
    const tel = computeSlotTelemetry(slot);
    const varnishRatio = tel.varnishPct / 100;
    const colorRatio = tel.colorPct / 100;
    const isMetallic = slot.lastResinStyle === 'metallic';
    const isCement = slot.lastResinStyle === 'burnt_cement';

    mat.normalMap = softResinNormalTex;
    softResinNormalTex.repeat.set(
      Math.max(2, slot.widthM / 2.2),
      Math.max(1.5, slot.heightM / 2.2)
    );
    const nScale = isCement ? 0.32 * (1 - varnishRatio * 0.55) : 0.14 * (1 - varnishRatio * 0.7);
    mat.normalScale.set(nScale, nScale);

    const baseRough =
      colorRatio < 0.05
        ? 0.72 // primer matte
        : isCement
          ? 0.56
          : isMetallic
            ? 0.28
            : 0.34;
    mat.roughness = clamp(baseRough * (1 - varnishRatio * 0.82) + 0.05 * varnishRatio, 0.05, 0.76);
    mat.metalness = isMetallic && colorRatio > 0.05 ? 0.38 : 0.04;
    mat.clearcoat = clamp(0.08 + colorRatio * 0.22 + varnishRatio * 0.72, 0.08, 1.0);
    mat.clearcoatRoughness = clamp(0.32 - varnishRatio * 0.29, 0.025, 0.34);
    mat.envMapIntensity = 1.08 + varnishRatio * 0.42;
    mat.needsUpdate = true;
  };

  const spawnBubblesForStrip = (slot: WallRuntimeSlot, stripIdx: number) => {
    if (slot.bubbles.some((b) => b.stripIndex === stripIdx)) return;
    const rand = createDeterministicRng(
      slot.id.charCodeAt(0) * 199 + stripIdx * 877 + activeEnvId.charCodeAt(0) * 53
    );
    const uStart = stripIdx / slot.stripCount;
    const uWidth = 1 / slot.stripCount;
    const count = 3 + Math.floor(rand() * 3); // 3..5 bubbles per strip

    for (let i = 0; i < count; i++) {
      const u = uStart + uWidth * (0.16 + rand() * 0.68);
      const v = 0.12 + rand() * 0.76;
      const inOpening = slot.openings.some(
        (op) => u >= op.uMin && u <= op.uMax && v >= op.vMin && v <= op.vMax
      );
      if (inOpening) continue;
      slot.bubbles.push({
        u,
        v,
        radiusPx: 11 + rand() * 14,
        stripIndex: stripIdx,
        smoothed: 0,
      });
    }
  };

  const redrawWallWallpaperCanvas = (slot: WallRuntimeSlot) => {
    const ctx = slot.ctx;
    ctx.clearRect(0, 0, WALL_CANVAS_W, WALL_CANVAS_H);

    const assets = getWallpaperAssets(slot.lastWallpaperPatternId);
    const tileW = Math.max(96, Math.round(WALL_CANVAS_W / Math.max(2, slot.widthM / 1.45)));
    const tileH = Math.max(96, Math.round(WALL_CANVAS_H / Math.max(1.4, slot.heightM / 1.45)));
    const stripPxW = WALL_CANVAS_W / slot.stripCount;

    for (let i = 0; i < slot.stripCount; i++) {
      const prog = slot.stripProgress[i];
      if (prog <= 0.005) continue;

      const sx = Math.floor(i * stripPxW);
      const sw = Math.ceil(stripPxW) + 1;
      const sh = Math.ceil(WALL_CANVAS_H * clamp(prog, 0, 1));

      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, 0, sw, sh);
      ctx.clip();

      // Tile crisp pattern seamlessly aligned across strips
      const startTileX = Math.floor(sx / tileW) * tileW;
      for (let tx = startTileX; tx < sx + sw + tileW; tx += tileW) {
        for (let ty = 0; ty < sh + tileH; ty += tileH) {
          ctx.drawImage(assets.albedoCanvas, tx, ty, tileW, tileH);
        }
      }

      // Subtle vertical seam line at strip boundary for realistic roll alignment
      ctx.strokeStyle = 'rgba(20, 26, 36, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx + 0.5, 0);
      ctx.lineTo(sx + 0.5, sh);
      ctx.stroke();

      // Leading roll edge shadow while strip is still unrolling
      if (prog < 0.99) {
        const rollGrad = ctx.createLinearGradient(0, Math.max(0, sh - 18), 0, sh);
        rollGrad.addColorStop(0, 'rgba(0,0,0,0)');
        rollGrad.addColorStop(0.7, 'rgba(15,23,42,0.28)');
        rollGrad.addColorStop(1, 'rgba(255,255,255,0.45)');
        ctx.fillStyle = rollGrad;
        ctx.fillRect(sx, Math.max(0, sh - 18), sw, 18);
      }

      ctx.restore();
    }

    // Render remaining air bubbles / creases awaiting smoothing
    for (const b of slot.bubbles) {
      if (b.smoothed >= 0.96) continue;
      const alpha = (1 - b.smoothed) * 0.72;
      const bx = b.u * WALL_CANVAS_W;
      const by = (1 - b.v) * WALL_CANVAS_H;
      const rx = b.radiusPx * (1.15 - b.smoothed * 0.35);
      const ry = b.radiusPx * (0.72 - b.smoothed * 0.25);

      ctx.save();
      ctx.translate(bx, by);
      const grad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.25, 1, 0, 0, rx);
      grad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.75).toFixed(3)})`);
      grad.addColorStop(0.58, `rgba(215, 224, 236, ${(alpha * 0.35).toFixed(3)})`);
      grad.addColorStop(0.84, `rgba(15, 23, 42, ${(alpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    slot.texture.needsUpdate = true;
    updateSlotMaterialPbr(slot);
  };

  const paintResinDab = (slot: WallRuntimeSlot, u: number, v: number) => {
    if (slot.appliedMode === 'wallpaper_3d') {
      // Switching surface mode cleanly replaces previous wallpaper layer on this wall
      slot.stripProgress.fill(0);
      slot.bubbles = [];
      slot.ctx.clearRect(0, 0, WALL_CANVAS_W, WALL_CANVAS_H);
    }
    slot.appliedMode = 'resin';
    slot.lastResinStyle = config.resinStyle;
    slot.lastResinColorId = config.resinColorId;

    const radiusU = (config.brushSizeM * 0.5) / Math.max(1, slot.widthM);
    const radiusV = (config.brushSizeM * 0.5) / Math.max(1, slot.heightM);
    const cx = u * WALL_CANVAS_W;
    const cy = (1 - v) * WALL_CANVAS_H;
    const rxPx = Math.max(18, radiusU * WALL_CANVAS_W);
    const ryPx = Math.max(18, radiusV * WALL_CANVAS_H);

    const ctx = slot.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rxPx, ryPx, 0, 0, Math.PI * 2);
    ctx.clip();

    if (config.resinStage === 'primer') {
      const grad = ctx.createRadialGradient(cx, cy, rxPx * 0.2, cx, cy, rxPx);
      grad.addColorStop(0, 'rgba(229, 234, 240, 0.94)');
      grad.addColorStop(0.78, 'rgba(224, 230, 237, 0.84)');
      grad.addColorStop(1, 'rgba(220, 226, 234, 0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - rxPx, cy - ryPx, rxPx * 2, ryPx * 2);
    } else if (config.resinStage === 'color') {
      const patCanvas = getResinPatternCanvas(config.resinStyle, config.resinColorId);
      const tileW = Math.max(140, Math.round(WALL_CANVAS_W / Math.max(1.8, slot.widthM / 2.4)));
      const tileH = Math.max(140, Math.round(WALL_CANVAS_H / Math.max(1.2, slot.heightM / 2.4)));
      const x0 = Math.floor((cx - rxPx) / tileW) * tileW;
      const y0 = Math.floor((cy - ryPx) / tileH) * tileH;
      for (let tx = x0; tx <= cx + rxPx; tx += tileW) {
        for (let ty = y0; ty <= cy + ryPx; ty += tileH) {
          ctx.drawImage(patCanvas, tx, ty, tileW, tileH);
        }
      }
    } else {
      // Varnish / Gloss glaze stage: ensures color underneath if untouched + adds luminous topcoat sheen
      const patCanvas = getResinPatternCanvas(config.resinStyle, config.resinColorId);
      const tileW = Math.max(140, Math.round(WALL_CANVAS_W / Math.max(1.8, slot.widthM / 2.4)));
      const tileH = Math.max(140, Math.round(WALL_CANVAS_H / Math.max(1.2, slot.heightM / 2.4)));
      const x0 = Math.floor((cx - rxPx) / tileW) * tileW;
      const y0 = Math.floor((cy - ryPx) / tileH) * tileH;
      ctx.globalAlpha = 0.28;
      for (let tx = x0; tx <= cx + rxPx; tx += tileW) {
        for (let ty = y0; ty <= cy + ryPx; ty += tileH) {
          ctx.drawImage(patCanvas, tx, ty, tileW, tileH);
        }
      }
      ctx.globalAlpha = 1;
      const glaze = ctx.createLinearGradient(cx - rxPx, cy - ryPx, cx + rxPx, cy + ryPx);
      glaze.addColorStop(0, 'rgba(255,255,255,0.16)');
      glaze.addColorStop(0.5, 'rgba(255,255,255,0.03)');
      glaze.addColorStop(1, 'rgba(255,255,255,0.11)');
      ctx.fillStyle = glaze;
      ctx.fillRect(cx - rxPx, cy - ryPx, rxPx * 2, ryPx * 2);
    }

    ctx.restore();
    slot.dirtyCanvas = true;

    // Update coverage grids
    const minC = Math.max(0, Math.floor((u - radiusU) * GRID_COLS));
    const maxC = Math.min(GRID_COLS - 1, Math.ceil((u + radiusU) * GRID_COLS));
    const minR = Math.max(0, Math.floor((v - radiusV) * GRID_ROWS));
    const maxR = Math.min(GRID_ROWS - 1, Math.ceil((v + radiusV) * GRID_ROWS));

    for (let r = minR; r <= maxR; r++) {
      const vc = (r + 0.5) / GRID_ROWS;
      const dv = (vc - v) / Math.max(0.001, radiusV);
      for (let c = minC; c <= maxC; c++) {
        const uc = (c + 0.5) / GRID_COLS;
        const du = (uc - u) / Math.max(0.001, radiusU);
        if (du * du + dv * dv > 1.05) continue;
        const idx = r * GRID_COLS + c;
        if (!slot.validMask[idx]) continue;
        if (config.resinStage === 'primer') {
          slot.primerGrid[idx] = 1;
        } else if (config.resinStage === 'color') {
          slot.primerGrid[idx] = 1;
          slot.colorGrid[idx] = 1;
        } else {
          slot.primerGrid[idx] = 1;
          slot.colorGrid[idx] = 1;
          slot.varnishGrid[idx] = 1;
        }
      }
    }
  };

  const applyWallpaperAtUv = (slot: WallRuntimeSlot, u: number, v: number, delta: number) => {
    if (
      slot.appliedMode === 'resin' ||
      (slot.appliedMode === 'wallpaper_3d' &&
        slot.lastWallpaperPatternId !== config.wallpaperPatternId)
    ) {
      slot.primerGrid.fill(0);
      slot.colorGrid.fill(0);
      slot.varnishGrid.fill(0);
      slot.stripProgress.fill(0);
      slot.bubbles = [];
    }
    slot.appliedMode = 'wallpaper_3d';
    slot.lastWallpaperPatternId = config.wallpaperPatternId;

    if (config.wallpaperStage === 'strips') {
      const stripIdx = clamp(Math.floor(u * slot.stripCount), 0, slot.stripCount - 1);
      const prev = slot.stripProgress[stripIdx];
      const next = clamp(prev + Math.max(0.18, delta * 1.85), 0, 1);
      slot.stripProgress[stripIdx] = next;
      if (next >= 0.85 && prev < 0.85) {
        spawnBubblesForStrip(slot, stripIdx);
      }
      // If current strip is already 100%, gently advance nearest incomplete strip for smooth continuous dragging
      if (prev >= 0.995) {
        let bestIdx = -1;
        let bestDist = Infinity;
        for (let i = 0; i < slot.stripCount; i++) {
          if (slot.stripProgress[i] < 0.995) {
            const d = Math.abs(i - stripIdx);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
        }
        if (bestIdx >= 0) {
          const p2 = slot.stripProgress[bestIdx];
          const n2 = clamp(p2 + Math.max(0.16, delta * 1.6), 0, 1);
          slot.stripProgress[bestIdx] = n2;
          if (n2 >= 0.85 && p2 < 0.85) {
            spawnBubblesForStrip(slot, bestIdx);
          }
        }
      }
      slot.dirtyCanvas = true;
      return;
    }

    // Smoothing stage: flatten bubbles near spatula/brush UV (and softly assist nearby)
    const radiusU = Math.max(0.14, (config.brushSizeM * 0.95) / Math.max(1, slot.widthM));
    const radiusV = Math.max(0.18, (config.brushSizeM * 0.95) / Math.max(1, slot.heightM));
    let anyChanged = false;
    for (const b of slot.bubbles) {
      if (b.smoothed >= 1) continue;
      const du = (b.u - u) / radiusU;
      const dv = (b.v - v) / radiusV;
      if (du * du + dv * dv <= 1.45) {
        b.smoothed = clamp(b.smoothed + Math.max(0.32, delta * 2.8), 0, 1);
        anyChanged = true;
      }
    }
    if (anyChanged) {
      slot.dirtyCanvas = true;
    }
  };

  const applyAtWallHit = (
    slot: WallRuntimeSlot,
    uv: THREE.Vector2,
    delta: number,
    interpolateFromLast: boolean
  ) => {
    if (config.surfaceMode === 'resin') {
      if (
        interpolateFromLast &&
        lastStrokeUv &&
        lastStrokeUv.wallId === slot.id
      ) {
        const dist = Math.hypot(uv.x - lastStrokeUv.u, uv.y - lastStrokeUv.v);
        const steps = clamp(Math.ceil(dist / 0.025), 1, 14);
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const iu = lastStrokeUv.u + (uv.x - lastStrokeUv.u) * t;
          const iv = lastStrokeUv.v + (uv.y - lastStrokeUv.v) * t;
          paintResinDab(slot, iu, iv);
        }
      } else {
        paintResinDab(slot, uv.x, uv.y);
      }
      lastStrokeUv = { u: uv.x, v: uv.y, wallId: slot.id };
    } else {
      applyWallpaperAtUv(slot, uv.x, uv.y, delta);
      lastStrokeUv = { u: uv.x, v: uv.y, wallId: slot.id };
    }
  };

  const flushDirtySlots = () => {
    const slots = getActiveSlots();
    for (const slot of slots) {
      if (!slot.dirtyCanvas) continue;
      slot.dirtyCanvas = false;
      if (slot.appliedMode === 'wallpaper_3d') {
        redrawWallWallpaperCanvas(slot);
      } else {
        slot.texture.needsUpdate = true;
        updateSlotMaterialPbr(slot);
      }
    }
  };

  const positionCursorOnHit = (
    slot: WallRuntimeSlot,
    worldPoint: THREE.Vector3,
    uv: THREE.Vector2
  ) => {
    tempNormal.copy(slot.worldNormal);
    cursorGroup.position.copy(worldPoint).addScaledVector(tempNormal, 0.018);
    tempQuat.setFromUnitVectors(zAxis, tempNormal);
    cursorGroup.quaternion.copy(tempQuat);

    const scale =
      config.surfaceMode === 'resin'
        ? clamp(config.brushSizeM * 1.4, 0.55, 1.8)
        : config.wallpaperStage === 'smoothing'
          ? 1.15
          : 0.78;
    cursorGroup.scale.setScalar(scale);

    if (config.surfaceMode === 'resin') {
      cursorRingMat.color.setHex(
        config.resinStage === 'primer'
          ? 0xe2e8f0
          : config.resinStage === 'varnish'
            ? 0x38bdf8
            : 0xf59e0b
      );
      stripGuideMesh.visible = false;
    } else if (config.wallpaperStage === 'strips') {
      cursorRingMat.color.setHex(0xf59e0b);
      const stripIdx = clamp(Math.floor(uv.x * slot.stripCount), 0, slot.stripCount - 1);
      const stripW = slot.widthM / slot.stripCount;
      const localX = -slot.widthM * 0.5 + (stripIdx + 0.5) * stripW;
      stripGuideMesh.scale.set(stripW - 0.02, slot.heightM - 0.06, 1);
      stripGuideMesh.quaternion.copy(slot.mesh.quaternion);
      tempVec.set(localX, 0, 0.014).applyQuaternion(slot.mesh.quaternion);
      stripGuideMesh.position.copy(slot.mesh.position).add(tempVec);
      stripGuideMesh.visible = true;
    } else {
      cursorRingMat.color.setHex(0x22c55e);
      stripGuideMesh.visible = false;
    }

    cursorGroup.visible = true;
  };

  const resetWallSlot = (slot: WallRuntimeSlot) => {
    slot.appliedMode = null;
    slot.primerGrid.fill(0);
    slot.colorGrid.fill(0);
    slot.varnishGrid.fill(0);
    slot.stripProgress.fill(0);
    slot.bubbles = [];
    slot.ctx.clearRect(0, 0, WALL_CANVAS_W, WALL_CANVAS_H);
    slot.texture.needsUpdate = true;
    slot.material.normalMap = null;
    slot.material.roughness = 0.65;
    slot.material.metalness = 0.04;
    slot.material.clearcoat = 0.1;
    slot.material.needsUpdate = true;
    slot.dirtyCanvas = false;
  };

  const raycastPointerWalls = (
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera
  ): { slot: WallRuntimeSlot; hit: THREE.Intersection } | null => {
    const slots = getActiveSlots();
    if (slots.length === 0) return null;
    const meshes = lockedWallId
      ? slots.filter((s) => s.id === lockedWallId).map((s) => s.mesh)
      : slots.map((s) => s.mesh);
    if (meshes.length === 0) return null;

    pointerNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    const hit = hits[0];
    const slot = hit.object.userData.wallSlot as WallRuntimeSlot | undefined;
    if (!slot || !hit.uv) return null;
    return { slot, hit };
  };

  return {
    setEnvironment: (envId: EnvironmentId) => {
      activeEnvId = envId;
      lockedWallId = null;
      hoveredWallId = null;
      pointerStrokeActive = false;
      isApplyingNow = false;
      lastStrokeUv = null;
      const slots = getActiveSlots();
      selectedWallId = slots[0]?.id ?? null;
      cursorGroup.visible = false;
      stripGuideMesh.visible = false;
      syncEnvVisibility();
      emitState(true);
    },

    setVisible: (visible: boolean) => {
      isRootVisible = visible;
      if (!visible) {
        cursorGroup.visible = false;
        stripGuideMesh.visible = false;
        pointerStrokeActive = false;
        isApplyingNow = false;
      }
      syncEnvVisibility();
    },

    setModeEnabled: (enabled: boolean) => {
      modeEnabled = enabled;
      if (!enabled) {
        pointerStrokeActive = false;
        isApplyingNow = false;
        hoveredWallId = null;
        lastStrokeUv = null;
        cursorGroup.visible = false;
        stripGuideMesh.visible = false;
        getActiveSlots().forEach((s) => {
          s.borderLine.visible = false;
        });
      } else {
        const slots = getActiveSlots();
        if (!selectedWallId && slots.length > 0) {
          selectedWallId = slots[0].id;
        }
      }
      emitState(true);
    },

    isModeEnabled: () => modeEnabled,

    setConfig: (partial: Partial<WallApplicationConfig>) => {
      Object.assign(config, partial);
      emitState(true);
    },

    selectWall: (wallId: WallSideId | null) => {
      lockedWallId = wallId;
      if (wallId) {
        selectedWallId = wallId;
      }
      emitState(true);
    },

    resetSelectedWall: () => {
      const target = getSlotById(selectedWallId) ?? getActiveSlots()[0] ?? null;
      if (!target) return;
      resetWallSlot(target);
      emitState(true);
    },

    applyQuickStep: () => {
      const slot = getSlotById(selectedWallId) ?? getActiveSlots()[0] ?? null;
      if (!slot) return;

      if (config.surfaceMode === 'resin') {
        // Applies a clean wide vertical pass across the whole wall for the active resin stage
        const cols = 10;
        const rows = 5;
        const prevBrush = config.brushSizeM;
        config.brushSizeM = Math.max(prevBrush, Math.max(slot.widthM / cols, slot.heightM / rows) * 1.45);
        for (let r = 0; r < rows; r++) {
          const v = (r + 0.5) / rows;
          for (let c = 0; c < cols; c++) {
            const u = (c + 0.5) / cols;
            paintResinDab(slot, u, v);
          }
        }
        config.brushSizeM = prevBrush;
        // Fill any edge valid cells for clean 100% completion
        for (let i = 0; i < slot.validMask.length; i++) {
          if (!slot.validMask[i]) continue;
          if (config.resinStage === 'primer') {
            slot.primerGrid[i] = 1;
          } else if (config.resinStage === 'color') {
            slot.primerGrid[i] = 1;
            slot.colorGrid[i] = 1;
          } else {
            slot.primerGrid[i] = 1;
            slot.colorGrid[i] = 1;
            slot.varnishGrid[i] = 1;
          }
        }
      } else {
        if (
          slot.appliedMode === 'resin' ||
          (slot.appliedMode === 'wallpaper_3d' &&
            slot.lastWallpaperPatternId !== config.wallpaperPatternId)
        ) {
          slot.primerGrid.fill(0);
          slot.colorGrid.fill(0);
          slot.varnishGrid.fill(0);
          slot.stripProgress.fill(0);
          slot.bubbles = [];
        }
        slot.appliedMode = 'wallpaper_3d';
        slot.lastWallpaperPatternId = config.wallpaperPatternId;

        if (config.wallpaperStage === 'strips') {
          for (let i = 0; i < slot.stripCount; i++) {
            slot.stripProgress[i] = 1;
            spawnBubblesForStrip(slot, i);
          }
        } else {
          for (const b of slot.bubbles) {
            b.smoothed = 1;
          }
        }
        slot.dirtyCanvas = true;
      }

      flushDirtySlots();
      emitState(true);
    },

    tryStartPointerStroke: (ndcX: number, ndcY: number, camera: THREE.Camera): boolean => {
      if (!modeEnabled || !isRootVisible) return false;
      hasPointerNdc = true;
      const res = raycastPointerWalls(ndcX, ndcY, camera);
      if (!res || !res.hit.uv) return false;

      pointerStrokeActive = true;
      isApplyingNow = true;
      selectedWallId = res.slot.id;
      hoveredWallId = res.slot.id;
      lastStrokeUv = null;

      positionCursorOnHit(res.slot, res.hit.point, res.hit.uv);
      applyAtWallHit(res.slot, res.hit.uv, 0.16, false);
      flushDirtySlots();
      emitState(true);
      return true;
    },

    handlePointerMove: (
      ndcX: number,
      ndcY: number,
      camera: THREE.Camera,
      isDragging: boolean
    ) => {
      if (!modeEnabled || !isRootVisible) return;
      hasPointerNdc = true;
      pointerNdc.set(ndcX, ndcY);

      const res = raycastPointerWalls(ndcX, ndcY, camera);
      if (!res || !res.hit.uv) {
        hoveredWallId = null;
        if (!isDragging) {
          cursorGroup.visible = false;
          stripGuideMesh.visible = false;
        }
        return;
      }

      hoveredWallId = res.slot.id;
      if (!lockedWallId) {
        selectedWallId = res.slot.id;
      }
      positionCursorOnHit(res.slot, res.hit.point, res.hit.uv);

      if (isDragging && pointerStrokeActive) {
        isApplyingNow = true;
        applyAtWallHit(res.slot, res.hit.uv, 0.05, true);
        flushDirtySlots();
      }
    },

    endPointerStroke: () => {
      if (!pointerStrokeActive) return;
      pointerStrokeActive = false;
      isApplyingNow = false;
      lastStrokeUv = null;
      emitState(true);
    },

    isPointerStrokeActive: () => pointerStrokeActive,

    update: (
      delta: number,
      paulaoPos: THREE.Vector3,
      paulaoRotY: number,
      camera: THREE.Camera,
      isActionHeld: boolean
    ) => {
      const slots = getActiveSlots();
      if (!isRootVisible || slots.length === 0) return;

      // Update distance from Paulão to each wall plane
      for (const slot of slots) {
        tempVec.copy(paulaoPos).sub(slot.worldCenter);
        slot.distanceM = Math.max(0, Math.abs(tempVec.dot(slot.worldNormal)));
      }

      if (!modeEnabled) {
        cursorGroup.visible = false;
        stripGuideMesh.visible = false;
        for (const slot of slots) {
          slot.borderLine.visible = false;
        }
        return;
      }

      // Select wall automatically by proximity + Paulão facing if not locked and not actively pointer-hovered
      if (lockedWallId) {
        selectedWallId = lockedWallId;
      } else if (!hoveredWallId) {
        aimOrigin.set(paulaoPos.x, 1.35, paulaoPos.z);
        aimDir.set(Math.sin(paulaoRotY), 0, Math.cos(paulaoRotY)).normalize();
        raycaster.set(aimOrigin, aimDir);
        const facingHits = raycaster.intersectObjects(
          slots.map((s) => s.mesh),
          false
        );
        if (facingHits.length > 0) {
          const hitSlot = facingHits[0].object.userData.wallSlot as WallRuntimeSlot | undefined;
          if (hitSlot) {
            selectedWallId = hitSlot.id;
          }
        } else {
          // Fallback to nearest wall
          let nearest = slots[0];
          for (const s of slots) {
            if (s.distanceM < nearest.distanceM) nearest = s;
          }
          selectedWallId = nearest.id;
        }
      }

      // Update discrete 3D highlight borders
      for (const slot of slots) {
        const isSel = slot.id === selectedWallId;
        slot.borderLine.visible = isSel;
        if (isSel) {
          slot.borderMat.color.setHex(
            config.surfaceMode === 'wallpaper_3d' ? 0xf59e0b : 0x38bdf8
          );
          slot.borderMat.opacity = hoveredWallId === slot.id || isApplyingNow ? 0.85 : 0.48;
        }
      }

      // Support continuous Gamepad R2 / HUD Hold / Keyboard apply against targeted wall
      if (isActionHeld && !pointerStrokeActive) {
        let hitRes: { slot: WallRuntimeSlot; hit: THREE.Intersection } | null = null;
        if (hasPointerNdc) {
          hitRes = raycastPointerWalls(pointerNdc.x, pointerNdc.y, camera);
        }
        if (!hitRes) {
          // Raycast from Paulão chest along facing direction onto active wall
          aimOrigin.set(paulaoPos.x, 1.45, paulaoPos.z);
          aimDir.set(Math.sin(paulaoRotY), 0, Math.cos(paulaoRotY)).normalize();
          raycaster.set(aimOrigin, aimDir);
          const targetSlot = getSlotById(selectedWallId) ?? slots[0];
          const hits = raycaster.intersectObject(targetSlot.mesh, false);
          if (hits.length > 0 && hits[0].uv) {
            hitRes = { slot: targetSlot, hit: hits[0] };
          } else {
            // Also try camera center ray onto selected wall
            pointerNdc.set(0, 0);
            raycaster.setFromCamera(pointerNdc, camera);
            const camHits = raycaster.intersectObject(targetSlot.mesh, false);
            if (camHits.length > 0 && camHits[0].uv) {
              hitRes = { slot: targetSlot, hit: camHits[0] };
            }
          }
        }

        if (hitRes && hitRes.hit.uv) {
          isApplyingNow = true;
          positionCursorOnHit(hitRes.slot, hitRes.hit.point, hitRes.hit.uv);
          applyAtWallHit(hitRes.slot, hitRes.hit.uv, Math.max(0.016, delta), true);
          flushDirtySlots();
        }
      } else if (!pointerStrokeActive) {
        isApplyingNow = false;
      }

      emitThrottleAccum += delta;
      if (emitThrottleAccum >= 0.14) {
        emitThrottleAccum = 0;
        emitState(false);
      }
    },

    getState: () => buildHudState(),

    subscribe: (listener: (state: WallApplicationHudState) => void) => {
      listeners.add(listener);
      listener(buildHudState());
      return () => {
        listeners.delete(listener);
      };
    },

    dispose: () => {
      listeners.clear();
      (Object.keys(wallsByEnv) as EnvironmentId[]).forEach((envId) => {
        const slots = wallsByEnv[envId] ?? [];
        for (const slot of slots) {
          slot.mesh.geometry.dispose();
          slot.material.dispose();
          slot.texture.dispose();
          slot.borderLine.geometry.dispose();
          slot.borderMat.dispose();
        }
      });
      wallpaperAssetCache.forEach((asset) => {
        asset.normalTexture.dispose();
      });
      wallpaperAssetCache.clear();
      resinCanvasCache.clear();
      softResinNormalTex.dispose();
      cursorRingGeo.dispose();
      cursorRingMat.dispose();
      cursorDotGeo.dispose();
      cursorDotMat.dispose();
      stripGuideGeo.dispose();
      stripGuideMat.dispose();
      scene.remove(rootGroup);
    },
  };
}
