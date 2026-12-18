import * as THREE from 'three';
import type { EnvironmentId } from '../types.ts';
import type { RoomBuildResult } from './room.ts';

export type FloorWallpaperStage = 'strips' | 'smoothing' | 'crystal_resin';
export type FloorWallpaperArtId =
  | 'ocean_3d'
  | 'stones_waterfall_3d'
  | 'marble_depth_3d'
  | 'geo_abyss_3d'
  | 'custom';
export type FloorRotationDeg = 0 | 90 | 180 | 270;

export interface FloorWallpaperArtPreset {
  id: Exclude<FloorWallpaperArtId, 'custom'>;
  label: string;
  subtitle: string;
  swatchStart: string;
  swatchEnd: string;
  normalStrength: number;
}

export const FLOOR_WALLPAPER_ARTS: FloorWallpaperArtPreset[] = [
  {
    id: 'ocean_3d',
    label: 'Fundo do Mar 3D',
    subtitle: 'Corais, água cristalina e golfinhos',
    swatchStart: '#0ea5e9',
    swatchEnd: '#0f3d5e',
    normalStrength: 0.55,
  },
  {
    id: 'stones_waterfall_3d',
    label: 'Pedras & Cachoeira',
    subtitle: 'Seixos de rio e queda d’água',
    swatchStart: '#a89278',
    swatchEnd: '#38bdf8',
    normalStrength: 0.95,
  },
  {
    id: 'marble_depth_3d',
    label: 'Mármore 3D Ouro',
    subtitle: 'Calacatta em camadas com ouro',
    swatchStart: '#f4f1ea',
    swatchEnd: '#c7a45a',
    normalStrength: 0.72,
  },
  {
    id: 'geo_abyss_3d',
    label: 'Ilusão Geométrica',
    subtitle: 'Abismo e cubos em perspectiva',
    swatchStart: '#cbd5e1',
    swatchEnd: '#1e293b',
    normalStrength: 0.85,
  },
];

export interface FloorWallpaperConfig {
  stage: FloorWallpaperStage;
  artId: FloorWallpaperArtId;
  customImageRotationDeg: FloorRotationDeg;
  customImageLabel: string | null;
  brushSizeM: number;
}

export interface FloorWallpaperHudState {
  enabled: boolean;
  envId: EnvironmentId;
  areaM2: number;
  widthM: number;
  depthM: number;
  config: FloorWallpaperConfig;
  stripsApplied: number;
  totalStrips: number;
  stickerPct: number;
  bubblesTotal: number;
  bubblesRemaining: number;
  smoothingPct: number;
  resinPct: number;
  activeStagePct: number;
  hasCustomImage: boolean;
  customImageError: string | null;
  isApplyingNow: boolean;
}

export interface FloorWallpaper3DSystem {
  setEnvironment: (envId: EnvironmentId) => void;
  setVisible: (visible: boolean) => void;
  setModeEnabled: (enabled: boolean) => void;
  isModeEnabled: () => boolean;
  setConfig: (partial: Partial<FloorWallpaperConfig>) => void;
  rotateCustomImage90: () => void;
  loadCustomImageFile: (file: File) => void;
  resetActiveFloor: () => void;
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
  getState: () => FloorWallpaperHudState;
  subscribe: (listener: (state: FloorWallpaperHudState) => void) => () => void;
  dispose: () => void;
}

interface FloorBubble {
  u: number;
  v: number;
  radiusPx: number;
  stripIndex: number;
  smoothed: number; // 0 = intact, 1 = flattened
}

interface ArtAssetBundle {
  albedoCanvas: HTMLCanvasElement;
  normalTexture: THREE.CanvasTexture;
}

interface FloorRuntimeSlot {
  envId: EnvironmentId;
  widthM: number;
  depthM: number;
  areaM2: number;
  centerX: number;
  centerZ: number;
  baseY: number;
  group: THREE.Group;
  stickerMesh: THREE.Mesh;
  stickerMat: THREE.MeshPhysicalMaterial;
  stickerCanvas: HTMLCanvasElement;
  stickerCtx: CanvasRenderingContext2D;
  stickerTex: THREE.CanvasTexture;
  crystalMesh: THREE.Mesh;
  crystalMat: THREE.MeshPhysicalMaterial;
  crystalAlphaCanvas: HTMLCanvasElement;
  crystalAlphaCtx: CanvasRenderingContext2D;
  crystalAlphaTex: THREE.CanvasTexture;
  crystalColorCanvas: HTMLCanvasElement;
  crystalColorCtx: CanvasRenderingContext2D;
  crystalColorTex: THREE.CanvasTexture;
  borderLine: THREE.LineSegments;
  borderMat: THREE.LineBasicMaterial;
  stripCount: number;
  stripProgress: Float32Array;
  bubbles: FloorBubble[];
  resinGrid: Uint8Array;
  appliedArtId: FloorWallpaperArtId | null;
  appliedCustomVersion: number;
  appliedCustomRotation: FloorRotationDeg;
  dirtySticker: boolean;
  dirtyCrystal: boolean;
}

const ART_CANVAS_SIZE = 1024;
const STICKER_CANVAS_SIZE = 1024;
const CRYSTAL_CANVAS_SIZE = 512;
const RESIN_GRID_DIM = 40;
const STICKER_Y_OFFSET_M = 0.0034;
const CRYSTAL_Y_OFFSET_M = 0.0068;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildNormalFromHeight(
  heightCanvas: HTMLCanvasElement,
  strength: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const oCtx = out.getContext('2d')!;
  const oImg = oCtx.createImageData(w, h);
  const dst = oImg.data;

  const sample = (x: number, y: number): number => {
    const cx = clamp(x, 0, w - 1);
    const cy = clamp(y, 0, h - 1);
    return src[(cy * w + cx) * 4] / 255;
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
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  oCtx.putImageData(oImg, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildNormalFromLuminance(
  sourceCanvas: HTMLCanvasElement,
  strength: number
): THREE.CanvasTexture {
  const size = 256;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;
  hCtx.drawImage(sourceCanvas, 0, 0, size, size);
  const img = hCtx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
    d[i + 3] = 255;
  }
  hCtx.putImageData(img, 0, 0);
  return buildNormalFromHeight(hCanvas, strength);
}

function drawDolphinSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angleRad: number,
  isShadow: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  if (isShadow) {
    ctx.fillStyle = 'rgba(4, 34, 58, 0.34)';
    ctx.filter = 'blur(6px)';
  } else {
    const bodyGrad = ctx.createLinearGradient(-90, -32, 80, 32);
    bodyGrad.addColorStop(0, '#5a8ab0');
    bodyGrad.addColorStop(0.45, '#7cb2d6');
    bodyGrad.addColorStop(0.75, '#dbeeff');
    bodyGrad.addColorStop(1, '#3b668c');
    ctx.fillStyle = bodyGrad;
  }

  // Streamlined curved body
  ctx.beginPath();
  ctx.moveTo(95, -4); // rostrum tip
  ctx.quadraticCurveTo(68, -22, 18, -28);
  ctx.quadraticCurveTo(-40, -30, -96, -2); // tail stock
  ctx.quadraticCurveTo(-116, -26, -132, -28); // upper fluke
  ctx.quadraticCurveTo(-116, -4, -108, 4);
  ctx.quadraticCurveTo(-124, 24, -134, 32); // lower fluke
  ctx.quadraticCurveTo(-104, 18, -86, 12);
  ctx.quadraticCurveTo(-30, 26, 26, 20);
  ctx.quadraticCurveTo(66, 14, 95, -4);
  ctx.closePath();
  ctx.fill();

  // Pectoral fins
  ctx.beginPath();
  ctx.moveTo(22, -16);
  ctx.quadraticCurveTo(2, -52, -26, -54);
  ctx.quadraticCurveTo(-14, -26, -4, -16);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(18, 14);
  ctx.quadraticCurveTo(-4, 48, -30, 50);
  ctx.quadraticCurveTo(-16, 24, -6, 14);
  ctx.closePath();
  ctx.fill();

  if (!isShadow) {
    // Specular sunlit dorsal highlight
    ctx.strokeStyle = 'rgba(225, 248, 255, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, -10);
    ctx.quadraticCurveTo(10, -20, -64, -4);
    ctx.stroke();
  }

  ctx.restore();
}

function generateOcean3DArt(): ArtAssetBundle {
  const s = ART_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = createRng(104729);

  // 1. Deep translucent ocean radial depth (bright turquoise center -> rich reef blue edges)
  const bg = ctx.createRadialGradient(s * 0.52, s * 0.46, s * 0.08, s * 0.5, s * 0.5, s * 0.72);
  bg.addColorStop(0, '#5eead4');
  bg.addColorStop(0.28, '#22d3ee');
  bg.addColorStop(0.58, '#0284c7');
  bg.addColorStop(0.85, '#0c4a6e');
  bg.addColorStop(1, '#082f49');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // 2. Luminous white-gold coral sand seabed basin in center
  const sand = ctx.createRadialGradient(s * 0.52, s * 0.48, s * 0.04, s * 0.52, s * 0.48, s * 0.44);
  sand.addColorStop(0, 'rgba(244, 236, 214, 0.78)');
  sand.addColorStop(0.45, 'rgba(186, 230, 226, 0.42)');
  sand.addColorStop(1, 'rgba(14, 116, 144, 0)');
  ctx.fillStyle = sand;
  ctx.fillRect(0, 0, s, s);

  // 3. Sand ripples & underwater caustic sun webs
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 252, 255, 0.22)';
  for (let i = 0; i < 42; i++) {
    ctx.lineWidth = 1.5 + rand() * 3.5;
    const y0 = rand() * s;
    ctx.beginPath();
    for (let x = 0; x <= s; x += 32) {
      const y = y0 + Math.sin(x * 0.015 + i * 0.7) * 18 + Math.cos(x * 0.032 - i) * 9;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Caustic cellular light mesh
  for (let i = 0; i < 110; i++) {
    const cx = rand() * s;
    const cy = rand() * s;
    const rx = 24 + rand() * 68;
    const ry = 14 + rand() * 44;
    ctx.strokeStyle = 'rgba(230, 255, 255, 0.14)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Perimeter 3D Coral Reef outcrops (cast shadows first, then elevated corals)
  const reefClusters = [
    { x: 135, y: 150, r: 155 },
    { x: 870, y: 165, r: 165 },
    { x: 155, y: 860, r: 175 },
    { x: 865, y: 845, r: 165 },
    { x: 510, y: 95, r: 115 },
    { x: 935, y: 520, r: 115 },
  ];
  const coralPalette = ['#f97316', '#fb7185', '#f59e0b', '#e879f9', '#34d399', '#ef4444'];

  for (const rc of reefClusters) {
    // Deep ambient shadow around reef base
    const sh = ctx.createRadialGradient(rc.x + 18, rc.y + 22, rc.r * 0.15, rc.x + 18, rc.y + 22, rc.r * 1.25);
    sh.addColorStop(0, 'rgba(6, 26, 46, 0.72)');
    sh.addColorStop(1, 'rgba(6, 26, 46, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(rc.x + 18, rc.y + 22, rc.r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Reef limestone base rock
    for (let k = 0; k < 14; k++) {
      const a = rand() * Math.PI * 2;
      const dist = rand() * rc.r * 0.65;
      const px = rc.x + Math.cos(a) * dist;
      const py = rc.y + Math.sin(a) * dist;
      const pr = 22 + rand() * 38;
      const g = ctx.createRadialGradient(px - pr * 0.25, py - pr * 0.25, 3, px, py, pr);
      g.addColorStop(0, '#9aa8a6');
      g.addColorStop(0.6, '#5c6e72');
      g.addColorStop(1, '#2a3d45');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vibrant branching & brain corals perched on top
    for (let k = 0; k < 12; k++) {
      const a = rand() * Math.PI * 2;
      const dist = rand() * rc.r * 0.62;
      const cx = rc.x + Math.cos(a) * dist;
      const cy = rc.y + Math.sin(a) * dist;
      const col = coralPalette[Math.floor(rand() * coralPalette.length)];
      const cr = 14 + rand() * 24;
      const cg = ctx.createRadialGradient(cx - cr * 0.3, cy - cr * 0.3, 2, cx, cy, cr);
      cg.addColorStop(0, '#fff7ed');
      cg.addColorStop(0.35, col);
      cg.addColorStop(1, '#3b1d2e');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Swimming Dolphins with offset seabed cast shadows (strong 3D floating depth!)
  const dolphins = [
    { x: 465, y: 465, scale: 1.38, angle: -0.58, shadowDx: 38, shadowDy: 56 },
    { x: 645, y: 615, scale: 0.96, angle: -0.74, shadowDx: 32, shadowDy: 46 },
  ];
  for (const d of dolphins) {
    drawDolphinSilhouette(ctx, d.x + d.shadowDx, d.y + d.shadowDy, d.scale * 0.96, d.angle, true);
  }
  for (const d of dolphins) {
    drawDolphinSilhouette(ctx, d.x, d.y, d.scale, d.angle, false);
  }

  // 6. Tropical reef fish school with projected seabed shadows
  const fishColors = ['#facc15', '#fb923c', '#38bdf8', '#f43f5e'];
  for (let f = 0; f < 22; f++) {
    const fx = 210 + rand() * 610;
    const fy = 200 + rand() * 620;
    const fAng = -0.55 + (rand() - 0.5) * 0.7;
    const fSize = 10 + rand() * 14;
    const col = fishColors[f % fishColors.length];

    // Shadow on sand below fish
    ctx.save();
    ctx.translate(fx + 22, fy + 30);
    ctx.rotate(fAng);
    ctx.fillStyle = 'rgba(6, 36, 58, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, fSize * 1.1, fSize * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lit fish body + tail
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(fAng);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, fSize, fSize * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-fSize * 0.85, 0);
    ctx.lineTo(-fSize * 1.5, -fSize * 0.46);
    ctx.lineTo(-fSize * 1.5, fSize * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 7. Rising micro air-bubbles near surface
  for (let b = 0; b < 55; b++) {
    const bx = rand() * s;
    const by = rand() * s;
    const br = 2 + rand() * 6;
    ctx.strokeStyle = 'rgba(235, 252, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(bx - br * 0.32, by - br * 0.32, br * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    albedoCanvas: c,
    normalTexture: buildNormalFromLuminance(c, 1.35),
  };
}

function generateStonesWaterfall3DArt(): ArtAssetBundle {
  const s = ART_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = 512;
  hCanvas.height = 512;
  const hCtx = hCanvas.getContext('2d')!;

  const rand = createRng(331987);

  // Dark wet riverbed silt base
  ctx.fillStyle = '#1f2629';
  ctx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#141414';
  hCtx.fillRect(0, 0, 512, 512);

  // 1. Dense multi-size river pebbles across the entire floor with realistic heightmap
  const stoneTones = [
    [176, 162, 142],
    [138, 132, 124],
    [98, 104, 108],
    [196, 178, 152],
    [116, 98, 84],
    [76, 86, 88],
  ];

  for (let i = 0; i < 420; i++) {
    const cx = rand() * s;
    const cy = rand() * s;
    const rx = 20 + rand() * 44;
    const ry = 14 + rand() * 34;
    const rot = rand() * Math.PI;
    const tone = stoneTones[Math.floor(rand() * stoneTones.length)];
    const shade = 0.8 + rand() * 0.35;

    const r = Math.round(clamp(tone[0] * shade, 48, 228));
    const g = Math.round(clamp(tone[1] * shade, 48, 222));
    const b = Math.round(clamp(tone[2] * shade, 48, 214));

    // Ambient occlusion shadow under pebble
    ctx.save();
    ctx.translate(cx + 5, cy + 7);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(8, 12, 16, 0.56)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rounded lit pebble body
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const grad = ctx.createRadialGradient(-rx * 0.28, -ry * 0.28, 3, 0, 0, Math.max(rx, ry));
    grad.addColorStop(0, `rgb(${Math.min(248, r + 38)},${Math.min(245, g + 36)},${Math.min(240, b + 32)})`);
    grad.addColorStop(0.55, `rgb(${r},${g},${b})`);
    grad.addColorStop(1, `rgb(${Math.max(24, r - 48)},${Math.max(24, g - 46)},${Math.max(24, b - 44)})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wet specular glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.26, -ry * 0.26, rx * 0.28, ry * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Matching height dome in heightmap
    hCtx.save();
    hCtx.translate(cx * 0.5, cy * 0.5);
    hCtx.rotate(rot);
    const hg = hCtx.createRadialGradient(0, 0, 2, 0, 0, Math.max(rx, ry) * 0.5);
    hg.addColorStop(0, '#f2f2f2');
    hg.addColorStop(0.7, '#9e9e9e');
    hg.addColorStop(1, '#1a1a1a');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.ellipse(0, 0, rx * 0.5, ry * 0.5, 0, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.restore();
  }

  // 2. Crystal turquoise flowing waterfall & river channel carving diagonally across the rocks
  ctx.save();
  const streamGrad = ctx.createLinearGradient(0, 0, s, s);
  streamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.68)');
  streamGrad.addColorStop(0.35, 'rgba(14, 165, 233, 0.62)');
  streamGrad.addColorStop(0.68, 'rgba(6, 182, 212, 0.58)');
  streamGrad.addColorStop(1, 'rgba(2, 132, 199, 0.72)');
  ctx.fillStyle = streamGrad;
  ctx.beginPath();
  ctx.moveTo(s * 0.14, 0);
  ctx.bezierCurveTo(s * 0.44, s * 0.28, s * 0.28, s * 0.62, s * 0.62, s);
  ctx.lineTo(s * 0.96, s);
  ctx.bezierCurveTo(s * 0.72, s * 0.62, s * 0.82, s * 0.26, s * 0.52, 0);
  ctx.closePath();
  ctx.fill();

  // Flowing water silk ribbons & whitewater cascade foam
  for (let w = 0; w < 38; w++) {
    const t = w / 38;
    const xStart = s * (0.18 + t * 0.32);
    ctx.strokeStyle =
      w % 3 === 0 ? 'rgba(240, 252, 255, 0.52)' : 'rgba(186, 244, 255, 0.28)';
    ctx.lineWidth = 2 + rand() * 5.5;
    ctx.beginPath();
    ctx.moveTo(xStart, 0);
    ctx.bezierCurveTo(
      xStart + 210 + (rand() - 0.5) * 60,
      s * 0.34,
      xStart + 120 + (rand() - 0.5) * 70,
      s * 0.66,
      xStart + 360 + (rand() - 0.5) * 80,
      s
    );
    ctx.stroke();
  }

  // Cascade splash plunge pool foam rings in center
  const splashCenters = [
    { x: s * 0.47, y: s * 0.35, r: 120 },
    { x: s * 0.62, y: s * 0.68, r: 145 },
  ];
  for (const sp of splashCenters) {
    const fg = ctx.createRadialGradient(sp.x, sp.y, 12, sp.x, sp.y, sp.r);
    fg.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
    fg.addColorStop(0.42, 'rgba(224, 248, 255, 0.44)');
    fg.addColorStop(1, 'rgba(224, 248, 255, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return {
    albedoCanvas: c,
    normalTexture: buildNormalFromHeight(hCanvas, 2.5),
  };
}

function generateMarbleDepth3DArt(): ArtAssetBundle {
  const s = ART_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = 512;
  hCanvas.height = 512;
  const hCtx = hCanvas.getContext('2d')!;

  const rand = createRng(582913);

  const drawCalacattaFill = (
    targetCtx: CanvasRenderingContext2D,
    w: number,
    h: number,
    darkness: number
  ) => {
    const baseVal = Math.round(244 - darkness * 42);
    targetCtx.fillStyle = `rgb(${baseVal},${baseVal - 3},${baseVal - 8})`;
    targetCtx.fillRect(0, 0, w, h);

    for (let i = 0; i < 18; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const rad = 80 + rand() * 210;
      const g = targetCtx.createRadialGradient(cx, cy, 8, cx, cy, rad);
      g.addColorStop(0, `rgba(164, 158, 148, ${(0.12 + darkness * 0.08).toFixed(3)})`);
      g.addColorStop(1, 'rgba(244, 241, 236, 0)');
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Organic charcoal and 24k gold Calacatta veins
    for (let v = 0; v < 18; v++) {
      const isGold = v % 3 === 0;
      targetCtx.strokeStyle = isGold
        ? 'rgba(196, 158, 72, 0.56)'
        : 'rgba(92, 98, 108, 0.36)';
      targetCtx.lineWidth = isGold ? 1.8 + rand() * 3.2 : 1.4 + rand() * 4.5;
      targetCtx.beginPath();
      let x = -40 + rand() * (w * 0.45);
      let y = rand() * h;
      targetCtx.moveTo(x, y);
      for (let seg = 0; seg < 14; seg++) {
        x += 48 + rand() * 58;
        y += (rand() - 0.44) * 74;
        targetCtx.lineTo(x, y);
      }
      targetCtx.stroke();
    }
  };

  // Base outer marble layer
  drawCalacattaFill(ctx, s, s, 0.0);
  hCtx.fillStyle = '#ececec';
  hCtx.fillRect(0, 0, 512, 512);

  // Recessed 3D architectural stepped marble frames creating dramatic floor depth
  const levels = 6;
  for (let lv = 1; lv <= levels; lv++) {
    const inset = lv * 66;
    const rectSize = s - inset * 2;
    if (rectSize <= 90) break;

    // Directional drop shadow cast from upper-left onto deeper marble terrace
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.46)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 12;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#ddd7cc';
    ctx.fillRect(inset, inset, rectSize, rectSize);
    ctx.restore();

    // Clipped marble fill slightly darker with each deeper step
    ctx.save();
    ctx.beginPath();
    ctx.rect(inset, inset, rectSize, rectSize);
    ctx.clip();
    drawCalacattaFill(ctx, s, s, lv * 0.16);
    ctx.restore();

    // Brushed gold chamfer inlay on each stepped terrace edge
    const goldGrad = ctx.createLinearGradient(inset, inset, inset + rectSize, inset + rectSize);
    goldGrad.addColorStop(0, '#f7e5b0');
    goldGrad.addColorStop(0.5, '#c69a45');
    goldGrad.addColorStop(1, '#7a5920');
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 4.5;
    ctx.strokeRect(inset + 2, inset + 2, rectSize - 4, rectSize - 4);

    // Inner recessed shadow strip along top & left of each step
    ctx.strokeStyle = 'rgba(20, 24, 34, 0.34)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(inset + 4, inset + rectSize - 4);
    ctx.lineTo(inset + 4, inset + 4);
    ctx.lineTo(inset + rectSize - 4, inset + 4);
    ctx.stroke();

    // Stepped elevation in heightmap
    const hVal = Math.max(24, Math.round(236 - lv * 32));
    const hInset = Math.round(inset * 0.5);
    const hSize = Math.round(rectSize * 0.5);
    hCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
    hCtx.fillRect(hInset, hInset, hSize, hSize);
  }

  return {
    albedoCanvas: c,
    normalTexture: buildNormalFromHeight(hCanvas, 2.4),
  };
}

function generateGeoAbyss3DArt(): ArtAssetBundle {
  const s = ART_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = 512;
  hCanvas.height = 512;
  const hCtx = hCanvas.getContext('2d')!;

  // 1. Isometric 3D Tumbling Architectural Cubes background field
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, s, s);
  hCtx.fillStyle = '#202020';
  hCtx.fillRect(0, 0, 512, 512);

  const r = 58;
  const dx = r * Math.sqrt(3);
  const dy = r * 1.5;

  const drawIsoCube = (cx: number, cy: number, rad: number) => {
    const hdx = (rad * Math.sqrt(3)) / 2;
    const hdy = rad * 0.5;

    // Top lit face (warm ivory alabaster)
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(cx, cy - rad);
    ctx.lineTo(cx + hdx, cy - hdy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx - hdx, cy - hdy);
    ctx.closePath();
    ctx.fill();

    // Left mid-tone slate face
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(cx - hdx, cy - hdy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + rad);
    ctx.lineTo(cx - hdx, cy + hdy);
    ctx.closePath();
    ctx.fill();

    // Right deep charcoal shadow face
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + hdx, cy - hdy);
    ctx.lineTo(cx + hdx, cy + hdy);
    ctx.lineTo(cx, cy + rad);
    ctx.closePath();
    ctx.fill();

    // Crisp champagne edge highlight
    ctx.strokeStyle = 'rgba(226, 200, 146, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - hdx, cy - hdy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + hdx, cy - hdy);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy + rad);
    ctx.stroke();

    // Matching heightmap facet shading
    const hx = cx * 0.5;
    const hy = cy * 0.5;
    const hr = rad * 0.5;
    const hhdx = (hr * Math.sqrt(3)) / 2;
    const hhdy = hr * 0.5;
    hCtx.fillStyle = '#f0f0f0';
    hCtx.beginPath();
    hCtx.moveTo(hx, hy - hr);
    hCtx.lineTo(hx + hhdx, hy - hhdy);
    hCtx.lineTo(hx, hy);
    hCtx.lineTo(hx - hhdx, hy - hhdy);
    hCtx.closePath();
    hCtx.fill();

    hCtx.fillStyle = '#8e8e8e';
    hCtx.beginPath();
    hCtx.moveTo(hx - hhdx, hy - hhdy);
    hCtx.lineTo(hx, hy);
    hCtx.lineTo(hx, hy + hr);
    hCtx.lineTo(hx - hhdx, hy + hhdy);
    hCtx.closePath();
    hCtx.fill();

    hCtx.fillStyle = '#404040';
    hCtx.beginPath();
    hCtx.moveTo(hx, hy);
    hCtx.lineTo(hx + hhdx, hy - hhdy);
    hCtx.lineTo(hx + hhdx, hy + hhdy);
    hCtx.lineTo(hx, hy + hr);
    hCtx.closePath();
    hCtx.fill();
  };

  for (let row = -1; row <= Math.ceil(s / dy) + 1; row++) {
    const offset = row % 2 === 0 ? 0 : dx * 0.5;
    for (let col = -1; col <= Math.ceil(s / dx) + 1; col++) {
      drawIsoCube(col * dx + offset, row * dy, r);
    }
  }

  // 2. Central Twisted Perspective Optical Abyss Portal
  const cx = s * 0.5;
  const cy = s * 0.5;
  const ringCount = 15;
  for (let i = 0; i < ringCount; i++) {
    const t = i / (ringCount - 1);
    const size = s * 0.62 * Math.pow(0.84, i);
    const rot = i * 0.085;
    const lum = Math.round(clamp(232 * (1 - t * 0.92), 10, 232));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(2, 6, 23, 0.72)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = i % 2 === 0 ? `rgb(${lum},${lum + 4},${Math.min(255, lum + 10)})` : `rgb(${Math.max(8, lum - 36)},${Math.max(12, lum - 28)},${Math.max(18, lum - 16)})`;
    ctx.fillRect(-size * 0.5, -size * 0.5, size, size);
    ctx.strokeStyle = `rgba(218, 184, 114, ${(0.55 * (1 - t * 0.5)).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.5, 4 * (1 - t * 0.5));
    ctx.strokeRect(-size * 0.5, -size * 0.5, size, size);
    ctx.restore();

    // Recessed step in heightmap
    const hSize = size * 0.5;
    const hLum = Math.max(12, Math.round(230 * (1 - t)));
    hCtx.save();
    hCtx.translate(256, 256);
    hCtx.rotate(rot);
    hCtx.fillStyle = `rgb(${hLum},${hLum},${hLum})`;
    hCtx.fillRect(-hSize * 0.5, -hSize * 0.5, hSize, hSize);
    hCtx.restore();
  }

  return {
    albedoCanvas: c,
    normalTexture: buildNormalFromHeight(hCanvas, 2.7),
  };
}

function renderCustomImageCoverCanvas(
  img: HTMLImageElement,
  rotationDeg: FloorRotationDeg
): ArtAssetBundle {
  const s = ART_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, s, s);

  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const swapped = rotationDeg === 90 || rotationDeg === 270;
  const effW = swapped ? srcH : srcW;
  const effH = swapped ? srcW : srcH;

  // Centralized cover fit preserving exact aspect ratio
  const scale = Math.max(s / effW, s / effH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;

  ctx.save();
  ctx.translate(s * 0.5, s * 0.5);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();

  return {
    albedoCanvas: c,
    normalTexture: buildNormalFromLuminance(c, 0.8),
  };
}

function createFloorBorderLine(width: number, depth: number): {
  line: THREE.LineSegments;
  mat: THREE.LineBasicMaterial;
} {
  const hw = width * 0.5 - 0.02;
  const hd = depth * 0.5 - 0.02;
  const y = 0.012;
  const pts = [
    new THREE.Vector3(-hw, y, -hd),
    new THREE.Vector3(hw, y, -hd),
    new THREE.Vector3(hw, y, -hd),
    new THREE.Vector3(hw, y, hd),
    new THREE.Vector3(hw, y, hd),
    new THREE.Vector3(-hw, y, hd),
    new THREE.Vector3(-hw, y, hd),
    new THREE.Vector3(-hw, y, -hd),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.72,
  });
  const line = new THREE.LineSegments(geo, mat);
  line.visible = false;
  line.renderOrder = 16;
  return { line, mat };
}

export function createFloorWallpaper3DSystem(
  scene: THREE.Scene,
  room: RoomBuildResult
): FloorWallpaper3DSystem {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'floorWallpaper3DRoot';
  scene.add(rootGroup);

  const slotsByEnv: Partial<Record<EnvironmentId, FloorRuntimeSlot>> = {};
  const artCache = new Map<Exclude<FloorWallpaperArtId, 'custom'>, ArtAssetBundle>();

  let customImgEl: HTMLImageElement | null = null;
  let customBundle: ArtAssetBundle | null = null;
  let customVersion = 0;
  let customImageError: string | null = null;

  const getArtBundle = (artId: FloorWallpaperArtId): ArtAssetBundle => {
    if (artId === 'custom' && customBundle) {
      return customBundle;
    }
    const key: Exclude<FloorWallpaperArtId, 'custom'> =
      artId === 'custom' ? 'ocean_3d' : artId;
    let cached = artCache.get(key);
    if (!cached) {
      if (key === 'ocean_3d') cached = generateOcean3DArt();
      else if (key === 'stones_waterfall_3d') cached = generateStonesWaterfall3DArt();
      else if (key === 'marble_depth_3d') cached = generateMarbleDepth3DArt();
      else cached = generateGeoAbyss3DArt();
      artCache.set(key, cached);
    }
    return cached;
  };

  // Floor aim cursor + aligned strip guide
  const cursorGroup = new THREE.Group();
  cursorGroup.name = 'floorWallpaper3DCursor';
  cursorGroup.visible = false;
  cursorGroup.renderOrder = 20;

  const cursorRingGeo = new THREE.RingGeometry(0.28, 0.34, 32);
  cursorRingGeo.rotateX(-Math.PI / 2);
  const cursorRingMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  cursorGroup.add(new THREE.Mesh(cursorRingGeo, cursorRingMat));

  const cursorDotGeo = new THREE.CircleGeometry(0.04, 16);
  cursorDotGeo.rotateX(-Math.PI / 2);
  const cursorDotMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  cursorGroup.add(new THREE.Mesh(cursorDotGeo, cursorDotMat));

  const stripGuideGeo = new THREE.PlaneGeometry(1, 1);
  stripGuideGeo.rotateX(-Math.PI / 2);
  const stripGuideMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const stripGuideMesh = new THREE.Mesh(stripGuideGeo, stripGuideMat);
  stripGuideMesh.visible = false;
  stripGuideMesh.renderOrder = 17;

  rootGroup.add(cursorGroup, stripGuideMesh);

  // Build dedicated dual-layer floor overlay per environment (zero touch on base floor)
  const buildFloorForEnv = (envId: EnvironmentId) => {
    const env = room.environments[envId];
    if (!env) return;

    const floorMesh = env.floorAfterMesh;
    floorMesh.geometry.computeBoundingBox();
    const bb = floorMesh.geometry.boundingBox;
    const rawW = bb ? Math.abs(bb.max.x - bb.min.x) : env.widthM;
    const rawD = bb ? Math.abs(bb.max.y - bb.min.y) : env.depthM;
    const inset = envId === 'school' ? 0.01 : 0.06;
    const widthM = Math.max(0.8, rawW - inset);
    const depthM = Math.max(0.8, rawD - inset);
    const areaM2 = Number((widthM * depthM).toFixed(1));
    const centerX = floorMesh.position.x;
    const centerZ = floorMesh.position.z;
    const baseY = Math.max(env.floorBeforeMesh.position.y, env.floorAfterMesh.position.y);

    const group = new THREE.Group();
    group.name = `floorWallpaper3DEnv_${envId}`;
    group.visible = false;
    rootGroup.add(group);

    // Layer 1: 3D Sticker / Wallpaper Canvas Overlay
    const stickerCanvas = document.createElement('canvas');
    stickerCanvas.width = STICKER_CANVAS_SIZE;
    stickerCanvas.height = STICKER_CANVAS_SIZE;
    const stickerCtx = stickerCanvas.getContext('2d')!;
    stickerCtx.clearRect(0, 0, STICKER_CANVAS_SIZE, STICKER_CANVAS_SIZE);

    const stickerTex = new THREE.CanvasTexture(stickerCanvas);
    stickerTex.colorSpace = THREE.SRGBColorSpace;
    stickerTex.wrapS = THREE.ClampToEdgeWrapping;
    stickerTex.wrapT = THREE.ClampToEdgeWrapping;
    stickerTex.anisotropy = 8;
    stickerTex.needsUpdate = true;

    // Layer 2: Crystal Transparent Resin Mask & Visual Glaze
    const crystalAlphaCanvas = document.createElement('canvas');
    crystalAlphaCanvas.width = CRYSTAL_CANVAS_SIZE;
    crystalAlphaCanvas.height = CRYSTAL_CANVAS_SIZE;
    const crystalAlphaCtx = crystalAlphaCanvas.getContext('2d')!;
    crystalAlphaCtx.fillStyle = '#000000';
    crystalAlphaCtx.fillRect(0, 0, CRYSTAL_CANVAS_SIZE, CRYSTAL_CANVAS_SIZE);

    const crystalAlphaTex = new THREE.CanvasTexture(crystalAlphaCanvas);
    crystalAlphaTex.colorSpace = THREE.NoColorSpace;
    crystalAlphaTex.wrapS = THREE.ClampToEdgeWrapping;
    crystalAlphaTex.wrapT = THREE.ClampToEdgeWrapping;
    crystalAlphaTex.needsUpdate = true;

    const crystalColorCanvas = document.createElement('canvas');
    crystalColorCanvas.width = CRYSTAL_CANVAS_SIZE;
    crystalColorCanvas.height = CRYSTAL_CANVAS_SIZE;
    const crystalColorCtx = crystalColorCanvas.getContext('2d')!;
    crystalColorCtx.clearRect(0, 0, CRYSTAL_CANVAS_SIZE, CRYSTAL_CANVAS_SIZE);

    const crystalColorTex = new THREE.CanvasTexture(crystalColorCanvas);
    crystalColorTex.colorSpace = THREE.SRGBColorSpace;
    crystalColorTex.wrapS = THREE.ClampToEdgeWrapping;
    crystalColorTex.wrapT = THREE.ClampToEdgeWrapping;
    crystalColorTex.needsUpdate = true;

    const stickerGeo = new THREE.PlaneGeometry(widthM, depthM);
    stickerGeo.rotateX(-Math.PI / 2);
    const stickerMat = new THREE.MeshPhysicalMaterial({
      map: stickerTex,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.56,
      metalness: 0.02,
      clearcoat: 0.0,
      clearcoatMap: crystalAlphaTex,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      ior: 1.52,
      envMapIntensity: 1.45,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });

    const stickerMesh = new THREE.Mesh(stickerGeo, stickerMat);
    stickerMesh.name = `floor_3d_sticker_${envId}`;
    stickerMesh.position.set(centerX, baseY + STICKER_Y_OFFSET_M, centerZ);
    stickerMesh.receiveShadow = true;
    stickerMesh.renderOrder = 4;

    // Layer 2 Mesh: Transparent Crystal Resin Glass Depth Veil (balanced realistic glass)
    const crystalGeo = new THREE.PlaneGeometry(widthM, depthM);
    crystalGeo.rotateX(-Math.PI / 2);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      map: crystalColorTex,
      alphaMap: crystalAlphaTex,
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.24,
      roughness: 0.05,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      ior: 1.52,
      envMapIntensity: 1.75,
      depthWrite: false,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });

    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.name = `floor_3d_crystal_resin_${envId}`;
    crystalMesh.position.set(centerX, baseY + CRYSTAL_Y_OFFSET_M, centerZ);
    crystalMesh.receiveShadow = true;
    crystalMesh.visible = false;
    crystalMesh.renderOrder = 6;

    const { line: borderLine, mat: borderMat } = createFloorBorderLine(widthM, depthM);
    borderLine.position.set(centerX, baseY, centerZ);

    group.add(stickerMesh, crystalMesh, borderLine);

    const stripCount = envId === 'school' ? 4 : clamp(Math.round(widthM / 1.45), 5, 10);

    slotsByEnv[envId] = {
      envId,
      widthM,
      depthM,
      areaM2,
      centerX,
      centerZ,
      baseY,
      group,
      stickerMesh,
      stickerMat,
      stickerCanvas,
      stickerCtx,
      stickerTex,
      crystalMesh,
      crystalMat,
      crystalAlphaCanvas,
      crystalAlphaCtx,
      crystalAlphaTex,
      crystalColorCanvas,
      crystalColorCtx,
      crystalColorTex,
      borderLine,
      borderMat,
      stripCount,
      stripProgress: new Float32Array(stripCount),
      bubbles: [],
      resinGrid: new Uint8Array(RESIN_GRID_DIM * RESIN_GRID_DIM),
      appliedArtId: null,
      appliedCustomVersion: 0,
      appliedCustomRotation: 0,
      dirtySticker: false,
      dirtyCrystal: false,
    };
  };

  (Object.keys(room.environments) as EnvironmentId[]).forEach((envId) => {
    buildFloorForEnv(envId);
  });

  // Controller state
  let activeEnvId: EnvironmentId = room.getActiveEnvironment().id;
  let isRootVisible = true;
  let modeEnabled = false;
  let pointerStrokeActive = false;
  let isApplyingNow = false;
  let hasPointerNdc = false;
  let lastStrokeUv: { u: number; v: number } | null = null;
  let emitThrottleAccum = 0;
  let lastEmitSignature = '';

  const config: FloorWallpaperConfig = {
    stage: 'strips',
    artId: 'ocean_3d',
    customImageRotationDeg: 0,
    customImageLabel: null,
    brushSizeM: 1.45,
  };

  const listeners = new Set<(state: FloorWallpaperHudState) => void>();

  // Pre-allocated math helpers (zero per-frame allocations)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const tempUv = new THREE.Vector2(0, 0);
  const aimPoint = new THREE.Vector3();

  const getActiveSlot = (): FloorRuntimeSlot | null => slotsByEnv[activeEnvId] ?? null;

  const syncEnvVisibility = () => {
    rootGroup.visible = isRootVisible;
    (Object.keys(slotsByEnv) as EnvironmentId[]).forEach((id) => {
      const slot = slotsByEnv[id];
      if (slot) {
        slot.group.visible = id === activeEnvId;
      }
    });
  };
  syncEnvVisibility();

  const computeResinPct = (slot: FloorRuntimeSlot): number => {
    let count = 0;
    const len = slot.resinGrid.length;
    for (let i = 0; i < len; i++) {
      if (slot.resinGrid[i]) count++;
    }
    return Math.round((count / len) * 100);
  };

  const buildHudState = (): FloorWallpaperHudState => {
    const slot = getActiveSlot();
    if (!slot) {
      return {
        enabled: modeEnabled,
        envId: activeEnvId,
        areaM2: 0,
        widthM: 0,
        depthM: 0,
        config: { ...config },
        stripsApplied: 0,
        totalStrips: 0,
        stickerPct: 0,
        bubblesTotal: 0,
        bubblesRemaining: 0,
        smoothingPct: 0,
        resinPct: 0,
        activeStagePct: 0,
        hasCustomImage: Boolean(customBundle),
        customImageError,
        isApplyingNow,
      };
    }

    let stripSum = 0;
    let stripsApplied = 0;
    for (let i = 0; i < slot.stripCount; i++) {
      stripSum += slot.stripProgress[i];
      if (slot.stripProgress[i] >= 0.96) stripsApplied++;
    }
    const stickerPct = Math.round((stripSum / Math.max(1, slot.stripCount)) * 100);
    const bubblesTotal = slot.bubbles.length;
    const bubblesRemaining = slot.bubbles.filter((b) => b.smoothed < 0.92).length;
    const smoothingPct =
      bubblesTotal > 0
        ? Math.round(((bubblesTotal - bubblesRemaining) / bubblesTotal) * 100)
        : stripsApplied > 0
          ? 100
          : 0;
    const resinPct = computeResinPct(slot);
    const activeStagePct =
      config.stage === 'strips'
        ? stickerPct
        : config.stage === 'smoothing'
          ? smoothingPct
          : resinPct;

    return {
      enabled: modeEnabled,
      envId: activeEnvId,
      areaM2: slot.areaM2,
      widthM: Number(slot.widthM.toFixed(1)),
      depthM: Number(slot.depthM.toFixed(1)),
      config: { ...config },
      stripsApplied,
      totalStrips: slot.stripCount,
      stickerPct,
      bubblesTotal,
      bubblesRemaining,
      smoothingPct,
      resinPct,
      activeStagePct,
      hasCustomImage: Boolean(customBundle),
      customImageError,
      isApplyingNow,
    };
  };

  const emitState = (force = false) => {
    const st = buildHudState();
    const sig = JSON.stringify({
      e: st.enabled,
      env: st.envId,
      cfg: st.config,
      sa: st.stripsApplied,
      sp: st.stickerPct,
      br: st.bubblesRemaining,
      rp: st.resinPct,
      hc: st.hasCustomImage,
      err: st.customImageError,
      ap: st.isApplyingNow,
    });
    if (!force && sig === lastEmitSignature) return;
    lastEmitSignature = sig;
    listeners.forEach((fn) => fn(st));
  };

  const spawnBubblesForStrip = (slot: FloorRuntimeSlot, stripIdx: number) => {
    if (slot.bubbles.some((b) => b.stripIndex === stripIdx)) return;
    const rand = createRng(
      slot.envId.charCodeAt(0) * 419 + stripIdx * 1013 + 77
    );
    const uStart = stripIdx / slot.stripCount;
    const uW = 1 / slot.stripCount;
    const count = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      slot.bubbles.push({
        u: uStart + uW * (0.15 + rand() * 0.7),
        v: 0.1 + rand() * 0.8,
        radiusPx: 14 + rand() * 18,
        stripIndex: stripIdx,
        smoothed: 0,
      });
    }
  };

  const syncSlotPbr = (slot: FloorRuntimeSlot) => {
    const resinRatio = computeResinPct(slot) / 100;
    const artId = slot.appliedArtId ?? config.artId;
    const artPreset = FLOOR_WALLPAPER_ARTS.find((a) => a.id === artId);
    const bundle = getArtBundle(artId);

    if (slot.stickerMat.normalMap !== bundle.normalTexture) {
      slot.stickerMat.normalMap = bundle.normalTexture;
    }
    const baseNormal = artPreset ? artPreset.normalStrength : 0.45;
    // Under crystal resin, surface levels to liquid glass while preserving subtle depth relief
    const nScale = baseNormal * (1 - resinRatio * 0.72);
    slot.stickerMat.normalScale.set(nScale, nScale);

    // Balanced realistic glass: matte/satin vinyl before resin -> crisp glass reflections after resin
    slot.stickerMat.roughness = clamp(0.56 * (1 - resinRatio * 0.91) + 0.05 * resinRatio, 0.05, 0.58);
    slot.stickerMat.clearcoat = resinRatio > 0.01 ? 1.0 : 0.0;
    slot.stickerMat.clearcoatRoughness = 0.03;
    slot.stickerMat.envMapIntensity = 1.15 + resinRatio * 0.55;
    slot.stickerMat.needsUpdate = true;

    slot.crystalMesh.visible = resinRatio > 0.005;
    slot.crystalMat.opacity = clamp(0.18 + resinRatio * 0.08, 0.18, 0.26);
    slot.crystalMat.needsUpdate = true;
  };

  const redrawStickerCanvas = (slot: FloorRuntimeSlot) => {
    const ctx = slot.stickerCtx;
    ctx.clearRect(0, 0, STICKER_CANVAS_SIZE, STICKER_CANVAS_SIZE);

    const artId = slot.appliedArtId ?? config.artId;
    const bundle = getArtBundle(artId);
    const stripPxW = STICKER_CANVAS_SIZE / slot.stripCount;

    for (let i = 0; i < slot.stripCount; i++) {
      const prog = slot.stripProgress[i];
      if (prog <= 0.005) continue;

      const sx = Math.floor(i * stripPxW);
      const sw = Math.ceil(stripPxW) + 1;
      const sh = Math.ceil(STICKER_CANVAS_SIZE * clamp(prog, 0, 1));

      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, 0, sw, sh);
      ctx.clip();

      ctx.drawImage(
        bundle.albedoCanvas,
        0,
        0,
        ART_CANVAS_SIZE,
        ART_CANVAS_SIZE,
        0,
        0,
        STICKER_CANVAS_SIZE,
        STICKER_CANVAS_SIZE
      );

      // Subtle strip alignment seam line (fades once smoothed)
      const stripBubblesLeft = slot.bubbles.some(
        (b) => b.stripIndex === i && b.smoothed < 0.9
      );
      ctx.strokeStyle = stripBubblesLeft
        ? 'rgba(15, 23, 42, 0.24)'
        : 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx + 0.5, 0);
      ctx.lineTo(sx + 0.5, sh);
      ctx.stroke();

      // Unrolling vinyl leading shadow while strip is still rolling out
      if (prog < 0.99) {
        const rollGrad = ctx.createLinearGradient(0, Math.max(0, sh - 24), 0, sh);
        rollGrad.addColorStop(0, 'rgba(0,0,0,0)');
        rollGrad.addColorStop(0.65, 'rgba(15,23,42,0.34)');
        rollGrad.addColorStop(1, 'rgba(255,255,255,0.52)');
        ctx.fillStyle = rollGrad;
        ctx.fillRect(sx, Math.max(0, sh - 24), sw, 24);
      }

      ctx.restore();
    }

    // Subtle trapped air bubbles awaiting Etapa 2 smoothing
    for (const b of slot.bubbles) {
      if (b.smoothed >= 0.96) continue;
      const alpha = (1 - b.smoothed) * 0.78;
      const bx = b.u * STICKER_CANVAS_SIZE;
      const by = (1 - b.v) * STICKER_CANVAS_SIZE;
      const rx = b.radiusPx * (1.2 - b.smoothed * 0.4);
      const ry = b.radiusPx * (0.76 - b.smoothed * 0.28);

      ctx.save();
      ctx.translate(bx, by);
      const grad = ctx.createRadialGradient(-rx * 0.26, -ry * 0.26, 1, 0, 0, rx);
      grad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.8).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(220, 236, 248, ${(alpha * 0.36).toFixed(3)})`);
      grad.addColorStop(0.84, `rgba(15, 23, 42, ${(alpha * 0.44).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    slot.stickerTex.needsUpdate = true;
    syncSlotPbr(slot);
  };

  const paintCrystalResinDab = (slot: FloorRuntimeSlot, u: number, v: number) => {
    const rU = (config.brushSizeM * 0.5) / Math.max(0.8, slot.widthM);
    const rV = (config.brushSizeM * 0.5) / Math.max(0.8, slot.depthM);
    const cx = u * CRYSTAL_CANVAS_SIZE;
    const cy = (1 - v) * CRYSTAL_CANVAS_SIZE;
    const rxPx = Math.max(22, rU * CRYSTAL_CANVAS_SIZE);
    const ryPx = Math.max(22, rV * CRYSTAL_CANVAS_SIZE);

    // Paint solid white into alpha/clearcoat mask
    const aCtx = slot.crystalAlphaCtx;
    const aGrad = aCtx.createRadialGradient(cx, cy, rxPx * 0.25, cx, cy, Math.max(rxPx, ryPx));
    aGrad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    aGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.92)');
    aGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    aCtx.save();
    aCtx.translate(cx, cy);
    aCtx.scale(1, ryPx / Math.max(1, rxPx));
    aCtx.fillStyle = aGrad;
    aCtx.beginPath();
    aCtx.arc(0, 0, rxPx, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();

    // Paint subtle luminous crystal glass sheen into upper glass color canvas
    const cCtx = slot.crystalColorCtx;
    const cGrad = cCtx.createLinearGradient(cx - rxPx, cy - ryPx, cx + rxPx, cy + ryPx);
    cGrad.addColorStop(0, 'rgba(235, 248, 255, 0.82)');
    cGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.48)');
    cGrad.addColorStop(1, 'rgba(210, 238, 252, 0.72)');
    cCtx.save();
    cCtx.beginPath();
    cCtx.ellipse(cx, cy, rxPx, ryPx, 0, 0, Math.PI * 2);
    cCtx.fillStyle = cGrad;
    cCtx.fill();
    cCtx.restore();

    // Update coverage grid
    const minC = Math.max(0, Math.floor((u - rU) * RESIN_GRID_DIM));
    const maxC = Math.min(RESIN_GRID_DIM - 1, Math.ceil((u + rU) * RESIN_GRID_DIM));
    const minR = Math.max(0, Math.floor((v - rV) * RESIN_GRID_DIM));
    const maxR = Math.min(RESIN_GRID_DIM - 1, Math.ceil((v + rV) * RESIN_GRID_DIM));

    for (let r = minR; r <= maxR; r++) {
      const vc = (r + 0.5) / RESIN_GRID_DIM;
      const dv = (vc - v) / Math.max(0.001, rV);
      for (let c = minC; c <= maxC; c++) {
        const uc = (c + 0.5) / RESIN_GRID_DIM;
        const du = (uc - u) / Math.max(0.001, rU);
        if (du * du + dv * dv <= 1.05) {
          slot.resinGrid[r * RESIN_GRID_DIM + c] = 1;
        }
      }
    }

    slot.dirtyCrystal = true;
  };

  const applyAtFloorUv = (
    slot: FloorRuntimeSlot,
    u: number,
    v: number,
    delta: number,
    interpolateFromLast: boolean
  ) => {
    const desiredArt = config.artId;
    if (
      slot.appliedArtId !== desiredArt ||
      (desiredArt === 'custom' &&
        (slot.appliedCustomVersion !== customVersion ||
          slot.appliedCustomRotation !== config.customImageRotationDeg))
    ) {
      slot.appliedArtId = desiredArt;
      slot.appliedCustomVersion = customVersion;
      slot.appliedCustomRotation = config.customImageRotationDeg;
      slot.dirtySticker = true;
    }

    if (config.stage === 'strips') {
      const stripIdx = clamp(Math.floor(u * slot.stripCount), 0, slot.stripCount - 1);
      const prev = slot.stripProgress[stripIdx];
      const next = clamp(prev + Math.max(0.2, delta * 1.9), 0, 1);
      slot.stripProgress[stripIdx] = next;
      if (next >= 0.85 && prev < 0.85) {
        spawnBubblesForStrip(slot, stripIdx);
      }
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
          const n2 = clamp(p2 + Math.max(0.18, delta * 1.7), 0, 1);
          slot.stripProgress[bestIdx] = n2;
          if (n2 >= 0.85 && p2 < 0.85) {
            spawnBubblesForStrip(slot, bestIdx);
          }
        }
      }
      slot.dirtySticker = true;
      lastStrokeUv = { u, v };
      return;
    }

    if (config.stage === 'smoothing') {
      const radiusU = Math.max(0.16, (config.brushSizeM * 0.9) / Math.max(1, slot.widthM));
      const radiusV = Math.max(0.16, (config.brushSizeM * 0.9) / Math.max(1, slot.depthM));
      let anyChanged = false;
      for (const b of slot.bubbles) {
        if (b.smoothed >= 1) continue;
        const du = (b.u - u) / radiusU;
        const dv = (b.v - v) / radiusV;
        if (du * du + dv * dv <= 1.5) {
          b.smoothed = clamp(b.smoothed + Math.max(0.35, delta * 3.0), 0, 1);
          anyChanged = true;
        }
      }
      if (anyChanged) {
        slot.dirtySticker = true;
      }
      lastStrokeUv = { u, v };
      return;
    }

    // Stage 3: Crystal Transparent Resin (progressive interpolated brush)
    // Ensure underlying 3D sticker exists if user jumps straight to Stage 3
    let hasAnySticker = false;
    for (let i = 0; i < slot.stripCount; i++) {
      if (slot.stripProgress[i] > 0.05) {
        hasAnySticker = true;
        break;
      }
    }
    if (!hasAnySticker) {
      slot.stripProgress.fill(1);
      slot.dirtySticker = true;
    }

    if (interpolateFromLast && lastStrokeUv) {
      const dist = Math.hypot(u - lastStrokeUv.u, v - lastStrokeUv.v);
      const steps = clamp(Math.ceil(dist / 0.025), 1, 14);
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const iu = lastStrokeUv.u + (u - lastStrokeUv.u) * t;
        const iv = lastStrokeUv.v + (v - lastStrokeUv.v) * t;
        paintCrystalResinDab(slot, iu, iv);
      }
    } else {
      paintCrystalResinDab(slot, u, v);
    }
    lastStrokeUv = { u, v };
  };

  const flushDirtySlot = (slot: FloorRuntimeSlot) => {
    if (slot.dirtySticker) {
      slot.dirtySticker = false;
      redrawStickerCanvas(slot);
    }
    if (slot.dirtyCrystal) {
      slot.dirtyCrystal = false;
      slot.crystalAlphaTex.needsUpdate = true;
      slot.crystalColorTex.needsUpdate = true;
      syncSlotPbr(slot);
    }
  };

  const positionCursorOnHit = (
    slot: FloorRuntimeSlot,
    worldPoint: THREE.Vector3,
    uv: THREE.Vector2
  ) => {
    cursorGroup.position.set(worldPoint.x, slot.baseY + 0.02, worldPoint.z);
    const scale =
      config.stage === 'crystal_resin'
        ? clamp(config.brushSizeM * 1.15, 0.65, 2.2)
        : config.stage === 'smoothing'
          ? 1.15
          : 0.85;
    cursorGroup.scale.setScalar(scale);

    if (config.stage === 'strips') {
      cursorRingMat.color.setHex(0x2dd4bf);
      const stripIdx = clamp(Math.floor(uv.x * slot.stripCount), 0, slot.stripCount - 1);
      const stripW = slot.widthM / slot.stripCount;
      const worldX =
        slot.centerX - slot.widthM * 0.5 + (stripIdx + 0.5) * stripW;
      stripGuideMesh.scale.set(stripW - 0.03, 1, slot.depthM - 0.04);
      stripGuideMesh.position.set(worldX, slot.baseY + 0.015, slot.centerZ);
      stripGuideMesh.visible = true;
    } else if (config.stage === 'smoothing') {
      cursorRingMat.color.setHex(0x22c55e);
      stripGuideMesh.visible = false;
    } else {
      cursorRingMat.color.setHex(0x38bdf8);
      stripGuideMesh.visible = false;
    }
    cursorGroup.visible = true;
  };

  const raycastFloorPointer = (
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera
  ): { slot: FloorRuntimeSlot; hit: THREE.Intersection } | null => {
    const slot = getActiveSlot();
    if (!slot) return null;
    pointerNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(slot.stickerMesh, false);
    if (hits.length === 0 || !hits[0].uv) return null;
    return { slot, hit: hits[0] };
  };

  const resetSlot = (slot: FloorRuntimeSlot) => {
    slot.stripProgress.fill(0);
    slot.bubbles = [];
    slot.resinGrid.fill(0);
    slot.appliedArtId = null;
    slot.stickerCtx.clearRect(0, 0, STICKER_CANVAS_SIZE, STICKER_CANVAS_SIZE);
    slot.stickerTex.needsUpdate = true;
    slot.stickerMat.normalMap = null;
    slot.stickerMat.roughness = 0.56;
    slot.stickerMat.clearcoat = 0.0;
    slot.stickerMat.needsUpdate = true;

    slot.crystalAlphaCtx.fillStyle = '#000000';
    slot.crystalAlphaCtx.fillRect(0, 0, CRYSTAL_CANVAS_SIZE, CRYSTAL_CANVAS_SIZE);
    slot.crystalAlphaTex.needsUpdate = true;
    slot.crystalColorCtx.clearRect(0, 0, CRYSTAL_CANVAS_SIZE, CRYSTAL_CANVAS_SIZE);
    slot.crystalColorTex.needsUpdate = true;
    slot.crystalMesh.visible = false;
    slot.dirtySticker = false;
    slot.dirtyCrystal = false;
  };

  const refreshAppliedArtImmediately = () => {
    const slot = getActiveSlot();
    if (!slot) return;
    let hasStrips = false;
    for (let i = 0; i < slot.stripCount; i++) {
      if (slot.stripProgress[i] > 0.01) {
        hasStrips = true;
        break;
      }
    }
    if (!hasStrips) return;
    slot.appliedArtId = config.artId;
    slot.appliedCustomVersion = customVersion;
    slot.appliedCustomRotation = config.customImageRotationDeg;
    slot.dirtySticker = true;
    flushDirtySlot(slot);
  };

  return {
    setEnvironment: (envId: EnvironmentId) => {
      activeEnvId = envId;
      pointerStrokeActive = false;
      isApplyingNow = false;
      lastStrokeUv = null;
      cursorGroup.visible = false;
      stripGuideMesh.visible = false;
      syncEnvVisibility();
      emitState(true);
    },

    setVisible: (visible: boolean) => {
      isRootVisible = visible;
      if (!visible) {
        pointerStrokeActive = false;
        isApplyingNow = false;
        cursorGroup.visible = false;
        stripGuideMesh.visible = false;
      }
      syncEnvVisibility();
    },

    setModeEnabled: (enabled: boolean) => {
      modeEnabled = enabled;
      if (!enabled) {
        pointerStrokeActive = false;
        isApplyingNow = false;
        lastStrokeUv = null;
        cursorGroup.visible = false;
        stripGuideMesh.visible = false;
        const slot = getActiveSlot();
        if (slot) slot.borderLine.visible = false;
      }
      emitState(true);
    },

    isModeEnabled: () => modeEnabled,

    setConfig: (partial: Partial<FloorWallpaperConfig>) => {
      const prevArt = config.artId;
      Object.assign(config, partial);
      if (partial.artId && partial.artId !== prevArt) {
        refreshAppliedArtImmediately();
      }
      emitState(true);
    },

    rotateCustomImage90: () => {
      const nextRot = ((config.customImageRotationDeg + 90) % 360) as FloorRotationDeg;
      config.customImageRotationDeg = nextRot;
      if (customImgEl) {
        if (customBundle) {
          customBundle.normalTexture.dispose();
        }
        customBundle = renderCustomImageCoverCanvas(customImgEl, nextRot);
        customVersion++;
        if (config.artId === 'custom') {
          refreshAppliedArtImmediately();
        }
      }
      emitState(true);
    },

    loadCustomImageFile: (file: File) => {
      if (!file.type.startsWith('image/')) {
        customImageError = 'Selecione um arquivo de imagem válido (PNG, JPG ou WebP).';
        emitState(true);
        return;
      }
      customImageError = null;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : null;
        if (!dataUrl) {
          customImageError = 'Não foi possível ler a imagem selecionada.';
          emitState(true);
          return;
        }
        const img = new Image();
        img.onload = () => {
          customImgEl = img;
          if (customBundle) {
            customBundle.normalTexture.dispose();
          }
          customBundle = renderCustomImageCoverCanvas(img, config.customImageRotationDeg);
          customVersion++;
          config.artId = 'custom';
          config.customImageLabel = file.name.slice(0, 28);
          customImageError = null;
          refreshAppliedArtImmediately();
          emitState(true);
        };
        img.onerror = () => {
          customImageError = 'Imagem corrompida ou formato não suportado.';
          emitState(true);
        };
        img.src = dataUrl;
      };
      reader.onerror = () => {
        customImageError = 'Erro ao carregar o arquivo local.';
        emitState(true);
      };
      reader.readAsDataURL(file);
    },

    resetActiveFloor: () => {
      const slot = getActiveSlot();
      if (!slot) return;
      resetSlot(slot);
      emitState(true);
    },

    applyQuickStep: () => {
      const slot = getActiveSlot();
      if (!slot) return;
      slot.appliedArtId = config.artId;
      slot.appliedCustomVersion = customVersion;
      slot.appliedCustomRotation = config.customImageRotationDeg;

      if (config.stage === 'strips') {
        for (let i = 0; i < slot.stripCount; i++) {
          slot.stripProgress[i] = 1;
          spawnBubblesForStrip(slot, i);
        }
        slot.dirtySticker = true;
      } else if (config.stage === 'smoothing') {
        let hasStrips = false;
        for (let i = 0; i < slot.stripCount; i++) {
          if (slot.stripProgress[i] > 0.05) hasStrips = true;
        }
        if (!hasStrips) {
          for (let i = 0; i < slot.stripCount; i++) {
            slot.stripProgress[i] = 1;
          }
        }
        for (const b of slot.bubbles) {
          b.smoothed = 1;
        }
        slot.dirtySticker = true;
      } else {
        // Stage 3: Full crystal transparent resin coat
        let hasStrips = false;
        for (let i = 0; i < slot.stripCount; i++) {
          if (slot.stripProgress[i] > 0.05) hasStrips = true;
        }
        if (!hasStrips) {
          slot.stripProgress.fill(1);
          slot.dirtySticker = true;
        }
        slot.crystalAlphaCtx.fillStyle = '#ffffff';
        slot.crystalAlphaCtx.fillRect(0, 0, CRYSTAL_CANVAS_SIZE, CRYSTAL_CANVAS_SIZE);
        const cGrad = slot.crystalColorCtx.createLinearGradient(
          0,
          0,
          CRYSTAL_CANVAS_SIZE,
          CRYSTAL_CANVAS_SIZE
        );
        cGrad.addColorStop(0, 'rgba(235, 248, 255, 0.78)');
        cGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
        cGrad.addColorStop(1, 'rgba(214, 240, 252, 0.72)');
        slot.crystalColorCtx.fillStyle = cGrad;
        slot.crystalColorCtx.fillRect(0, 0, CRYSTAL_CANVAS_SIZE, CRYSTAL_CANVAS_SIZE);
        slot.resinGrid.fill(1);
        slot.dirtyCrystal = true;
      }

      flushDirtySlot(slot);
      emitState(true);
    },

    tryStartPointerStroke: (ndcX: number, ndcY: number, camera: THREE.Camera): boolean => {
      if (!modeEnabled || !isRootVisible) return false;
      hasPointerNdc = true;
      const res = raycastFloorPointer(ndcX, ndcY, camera);
      if (!res || !res.hit.uv) return false;

      pointerStrokeActive = true;
      isApplyingNow = true;
      lastStrokeUv = null;
      positionCursorOnHit(res.slot, res.hit.point, res.hit.uv);
      applyAtFloorUv(res.slot, res.hit.uv.x, res.hit.uv.y, 0.16, false);
      flushDirtySlot(res.slot);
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

      const res = raycastFloorPointer(ndcX, ndcY, camera);
      if (!res || !res.hit.uv) {
        if (!isDragging) {
          cursorGroup.visible = false;
          stripGuideMesh.visible = false;
        }
        return;
      }

      positionCursorOnHit(res.slot, res.hit.point, res.hit.uv);
      if (isDragging && pointerStrokeActive) {
        isApplyingNow = true;
        applyAtFloorUv(res.slot, res.hit.uv.x, res.hit.uv.y, 0.05, true);
        flushDirtySlot(res.slot);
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
      const slot = getActiveSlot();
      if (!isRootVisible || !slot) return;

      if (!modeEnabled) {
        slot.borderLine.visible = false;
        cursorGroup.visible = false;
        stripGuideMesh.visible = false;
        return;
      }

      slot.borderLine.visible = true;
      slot.borderMat.color.setHex(
        config.stage === 'crystal_resin'
          ? 0x38bdf8
          : config.stage === 'smoothing'
            ? 0x22c55e
            : 0x2dd4bf
      );

      // Continuous Gamepad R2 application targeting point ahead of Paulão on floor
      if (isActionHeld && !pointerStrokeActive) {
        let hitUvX: number | null = null;
        let hitUvY: number | null = null;
        if (hasPointerNdc) {
          const ptrHit = raycastFloorPointer(pointerNdc.x, pointerNdc.y, camera);
          if (ptrHit && ptrHit.hit.uv) {
            hitUvX = ptrHit.hit.uv.x;
            hitUvY = ptrHit.hit.uv.y;
            positionCursorOnHit(slot, ptrHit.hit.point, ptrHit.hit.uv);
          }
        }
        if (hitUvX === null || hitUvY === null) {
          const px = paulaoPos.x + Math.sin(paulaoRotY) * 1.15;
          const pz = paulaoPos.z + Math.cos(paulaoRotY) * 1.15;
          const u = clamp((px - (slot.centerX - slot.widthM * 0.5)) / slot.widthM, 0.02, 0.98);
          const v = clamp(1 - (pz - (slot.centerZ - slot.depthM * 0.5)) / slot.depthM, 0.02, 0.98);
          hitUvX = u;
          hitUvY = v;
          aimPoint.set(
            slot.centerX - slot.widthM * 0.5 + u * slot.widthM,
            slot.baseY + 0.02,
            slot.centerZ - slot.depthM * 0.5 + (1 - v) * slot.depthM
          );
          tempUv.set(u, v);
          positionCursorOnHit(slot, aimPoint, tempUv);
        }

        isApplyingNow = true;
        applyAtFloorUv(slot, hitUvX, hitUvY, Math.max(0.016, delta), true);
        flushDirtySlot(slot);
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

    subscribe: (listener: (state: FloorWallpaperHudState) => void) => {
      listeners.add(listener);
      listener(buildHudState());
      return () => {
        listeners.delete(listener);
      };
    },

    dispose: () => {
      listeners.clear();
      (Object.keys(slotsByEnv) as EnvironmentId[]).forEach((envId) => {
        const slot = slotsByEnv[envId];
        if (!slot) return;
        slot.stickerMesh.geometry.dispose();
        slot.stickerMat.dispose();
        slot.stickerTex.dispose();
        slot.crystalMesh.geometry.dispose();
        slot.crystalMat.dispose();
        slot.crystalAlphaTex.dispose();
        slot.crystalColorTex.dispose();
        slot.borderLine.geometry.dispose();
        slot.borderMat.dispose();
      });
      artCache.forEach((b) => b.normalTexture.dispose());
      artCache.clear();
      if (customBundle) {
        customBundle.normalTexture.dispose();
        customBundle = null;
      }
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
