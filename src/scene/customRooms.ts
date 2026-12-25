import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import coberturaCidadeLoopUrl from '../assets/images/cobertura_cidade_loop.mp4';

export function isTecnopoxiEditionActive(): boolean {
  const env = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  if (env?.VITE_EDITION === 'tecnopoxi_demo') return true;
  if (env?.DEV && typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('edition') === 'tecnopoxi_demo';
  }
  return false;
}

export interface ActiveRoomLayout {
  id: 'dona_marta_sala' | string;
  width: number;
  depth: number;
  height: number;
  netAreaM2: number;
  workstationAnchorXZ: { x: number; z: number };
  workstationRotationY?: number;
  dryRecessBounds?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  authoritativeBounds?: AuthoritativeRoomBounds;
  windowTriggerPos: { x: number; y: number; z: number };
}

export interface DonaMartaRoomShellResult {
  group: THREE.Group;
  layout: ActiveRoomLayout;
  setWindowOpen: (open: boolean) => void;
  updateWindowAnimation: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  update: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  dispose: () => void;
}

const ROOM_WIDTH = 4.8;
const ROOM_DEPTH = 4.0;
const ROOM_HEIGHT = 2.80;
const ROOM_NET_AREA_M2 = Number((ROOM_WIDTH * ROOM_DEPTH).toFixed(1));
const WALL_THICKNESS = 0.14;

const HALF_W = ROOM_WIDTH * 0.5; // 2.40
const HALF_D = ROOM_DEPTH * 0.5; // 2.00

// Abertura da janela residencial na parede esquerda (-X)
const WIN_CENTER_Z = -0.10;
const WIN_WIDTH = 1.68;
const WIN_SILL_Y = 0.92;
const WIN_HEAD_Y = 2.22;
const WIN_HEIGHT = WIN_HEAD_Y - WIN_SILL_Y; // 1.30

// Vão de corredor residencial na parede do fundo (-Z) do lado esquerdo
const CORRIDOR_CENTER_X = -1.45;
const CORRIDOR_WIDTH = 1.04;
const CORRIDOR_HEIGHT = 2.14;

// Porta de entrada em madeira imbuia na parede direita (+X)
const DOOR_CENTER_Z = 0.85;
const DOOR_WIDTH = 0.88;
const DOOR_HEIGHT = 2.12;

export const DONA_MARTA_ROOM_LAYOUT: ActiveRoomLayout = {
  id: 'dona_marta_sala',
  width: ROOM_WIDTH,
  depth: 7.0,
  height: ROOM_HEIGHT,
  netAreaM2: 40.5,
  workstationAnchorXZ: { x: 0.90, z: -3.95 },
  windowTriggerPos: { x: -HALF_W + 0.43, y: 1.35, z: WIN_CENTER_Z },
};

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas2D(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function createFallbackTexture(rgba: [number, number, number, number], srgb: boolean): THREE.DataTexture {
  const data = new Uint8Array(rgba);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// #region WebP Real Textures URLs & Shared Zero-GC Texture Loader
const VIDRO_SPA_TEXTURE_URL = new URL('../assets/vidro_spa.webp', import.meta.url).href;
const COZINHA_JARDIM_TEXTURE_URL = new URL('../assets/cozinha_jardim.webp', import.meta.url).href;
const OFICINA_ROBERTO_MOTORES_TEXTURE_URL = new URL('../assets/oficina_roberto_motores.webp', import.meta.url).href;
const COBERTURA_CIDADE_TEXTURE_URL = new URL('../assets/cobertura_cidade.webp', import.meta.url).href;

// #region DUPLEX_VIDEO_BACKDROP (URL e elemento <video> unico reaproveitado)
let sharedDuplexBackdropVideoEl: HTMLVideoElement | null = null;
let sharedDuplexBackdropVideoOwnerToken = 0;

function getOrCreateSharedDuplexBackdropVideo(): HTMLVideoElement | null {
  if (typeof document === 'undefined') return null;
  if (!sharedDuplexBackdropVideoEl) {
    const video = document.createElement('video');
    video.loop = true;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('autoplay', '');
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
    sharedDuplexBackdropVideoEl = video;
  }
  return sharedDuplexBackdropVideoEl;
}
// #endregion

let sharedCustomRoomTextureLoader: THREE.TextureLoader | null = null;

function getSharedCustomRoomTextureLoader(): THREE.TextureLoader | null {
  if (typeof document === 'undefined') return null;
  if (!sharedCustomRoomTextureLoader) {
    sharedCustomRoomTextureLoader = new THREE.TextureLoader();
  }
  return sharedCustomRoomTextureLoader;
}

function loadSafeRoomTexture(
  url: string,
  onLoaded: (tex: THREE.Texture) => void,
  warnLabel?: string
): void {
  const loader = getSharedCustomRoomTextureLoader();
  if (!loader) return;
  loader.load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      onLoaded(tex);
    },
    undefined,
    (err) => {
      if (warnLabel) {
        console.warn(`[CustomRooms] Falha ao carregar ${warnLabel}, mantendo fallback:`, err);
      }
    }
  );
}
// #endregion

// #region Mobile RAM/GPU Helpers - Cache de CanvasTexture Procedural & Mobile Detection
const PROCEDURAL_CANVAS_TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();

function isCustomRoomCachedTexture(tex: THREE.Texture | null | undefined): boolean {
  if (!tex) return false;
  for (const cached of PROCEDURAL_CANVAS_TEXTURE_CACHE.values()) {
    if (cached === tex) return true;
  }
  return false;
}

function disposeProceduralCanvasTexture(tex: THREE.Texture | null | undefined): void {
  if (!tex) return;
  if (isCustomRoomCachedTexture(tex)) {
    // Preservar texturas procedurais cacheadas a nivel de modulo (Zero-GC / VRAM)
    return;
  }
  tex.dispose();
  if (typeof HTMLCanvasElement !== 'undefined' && tex.image instanceof HTMLCanvasElement) {
    tex.image.width = 0;
    tex.image.height = 0;
  }
}

function detectMobileCustomRoomEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  const mobileUserAgent =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
  return coarsePointer || mobileUserAgent || window.innerWidth <= 920;
}
// #endregion

// #region Helper de Otimizacao de Shadow Map & Matrizes Estaticas (Mobile WebGL)
function isDynamicOrInteractiveRoomObject(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.isDynamic || curr.userData?.skipStaticFreeze) {
      return true;
    }
    const name = (curr.name || '').toLowerCase();
    if (
      name.includes('window') ||
      name.includes('sash') ||
      name.includes('door') ||
      name.includes('porta') ||
      name.includes('janela') ||
      name.includes('gate') ||
      name.includes('curtain') ||
      name.includes('dust') ||
      name.includes('steam') ||
      name.includes('containment')
    ) {
      return true;
    }
    curr = curr.parent;
  }
  return false;
}

function optimizeStaticRoomMeshes(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    const mesh = obj;
    const isDynamic = isDynamicOrInteractiveRoomObject(mesh);

    // 1. Matrizes estáticas: congelar auto-update apenas nos meshes puramente estáticos
    // (NÃO aplicar em portas, janelas, cortinas ou qualquer grupo que anime/abra durante o jogo)
    if (!isDynamic) {
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
    }

    // 2. Otimização de Shadow Map
    const lowerName = (mesh.name || '').toLowerCase();
    const parentName = (mesh.parent?.name || '').toLowerCase();
    const combinedName = `${lowerName} ${parentName}`;

    // Vistas externas, céus e planos de fundo nunca projetam sombra
    if (
      combinedName.includes('sky') ||
      combinedName.includes('backdrop') ||
      combinedName.includes('vista') ||
      combinedName.includes('landscape')
    ) {
      mesh.castShadow = false;
      return;
    }

    // Pisos, calçadas e demarcadores de transição recebem sombra mas não projetam
    if (
      combinedName.includes('floor') ||
      combinedName.includes('piso') ||
      combinedName.includes('sidewalk') ||
      combinedName.includes('threshold_blue_tape') ||
      combinedName.includes('recess_ceramic')
    ) {
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      return;
    }

    // Forros e tetos no topo do cômodo
    if (
      combinedName.includes('plafond') ||
      combinedName.includes('ceiling') ||
      combinedName.includes('teto')
    ) {
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      return;
    }

    // Calcular tamanho aproximado pela geometry.boundingBox (considerando scale)
    let maxDim = 0;
    if (mesh.geometry) {
      if (!mesh.geometry.boundingBox) {
        mesh.geometry.computeBoundingBox();
      }
      if (mesh.geometry.boundingBox) {
        const box = mesh.geometry.boundingBox;
        const sx = Math.abs(mesh.scale.x);
        const sy = Math.abs(mesh.scale.y);
        const sz = Math.abs(mesh.scale.z);
        const dimX = (box.max.x - box.min.x) * sx;
        const dimY = (box.max.y - box.min.y) * sy;
        const dimZ = (box.max.z - box.min.z) * sz;
        maxDim = Math.max(dimX, dimY, dimZ);
      }
    }

    // Elementos finos ou rentes a parede / piso (rodapés, interruptores, puxadores, torneiras, quadros, molduras, utensílios pequenos, prateleiras finas)
    const isFineOrWallAttached =
      combinedName.includes('baseboard') ||
      combinedName.includes('bb_') ||
      combinedName.includes('rodape') ||
      combinedName.includes('outlet') ||
      combinedName.includes('switch') ||
      combinedName.includes('interruptor') ||
      combinedName.includes('pull') ||
      combinedName.includes('handle') ||
      combinedName.includes('puxador') ||
      combinedName.includes('faucet') ||
      combinedName.includes('torneira') ||
      combinedName.includes('spout') ||
      combinedName.includes('frame') ||
      combinedName.includes('quadro') ||
      combinedName.includes('moldura') ||
      combinedName.includes('mark') ||
      combinedName.includes('sign') ||
      combinedName.includes('placa') ||
      combinedName.includes('bottle') ||
      combinedName.includes('cup') ||
      combinedName.includes('bowl') ||
      combinedName.includes('utensil') ||
      combinedName.includes('wrench') ||
      combinedName.includes('soap') ||
      combinedName.includes('sconce') ||
      combinedName.includes('bezel') ||
      combinedName.includes('lens') ||
      combinedName.includes('spot') ||
      combinedName.includes('shelf') ||
      combinedName.includes('prateleira') ||
      combinedName.includes('tape') ||
      combinedName.includes('fita') ||
      combinedName.includes('balustrade') ||
      combinedName.includes('mirror') ||
      combinedName.includes('espelho') ||
      combinedName.includes('pegboard') ||
      combinedName.includes('threshold') ||
      combinedName.includes('soleira') ||
      combinedName.includes('seal') ||
      combinedName.includes('strip');

    // Volumes estruturais principais (paredes, bancadas, ilha, armários grandes, box/banheira, móveis grandes)
    const isStructuralVolume =
      combinedName.includes('wall') ||
      combinedName.includes('parede') ||
      combinedName.includes('column') ||
      combinedName.includes('pilastra') ||
      combinedName.includes('pillar') ||
      combinedName.includes('pier') ||
      combinedName.includes('counter') ||
      combinedName.includes('bench') ||
      combinedName.includes('bancada') ||
      combinedName.includes('vanity') ||
      combinedName.includes('island') ||
      combinedName.includes('ilha') ||
      combinedName.includes('tower') ||
      combinedName.includes('cabinet') ||
      combinedName.includes('rack') ||
      combinedName.includes('bathtub') ||
      combinedName.includes('banheira') ||
      combinedName.includes('monoblock') ||
      combinedName.includes('tub') ||
      combinedName.includes('stair') ||
      combinedName.includes('escada') ||
      combinedName.includes('hearth') ||
      combinedName.includes('bar_') ||
      combinedName.includes('bar_group') ||
      combinedName.includes('totem') ||
      combinedName.includes('tank') ||
      combinedName.includes('fireplace');

    // Se a maior dimensão for menor que 0.28m OU for elemento fino/rente à parede: castShadow = false, receiveShadow = true
    if (maxDim < 0.28 || isFineOrWallAttached || !isStructuralVolume) {
      mesh.castShadow = false;
      mesh.receiveShadow = true;
    } else {
      // Manter castShadow = true apenas nos volumes estruturais principais
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  root.updateMatrixWorld(true);
}
// #endregion

function createWarmPlasterWallTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const cachedMap = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_warm_plaster_map');
  const cachedRoughness = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_warm_plaster_roughness');
  if (cachedMap && cachedRoughness) {
    return { map: cachedMap, roughnessMap: cachedRoughness };
  }

  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([230, 209, 184, 255], true),
      roughnessMap: createFallbackTexture([215, 215, 215, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(91043);

  // Base creme/pêssego quente residencial brasileiro levemente vivido
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 512);
  wallGrad.addColorStop(0.0, '#ebd8c0');
  wallGrad.addColorStop(0.55, '#e5ceb3');
  wallGrad.addColorStop(1.0, '#dcc1a2');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(218, 218, 218)';
  rCtx.fillRect(0, 0, 512, 512);

  // Textura sutil de rolo de pintura acrílica fosca + leve desgaste orgânico
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.2 + rand() * 3.8;
    const warmShift = rand() > 0.45 ? 1 : -1;
    const alpha = 0.018 + rand() * 0.032;
    ctx.fillStyle =
      warmShift > 0
        ? `rgba(250, 238, 222, ${alpha})`
        : `rgba(186, 152, 118, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const rv = Math.round(198 + rand() * 44);
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.22)`;
    rCtx.fillRect(x, y, r * 1.4, r * 1.4);
  }

  // Nuance sutil de tempo na altura inferior (patina natural perto do rodapé)
  const lowerPatina = ctx.createLinearGradient(0, 390, 0, 512);
  lowerPatina.addColorStop(0, 'rgba(165, 134, 102, 0)');
  lowerPatina.addColorStop(1, 'rgba(148, 118, 88, 0.14)');
  ctx.fillStyle = lowerPatina;
  ctx.fillRect(0, 390, 512, 122);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(1.5, 1);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.repeat.set(1.5, 1);
  roughnessMap.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_warm_plaster_map', map);
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_warm_plaster_roughness', roughnessMap);

  return { map, roughnessMap };
}

function createFadedFrameMarkTexture(): THREE.Texture {
  const cached = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_faded_frame_mark');
  if (cached) return cached;

  const surface = createCanvas2D(256, 256);
  if (!surface) {
    return createFallbackTexture([242, 228, 208, 160], true);
  }
  const { canvas, ctx } = surface;
  ctx.clearRect(0, 0, 256, 256);

  // Halo suave externo (poeira/desbotamento ao redor do quadro antigo)
  ctx.fillStyle = 'rgba(164, 132, 98, 0.11)';
  ctx.fillRect(24, 30, 208, 196);

  // Retângulo central mais claro onde a tinta original ficou protegida do sol
  const innerGrad = ctx.createLinearGradient(32, 38, 224, 218);
  innerGrad.addColorStop(0, 'rgba(247, 236, 220, 0.62)');
  innerGrad.addColorStop(1, 'rgba(242, 227, 206, 0.56)');
  ctx.fillStyle = innerGrad;
  ctx.fillRect(32, 38, 192, 180);

  // Borda interna sutilmente difusa
  ctx.strokeStyle = 'rgba(249, 241, 229, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(33, 39, 190, 178);

  // Pontinho discreto de bucha/prego antigo no topo central
  ctx.fillStyle = 'rgba(92, 76, 62, 0.58)';
  ctx.beginPath();
  ctx.arc(128, 49, 2.6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_faded_frame_mark', tex);
  return tex;
}

function createImbuiaWoodTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const cachedMap = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_imbuia_wood_map');
  const cachedRoughness = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_imbuia_wood_roughness');
  if (cachedMap && cachedRoughness) {
    return { map: cachedMap, roughnessMap: cachedRoughness };
  }

  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([82, 47, 30, 255], true),
      roughnessMap: createFallbackTexture([165, 165, 165, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(77219);

  ctx.fillStyle = '#4a2b1c';
  ctx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = 'rgb(156, 156, 156)';
  rCtx.fillRect(0, 0, 512, 512);

  // Veios verticais orgânicos da madeira imbuia brasileira
  for (let x = 0; x < 512; x += 2) {
    const tone = rand();
    const alpha = 0.08 + rand() * 0.14;
    ctx.strokeStyle =
      tone < 0.38
        ? `rgba(38, 19, 11, ${alpha})`
        : tone < 0.78
          ? `rgba(92, 56, 36, ${alpha})`
          : `rgba(116, 72, 46, ${alpha * 0.75})`;
    ctx.lineWidth = 1.0 + rand() * 2.4;
    ctx.beginPath();
    const sway = (rand() - 0.5) * 14;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + sway, 170, x - sway, 340, x + (rand() - 0.5) * 6, 512);
    ctx.stroke();

    const rv = Math.round(126 + rand() * 68);
    rCtx.strokeStyle = `rgba(${rv}, ${rv}, ${rv}, 0.25)`;
    rCtx.lineWidth = 1.5;
    rCtx.beginPath();
    rCtx.moveTo(x, 0);
    rCtx.lineTo(x + sway * 0.3, 512);
    rCtx.stroke();
  }

  // Poro fino da madeira envernizada acetinada
  for (let p = 0; p < 900; p++) {
    const px = rand() * 512;
    const py = rand() * 512;
    ctx.fillStyle = 'rgba(28, 13, 7, 0.24)';
    ctx.fillRect(px, py, 1, 5 + rand() * 10);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_imbuia_wood_map', map);
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_imbuia_wood_roughness', roughnessMap);

  return { map, roughnessMap };
}

function createLightWoodFrameTexture(): THREE.Texture {
  const cached = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_light_wood_frame');
  if (cached) return cached;

  const surface = createCanvas2D(256, 256);
  if (!surface) {
    return createFallbackTexture([202, 162, 116, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(33015);

  ctx.fillStyle = '#c8a072';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 2) {
    const light = rand() > 0.48;
    ctx.strokeStyle = light
      ? `rgba(225, 190, 146, ${0.14 + rand() * 0.14})`
      : `rgba(154, 114, 72, ${0.12 + rand() * 0.14})`;
    ctx.lineWidth = 1 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 10, 128, x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_light_wood_frame', tex);
  return tex;
}

function createLinenCurtainTexture(): THREE.Texture {
  const cached = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_linen_curtain');
  if (cached) return cached;

  const surface = createCanvas2D(256, 512);
  if (!surface) {
    return createFallbackTexture([235, 227, 213, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(52881);

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, '#ddd3c2');
  grad.addColorStop(0.25, '#eee7da');
  grad.addColorStop(0.5, '#e2d8c7');
  grad.addColorStop(0.75, '#efe8dc');
  grad.addColorStop(1.0, '#d8cebd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Trama natural do linho (fios verticais e horizontais irregulares)
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = `rgba(168, 152, 128, ${0.06 + rand() * 0.08})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = `rgba(255, 250, 240, ${0.08 + rand() * 0.1})`;
    ctx.fillRect(x, 0, 1, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_linen_curtain', tex);
  return tex;
}

function createRenovationPlasticTexture(): THREE.Texture {
  const cached = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_renovation_plastic');
  if (cached) return cached;

  const surface = createCanvas2D(256, 512);
  if (!surface) {
    return createFallbackTexture([238, 242, 246, 155], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(61409);

  // Filme plástico leitoso translúcido de proteção de obra
  const baseGrad = ctx.createLinearGradient(0, 0, 256, 512);
  baseGrad.addColorStop(0.0, 'rgba(242, 246, 250, 0.56)');
  baseGrad.addColorStop(0.55, 'rgba(232, 238, 244, 0.50)');
  baseGrad.addColorStop(1.0, 'rgba(220, 224, 228, 0.62)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 512);

  // Vincos e dobras diagonais do plástico esticado com fita
  for (let i = 0; i < 42; i++) {
    const x1 = rand() * 256;
    const y1 = rand() * 512;
    const x2 = x1 + (rand() - 0.5) * 140;
    const y2 = y1 + 40 + rand() * 140;
    ctx.strokeStyle =
      rand() > 0.45 ? 'rgba(255, 255, 255, 0.34)' : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.2 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5 + (rand() - 0.5) * 18, (y1 + y2) * 0.5, x2, y2);
    ctx.stroke();
  }

  // Névoa sutil de poeira seca próxima ao rodapé do plástico
  const dustGrad = ctx.createLinearGradient(0, 410, 0, 512);
  dustGrad.addColorStop(0, 'rgba(210, 202, 188, 0)');
  dustGrad.addColorStop(1, 'rgba(196, 186, 168, 0.24)');
  ctx.fillStyle = dustGrad;
  ctx.fillRect(0, 410, 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_renovation_plastic', tex);
  return tex;
}

function drawPaintedCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
) {
  ctx.save();
  const puffs = [
    { ox: -0.28, oy: 0.14, rx: 0.26, ry: 0.38 },
    { ox: -0.06, oy: -0.1, rx: 0.34, ry: 0.48 },
    { ox: 0.22, oy: 0.04, rx: 0.28, ry: 0.4 },
    { ox: 0.02, oy: 0.2, rx: 0.42, ry: 0.26 },
  ];
  for (const p of puffs) {
    const gx = cx + p.ox * w;
    const gy = cy + p.oy * h;
    const gr = Math.max(p.rx * w, p.ry * h);
    const grad = ctx.createRadialGradient(gx, gy - gr * 0.2, gr * 0.1, gx, gy, gr);
    grad.addColorStop(0, 'rgba(255, 252, 246, 0.92)');
    grad.addColorStop(0.6, 'rgba(246, 250, 255, 0.65)');
    grad.addColorStop(1, 'rgba(232, 244, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(gx, gy, p.rx * w, p.ry * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBrazilianSobrado(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  wallColor: string,
  shadeColor: string,
  roofColor: string,
  roofShade: string,
  floors: 1 | 2
) {
  const roofH = Math.round(h * 0.24);
  const wallTopY = baseY - h + roofH;
  const wallH = h - roofH;
  const sideW = Math.round(w * 0.26);
  const frontW = w - sideW;

  // Fachada principal ensolarada
  ctx.fillStyle = wallColor;
  ctx.fillRect(x, wallTopY, frontW, wallH);

  // Lateral em perspectiva sombreada
  ctx.fillStyle = shadeColor;
  ctx.beginPath();
  ctx.moveTo(x + frontW, wallTopY);
  ctx.lineTo(x + w, wallTopY + 10);
  ctx.lineTo(x + w, baseY);
  ctx.lineTo(x + frontW, baseY);
  ctx.closePath();
  ctx.fill();

  // Telhado cerâmico inclinado com beiral
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(x - 6, wallTopY + 4);
  ctx.lineTo(x + frontW * 0.48, wallTopY - roofH);
  ctx.lineTo(x + frontW + 4, wallTopY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = roofShade;
  ctx.beginPath();
  ctx.moveTo(x + frontW * 0.48, wallTopY - roofH);
  ctx.lineTo(x + w + 4, wallTopY + 12);
  ctx.lineTo(x + frontW + 4, wallTopY + 4);
  ctx.closePath();
  ctx.fill();

  // Linhas sutis das telhas cerâmicas
  ctx.strokeStyle = 'rgba(92, 34, 18, 0.28)';
  ctx.lineWidth = 1.2;
  for (let t = 1; t <= 4; t++) {
    const f = t / 5;
    const ry = wallTopY - roofH * (1 - f) + 3;
    ctx.beginPath();
    ctx.moveTo(x + frontW * 0.48 * (1 - f) - 2, ry);
    ctx.lineTo(x + frontW * (0.48 + 0.52 * f) + 2, ry);
    ctx.stroke();
  }

  // Janelas residenciais com moldura branca e vidro azulado refletindo céu
  const cols = frontW > 95 ? 2 : 1;
  const winW = Math.max(16, Math.round(frontW * 0.24));
  const winH = Math.max(20, Math.round(wallH * (floors === 2 ? 0.24 : 0.38)));
  for (let f = 0; f < floors; f++) {
    const wy = wallTopY + 14 + f * Math.round(wallH * 0.44);
    for (let c = 0; c < cols; c++) {
      const wx =
        cols === 1
          ? x + Math.round((frontW - winW) * 0.5)
          : x + Math.round(frontW * (0.18 + c * 0.44));
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);
      ctx.fillStyle = '#5b7a94';
      ctx.fillRect(wx, wy, winW, winH);
      ctx.fillStyle = 'rgba(219, 238, 252, 0.42)';
      ctx.fillRect(wx + 2, wy + 2, Math.max(4, winW * 0.35), winH - 4);
      // Divisória central da janela
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx + winW * 0.5 - 1, wy, 2, winH);
    }
  }

  // Sacadinha simples no sobrado de 2 andares
  if (floors === 2) {
    const balY = wallTopY + Math.round(wallH * 0.41);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 6, balY, frontW - 12, 2);
    for (let bx = x + 10; bx < x + frontW - 10; bx += 8) {
      ctx.fillRect(bx, balY, 1.5, 11);
    }
  }
}

function drawNaturalLeafCluster(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  spreadW: number,
  height: number,
  seed: number,
  hasFlowers: boolean
) {
  const rand = createSeededRng(seed);
  // Galhos naturais finos saindo por trás do muro
  ctx.strokeStyle = '#3f2e21';
  ctx.lineWidth = 2.4;
  for (let b = 0; b < 5; b++) {
    const startX = baseX + (rand() - 0.5) * spreadW * 0.45;
    const tipX = baseX + (rand() - 0.5) * spreadW;
    const tipY = baseY - height * (0.45 + rand() * 0.55);
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.quadraticCurveTo((startX + tipX) * 0.5, baseY - height * 0.35, tipX, tipY);
    ctx.stroke();
  }

  // Folhas pintadas individuais em múltiplas camadas (zero esferas/cones)
  const leafColors = ['#2d5a27', '#3b6e31', '#4d823a', '#649944', '#23471f'];
  const count = 130;
  for (let i = 0; i < count; i++) {
    const t = rand();
    const angle = (rand() - 0.5) * Math.PI * 0.9;
    const lx = baseX + (rand() - 0.5) * spreadW * (0.4 + 0.65 * Math.sin(t * Math.PI));
    const ly = baseY - t * height * (0.68 + rand() * 0.32);
    const leafLen = 10 + rand() * 14;
    const leafWid = 4.5 + rand() * 5.5;
    const color = leafColors[Math.floor(rand() * leafColors.length)];

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -leafLen * 0.5);
    ctx.quadraticCurveTo(leafWid, 0, 0, leafLen * 0.5);
    ctx.quadraticCurveTo(-leafWid, 0, 0, -leafLen * 0.5);
    ctx.fill();

    // Nervura sutil iluminada nas folhas superiores
    if (t > 0.45 && rand() > 0.5) {
      ctx.strokeStyle = 'rgba(190, 232, 136, 0.34)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -leafLen * 0.4);
      ctx.lineTo(0, leafLen * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Flores discretas de primavera/hibisco brasileiro no topo do muro
  if (hasFlowers) {
    const flowerPalette = ['#e11d48', '#f43f5e', '#fb7185'];
    for (let f = 0; f < 16; f++) {
      const fx = baseX + (rand() - 0.5) * spreadW * 0.78;
      const fy = baseY - height * (0.28 + rand() * 0.58);
      ctx.fillStyle = flowerPalette[f % flowerPalette.length];
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + rand() * 0.5;
        ctx.beginPath();
        ctx.ellipse(
          fx + Math.cos(pa) * 3.2,
          fy + Math.sin(pa) * 3.2,
          3.4,
          2.1,
          pa,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  }
}

function createNeighborhoodPanoramaTexture(): THREE.Texture {
  const cached = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_neighborhood_panorama');
  if (cached) return cached;

  const surface = createCanvas2D(1024, 512);
  if (!surface) {
    return createFallbackTexture([145, 198, 235, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(80412);

  // 1. Céu claro brasileiro com leve calor solar na linha do horizonte
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 340);
  skyGrad.addColorStop(0.0, '#62afe3');
  skyGrad.addColorStop(0.45, '#95ccf0');
  skyGrad.addColorStop(0.82, '#cee8f7');
  skyGrad.addColorStop(1.0, '#efe7d6');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Brilho solar suave à esquerda-superior
  const sunGlow = ctx.createRadialGradient(210, 95, 12, 210, 95, 190);
  sunGlow.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
  sunGlow.addColorStop(0.35, 'rgba(255, 240, 196, 0.35)');
  sunGlow.addColorStop(1, 'rgba(255, 240, 196, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 460, 300);

  // Nuvens suaves pintadas
  drawPaintedCloud(ctx, 180, 118, 175, 58);
  drawPaintedCloud(ctx, 520, 88, 220, 66);
  drawPaintedCloud(ctx, 845, 126, 185, 54);

  // 2. Silhueta distante de bairro e telhados no horizonte (profundidade atmosférica)
  ctx.fillStyle = '#9bb8c9';
  ctx.beginPath();
  ctx.moveTo(0, 320);
  for (let hx = 0; hx <= 1024; hx += 48) {
    const hy = 278 + Math.sin(hx * 0.012) * 14 + (rand() - 0.5) * 10;
    ctx.lineTo(hx, hy);
  }
  ctx.lineTo(1024, 380);
  ctx.lineTo(0, 380);
  ctx.closePath();
  ctx.fill();

  // Copas orgânicas distantes atrás dos sobrados
  drawNaturalLeafCluster(ctx, 110, 345, 190, 115, 1011, false);
  drawNaturalLeafCluster(ctx, 455, 348, 210, 125, 2022, false);
  drawNaturalLeafCluster(ctx, 795, 342, 230, 130, 3033, false);

  // 3. Sobrados residenciais brasileiros com telhados cerâmicos em perspectiva
  drawBrazilianSobrado(ctx, 38, 365, 146, 152, '#ead7bc', '#c7b093', '#ba5737', '#8f3c22', 2);
  drawBrazilianSobrado(ctx, 212, 368, 132, 112, '#e6c199', '#bfa07c', '#c4623e', '#934125', 1);
  drawBrazilianSobrado(ctx, 376, 364, 154, 162, '#eef0eb', '#c6cbd0', '#ad4c2f', '#82341e', 2);
  drawBrazilianSobrado(ctx, 568, 368, 138, 124, '#dfd2be', '#b8ab96', '#b85a38', '#8d3e23', 1);
  drawBrazilianSobrado(ctx, 742, 364, 158, 158, '#edd5b4', '#c9b08e', '#b34f31', '#873720', 2);
  drawBrazilianSobrado(ctx, 916, 368, 102, 118, '#e3e8e2', '#bdc4be', '#bd5c3a', '#913e22', 1);

  // Fiação discreta de rua residencial lá fora
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.32)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(512, 242, 1024, 214);
  ctx.stroke();

  // 4. Muro residencial em primeiro plano externo com rufo e textura de reboco
  const wallTop = 368;
  const wallGrad = ctx.createLinearGradient(0, wallTop, 0, 512);
  wallGrad.addColorStop(0, '#dfd4c4');
  wallGrad.addColorStop(1, '#c6b9a5');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, wallTop, 1024, 512 - wallTop);

  // Rufo / pingadeira no topo do muro
  ctx.fillStyle = '#bfb19d';
  ctx.fillRect(0, wallTop - 8, 1024, 10);
  ctx.fillStyle = 'rgba(255, 250, 242, 0.55)';
  ctx.fillRect(0, wallTop - 8, 1024, 2);

  // Textura discreta de reboco no muro
  for (let m = 0; m < 1400; m++) {
    const mx = rand() * 1024;
    const my = wallTop + rand() * (512 - wallTop);
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(110, 96, 78, 0.09)';
    ctx.fillRect(mx, my, 2, 2);
  }

  // 5. Folhagem natural pendente e trepadeira sobre o muro (sem esferas/cones)
  drawNaturalLeafCluster(ctx, 130, 425, 210, 128, 4044, true);
  drawNaturalLeafCluster(ctx, 560, 412, 170, 96, 5055, false);
  drawNaturalLeafCluster(ctx, 885, 432, 240, 146, 6066, true);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_neighborhood_panorama', tex);
  return tex;
}

function createRecessCeramicFloorTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const cachedMap = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_recess_ceramic_map');
  const cachedRoughness = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_recess_ceramic_roughness');
  if (cachedMap && cachedRoughness) {
    return { map: cachedMap, roughnessMap: cachedRoughness };
  }

  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([210, 214, 212, 255], true),
      roughnessMap: createFallbackTexture([140, 140, 140, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(48321);

  // Base de cerâmica fria residencial cinza-claro / greige suave (copa/cozinha brasileira)
  ctx.fillStyle = '#d3d7d4';
  ctx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = 'rgb(122, 122, 122)';
  rCtx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const tileSize = 512 / tiles; // 128px por peça cerâmica
  const groutW = 4;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const x0 = tx * tileSize;
      const y0 = ty * tileSize;
      const shade = Math.round((rand() - 0.5) * 8);
      const r = 210 + shade;
      const g = 214 + shade;
      const b = 211 + shade;

      const tileGrad = ctx.createLinearGradient(x0, y0, x0 + tileSize, y0 + tileSize);
      tileGrad.addColorStop(0, `rgb(${r + 4}, ${g + 4}, ${b + 4})`);
      tileGrad.addColorStop(0.5, `rgb(${r}, ${g}, ${b})`);
      tileGrad.addColorStop(1, `rgb(${r - 5}, ${g - 5}, ${b - 5})`);
      ctx.fillStyle = tileGrad;
      ctx.fillRect(x0 + groutW, y0 + groutW, tileSize - groutW * 2, tileSize - groutW * 2);

      // Textura mineral discreta do esmalte acetinado da cerâmica fria
      for (let s = 0; s < 140; s++) {
        const sx = x0 + groutW + rand() * (tileSize - groutW * 2);
        const sy = y0 + groutW + rand() * (tileSize - groutW * 2);
        const sr = 1.2 + rand() * 3.5;
        ctx.fillStyle =
          rand() > 0.5
            ? `rgba(244, 247, 245, ${0.03 + rand() * 0.04})`
            : `rgba(152, 160, 156, ${0.03 + rand() * 0.04})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bisel claro sutil na borda da peça cerâmica
      ctx.strokeStyle = 'rgba(248, 250, 249, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        x0 + groutW + 1,
        y0 + groutW + 1,
        tileSize - groutW * 2 - 2,
        tileSize - groutW * 2 - 2
      );
    }
  }

  // Rejunte cimentício cinza médio entre as peças cerâmicas
  ctx.fillStyle = '#8d9490';
  rCtx.fillStyle = 'rgb(225, 225, 225)';
  for (let i = 0; i <= tiles; i++) {
    const pos = Math.min(512 - groutW, i * tileSize);
    ctx.fillRect(pos, 0, groutW, 512);
    ctx.fillRect(0, pos, 512, groutW);
    rCtx.fillRect(pos, 0, groutW, 512);
    rCtx.fillRect(0, pos, 512, groutW);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5.2, 2.6);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5.2, 2.6);
  roughnessMap.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_recess_ceramic_map', map);
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_recess_ceramic_roughness', roughnessMap);

  return { map, roughnessMap };
}

function createGraniteThresholdTexture(): THREE.Texture {
  const cached = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_granite_threshold');
  if (cached) return cached;

  const surface = createCanvas2D(256, 128);
  if (!surface) {
    return createFallbackTexture([214, 208, 198, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(71904);

  // Base granito claro brasileiro (tipo Branco Dallas / Cinza Andorinha claro)
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, '#dcd7cd');
  grad.addColorStop(0.5, '#d2ccc0');
  grad.addColorStop(1, '#dbd5ca');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Grãos minerais de quartzo, feldspato e mica preta
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 256;
    const y = rand() * 128;
    const size = 1 + rand() * 2.4;
    const p = rand();
    if (p < 0.35) {
      ctx.fillStyle = `rgba(248, 246, 242, ${0.25 + rand() * 0.35})`;
    } else if (p < 0.72) {
      ctx.fillStyle = `rgba(142, 136, 126, ${0.22 + rand() * 0.28})`;
    } else {
      ctx.fillStyle = `rgba(58, 56, 52, ${0.28 + rand() * 0.36})`;
    }
    ctx.fillRect(x, y, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_granite_threshold', tex);
  return tex;
}

export function buildDonaMartaRoomShell(): DonaMartaRoomShellResult {
  const group = new THREE.Group();
  group.name = 'dona_marta_room_shell';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Texturas procedurais compartilhadas
  const plasterTex = createWarmPlasterWallTextures();
  trackTex(plasterTex.map);
  trackTex(plasterTex.roughnessMap);

  const fadedMarkTex = trackTex(createFadedFrameMarkTexture());
  const imbuiaTex = createImbuiaWoodTextures();
  trackTex(imbuiaTex.map);
  trackTex(imbuiaTex.roughnessMap);

  const lightWoodTex = trackTex(createLightWoodFrameTexture());
  const linenTex = trackTex(createLinenCurtainTexture());
  const plasticTex = trackTex(createRenovationPlasticTexture());
  const recessCeramicTex = createRecessCeramicFloorTextures();
  trackTex(recessCeramicTex.map);
  trackTex(recessCeramicTex.roughnessMap);
  const graniteThresholdTex = trackTex(createGraniteThresholdTexture());
  let vistaTex: THREE.Texture;
  if (typeof document !== 'undefined') {
    const texLoader = new THREE.TextureLoader();
    vistaTex = trackTex(texLoader.load('/images/vista_dona_marta.jpg'));
    vistaTex.colorSpace = THREE.SRGBColorSpace;
    vistaTex.anisotropy = 4;
  } else {
    vistaTex = trackTex(createFallbackTexture([145, 198, 235, 255], true));
  }

  // Textura circular suave de micro-partículas de poeira iluminadas pelo sol (gradiente radial branco-creme sem bordas quadradas)
  let dustTex: THREE.Texture;
  const cachedDust = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('dm_window_dust_tex');
  if (cachedDust) {
    dustTex = cachedDust;
  } else {
    const dustSurface = createCanvas2D(64, 64);
    if (dustSurface) {
      const { canvas: dCanvas, ctx: dCtx } = dustSurface;
      dCtx.clearRect(0, 0, 64, 64);
      const dGrad = dCtx.createRadialGradient(32, 32, 0, 32, 32, 28);
      dGrad.addColorStop(0.0, 'rgba(255, 246, 220, 1.0)');
      dGrad.addColorStop(0.38, 'rgba(255, 246, 220, 0.48)');
      dGrad.addColorStop(0.74, 'rgba(255, 246, 220, 0.10)');
      dGrad.addColorStop(1.0, 'rgba(255, 246, 220, 0.0)');
      dCtx.fillStyle = dGrad;
      dCtx.beginPath();
      dCtx.arc(32, 32, 28, 0, Math.PI * 2);
      dCtx.fill();
      const createdDustTex = new THREE.CanvasTexture(dCanvas);
      createdDustTex.colorSpace = THREE.SRGBColorSpace;
      createdDustTex.needsUpdate = true;
      PROCEDURAL_CANVAS_TEXTURE_CACHE.set('dm_window_dust_tex', createdDustTex);
      dustTex = createdDustTex;
    } else {
      dustTex = createFallbackTexture([255, 246, 220, 255], true);
    }
  }
  trackTex(dustTex);

  // Materiais compartilhados
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plasterTex.map,
      roughnessMap: plasterTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4eee4,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const ceilingTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeee5d7,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const baseboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeadfce,
      roughness: 0.56,
      metalness: 0.03,
    })
  );

  const imbuiaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: imbuiaTex.map,
      roughnessMap: imbuiaTex.roughnessMap,
      roughness: 0.46,
      metalness: 0.06,
    })
  );

  const imbuiaGrooveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26140c,
      roughness: 0.62,
      metalness: 0.04,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4b475,
      roughness: 0.28,
      metalness: 0.86,
    })
  );

  const lightWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: lightWoodTex,
      roughness: 0.58,
      metalness: 0.04,
    })
  );

  const aluminumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6eaef,
      roughness: 0.34,
      metalness: 0.72,
    })
  );

  const aluminumTrackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.42,
      metalness: 0.68,
    })
  );

  const sillStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9d2c5,
      roughness: 0.52,
      metalness: 0.05,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff2fb,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const linenCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: linenTex,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const curtainRodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c5838,
      roughness: 0.48,
      metalness: 0.16,
    })
  );

  const plasticSheetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plasticTex,
      roughness: 0.38,
      metalness: 0.04,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const blueTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.68,
      metalness: 0.02,
    })
  );

  const outletPlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f5f0,
      roughness: 0.35,
      metalness: 0.04,
    })
  );

  const outletSlotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.05,
    })
  );

  const corridorShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa69480,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const corridorFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: recessCeramicTex.map,
      roughnessMap: recessCeramicTex.roughnessMap,
      roughness: 0.52,
      metalness: 0.04,
    })
  );

  const graniteThresholdMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: graniteThresholdTex,
      roughness: 0.36,
      metalness: 0.06,
    })
  );

  const sofaCoverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8dee6,
      roughness: 0.42,
      metalness: 0.04,
    })
  );

  const fadedMarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fadedMarkTex,
      transparent: true,
      opacity: 0.95,
      roughness: 0.9,
      metalness: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const vistaMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: vistaTex,
      side: THREE.DoubleSide,
    })
  );

  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: '#fff6dc',
      size: 0.015,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Helper de caixa arquitetônica
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name: string,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PAREDES FECHADAS NOS 4 LADOS (4.8m x 4.0m x 2.80m, sem cozinha americana)
  // =========================================================================
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'dona_marta_walls';
  group.add(wallsGroup);

  // Sobreposição de segurança nas quinas (8cm) para vedação hermética contra frestas
  const CORNER_OVERLAP = 0.08;

  // Parede Frontal (+Z) fechada com sobreposição nas quinas sul (x = -2.40 e x = +2.40)
  addBox(
    wallsGroup,
    ROOM_WIDTH + (WALL_THICKNESS + CORNER_OVERLAP) * 2,
    ROOM_HEIGHT,
    WALL_THICKNESS + CORNER_OVERLAP,
    0,
    ROOM_HEIGHT * 0.5,
    HALF_D + (WALL_THICKNESS + CORNER_OVERLAP) * 0.5,
    wallMat,
    'wall_south_closed'
  );

  // Mochetas laterais (0.45m em cada ponta em z = -2.00) + viga superior acima de y = 2.35m + portal com acabamento e soleira
  const pierW = 0.45;
  const leftPierW = pierW + CORNER_OVERLAP;
  const rightPierW = pierW + CORNER_OVERLAP;
  const backZ = -HALF_D - WALL_THICKNESS * 0.5;

  addBox(
    wallsGroup,
    leftPierW,
    ROOM_HEIGHT,
    WALL_THICKNESS,
    -HALF_W + leftPierW * 0.5 - CORNER_OVERLAP * 0.5,
    ROOM_HEIGHT * 0.5,
    backZ,
    wallMat,
    'wall_north_left_pier'
  );
  addBox(
    wallsGroup,
    rightPierW,
    ROOM_HEIGHT,
    WALL_THICKNESS,
    HALF_W - rightPierW * 0.5 + CORNER_OVERLAP * 0.5,
    ROOM_HEIGHT * 0.5,
    backZ,
    wallMat,
    'wall_north_right_pier'
  );
  const openSpanW = ROOM_WIDTH - pierW * 2; // 3.90m
  const portalHeadY = 2.35;
  const beamH = ROOM_HEIGHT - portalHeadY; // 0.45m
  addBox(
    wallsGroup,
    openSpanW,
    beamH,
    WALL_THICKNESS,
    0,
    portalHeadY + beamH * 0.5,
    backZ,
    wallMat,
    'wall_north_upper_beam'
  );

  // 1A. Batente e guarnição de madeira imbuia contornando as mochetas e a verga do vão em z = -2.00
  const portalJambT = 0.032;
  const portalJambD = WALL_THICKNESS + 0.016;
  const portalTrimW = 0.068;
  const portalTrimT = 0.016;
  const portalInnerHalfW = openSpanW * 0.5; // 1.95m

  // Batentes internos do portal (esquerda, direita e verga superior)
  addBox(
    wallsGroup,
    portalJambT,
    portalHeadY,
    portalJambD,
    -portalInnerHalfW + portalJambT * 0.5,
    portalHeadY * 0.5,
    backZ,
    imbuiaMat,
    'portal_imbuia_jamb_left'
  );
  addBox(
    wallsGroup,
    portalJambT,
    portalHeadY,
    portalJambD,
    portalInnerHalfW - portalJambT * 0.5,
    portalHeadY * 0.5,
    backZ,
    imbuiaMat,
    'portal_imbuia_jamb_right'
  );
  addBox(
    wallsGroup,
    openSpanW,
    portalJambT,
    portalJambD,
    0,
    portalHeadY - portalJambT * 0.5,
    backZ,
    imbuiaMat,
    'portal_imbuia_jamb_top'
  );

  // Guarnições (alisares) em madeira imbuia nas faces da sala (+Z) e da copa/recuo (-Z)
  for (const [faceIdx, trimZ] of [
    -HALF_D + portalTrimT * 0.5,
    -HALF_D - WALL_THICKNESS - portalTrimT * 0.5,
  ].entries()) {
    const sideTag = faceIdx === 0 ? 'room' : 'recess';
    addBox(
      wallsGroup,
      portalTrimW,
      portalHeadY + portalTrimW * 0.5,
      portalTrimT,
      -portalInnerHalfW - portalTrimW * 0.35,
      (portalHeadY + portalTrimW * 0.5) * 0.5,
      trimZ,
      imbuiaMat,
      `portal_imbuia_trim_left_${sideTag}`
    );
    addBox(
      wallsGroup,
      portalTrimW,
      portalHeadY + portalTrimW * 0.5,
      portalTrimT,
      portalInnerHalfW + portalTrimW * 0.35,
      (portalHeadY + portalTrimW * 0.5) * 0.5,
      trimZ,
      imbuiaMat,
      `portal_imbuia_trim_right_${sideTag}`
    );
    addBox(
      wallsGroup,
      openSpanW + portalTrimW * 1.7,
      portalTrimW,
      portalTrimT,
      0,
      portalHeadY + portalTrimW * 0.25,
      trimZ,
      imbuiaMat,
      `portal_imbuia_trim_top_${sideTag}`
    );
  }

  // 1B. Soleira realista tipo granito/pedra clara (largura ~0.16m em z = -2.00) + faixa de fita crepe azul demarcando parada da resina
  const thresholdStoneD = 0.16;
  const thresholdStoneH = 0.005;
  const thresholdStoneZ = -HALF_D - 0.04; // abrange de z = -1.96 até z = -2.12
  const thresholdStoneMesh = addBox(
    wallsGroup,
    openSpanW,
    thresholdStoneH,
    thresholdStoneD,
    0,
    thresholdStoneH * 0.5,
    thresholdStoneZ,
    graniteThresholdMat,
    'portal_granite_threshold_stone',
    false,
    true
  );
  thresholdStoneMesh.raycast = () => {};

  // Fita crepe azul longitudinal estritamente rente ao piso/soleira (y <= 0.006m) demarcando o limite da resina
  const thresholdTape = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(openSpanW, 0.028)),
    blueTapeMat
  );
  thresholdTape.name = 'threshold_blue_tape_stripe';
  thresholdTape.rotation.x = -Math.PI / 2;
  thresholdTape.position.set(0, 0.006, -HALF_D + 0.018);
  thresholdTape.raycast = () => {};
  wallsGroup.add(thresholdTape);

  // Parede Esquerda (-X) com abertura real da janela e sobreposição nas quinas (0.08m)
  const winMinZ = WIN_CENTER_Z - WIN_WIDTH * 0.5; // -0.94
  const winMaxZ = WIN_CENTER_Z + WIN_WIDTH * 0.5; // +0.74
  const leftNorthD = winMinZ - -HALF_D;
  const leftSouthD = HALF_D - winMaxZ;
  const leftX = -HALF_W - WALL_THICKNESS * 0.5;

  addBox(
    wallsGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT,
    leftNorthD + CORNER_OVERLAP,
    leftX,
    ROOM_HEIGHT * 0.5,
    -HALF_D + leftNorthD * 0.5 - CORNER_OVERLAP * 0.5,
    wallMat,
    'wall_west_north_pier'
  );
  addBox(
    wallsGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT,
    leftSouthD + CORNER_OVERLAP,
    leftX,
    ROOM_HEIGHT * 0.5,
    winMaxZ + (leftSouthD + CORNER_OVERLAP) * 0.5,
    wallMat,
    'wall_west_south_pier'
  );
  addBox(
    wallsGroup,
    WALL_THICKNESS,
    WIN_SILL_Y,
    WIN_WIDTH,
    leftX,
    WIN_SILL_Y * 0.5,
    WIN_CENTER_Z,
    wallMat,
    'wall_west_window_apron'
  );
  addBox(
    wallsGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT - WIN_HEAD_Y,
    WIN_WIDTH,
    leftX,
    WIN_HEAD_Y + (ROOM_HEIGHT - WIN_HEAD_Y) * 0.5,
    WIN_CENTER_Z,
    wallMat,
    'wall_west_window_header'
  );

  // Parede Direita (+X) com abertura da porta de entrada e sobreposição nas quinas (0.08m)
  const doorMinZ = DOOR_CENTER_Z - DOOR_WIDTH * 0.5; // 0.41
  const doorMaxZ = DOOR_CENTER_Z + DOOR_WIDTH * 0.5; // 1.29
  const rightNorthD = doorMinZ - -HALF_D;
  const rightSouthD = HALF_D - doorMaxZ;
  const rightX = HALF_W + WALL_THICKNESS * 0.5;

  addBox(
    wallsGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT,
    rightNorthD + CORNER_OVERLAP,
    rightX,
    ROOM_HEIGHT * 0.5,
    -HALF_D + rightNorthD * 0.5 - CORNER_OVERLAP * 0.5,
    wallMat,
    'wall_east_north_pier'
  );
  addBox(
    wallsGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT,
    rightSouthD + CORNER_OVERLAP,
    rightX,
    ROOM_HEIGHT * 0.5,
    doorMaxZ + (rightSouthD + CORNER_OVERLAP) * 0.5,
    wallMat,
    'wall_east_south_pier'
  );
  addBox(
    wallsGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT - DOOR_HEIGHT,
    DOOR_WIDTH,
    rightX,
    DOOR_HEIGHT + (ROOM_HEIGHT - DOOR_HEIGHT) * 0.5,
    DOOR_CENTER_Z,
    wallMat,
    'wall_east_door_header'
  );

  // =========================================================================
  // 2. TETO DE GESSO + MOLDURA RESIDENCIAL DISCRETA + PLAFON SIMPLES
  // =========================================================================
  addBox(
    group,
    ROOM_WIDTH + WALL_THICKNESS * 2,
    0.12,
    ROOM_DEPTH + WALL_THICKNESS * 2,
    0,
    ROOM_HEIGHT + 0.06,
    0,
    ceilingMat,
    'dona_marta_ceiling',
    false,
    true
  );

  // Moldura fina no encontro teto-parede
  const crownH = 0.045;
  const crownD = 0.032;
  addBox(group, ROOM_WIDTH, crownH, crownD, 0, ROOM_HEIGHT - crownH * 0.5, -HALF_D + crownD * 0.5, ceilingTrimMat, 'ceiling_molding_n', false, true);
  addBox(group, ROOM_WIDTH, crownH, crownD, 0, ROOM_HEIGHT - crownH * 0.5, HALF_D - crownD * 0.5, ceilingTrimMat, 'ceiling_molding_s', false, true);
  addBox(group, crownD, crownH, ROOM_DEPTH, -HALF_W + crownD * 0.5, ROOM_HEIGHT - crownH * 0.5, 0, ceilingTrimMat, 'ceiling_molding_w', false, true);
  addBox(group, crownD, crownH, ROOM_DEPTH, HALF_W - crownD * 0.5, ROOM_HEIGHT - crownH * 0.5, 0, ceilingTrimMat, 'ceiling_molding_e', false, true);

  // Plafon simples residencial central
  const plafondGroup = new THREE.Group();
  plafondGroup.name = 'dona_marta_ceiling_plafond';
  plafondGroup.position.set(0, ROOM_HEIGHT, 0);
  const plafondRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4, metalness: 0.3 })
  );
  const plafondGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xffe8bf,
      emissiveIntensity: 0.45,
      roughness: 0.32,
      metalness: 0.0,
    })
  );
  const rimMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.19, 0.024, 24)),
    plafondRimMat
  );
  rimMesh.position.y = -0.012;
  const diffMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.155, 0.165, 0.048, 24)),
    plafondGlassMat
  );
  diffMesh.position.y = -0.036;
  plafondGroup.add(rimMesh, diffMesh);
  group.add(plafondGroup);

  // =========================================================================
  // 3. RODAPÉ RESIDENCIAL FINO + MARCA DE QUADRO ANTIGO + TOMADAS SIMPLES
  // =========================================================================
  const bbH = 0.08;
  const bbT = 0.016;
  const bbDoorClearance = 0.06;
  const bbGroup = new THREE.Group();
  bbGroup.name = 'dona_marta_baseboards';
  group.add(bbGroup);

  // Parede Sul (contínua)
  addBox(bbGroup, ROOM_WIDTH, bbH, bbT, 0, bbH * 0.5, HALF_D - bbT * 0.5, baseboardMat, 'bb_south', false, true);
  // Parede Oeste (contínua sob a janela)
  addBox(bbGroup, bbT, bbH, ROOM_DEPTH, -HALF_W + bbT * 0.5, bbH * 0.5, 0, baseboardMat, 'bb_west', false, true);
  // Parede Norte (nas duas mochetas laterais de 0.45m, com folga de 0.06m para a guarnição do portal)
  const bbPierW = 0.45;
  const bbPierClearW = Math.max(0.01, bbPierW - bbDoorClearance);
  addBox(bbGroup, bbPierClearW, bbH, bbT, -HALF_W + bbPierClearW * 0.5, bbH * 0.5, -HALF_D + bbT * 0.5, baseboardMat, 'bb_north_left', false, true);
  addBox(bbGroup, bbPierClearW, bbH, bbT, HALF_W - bbPierClearW * 0.5, bbH * 0.5, -HALF_D + bbT * 0.5, baseboardMat, 'bb_north_right', false, true);
  // Parede Leste (interrompida no vão da porta de entrada + folga de 0.06m de cada lado para a guarnição)
  const bbEastDoorMinZ = doorMinZ - bbDoorClearance;
  const bbEastDoorMaxZ = doorMaxZ + bbDoorClearance;
  const bbEastNorthD = Math.max(0.01, bbEastDoorMinZ - -HALF_D);
  const bbEastSouthD = Math.max(0.01, HALF_D - bbEastDoorMaxZ);
  addBox(bbGroup, bbT, bbH, bbEastNorthD, HALF_W - bbT * 0.5, bbH * 0.5, -HALF_D + bbEastNorthD * 0.5, baseboardMat, 'bb_east_north', false, true);
  addBox(bbGroup, bbT, bbH, bbEastSouthD, HALF_W - bbT * 0.5, bbH * 0.5, bbEastDoorMaxZ + bbEastSouthD * 0.5, baseboardMat, 'bb_east_south', false, true);

  // Marca retangular antiga ocultada para não flutuar no vão aberto em z = -2.00
  const fadedMarkMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 0.72)),
    fadedMarkMat
  );
  fadedMarkMesh.name = 'wall_old_frame_mark';
  fadedMarkMesh.position.set(0.35, 1.62, -HALF_D + 0.004);
  fadedMarkMesh.visible = false;
  group.add(fadedMarkMesh);

  // Espelhos de tomadas simples + interruptor próximo à porta
  const plateGeo = trackGeo(new THREE.BoxGeometry(0.082, 0.122, 0.01));
  const slotGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.018, 0.006));
  const switchBtnGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.036, 0.008));

  const addOutlet = (x: number, y: number, z: number, rotY: number, isSwitch = false) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = rotY;
    const plate = new THREE.Mesh(plateGeo, outletPlateMat);
    plate.castShadow = false;
    plate.receiveShadow = true;
    holder.add(plate);
    if (isSwitch) {
      const btn = new THREE.Mesh(switchBtnGeo, outletPlateMat);
      btn.position.z = 0.005;
      holder.add(btn);
    } else {
      const slotTop = new THREE.Mesh(slotGeo, outletSlotMat);
      slotTop.position.set(0, 0.022, 0.004);
      const slotBot = new THREE.Mesh(slotGeo, outletSlotMat);
      slotBot.position.set(0, -0.022, 0.004);
      holder.add(slotTop, slotBot);
    }
    group.add(holder);
  };

  addOutlet(-0.85, 0.36, HALF_D - 0.006, Math.PI, false); // Tomada parede frente
  addOutlet(1.15, 0.36, HALF_D - 0.006, Math.PI, false); // Tomada parede frente direita
  addOutlet(HALF_W - 0.006, 1.15, doorMinZ - 0.16, -Math.PI * 0.5, true); // Interruptor ao lado da porta

  // =========================================================================
  // 4. PORTA DE ENTRADA EM MADEIRA IMBUIA COM FRISOS E MAÇANETA (PAREDE LESTE)
  // =========================================================================
  const doorGroup = new THREE.Group();
  doorGroup.name = 'dona_marta_imbuia_door';
  doorGroup.position.set(HALF_W, 0, DOOR_CENTER_Z);
  group.add(doorGroup);

  const frameT = 0.04;
  const trimW = 0.07;
  const trimT = 0.018;
  // Batentes internos e guarnição em imbuia
  addBox(doorGroup, WALL_THICKNESS + 0.01, DOOR_HEIGHT, frameT, WALL_THICKNESS * 0.5, DOOR_HEIGHT * 0.5, -DOOR_WIDTH * 0.5 + frameT * 0.5, imbuiaMat, 'door_jamb_n');
  addBox(doorGroup, WALL_THICKNESS + 0.01, DOOR_HEIGHT, frameT, WALL_THICKNESS * 0.5, DOOR_HEIGHT * 0.5, DOOR_WIDTH * 0.5 - frameT * 0.5, imbuiaMat, 'door_jamb_s');
  addBox(doorGroup, WALL_THICKNESS + 0.01, frameT, DOOR_WIDTH, WALL_THICKNESS * 0.5, DOOR_HEIGHT - frameT * 0.5, 0, imbuiaMat, 'door_jamb_top');
  addBox(doorGroup, trimT, DOOR_HEIGHT + trimW, trimW, -trimT * 0.5, (DOOR_HEIGHT + trimW) * 0.5, -DOOR_WIDTH * 0.5 - trimW * 0.35, imbuiaMat, 'door_trim_n');
  addBox(doorGroup, trimT, DOOR_HEIGHT + trimW, trimW, -trimT * 0.5, (DOOR_HEIGHT + trimW) * 0.5, DOOR_WIDTH * 0.5 + trimW * 0.35, imbuiaMat, 'door_trim_s');
  addBox(doorGroup, trimT, trimW, DOOR_WIDTH + trimW * 1.4, -trimT * 0.5, DOOR_HEIGHT + trimW * 0.35, 0, imbuiaMat, 'door_trim_top');

  // Folha da porta fechada em madeira imbuia
  const leafW = DOOR_WIDTH - frameT * 2;
  const leafH = DOOR_HEIGHT - frameT - 0.01;
  addBox(doorGroup, 0.042, leafH, leafW, 0.042, leafH * 0.5 + 0.008, 0, imbuiaMat, 'door_leaf_imbuia');

  // Frisos horizontais decorativos típicos de porta residencial de madeira
  for (const grooveY of [0.48, 0.92, 1.36, 1.78]) {
    addBox(doorGroup, 0.005, 0.012, leafW - 0.09, 0.02, grooveY, 0, imbuiaGrooveMat, `door_groove_${grooveY}`);
  }

  // Maçaneta metálica tipo alavanca + espelho fechadura
  const lockPlateGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.16, 0.036));
  const lockPlate = new THREE.Mesh(lockPlateGeo, brassMat);
  lockPlate.position.set(0.017, 1.02, -leafW * 0.38);
  doorGroup.add(lockPlate);

  const handleNeckGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.046, 12));
  const handleNeck = new THREE.Mesh(handleNeckGeo, brassMat);
  handleNeck.rotation.z = Math.PI * 0.5;
  handleNeck.position.set(-0.006, 1.05, -leafW * 0.38);
  doorGroup.add(handleNeck);

  const handleLeverGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.018, 0.115));
  const handleLever = new THREE.Mesh(handleLeverGeo, brassMat);
  handleLever.position.set(-0.026, 1.05, -leafW * 0.38 + 0.048);
  doorGroup.add(handleLever);

  // Dobradiças metálicas discretas no lado oposto
  const hingeGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.075, 10));
  for (const hy of [0.32, 1.06, 1.82]) {
    const hinge = new THREE.Mesh(hingeGeo, brassMat);
    hinge.position.set(0.018, hy, leafW * 0.49);
    doorGroup.add(hinge);
  }

  // =========================================================================
  // 5. ÁREA DE RECUO SECO ESTENDIDA / COPA RESIDENCIAL (z = -2.00 ate z = -4.40, largura total 4.80m)
  // =========================================================================
  const dryRecessGroup = new THREE.Group();
  dryRecessGroup.name = 'dona_marta_dry_recess_area';
  dryRecessGroup.position.set(0, 0, -HALF_D);
  group.add(dryRecessGroup);

  const recessDepth = 3.00; // de -2.00 ate -5.00
  const recessCenterZ = -recessDepth * 0.5; // -1.50 local
  const recessBackZ = -recessDepth - WALL_THICKNESS * 0.5; // -3.00 - 0.07 = -3.07 local (-5.07m world)

  // Piso residencial secundário (cerâmica fria cinza-claro rejuntada, diferente da sala)
  addBox(
    dryRecessGroup,
    ROOM_WIDTH,
    0.04,
    recessDepth,
    0,
    -0.018,
    recessCenterZ,
    corridorFloorMat,
    'recess_dry_floor',
    false,
    true
  );

  // Teto do recuo com iluminação clara e plafon secundário de copa
  addBox(
    dryRecessGroup,
    ROOM_WIDTH + WALL_THICKNESS * 2,
    0.08,
    recessDepth + WALL_THICKNESS * 2,
    0,
    ROOM_HEIGHT,
    recessCenterZ,
    ceilingMat,
    'recess_ceiling',
    false,
    true
  );

  // Parede sólida de fundo do recuo em z = -4.40 (-2.40 local)
  addBox(
    dryRecessGroup,
    ROOM_WIDTH + WALL_THICKNESS * 2,
    ROOM_HEIGHT,
    WALL_THICKNESS,
    0,
    ROOM_HEIGHT * 0.5,
    recessBackZ,
    wallMat,
    'recess_back_wall'
  );

  // Paredes laterais estendidas do recuo (até z = -4.40)
  addBox(
    dryRecessGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT,
    recessDepth,
    -HALF_W - WALL_THICKNESS * 0.5,
    ROOM_HEIGHT * 0.5,
    recessCenterZ,
    wallMat,
    'recess_left_wall'
  );
  addBox(
    dryRecessGroup,
    WALL_THICKNESS,
    ROOM_HEIGHT,
    recessDepth,
    HALF_W + WALL_THICKNESS * 0.5,
    ROOM_HEIGHT * 0.5,
    recessCenterZ,
    wallMat,
    'recess_right_wall'
  );

  // 5A. Rodapés residenciais nas paredes da Copa / Recuo Seco
  const recessBbGroup = new THREE.Group();
  recessBbGroup.name = 'dona_marta_recess_baseboards';
  dryRecessGroup.add(recessBbGroup);

  const recessDoorCenterX = -1.42;
  const recessDoorW = 0.86;
  const recessDoorH = 2.12;
  const recessDoorMinX = recessDoorCenterX - recessDoorW * 0.5; // -1.85
  const recessDoorMaxX = recessDoorCenterX + recessDoorW * 0.5; // -0.99

  const recessRightDoorCenterZ = -1.20; // z = -3.20m world
  const recessRightDoorW = 0.86;
  const recessRightDoorH = 2.12;
  const recessRightDoorMinZ = recessRightDoorCenterZ - recessRightDoorW * 0.5; // -1.63 local (-3.63 world)
  const recessRightDoorMaxZ = recessRightDoorCenterZ + recessRightDoorW * 0.5; // -0.77 local (-2.77 world)

  // Rodapé parede esquerda (-X) contínua e direita (+X) interrompida pela segunda porta interna
  addBox(
    recessBbGroup,
    bbT,
    bbH,
    recessDepth,
    -HALF_W + bbT * 0.5,
    bbH * 0.5,
    recessCenterZ,
    baseboardMat,
    'recess_bb_west',
    false,
    true
  );
  const recessRightDoorBbMinZ = recessRightDoorMinZ - bbDoorClearance;
  const recessRightDoorBbMaxZ = recessRightDoorMaxZ + bbDoorClearance;
  const eastBbFrontD = Math.max(0.01, 0 - recessRightDoorBbMaxZ); // de z local 0 até -0.71 (folga de 0.06m para guarnição)
  const eastBbBackD = Math.max(0.01, recessRightDoorBbMinZ - -recessDepth); // de z local -1.69 até -3.00 (folga de 0.06m para guarnição)
  addBox(
    recessBbGroup,
    bbT,
    bbH,
    eastBbFrontD,
    HALF_W - bbT * 0.5,
    bbH * 0.5,
    -eastBbFrontD * 0.5,
    baseboardMat,
    'recess_bb_east_front',
    false,
    true
  );
  addBox(
    recessBbGroup,
    bbT,
    bbH,
    eastBbBackD,
    HALF_W - bbT * 0.5,
    bbH * 0.5,
    -recessDepth + eastBbBackD * 0.5,
    baseboardMat,
    'recess_bb_east_back',
    false,
    true
  );

  // Rodapé na face interna das mochetas do portal voltadas para o recuo (com folga de 0.06m para a guarnição do portal)
  addBox(
    recessBbGroup,
    bbPierClearW,
    bbH,
    bbT,
    -HALF_W + bbPierClearW * 0.5,
    bbH * 0.5,
    -WALL_THICKNESS - bbT * 0.5,
    baseboardMat,
    'recess_bb_portal_left',
    false,
    true
  );
  addBox(
    recessBbGroup,
    bbPierClearW,
    bbH,
    bbT,
    HALF_W - bbPierClearW * 0.5,
    bbH * 0.5,
    -WALL_THICKNESS - bbT * 0.5,
    baseboardMat,
    'recess_bb_portal_right',
    false,
    true
  );

  // Rodapé na parede de fundo do recuo (z = -3.00 local), interrompido pela porta interna fechada + folga de 0.06m
  const recessDoorBbMinX = recessDoorMinX - bbDoorClearance;
  const recessDoorBbMaxX = recessDoorMaxX + bbDoorClearance;
  const backBbLeftW = Math.max(0.01, recessDoorBbMinX - -HALF_W);
  const backBbRightW = Math.max(0.01, HALF_W - recessDoorBbMaxX);
  addBox(
    recessBbGroup,
    backBbLeftW,
    bbH,
    bbT,
    -HALF_W + backBbLeftW * 0.5,
    bbH * 0.5,
    -recessDepth + bbT * 0.5,
    baseboardMat,
    'recess_bb_north_left',
    false,
    true
  );
  addBox(
    recessBbGroup,
    backBbRightW,
    bbH,
    bbT,
    recessDoorBbMaxX + backBbRightW * 0.5,
    bbH * 0.5,
    -recessDepth + bbT * 0.5,
    baseboardMat,
    'recess_bb_north_right',
    false,
    true
  );

  // 5B. Porta interna residencial fechada na parede de fundo do hall (acesso à cozinha, x = -1.42, z = -4.40 world)
  const internalDoorGroup = new THREE.Group();
  internalDoorGroup.name = 'dona_marta_recess_internal_door';
  internalDoorGroup.position.set(recessDoorCenterX, 0, -recessDepth);
  dryRecessGroup.add(internalDoorGroup);

  const intLeafW = recessDoorW - frameT * 2;
  const intLeafH = recessDoorH - frameT - 0.01;

  addBox(
    internalDoorGroup,
    frameT,
    recessDoorH,
    0.05,
    -recessDoorW * 0.5 + frameT * 0.5,
    recessDoorH * 0.5,
    0.01,
    imbuiaMat,
    'recess_door_jamb_w'
  );
  addBox(
    internalDoorGroup,
    frameT,
    recessDoorH,
    0.05,
    recessDoorW * 0.5 - frameT * 0.5,
    recessDoorH * 0.5,
    0.01,
    imbuiaMat,
    'recess_door_jamb_e'
  );
  addBox(
    internalDoorGroup,
    recessDoorW,
    frameT,
    0.05,
    0,
    recessDoorH - frameT * 0.5,
    0.01,
    imbuiaMat,
    'recess_door_jamb_top'
  );
  addBox(
    internalDoorGroup,
    trimW,
    recessDoorH + trimW,
    trimT,
    -recessDoorW * 0.5 - trimW * 0.35,
    (recessDoorH + trimW) * 0.5,
    trimT * 0.5 + 0.012,
    imbuiaMat,
    'recess_door_trim_w'
  );
  addBox(
    internalDoorGroup,
    trimW,
    recessDoorH + trimW,
    trimT,
    recessDoorW * 0.5 + trimW * 0.35,
    (recessDoorH + trimW) * 0.5,
    trimT * 0.5 + 0.012,
    imbuiaMat,
    'recess_door_trim_e'
  );
  addBox(
    internalDoorGroup,
    recessDoorW + trimW * 1.4,
    trimW,
    trimT,
    0,
    recessDoorH + trimW * 0.35,
    trimT * 0.5 + 0.012,
    imbuiaMat,
    'recess_door_trim_top'
  );

  // Folha da porta interna fechada com frisos e maçaneta
  addBox(
    internalDoorGroup,
    intLeafW,
    intLeafH,
    0.038,
    0,
    intLeafH * 0.5 + 0.008,
    0.014,
    imbuiaMat,
    'recess_door_leaf'
  );
  for (const grooveY of [0.48, 0.92, 1.36, 1.78]) {
    addBox(
      internalDoorGroup,
      intLeafW - 0.09,
      0.012,
      0.005,
      0,
      grooveY,
      0.034,
      imbuiaGrooveMat,
      `recess_door_groove_${grooveY}`
    );
  }
  addBox(
    internalDoorGroup,
    0.036,
    0.15,
    0.008,
    intLeafW * 0.38,
    1.02,
    0.036,
    brassMat,
    'recess_door_lock_plate'
  );
  addBox(
    internalDoorGroup,
    0.11,
    0.018,
    0.022,
    intLeafW * 0.38 - 0.042,
    1.04,
    0.052,
    brassMat,
    'recess_door_handle_lever'
  );

  // 5C. Segunda porta interna de madeira fechada na parede direita do hall (x = +2.40, centralizada em z = -3.20 world)
  const rightHallDoorGroup = new THREE.Group();
  rightHallDoorGroup.name = 'dona_marta_recess_right_door';
  rightHallDoorGroup.position.set(HALF_W, 0, recessRightDoorCenterZ);
  rightHallDoorGroup.rotation.y = -Math.PI * 0.5;
  dryRecessGroup.add(rightHallDoorGroup);

  const rightIntLeafW = recessRightDoorW - frameT * 2;
  const rightIntLeafH = recessRightDoorH - frameT - 0.01;

  addBox(
    rightHallDoorGroup,
    frameT,
    recessRightDoorH,
    0.05,
    -recessRightDoorW * 0.5 + frameT * 0.5,
    recessRightDoorH * 0.5,
    0.01,
    imbuiaMat,
    'recess_right_door_jamb_n'
  );
  addBox(
    rightHallDoorGroup,
    frameT,
    recessRightDoorH,
    0.05,
    recessRightDoorW * 0.5 - frameT * 0.5,
    recessRightDoorH * 0.5,
    0.01,
    imbuiaMat,
    'recess_right_door_jamb_s'
  );
  addBox(
    rightHallDoorGroup,
    recessRightDoorW,
    frameT,
    0.05,
    0,
    recessRightDoorH - frameT * 0.5,
    0.01,
    imbuiaMat,
    'recess_right_door_jamb_top'
  );
  addBox(
    rightHallDoorGroup,
    trimW,
    recessRightDoorH + trimW,
    trimT,
    -recessRightDoorW * 0.5 - trimW * 0.35,
    (recessRightDoorH + trimW) * 0.5,
    trimT * 0.5 + 0.012,
    imbuiaMat,
    'recess_right_door_trim_n'
  );
  addBox(
    rightHallDoorGroup,
    trimW,
    recessRightDoorH + trimW,
    trimT,
    recessRightDoorW * 0.5 + trimW * 0.35,
    (recessRightDoorH + trimW) * 0.5,
    trimT * 0.5 + 0.012,
    imbuiaMat,
    'recess_right_door_trim_s'
  );
  addBox(
    rightHallDoorGroup,
    recessRightDoorW + trimW * 1.4,
    trimW,
    trimT,
    0,
    recessRightDoorH + trimW * 0.35,
    trimT * 0.5 + 0.012,
    imbuiaMat,
    'recess_right_door_trim_top'
  );
  addBox(
    rightHallDoorGroup,
    rightIntLeafW,
    rightIntLeafH,
    0.038,
    0,
    rightIntLeafH * 0.5 + 0.008,
    0.014,
    imbuiaMat,
    'recess_right_door_leaf'
  );
  for (const grooveY of [0.48, 0.92, 1.36, 1.78]) {
    addBox(
      rightHallDoorGroup,
      rightIntLeafW - 0.09,
      0.012,
      0.005,
      0,
      grooveY,
      0.034,
      imbuiaGrooveMat,
      `recess_right_door_groove_${grooveY}`
    );
  }
  addBox(
    rightHallDoorGroup,
    0.036,
    0.15,
    0.008,
    rightIntLeafW * 0.38,
    1.02,
    0.036,
    brassMat,
    'recess_right_door_lock_plate'
  );
  addBox(
    rightHallDoorGroup,
    0.11,
    0.018,
    0.022,
    rightIntLeafW * 0.38 - 0.042,
    1.04,
    0.052,
    brassMat,
    'recess_right_door_handle_lever'
  );

  // 5D. Canto direito próximo ao fundo do Hall: 2 caixas de papelão pardo sólidas empilhadas + 1 quadro simples apoiado no chão virado para a parede
  const hallSolidPropsGroup = new THREE.Group();
  hallSolidPropsGroup.name = 'dona_marta_hall_solid_corner_props';
  dryRecessGroup.add(hallSolidPropsGroup);

  const kraftCardboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b58d5e',
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const brownSealingTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6e4726',
      roughness: 0.72,
      metalness: 0.03,
    })
  );
  const pictureBackingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8c6947',
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const pictureCanvasBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ebe3d5',
      roughness: 0.84,
      metalness: 0.01,
    })
  );

  // Caixa de papelão inferior (encostada próximo ao canto fundo-direito sem bloquear a porta lateral nem a bancada)
  const botBoxW = 0.46;
  const botBoxH = 0.34;
  const botBoxD = 0.38;
  const botBoxX = 2.06;
  const botBoxZ = -2.14; // z = -4.14m world
  addBox(
    hallSolidPropsGroup,
    botBoxW,
    botBoxH,
    botBoxD,
    botBoxX,
    botBoxH * 0.5,
    botBoxZ,
    kraftCardboardMat,
    'hall_kraft_box_bottom'
  );
  // Fita marrom de lacre no topo e abas laterais da caixa inferior
  addBox(
    hallSolidPropsGroup,
    botBoxW + 0.004,
    0.004,
    0.052,
    botBoxX,
    botBoxH + 0.002,
    botBoxZ,
    brownSealingTapeMat,
    'hall_kraft_box_bottom_tape_top'
  );
  addBox(
    hallSolidPropsGroup,
    0.004,
    0.065,
    0.052,
    botBoxX - botBoxW * 0.5 - 0.002,
    botBoxH - 0.032,
    botBoxZ,
    brownSealingTapeMat,
    'hall_kraft_box_bottom_tape_flap_l'
  );
  addBox(
    hallSolidPropsGroup,
    0.004,
    0.065,
    0.052,
    botBoxX + botBoxW * 0.5 + 0.002,
    botBoxH - 0.032,
    botBoxZ,
    brownSealingTapeMat,
    'hall_kraft_box_bottom_tape_flap_r'
  );

  // Caixa de papelão superior empilhada com leve rotação natural
  const topBoxGroup = new THREE.Group();
  topBoxGroup.name = 'hall_kraft_box_top_group';
  topBoxGroup.position.set(botBoxX - 0.01, botBoxH, botBoxZ + 0.01);
  topBoxGroup.rotation.y = 0.14;
  hallSolidPropsGroup.add(topBoxGroup);

  const topBoxW = 0.36;
  const topBoxH = 0.26;
  const topBoxD = 0.30;
  addBox(
    topBoxGroup,
    topBoxW,
    topBoxH,
    topBoxD,
    0,
    topBoxH * 0.5,
    0,
    kraftCardboardMat,
    'hall_kraft_box_top'
  );
  addBox(
    topBoxGroup,
    topBoxW + 0.004,
    0.004,
    0.048,
    0,
    topBoxH + 0.002,
    0,
    brownSealingTapeMat,
    'hall_kraft_box_top_tape_top'
  );
  addBox(
    topBoxGroup,
    0.004,
    0.055,
    0.048,
    -topBoxW * 0.5 - 0.002,
    topBoxH - 0.027,
    0,
    brownSealingTapeMat,
    'hall_kraft_box_top_tape_flap_l'
  );
  addBox(
    topBoxGroup,
    0.004,
    0.055,
    0.048,
    topBoxW * 0.5 + 0.002,
    topBoxH - 0.027,
    0,
    brownSealingTapeMat,
    'hall_kraft_box_top_tape_flap_r'
  );

  // Quadro simples apoiado no chão virado para a parede de fundo (ao lado das caixas, encostado em z = -4.40 world)
  const leaningFrameGroup = new THREE.Group();
  leaningFrameGroup.name = 'hall_leaning_picture_frame';
  leaningFrameGroup.position.set(1.52, 0, -2.31); // z = -4.31m world
  leaningFrameGroup.rotation.x = -0.13; // inclinado apoiado contra a parede de fundo (-Z)
  leaningFrameGroup.visible = false;
  hallSolidPropsGroup.add(leaningFrameGroup);

  const picW = 0.52;
  const picH = 0.64;
  const picBorder = 0.034;
  const picDepth = 0.024;

  // Moldura de madeira externa do quadro
  addBox(
    leaningFrameGroup,
    picW,
    picBorder,
    picDepth,
    0,
    picBorder * 0.5,
    0,
    imbuiaMat,
    'leaning_frame_border_bottom'
  );
  addBox(
    leaningFrameGroup,
    picW,
    picBorder,
    picDepth,
    0,
    picH - picBorder * 0.5,
    0,
    imbuiaMat,
    'leaning_frame_border_top'
  );
  addBox(
    leaningFrameGroup,
    picBorder,
    picH - picBorder * 2,
    picDepth,
    -picW * 0.5 + picBorder * 0.5,
    picH * 0.5,
    0,
    imbuiaMat,
    'leaning_frame_border_left'
  );
  addBox(
    leaningFrameGroup,
    picBorder,
    picH - picBorder * 2,
    picDepth,
    picW * 0.5 - picBorder * 0.5,
    picH * 0.5,
    0,
    imbuiaMat,
    'leaning_frame_border_right'
  );
  // Fundo de eucatex/MDF voltado para o hall (+Z) e face frontal do quadro virada para a parede (-Z)
  addBox(
    leaningFrameGroup,
    picW - picBorder * 1.6,
    picH - picBorder * 1.6,
    0.008,
    0,
    picH * 0.5,
    0.004,
    pictureBackingMat,
    'leaning_frame_backboard'
  );
  addBox(
    leaningFrameGroup,
    picW - picBorder * 1.8,
    picH - picBorder * 1.8,
    0.006,
    0,
    picH * 0.5,
    -0.005,
    pictureCanvasBackMat,
    'leaning_frame_canvas_front_facing_wall'
  );

  // 5E. Interruptor de luz residencial branco discreto na parede ao lado do batente do portal (y = 1.15m)
  addOutlet(-2.16, 1.15, -HALF_D + 0.006, 0, true);
  addOutlet(-2.16, 1.15, -HALF_D - WALL_THICKNESS - 0.006, Math.PI, true);

  // Desabilitar raycast nos elementos decorativos do recuo para não interferir na bancada nem no piso
  recessBbGroup.traverse((obj) => {
    obj.raycast = () => {};
  });
  internalDoorGroup.traverse((obj) => {
    obj.raycast = () => {};
  });
  rightHallDoorGroup.traverse((obj) => {
    obj.raycast = () => {};
  });
  hallSolidPropsGroup.traverse((obj) => {
    obj.raycast = () => {};
  });

  // Iluminação clara no teto do recuo
  if (typeof THREE !== 'undefined') {
    const recessLight = new THREE.PointLight(0xfff8eb, 1.5, 6.0);
    recessLight.name = 'dona_marta_recess_bright_light';
    recessLight.position.set(0, ROOM_HEIGHT - 0.3, recessCenterZ);
    dryRecessGroup.add(recessLight);
  }

  // =========================================================================
  // 6. JANELA DE CORRER EM ALUMÍNIO + CORTINAS DE LINHO + VISTA EXTERNA PANORÂMICA
  // =========================================================================
  const windowGroup = new THREE.Group();
  windowGroup.name = 'dona_marta_sliding_window';
  windowGroup.position.set(-HALF_W, WIN_SILL_Y, WIN_CENTER_Z);
  group.add(windowGroup);

  // Peitoril em pedra natural interna e externa
  addBox(windowGroup, WALL_THICKNESS + 0.08, 0.036, WIN_WIDTH + 0.1, -WALL_THICKNESS * 0.5, -0.012, 0, sillStoneMat, 'window_stone_sill');

  // Marco perimetral e trilhos duplos em alumínio residencial
  const frameDepth = 0.075;
  const barT = 0.036;
  const frameCenterX = -WALL_THICKNESS * 0.5;
  addBox(windowGroup, frameDepth, barT, WIN_WIDTH, frameCenterX, barT * 0.5, 0, aluminumMat, 'window_outer_bottom');
  addBox(windowGroup, frameDepth, barT, WIN_WIDTH, frameCenterX, WIN_HEIGHT - barT * 0.5, 0, aluminumMat, 'window_outer_top');
  addBox(windowGroup, frameDepth, WIN_HEIGHT, barT, frameCenterX, WIN_HEIGHT * 0.5, -WIN_WIDTH * 0.5 + barT * 0.5, aluminumMat, 'window_outer_north');
  addBox(windowGroup, frameDepth, WIN_HEIGHT, barT, frameCenterX, WIN_HEIGHT * 0.5, WIN_WIDTH * 0.5 - barT * 0.5, aluminumMat, 'window_outer_south');

  // Trilhos deslizantes inferior/superior visíveis no batente
  addBox(windowGroup, 0.012, 0.014, WIN_WIDTH - barT * 2, frameCenterX - 0.016, barT + 0.004, 0, aluminumTrackMat, 'window_track_outer');
  addBox(windowGroup, 0.012, 0.014, WIN_WIDTH - barT * 2, frameCenterX + 0.016, barT + 0.004, 0, aluminumTrackMat, 'window_track_inner');

  const innerSpanW = WIN_WIDTH - barT * 2;
  const sashW = innerSpanW * 0.5 + 0.032; // transpasse central realista
  const sashH = WIN_HEIGHT - barT * 2 - 0.008;
  const sashBar = 0.032;
  const glassW = sashW - sashBar * 2;
  const glassH = sashH - sashBar * 2;

  const buildSash = (name: string, withLatch: boolean): THREE.Group => {
    const sash = new THREE.Group();
    sash.name = name;
    addBox(sash, 0.022, sashBar, sashW, 0, -sashH * 0.5 + sashBar * 0.5, 0, aluminumMat, `${name}_bot`);
    addBox(sash, 0.022, sashBar, sashW, 0, sashH * 0.5 - sashBar * 0.5, 0, aluminumMat, `${name}_top`);
    addBox(sash, 0.022, sashH, sashBar, 0, 0, -sashW * 0.5 + sashBar * 0.5, aluminumMat, `${name}_l`);
    addBox(sash, 0.022, sashH, sashBar, 0, 0, sashW * 0.5 - sashBar * 0.5, aluminumMat, `${name}_r`);

    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(glassW, glassH)),
      glassMat
    );
    glassMesh.name = `${name}_glass`;
    glassMesh.rotation.y = Math.PI * 0.5;
    glassMesh.renderOrder = 3;
    sash.add(glassMesh);

    if (withLatch) {
      addBox(sash, 0.014, 0.085, 0.018, 0.016, 0, sashW * 0.5 - sashBar * 0.5, aluminumTrackMat, `${name}_latch`, false, false);
    }
    return sash;
  };

  // Folha esquerda (trilho externo) fixa
  const leftSashZ = -innerSpanW * 0.25 + 0.008;
  const leftSash = buildSash('window_sash_left', false);
  leftSash.position.set(frameCenterX - 0.016, WIN_HEIGHT * 0.5, leftSashZ);
  windowGroup.add(leftSash);

  // Folha direita (trilho interno) móvel — deslocada sobre o trilho esquerdo quando aberta
  const closedRightSashZ = innerSpanW * 0.25 - 0.008;
  const openRightSashZ = leftSashZ + 0.06; // deslocada sobre o trilho esquerdo deixando vão real aberto à direita
  const rightSashGroup = buildSash('window_sash_right_sliding', true);
  rightSashGroup.position.set(frameCenterX + 0.016, WIN_HEIGHT * 0.5, openRightSashZ);
  windowGroup.add(rightSashGroup);

  // Varão e cortinas de linho recolhidas nas laterais do varão (sem tampar a janela)
  const rodGroup = new THREE.Group();
  rodGroup.name = 'dona_marta_linen_curtains';
  rodGroup.position.set(0.075, WIN_HEIGHT + 0.13, 0);
  windowGroup.add(rodGroup);

  const rodLen = WIN_WIDTH + 0.52;
  const rodMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, rodLen, 14)),
    curtainRodMat
  );
  rodMesh.rotation.x = Math.PI * 0.5;
  rodMesh.castShadow = true;
  rodGroup.add(rodMesh);

  const finialGeo = trackGeo(new THREE.SphereGeometry(0.023, 12, 10));
  for (const s of [-1, 1]) {
    const finial = new THREE.Mesh(finialGeo, curtainRodMat);
    finial.position.z = s * (rodLen * 0.5 + 0.012);
    rodGroup.add(finial);
    addBox(rodGroup, 0.08, 0.018, 0.018, -0.04, 0, s * (WIN_WIDTH * 0.5 + 0.12), curtainRodMat, `rod_bracket_${s}`);
  }

  // Painéis laterais pregueados em linho
  const curtainH = WIN_HEIGHT + WIN_SILL_Y - 0.14;
  const curtainGeo = trackGeo(new THREE.PlaneGeometry(0.42, curtainH, 18, 8));
  const cPos = curtainGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const cx = cPos.getX(i);
    const cy = cPos.getY(i);
    const tDown = 0.5 - cy / curtainH; // 0 no topo (argolas), 1 na barra
    const gatherScale = 0.84 + tDown * 0.24; // franzida no varao, solta embaixo
    cPos.setX(i, cx * gatherScale);
    const pleat = (Math.sin(cx * 28) * 0.036 + Math.sin(cx * 14) * 0.012) * (0.75 + tDown * 0.35);
    cPos.setZ(i, pleat);
  }
  curtainGeo.computeVertexNormals();

  const curtainPivots: THREE.Group[] = [];
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.022, 0.004, 8, 14));
  for (const side of [-1, 1]) {
    const panelZ = side * (WIN_WIDTH * 0.5 + 0.13);
    const curtainPivot = new THREE.Group();
    curtainPivot.name = side < 0 ? 'linen_curtain_left_pivot' : 'linen_curtain_right_pivot';
    curtainPivot.position.set(0.015, -0.015, panelZ);
    rodGroup.add(curtainPivot);
    curtainPivots.push(curtainPivot);

    const curtainMesh = new THREE.Mesh(curtainGeo, linenCurtainMat);
    curtainMesh.name = side < 0 ? 'linen_curtain_left' : 'linen_curtain_right';
    curtainMesh.rotation.y = Math.PI * 0.5;
    curtainMesh.position.set(0, -curtainH * 0.5, 0);
    curtainMesh.castShadow = true;
    curtainMesh.receiveShadow = true;
    curtainPivot.add(curtainMesh);

    for (let r = 0; r < 4; r++) {
      const ring = new THREE.Mesh(ringGeo, curtainRodMat);
      ring.position.set(0, 0, panelZ - 0.12 + r * 0.08);
      rodGroup.add(ring);
    }
  }

  // =========================================================================
  // VISTA EXTERNA + PORTÃO RESIDENCIAL FRONTAL DA DONA MARTA
  // =========================================================================

  // 1. Plano panorâmico externo da rua em x ≈ -6.80 (/images/vista_dona_marta.jpg)
  // Dimensões ampliadas (largura 9.20m ao longo de Z, altura 5.40m) cobrindo o horizonte sem vazar bordas
  const vistaW = 9.20;
  const vistaH = 3.20;
  const vistaGeo = trackGeo(new THREE.PlaneGeometry(vistaW, vistaH));
  const vistaMesh = new THREE.Mesh(vistaGeo, vistaMat);
  vistaMesh.name = 'dona_marta_exterior_vista_2d';
  vistaMesh.position.set(-6.80, 2.35, WIN_CENTER_Z);
  vistaMesh.rotation.y = Math.PI / 2;
  vistaMesh.castShadow = false;
  vistaMesh.receiveShadow = false;
  vistaMesh.raycast = () => {};
  group.add(vistaMesh);

  // Faixa de calçada/piso residencial entre a fachada (x = -2.95) e o portão (x = -4.60) em y = -0.02
  const courtyardWalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc4beb3,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const courtyardWalkMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.65, 0.04, 6.40)),
    courtyardWalkMat
  );
  courtyardWalkMesh.name = 'dona_marta_exterior_sidewalk_base';
  courtyardWalkMesh.position.set(-3.775, -0.02, WIN_CENTER_Z);
  courtyardWalkMesh.castShadow = false;
  courtyardWalkMesh.receiveShadow = true;
  courtyardWalkMesh.raycast = () => {};
  group.add(courtyardWalkMesh);

  // Pavimento da rua além do portão (x = -4.60 até o backdrop em x = -6.80)
  const streetGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x54585e,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const streetGroundMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.20, 0.04, 9.20)),
    streetGroundMat
  );
  streetGroundMesh.name = 'dona_marta_street_asphalt_ground';
  streetGroundMesh.position.set(-5.70, -0.04, WIN_CENTER_Z);
  streetGroundMesh.castShadow = false;
  streetGroundMesh.receiveShadow = true;
  streetGroundMesh.raycast = () => {};
  group.add(streetGroundMesh);

  // Meio-fio em pedra sob o alinhamento do portão
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.65,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const curbMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.035, 6.40)),
    curbMat
  );
  curbMesh.name = 'dona_marta_curb_strip';
  curbMesh.position.set(-4.60, -0.005, WIN_CENTER_Z);
  curbMesh.castShadow = false;
  curbMesh.receiveShadow = true;
  curbMesh.raycast = () => {};
  group.add(curbMesh);

  // 2. Portão residencial de grade/ferro + pilares de alvenaria (donaMartaWindowGateGroup em x = -4.60, z = -0.10)
  const donaMartaWindowGateGroup = new THREE.Group();
  donaMartaWindowGateGroup.name = 'donaMartaWindowGateGroup';
  donaMartaWindowGateGroup.position.set(-4.60, 0.0, WIN_CENTER_Z);
  group.add(donaMartaWindowGateGroup);
  group.userData.donaMartaWindowGateGroup = donaMartaWindowGateGroup;

  const gatePillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe5e1d8,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const gateCopingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.60,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })
  );
  const ironGateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x23272e,
      roughness: 0.42,
      metalness: 0.68,
      side: THREE.DoubleSide,
    })
  );
  const mailboxMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xca8a04,
      roughness: 0.32,
      metalness: 0.70,
      side: THREE.DoubleSide,
    })
  );
  const intercomMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.48,
      metalness: 0.36,
      side: THREE.DoubleSide,
    })
  );

  const pillarWidthZ = 0.34;
  const pillarDepthX = 0.34;
  const pillarHeightY = 2.15;
  const pillarCenterY = pillarHeightY * 0.5;

  // Pilar Norte (z = -1.35 no mundo)
  const northPillarMesh = addBox(
    donaMartaWindowGateGroup,
    pillarDepthX,
    pillarHeightY,
    pillarWidthZ,
    0,
    pillarCenterY,
    -1.25,
    gatePillarMat,
    'dms_gate_pillar_north',
    true,
    true
  );
  northPillarMesh.raycast = () => {};

  const northPillarCap = addBox(
    donaMartaWindowGateGroup,
    pillarDepthX + 0.05,
    0.04,
    pillarWidthZ + 0.05,
    0,
    pillarHeightY + 0.02,
    -1.25,
    gateCopingMat,
    'dms_gate_pillar_cap_north',
    false,
    true
  );
  northPillarCap.raycast = () => {};

  // Pilar Sul (z = +1.15 no mundo)
  const southPillarMesh = addBox(
    donaMartaWindowGateGroup,
    pillarDepthX,
    pillarHeightY,
    pillarWidthZ,
    0,
    pillarCenterY,
    1.25,
    gatePillarMat,
    'dms_gate_pillar_south',
    true,
    true
  );
  southPillarMesh.raycast = () => {};

  const southPillarCap = addBox(
    donaMartaWindowGateGroup,
    pillarDepthX + 0.05,
    0.04,
    pillarWidthZ + 0.05,
    0,
    pillarHeightY + 0.02,
    1.25,
    gateCopingMat,
    'dms_gate_pillar_cap_south',
    false,
    true
  );
  southPillarCap.raycast = () => {};

  // Mureta baixa lateral norte (fecha o enquadramento esquerdo da janela)
  const northWingWall = addBox(
    donaMartaWindowGateGroup,
    0.22,
    1.55,
    1.80,
    0,
    0.775,
    -2.32,
    gatePillarMat,
    'dms_gate_wing_wall_north',
    true,
    true
  );
  northWingWall.raycast = () => {};

  const northWingCoping = addBox(
    donaMartaWindowGateGroup,
    0.26,
    0.035,
    1.84,
    0,
    1.55 + 0.0175,
    -2.32,
    gateCopingMat,
    'dms_gate_wing_coping_north',
    false,
    true
  );
  northWingCoping.raycast = () => {};

  // Mureta baixa lateral sul (fecha o enquadramento direito da janela)
  const southWingWall = addBox(
    donaMartaWindowGateGroup,
    0.22,
    1.55,
    1.80,
    0,
    0.775,
    2.32,
    gatePillarMat,
    'dms_gate_wing_wall_south',
    true,
    true
  );
  southWingWall.raycast = () => {};

  const southWingCoping = addBox(
    donaMartaWindowGateGroup,
    0.26,
    0.035,
    1.84,
    0,
    1.55 + 0.0175,
    2.32,
    gateCopingMat,
    'dms_gate_wing_coping_south',
    false,
    true
  );
  southWingCoping.raycast = () => {};

  // Portão residencial de grade/alumínio escuro ou ferro pintado (largura 2.20m, altura 1.95m)
  const gateSpanZ = 2.20;
  const gateHeightY = 1.95;
  const gateBottomY = 0.05;
  const gateTopY = gateBottomY + gateHeightY;
  const gateCenterY = gateBottomY + gateHeightY * 0.5;

  // Trilho guia / soleira do portão
  const gateFloorTrack = addBox(
    donaMartaWindowGateGroup,
    0.06,
    0.025,
    gateSpanZ + 0.04,
    0,
    0.0125,
    0,
    ironGateMat,
    'dms_gate_floor_track',
    true,
    true
  );
  gateFloorTrack.raycast = () => {};

  // Montantes verticais externos do portão
  const gateStileNorth = addBox(
    donaMartaWindowGateGroup,
    0.04,
    gateHeightY,
    0.04,
    0,
    gateCenterY,
    -gateSpanZ * 0.5 + 0.02,
    ironGateMat,
    'dms_gate_stile_north',
    true,
    false
  );
  gateStileNorth.raycast = () => {};

  const gateStileSouth = addBox(
    donaMartaWindowGateGroup,
    0.04,
    gateHeightY,
    0.04,
    0,
    gateCenterY,
    gateSpanZ * 0.5 - 0.02,
    ironGateMat,
    'dms_gate_stile_south',
    true,
    false
  );
  gateStileSouth.raycast = () => {};

  // Travessas horizontais do portão
  const railProfiles = [
    { y: gateBottomY + 0.02, h: 0.04, name: 'dms_gate_rail_bottom' },
    { y: 0.60, h: 0.028, name: 'dms_gate_rail_mid_low' },
    { y: gateCenterY, h: 0.038, name: 'dms_gate_rail_mid' },
    { y: 1.50, h: 0.028, name: 'dms_gate_rail_mid_high' },
    { y: gateTopY - 0.02, h: 0.04, name: 'dms_gate_rail_top' },
  ];
  for (const p of railProfiles) {
    const rail = addBox(
      donaMartaWindowGateGroup,
      0.036,
      p.h,
      gateSpanZ,
      0,
      p.y,
      0,
      ironGateMat,
      p.name,
      true,
      false
    );
    rail.raycast = () => {};
  }

  // Grades verticais finas espaçadas (visão livre da rua e calçada atrás do portão)
  const clearGateW = gateSpanZ - 0.08;
  const barCount = 17;
  const barStepZ = clearGateW / (barCount + 1);
  const barGeo = trackGeo(new THREE.BoxGeometry(0.016, gateHeightY - 0.08, 0.016));
  const gateBarsInstanced = new THREE.InstancedMesh(
    barGeo,
    ironGateMat,
    barCount
  );
  gateBarsInstanced.name = 'dms_gate_vertical_bars_instanced';
  gateBarsInstanced.castShadow = true;
  gateBarsInstanced.receiveShadow = false;
  gateBarsInstanced.raycast = () => {};

  const gateBarMat4 = new THREE.Matrix4();
  const startGateBarZ = -clearGateW * 0.5 + barStepZ;
  for (let i = 0; i < barCount; i++) {
    const bz = startGateBarZ + i * barStepZ;
    gateBarMat4.makeTranslation(0, gateCenterY, bz);
    gateBarsInstanced.setMatrixAt(i, gateBarMat4);
  }
  gateBarsInstanced.instanceMatrix.needsUpdate = true;
  donaMartaWindowGateGroup.add(gateBarsInstanced);

  // Caixa de fechadura / puxador central
  const lockBox = addBox(
    donaMartaWindowGateGroup,
    0.054,
    0.14,
    0.09,
    0,
    gateCenterY,
    0,
    ironGateMat,
    'dms_gate_lock_box',
    true,
    false
  );
  lockBox.raycast = () => {};

  const gateHandle = addBox(
    donaMartaWindowGateGroup,
    0.075,
    0.018,
    0.02,
    0.035,
    gateCenterY,
    0.025,
    gateCopingMat,
    'dms_gate_handle_lever',
    false,
    false
  );
  gateHandle.raycast = () => {};

  // Caixa de correio e interfone no pilar direito (z = +1.15 no mundo => local z = +1.25)
  // Face frontal voltada para +X (em direção à janela da casa)
  const rightPillarFaceX = pillarDepthX * 0.5;

  // Interfone residencial
  const intercomPlate = addBox(
    donaMartaWindowGateGroup,
    0.024,
    0.16,
    0.09,
    rightPillarFaceX + 0.012,
    1.46,
    1.25,
    intercomMat,
    'dms_gate_intercom_plate',
    true,
    false
  );
  intercomPlate.raycast = () => {};

  const intercomLens = addBox(
    donaMartaWindowGateGroup,
    0.01,
    0.038,
    0.06,
    rightPillarFaceX + 0.022,
    1.50,
    1.25,
    ironGateMat,
    'dms_gate_intercom_lens',
    false,
    false
  );
  intercomLens.raycast = () => {};

  const intercomBtn = addBox(
    donaMartaWindowGateGroup,
    0.01,
    0.022,
    0.022,
    rightPillarFaceX + 0.022,
    1.40,
    1.25,
    gateCopingMat,
    'dms_gate_intercom_button',
    false,
    false
  );
  intercomBtn.raycast = () => {};

  // Caixa de correio residencial com aba metálica dourada/bronze
  const mailboxPlate = addBox(
    donaMartaWindowGateGroup,
    0.022,
    0.13,
    0.22,
    rightPillarFaceX + 0.011,
    1.16,
    1.25,
    mailboxMat,
    'dms_gate_mailbox_plate',
    true,
    false
  );
  mailboxPlate.raycast = () => {};

  const mailboxSlot = addBox(
    donaMartaWindowGateGroup,
    0.008,
    0.024,
    0.16,
    rightPillarFaceX + 0.020,
    1.16,
    1.25,
    ironGateMat,
    'dms_gate_mailbox_slot',
    false,
    false
  );
  mailboxSlot.raycast = () => {};

  // Micro-partículas sutis de poeira ao sol flutuando suavemente próximo à fresta da janela aberta (pré-alocadas)
  const DUST_COUNT = 48;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustBaseY = new Float32Array(DUST_COUNT);
  const dustBaseZ = new Float32Array(DUST_COUNT);
  const dustProgress = new Float32Array(DUST_COUNT);
  const dustSpeed = new Float32Array(DUST_COUNT);
  const dustPhase = new Float32Array(DUST_COUNT);
  const dustAmpY = new Float32Array(DUST_COUNT);
  const dustAmpZ = new Float32Array(DUST_COUNT);
  const dustRng = createSeededRng(42071);

  for (let i = 0; i < DUST_COUNT; i++) {
    const prog = dustRng();
    const by = WIN_SILL_Y + 0.14 + dustRng() * (WIN_HEIGHT - 0.26);
    const bz = WIN_CENTER_Z - WIN_WIDTH * 0.12 + dustRng() * (WIN_WIDTH * 0.56);
    dustProgress[i] = prog;
    dustBaseY[i] = by;
    dustBaseZ[i] = bz;
    dustSpeed[i] = 0.035 + dustRng() * 0.055;
    dustPhase[i] = dustRng() * Math.PI * 2;
    dustAmpY[i] = 0.014 + dustRng() * 0.024;
    dustAmpZ[i] = 0.016 + dustRng() * 0.028;

    const i3 = i * 3;
    dustPositions[i3] = -HALF_W + 0.04 + prog * 0.92;
    dustPositions[i3 + 1] = by - prog * 0.14;
    dustPositions[i3 + 2] = bz;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'dona_marta_window_dust_particles';
  dustPoints.frustumCulled = false;
  dustPoints.raycast = () => {};
  group.add(dustPoints);

  // =========================================================================
  // 7. ILUMINAÇÃO SOLAR MORNA RESIDENCIAL
  // =========================================================================
  const sunLight = new THREE.DirectionalLight(0xfff1d4, 1.75);
  sunLight.name = 'dona_marta_warm_sunlight';
  sunLight.position.set(-6.05, 4.15, 0.75);
  sunLight.target.position.set(0.45, 0, WIN_CENTER_Z);
  sunLight.castShadow = true;
  const isMobileGpuCustom = detectMobileCustomRoomEnvironment();
  sunLight.shadow.mapSize.set(isMobileGpuCustom ? 512 : 1024, isMobileGpuCustom ? 512 : 1024);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 14;
  sunLight.shadow.camera.left = -3.5;
  sunLight.shadow.camera.right = 3.5;
  sunLight.shadow.camera.top = 3.5;
  sunLight.shadow.camera.bottom = -3.5;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  group.add(sunLight, sunLight.target);

  const windowBounceLight = new THREE.PointLight(0xffe7bf, 1.15, 7.5, 1.6);
  windowBounceLight.name = 'dona_marta_window_bounce_light';
  windowBounceLight.position.set(-HALF_W + 0.70, 1.62, WIN_CENTER_Z);
  group.add(windowBounceLight);

  const ceilingWarmLight = new THREE.PointLight(0xfff4e0, 0.85, 8.0, 1.6);
  ceilingWarmLight.name = 'dona_marta_ceiling_warm_light';
  ceilingWarmLight.position.set(0.15, ROOM_HEIGHT - 0.23, 0.08);
  group.add(ceilingWarmLight);

  const corridorBackLight = new THREE.PointLight(0xdbeafe, 0.35, 3.0, 2.0);
  corridorBackLight.name = 'dona_marta_corridor_silhouette_light';
  corridorBackLight.position.set(CORRIDOR_CENTER_X, 2.05, -HALF_D - 0.75);
  group.add(corridorBackLight);

  // Estado da animação deslizante da janela, brisa da cortina e poeira (zero alocações no tick)
  let windowOpenTarget = 1;
  let windowOpenProgress = 1;
  let animElapsed = 0;
  let breezeStrength = 1;
  let dustVisibility = 1;
  let disposed = false;

  const setWindowOpen = (open: boolean) => {
    windowOpenTarget = open ? 1 : 0;
  };

  const updateWindowAnimation = (dt: number, elapsed?: number, isWindowOpen?: boolean) => {
    if (disposed) return;
    if (typeof isWindowOpen === 'boolean') {
      windowOpenTarget = isWindowOpen ? 1 : 0;
    }

    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    animElapsed += safeDt;
    const waveTime = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : animElapsed;

    if (Math.abs(windowOpenProgress - windowOpenTarget) > 0.0005) {
      if (safeDt > 0) {
        windowOpenProgress = THREE.MathUtils.damp(
          windowOpenProgress,
          windowOpenTarget,
          7.5,
          safeDt
        );
      }
      if (Math.abs(windowOpenProgress - windowOpenTarget) <= 0.0005) {
        windowOpenProgress = windowOpenTarget;
      }
    } else {
      windowOpenProgress = windowOpenTarget;
    }

    rightSashGroup.position.z =
      closedRightSashZ + (openRightSashZ - closedRightSashZ) * windowOpenProgress;
    windowBounceLight.intensity = 0.92 + 0.23 * windowOpenProgress;

    // Brisa suave nas cortinas quando a janela está aberta; amortecimento ao fechar
    const targetBreeze = windowOpenProgress > 0.02 ? windowOpenProgress : 0;
    breezeStrength =
      safeDt > 0
        ? THREE.MathUtils.damp(breezeStrength, targetBreeze, 4.2, safeDt)
        : targetBreeze;

    for (let i = 0; i < curtainPivots.length; i++) {
      const pivot = curtainPivots[i];
      const phaseOffset = i === 0 ? 0 : 0.72;
      const sideScale = i === 0 ? 0.78 : 1.0;
      const targetRotZ =
        breezeStrength *
        sideScale *
        (0.036 +
          0.028 * Math.sin(waveTime * 1.45 + phaseOffset) +
          0.011 * Math.sin(waveTime * 2.95 + phaseOffset * 1.7));
      const targetRotX =
        breezeStrength *
        sideScale *
        0.016 *
        Math.sin(waveTime * 1.9 + phaseOffset + 0.4);

      if (safeDt > 0) {
        pivot.rotation.z = THREE.MathUtils.damp(pivot.rotation.z, targetRotZ, 5.5, safeDt);
        pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, targetRotX, 5.5, safeDt);
      } else {
        pivot.rotation.z = targetRotZ;
        pivot.rotation.x = targetRotX;
      }
    }

    // Poeira iluminada entrando perto da janela aberta; oculta/reduz ao fechar
    const targetDust = windowOpenProgress > 0.03 ? windowOpenProgress : 0;
    dustVisibility =
      safeDt > 0
        ? THREE.MathUtils.damp(dustVisibility, targetDust, 3.8, safeDt)
        : targetDust;

    dustPoints.visible = dustVisibility > 0.01;
    if (dustPoints.visible) {
      dustMat.opacity = 0.28 * dustVisibility;
      if (safeDt > 0) {
        for (let i = 0; i < DUST_COUNT; i++) {
          let prog = dustProgress[i] + dustSpeed[i] * safeDt * (0.4 + 0.6 * dustVisibility);
          if (prog >= 1) prog -= 1;
          dustProgress[i] = prog;

          const ph = dustPhase[i];
          const i3 = i * 3;
          dustPositions[i3] = -HALF_W + 0.04 + prog * 0.92;
          dustPositions[i3 + 1] =
            dustBaseY[i] -
            prog * 0.14 +
            Math.sin(waveTime * 0.95 + ph) * dustAmpY[i];
          dustPositions[i3 + 2] =
            dustBaseZ[i] +
            Math.cos(waveTime * 0.82 + ph * 1.3) * dustAmpZ[i];
        }
        dustPosAttr.needsUpdate = true;
      }
    }
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    group.clear();

    for (let i = 0; i < geometries.length; i++) {
      geometries[i].dispose();
    }
    geometries.length = 0;

    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    materials.length = 0;

    // #region Obra 01 Dispose - Zeramento de CanvasTexture Procedural
    for (let i = 0; i < textures.length; i++) {
      disposeProceduralCanvasTexture(textures[i]);
    }
    textures.length = 0;
    // #endregion
  };

  // #region Otimizacao Shadow Map & Matriz Estatica - Dona Marta Sala
  optimizeStaticRoomMeshes(group);
  // #endregion

  return {
    group,
    layout: DONA_MARTA_ROOM_LAYOUT,
    setWindowOpen,
    updateWindowAnimation,
    update: updateWindowAnimation,
    dispose,
  };
}

// #region Banheiro Suite Premium 16m2 - Configuracao e Limites Compartilhados

// #region CustomRoomId - Identificadores de Ambientes Compartilhados
export type CustomRoomId =
  | 'dona_marta_sala'
  | 'banheiro_suite_16m2'
  | 'cozinha_gourmet_ilha_24m2'
  | 'oficina_garagem_35m2'
  | 'cobertura_duplex_45m2_piso_3d';
// #endregion

export type CustomRoomMode = 'campaign' | 'sandbox';

export interface AuthoritativeRoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  bodyRadius: number;
}

export interface RoomSolidObstacleBounds {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksFloorApplication: boolean;
}

export interface BanheiroSuiteModeProfile {
  mode: CustomRoomMode;
  environmentId: 'bathroom';
  campaignContractId?: 'c2_marble_suite';
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  workstationAnchorXZ: { x: number; z: number };
  workstationRotationY: number;
  playerSpawnXZ: { x: number; z: number };
  playerSpawnYaw: number;
  initialWindowOpen: boolean;
}

export interface BanheiroSuiteRoomConfig {
  layout: ActiveRoomLayout;
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorApplicationBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  vanityBenchBounds: RoomSolidObstacleBounds;
  showerRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    entryMinX: number;
    entryMaxX: number;
    curbY: number;
  };
  toiletBlockBounds: RoomSolidObstacleBounds;
  solidObstacles: readonly RoomSolidObstacleBounds[];
  doorCenterPos: { x: number; y: number; z: number };
  windowTriggerPos: { x: number; y: number; z: number };
  modes: Record<CustomRoomMode, BanheiroSuiteModeProfile>;
}

export interface BanheiroSuiteRoomShellResult {
  group: THREE.Group;
  layout: ActiveRoomLayout;
  config: BanheiroSuiteRoomConfig;
  authoritativeBounds: AuthoritativeRoomBounds;
  solidObstacles: readonly RoomSolidObstacleBounds[];
  getModeProfile: (mode: CustomRoomMode) => BanheiroSuiteModeProfile;
  getObstacleBoxes: () => readonly THREE.Box3[];
  setWindowOpen: (open: boolean) => void;
  updateWindowAnimation: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  update: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  dispose: () => void;
}

// Dimensoes exatas do Banheiro Suite Premium: 4.00m x 4.00m = 16.0 m²
const BS_ROOM_WIDTH = 4.0;
const BS_ROOM_DEPTH = 4.0;
const BS_ROOM_HEIGHT = 2.80;
const BS_NET_AREA_M2 = Number((BS_ROOM_WIDTH * BS_ROOM_DEPTH).toFixed(1)); // 16.0 m²
const BS_WALL_THICKNESS = 0.16;
const BS_CORNER_OVERLAP = 0.12;

const BS_HALF_W = BS_ROOM_WIDTH * 0.5; // 2.00
const BS_HALF_D = BS_ROOM_DEPTH * 0.5; // 2.00

// Recuo de Box Walk-In (quadrante noroeste: x in [-2.00, -0.35], z in [-2.00, -0.75])
const BS_BOX_MIN_X = -BS_HALF_W; // -2.00
const BS_BOX_MAX_X = -0.35;
const BS_BOX_MIN_Z = -BS_HALF_D; // -2.00
const BS_BOX_MAX_Z = -0.75;
const BS_BOX_GLASS_END_X = -1.00; // Painel de vidro temperado fixo (-2.00 ate -1.00); entrada walk-in em [-1.00, -0.35]
const BS_BOX_GLASS_HEIGHT = 2.18;
const BS_BOX_CURB_HEIGHT = 0.018;
const BS_BOX_PILASTER_W = 0.08;
const BS_BOX_PILASTER_D = 0.38;

// Bancada da Pia Dupla Premium (parede leste +X)
const BS_VANITY_MIN_X = 1.42;
const BS_VANITY_MAX_X = BS_HALF_W; // 2.00
const BS_VANITY_MIN_Z = -1.45;
const BS_VANITY_MAX_Z = 0.45;
const BS_VANITY_TOP_Y = 0.86;
const BS_VANITY_CABINET_BOTTOM_Y = 0.24;
const BS_VANITY_SLAB_THICKNESS = 0.08;

// Vaso Sanitario Monobloco + Mureta Hidraulica Embutida (parede oeste -X)
const BS_TOILET_MIN_X = -BS_HALF_W; // -2.00
const BS_TOILET_MAX_X = -1.34;
const BS_TOILET_MIN_Z = -0.18;
const BS_TOILET_MAX_Z = 0.46;
const BS_TOILET_CENTER_Z = (BS_TOILET_MIN_Z + BS_TOILET_MAX_Z) * 0.5; // +0.14

// Janela Basculante Alta de Banheiro (parede norte -Z, a direita do box)
const BS_WIN_CENTER_X = 0.82;
const BS_WIN_WIDTH = 1.36;
const BS_WIN_SILL_Y = 1.72;
const BS_WIN_HEAD_Y = 2.38;
const BS_WIN_HEIGHT = BS_WIN_HEAD_Y - BS_WIN_SILL_Y; // 0.66

// Porta de Entrada da Suite (parede leste +X, canto sudeste)
const BS_DOOR_CENTER_Z = 1.30;
const BS_DOOR_WIDTH = 0.86;
const BS_DOOR_HEIGHT = 2.12;

// Hall / Corredor Seco de Entrada da Suite (anexo sul +Z fora do retangulo umido de 16 m²)
const BS_RECESS_DEPTH = 3.00;
const BS_RECESS_MIN_Z = BS_HALF_D; // +2.00
const BS_RECESS_MAX_Z = BS_HALF_D + BS_RECESS_DEPTH; // +5.00
const BS_PORTAL_PIER_W = 0.45;
const BS_PORTAL_OPEN_W = BS_ROOM_WIDTH - BS_PORTAL_PIER_W * 2; // 3.10m livre sem colisor fantasma
const BS_PORTAL_HEAD_Y = 2.32;
const BS_WORKSTATION_ANCHOR_XZ = { x: 0.90, z: 4.45 } as const;
const BS_WORKSTATION_ROT_Y = Math.PI;

export const BANHEIRO_SUITE_DRY_RECESS_BOUNDS = {
  minX: -BS_HALF_W,
  maxX: BS_HALF_W,
  minZ: BS_RECESS_MIN_Z,
  maxZ: BS_RECESS_MAX_Z,
} as const;

export const BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS: AuthoritativeRoomBounds = {
  minX: -BS_HALF_W,
  maxX: BS_HALF_W,
  minZ: -BS_HALF_D,
  maxZ: BS_RECESS_MAX_Z,
  bodyRadius: 0.34,
};

export const BANHEIRO_SUITE_SOLID_OBSTACLES: readonly RoomSolidObstacleBounds[] = [
  {
    id: 'bs_vanity_bench',
    label: 'Bancada da Pia Dupla',
    minX: BS_VANITY_MIN_X,
    maxX: BS_VANITY_MAX_X,
    minY: 0,
    maxY: BS_VANITY_TOP_Y + 0.16,
    minZ: BS_VANITY_MIN_Z,
    maxZ: BS_VANITY_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'bs_shower_glass_screen',
    label: 'Divisoria de Vidro do Box',
    minX: BS_BOX_MIN_X,
    maxX: BS_BOX_GLASS_END_X,
    minY: 0,
    maxY: BS_BOX_GLASS_HEIGHT,
    minZ: BS_BOX_MAX_Z - 0.03,
    maxZ: BS_BOX_MAX_Z + 0.03,
    blocksFloorApplication: false,
  },
  {
    id: 'bs_shower_east_pilaster',
    label: 'Mocheta do Recuo de Box',
    minX: BS_BOX_MAX_X - BS_BOX_PILASTER_W,
    maxX: BS_BOX_MAX_X,
    minY: 0,
    maxY: BS_ROOM_HEIGHT,
    minZ: BS_BOX_MIN_Z,
    maxZ: BS_BOX_MIN_Z + BS_BOX_PILASTER_D,
    blocksFloorApplication: true,
  },
  {
    id: 'bs_toilet_monoblock',
    label: 'Vaso Sanitario Monobloco',
    minX: BS_TOILET_MIN_X,
    maxX: BS_TOILET_MAX_X,
    minY: 0,
    maxY: 1.18,
    minZ: BS_TOILET_MIN_Z - 0.16,
    maxZ: BS_TOILET_MAX_Z + 0.16,
    blocksFloorApplication: true,
  },
];

export const BANHEIRO_SUITE_ROOM_LAYOUT: ActiveRoomLayout = {
  id: 'banheiro_suite_16m2',
  width: BS_ROOM_WIDTH,
  depth: BS_ROOM_DEPTH,
  height: BS_ROOM_HEIGHT,
  netAreaM2: BS_NET_AREA_M2,
  workstationAnchorXZ: { x: BS_WORKSTATION_ANCHOR_XZ.x, z: BS_WORKSTATION_ANCHOR_XZ.z },
  workstationRotationY: BS_WORKSTATION_ROT_Y,
  dryRecessBounds: BANHEIRO_SUITE_DRY_RECESS_BOUNDS,
  authoritativeBounds: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
  windowTriggerPos: { x: BS_WIN_CENTER_X, y: 1.55, z: -BS_HALF_D + 0.42 },
};

export const BANHEIRO_SUITE_ROOM_CONFIG: BanheiroSuiteRoomConfig = {
  layout: BANHEIRO_SUITE_ROOM_LAYOUT,
  authoritativeBounds: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
  dryRecessBounds: BANHEIRO_SUITE_DRY_RECESS_BOUNDS,
  floorApplicationBounds: {
    minX: -BS_HALF_W,
    maxX: BS_HALF_W,
    minZ: -BS_HALF_D,
    maxZ: BS_HALF_D,
  },
  vanityBenchBounds: BANHEIRO_SUITE_SOLID_OBSTACLES[0],
  showerRecessBounds: {
    minX: BS_BOX_MIN_X,
    maxX: BS_BOX_MAX_X,
    minZ: BS_BOX_MIN_Z,
    maxZ: BS_BOX_MAX_Z,
    entryMinX: BS_BOX_GLASS_END_X,
    entryMaxX: BS_BOX_MAX_X,
    curbY: BS_BOX_CURB_HEIGHT,
  },
  toiletBlockBounds: BANHEIRO_SUITE_SOLID_OBSTACLES[3],
  solidObstacles: BANHEIRO_SUITE_SOLID_OBSTACLES,
  doorCenterPos: { x: BS_HALF_W, y: 1.06, z: BS_DOOR_CENTER_Z },
  windowTriggerPos: BANHEIRO_SUITE_ROOM_LAYOUT.windowTriggerPos,
  modes: {
    campaign: {
      mode: 'campaign',
      environmentId: 'bathroom',
      campaignContractId: 'c2_marble_suite',
      authoritativeBounds: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: BANHEIRO_SUITE_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: BS_WORKSTATION_ANCHOR_XZ.x, z: BS_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: BS_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 0.45, z: 1.18 },
      playerSpawnYaw: 0.45,
      initialWindowOpen: true,
    },
    sandbox: {
      mode: 'sandbox',
      environmentId: 'bathroom',
      authoritativeBounds: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: BANHEIRO_SUITE_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: BS_WORKSTATION_ANCHOR_XZ.x, z: BS_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: BS_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 0.35, z: 1.12 },
      playerSpawnYaw: 0.40,
      initialWindowOpen: true,
    },
  },
};


export function getBanheiroSuiteModeProfile(mode: CustomRoomMode): BanheiroSuiteModeProfile {
  return BANHEIRO_SUITE_ROOM_CONFIG.modes[mode];
}

// #endregion

// #region Banheiro Suite Premium 16m2 - Texturas Procedurais PBR

function createCalacattaPorcelainWallTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const cachedMap = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('bs_calacatta_porcelain_map');
  const cachedRoughness = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('bs_calacatta_porcelain_roughness');
  if (cachedMap && cachedRoughness) {
    return { map: cachedMap, roughnessMap: cachedRoughness };
  }

  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([239, 236, 230, 255], true),
      roughnessMap: createFallbackTexture([118, 118, 118, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(26401);

  // Base porcelanato acetinado Calacatta quente de grande formato (hotel 5 estrelas)
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 512);
  baseGrad.addColorStop(0.0, '#f4f1eb');
  baseGrad.addColorStop(0.5, '#ede9e1');
  baseGrad.addColorStop(1.0, '#f2eee7');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(96, 96, 96)';
  rCtx.fillRect(0, 0, 512, 512);

  // Nuances minerais suaves no fundo do porcelanato
  for (let i = 0; i < 240; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rad = 18 + rand() * 44;
    const cloud = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    const warm = rand() > 0.45;
    cloud.addColorStop(
      0,
      warm ? 'rgba(204, 193, 177, 0.055)' : 'rgba(176, 181, 188, 0.055)'
    );
    cloud.addColorStop(1, 'rgba(240, 237, 231, 0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Veios marmorizados Calacatta cinza-quente e dourado-champanhe sutil
  for (let v = 0; v < 22; v++) {
    const startX = rand() * 512;
    const startY = rand() * 512;
    const angle = -0.35 + (rand() - 0.5) * 0.7;
    const len = 140 + rand() * 260;
    const isGold = v % 5 === 0;
    ctx.strokeStyle = isGold
      ? `rgba(182, 154, 108, ${0.12 + rand() * 0.14})`
      : `rgba(138, 140, 144, ${0.10 + rand() * 0.16})`;
    ctx.lineWidth = 0.9 + rand() * 2.4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    let px = startX;
    let py = startY;
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const seg = len / steps;
      px += Math.cos(angle) * seg + (rand() - 0.5) * 24;
      py += Math.sin(angle) * seg + (rand() - 0.5) * 24;
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Rugosidade ligeiramente maior nos veios minerais
    rCtx.strokeStyle = 'rgba(148, 148, 148, 0.25)';
    rCtx.lineWidth = ctx.lineWidth + 1;
    rCtx.stroke();
  }

  // Juntas retificadas superfinas de porcelanato 60x120cm (2 colunas x 4 linhas)
  const groutColor = 'rgba(175, 170, 162, 0.72)';
  ctx.fillStyle = groutColor;
  rCtx.fillStyle = 'rgb(218, 218, 218)';
  const cols = 2;
  const rows = 4;
  for (let c = 0; c <= cols; c++) {
    const gx = Math.min(510, Math.round((c * 512) / cols));
    ctx.fillRect(gx, 0, 2, 512);
    rCtx.fillRect(gx, 0, 3, 512);
  }
  for (let r = 0; r <= rows; r++) {
    const gy = Math.min(510, Math.round((r * 512) / rows));
    ctx.fillRect(0, gy, 512, 2);
    rCtx.fillRect(0, gy, 512, 3);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.0, 1.4);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.0, 1.4);
  roughnessMap.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('bs_calacatta_porcelain_map', map);
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('bs_calacatta_porcelain_roughness', roughnessMap);

  return { map, roughnessMap };
}

function createFlutedTravertineBoxTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const cachedMap = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('bs_fluted_travertine_map');
  const cachedRoughness = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('bs_fluted_travertine_roughness');
  if (cachedMap && cachedRoughness) {
    return { map: cachedMap, roughnessMap: cachedRoughness };
  }

  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([218, 207, 190, 255], true),
      roughnessMap: createFallbackTexture([165, 165, 165, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(38817);

  // Pedra travertino ripada vertical (painel arquitetonico de destaque no box)
  const fluteCount = 32;
  const fluteW = 512 / fluteCount;
  for (let f = 0; f < fluteCount; f++) {
    const x0 = f * fluteW;
    const g = ctx.createLinearGradient(x0, 0, x0 + fluteW, 0);
    g.addColorStop(0.0, '#bcae99');
    g.addColorStop(0.22, '#ddd2c1');
    g.addColorStop(0.55, '#e7dfd1');
    g.addColorStop(0.84, '#cfc2ae');
    g.addColorStop(1.0, '#a99a85');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, fluteW + 0.5, 512);

    const rg = rCtx.createLinearGradient(x0, 0, x0 + fluteW, 0);
    rg.addColorStop(0.0, 'rgb(205, 205, 205)');
    rg.addColorStop(0.5, 'rgb(142, 142, 142)');
    rg.addColorStop(1.0, 'rgb(212, 212, 212)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(x0, 0, fluteW + 0.5, 512);
  }

  // Poros minerais horizontais sutis de pedra travertino natural
  for (let i = 0; i < 1200; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const pw = 4 + rand() * 18;
    const alpha = 0.05 + rand() * 0.09;
    ctx.fillStyle = rand() > 0.5 ? `rgba(130, 114, 94, ${alpha})` : `rgba(250, 245, 236, ${alpha})`;
    ctx.fillRect(px, py, pw, 1.5);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.6, 1.8);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.6, 1.8);
  roughnessMap.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('bs_fluted_travertine_map', map);
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('bs_fluted_travertine_roughness', roughnessMap);

  return { map, roughnessMap };
}

function createFreijoWalnutCabinetTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const cachedMap = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('shared_freijo_walnut_map');
  const cachedRoughness = PROCEDURAL_CANVAS_TEXTURE_CACHE.get('shared_freijo_walnut_roughness');
  if (cachedMap && cachedRoughness) {
    return { map: cachedMap, roughnessMap: cachedRoughness };
  }

  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([148, 108, 72, 255], true),
      roughnessMap: createFallbackTexture([152, 152, 152, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(54921);

  ctx.fillStyle = '#926944';
  ctx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = 'rgb(148, 148, 148)';
  rCtx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 2) {
    const tone = rand();
    const alpha = 0.1 + rand() * 0.16;
    ctx.strokeStyle =
      tone < 0.42
        ? `rgba(88, 56, 32, ${alpha})`
        : tone < 0.78
          ? `rgba(168, 126, 86, ${alpha})`
          : `rgba(196, 154, 110, ${alpha * 0.75})`;
    ctx.lineWidth = 1.0 + rand() * 2.2;
    ctx.beginPath();
    const sway = (rand() - 0.5) * 10;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + sway, 170, x - sway, 340, x + (rand() - 0.5) * 5, 512);
    ctx.stroke();

    const rv = Math.round(128 + rand() * 54);
    rCtx.strokeStyle = `rgba(${rv}, ${rv}, ${rv}, 0.24)`;
    rCtx.lineWidth = 1.4;
    rCtx.beginPath();
    rCtx.moveTo(x, 0);
    rCtx.lineTo(x + sway * 0.25, 512);
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.needsUpdate = true;

  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('shared_freijo_walnut_map', map);
  PROCEDURAL_CANVAS_TEXTURE_CACHE.set('shared_freijo_walnut_roughness', roughnessMap);

  return { map, roughnessMap };
}

function createBathroomDaylightSkyTexture(): THREE.Texture {
  const surface = createCanvas2D(512, 256);
  if (!surface) {
    return createFallbackTexture([198, 226, 245, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(73109);

  // Ceu claro ensolarado + copa verde suave vista pela janela basculante alta do banheiro
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0.0, '#7dbbe8');
  skyGrad.addColorStop(0.52, '#bae0f7');
  skyGrad.addColorStop(0.84, '#e6f2fa');
  skyGrad.addColorStop(1.0, '#f3efe6');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Brilho solar difuso no alto
  const sunGlow = ctx.createRadialGradient(370, 52, 8, 370, 52, 130);
  sunGlow.addColorStop(0, 'rgba(255, 252, 236, 0.92)');
  sunGlow.addColorStop(0.5, 'rgba(255, 248, 224, 0.34)');
  sunGlow.addColorStop(1, 'rgba(255, 248, 224, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 512, 220);

  // Nuvens sutis pintadas
  drawPaintedCloud(ctx, 135, 68, 125, 38);
  drawPaintedCloud(ctx, 310, 82, 140, 42);

  // Folhagem distante difusa na margem inferior (privacidade residencial de jardim)
  const leafColors = ['#4d7c43', '#609152', '#74a664', '#3b6334'];
  for (let i = 0; i < 160; i++) {
    const lx = rand() * 512;
    const ly = 185 + rand() * 75;
    const rx = 12 + rand() * 24;
    const ry = 8 + rand() * 16;
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.globalAlpha = 0.42 + rand() * 0.34;
    ctx.beginPath();
    ctx.ellipse(lx, ly, rx, ry, (rand() - 0.5) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSpaSteamParticleTexture(): THREE.Texture {
  const surface = createCanvas2D(64, 64);
  if (!surface) {
    return createFallbackTexture([245, 248, 252, 180], true);
  }
  const { canvas, ctx } = surface;
  ctx.clearRect(0, 0, 64, 64);
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.45, 'rgba(244, 248, 252, 0.28)');
  grad.addColorStop(1.0, 'rgba(244, 248, 252, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(32, 32, 30, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// #endregion

// #region Banheiro Suite Premium 16m2 - Construtor 3D Compartilhado

export function buildBanheiroSuiteRoomShell(options?: {
  mode?: CustomRoomMode;
}): BanheiroSuiteRoomShellResult {
  const activeMode: CustomRoomMode = options?.mode ?? 'campaign';
  const modeProfile = BANHEIRO_SUITE_ROOM_CONFIG.modes[activeMode];

  const group = new THREE.Group();
  group.name = 'banheiro_suite_16m2_room_shell';
  group.userData.roomId = BANHEIRO_SUITE_ROOM_LAYOUT.id;
  group.userData.roomMode = activeMode;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Pre-alocar Box3 de obstaculos solidos (Zero-GC em consultas por frame)
  const obstacleBoxes: THREE.Box3[] = BANHEIRO_SUITE_SOLID_OBSTACLES.map(
    (obs) =>
      new THREE.Box3(
        new THREE.Vector3(obs.minX, obs.minY, obs.minZ),
        new THREE.Vector3(obs.maxX, obs.maxY, obs.maxZ)
      )
  );
  // #region Banheiro Suite - Colisores das Divisas/Ombreiras do Portal Sul para o Recuo (Zero-GC)
  const bsDividerZMargin = 0.08; // Espessura total 0.32m (0.16m parede + 2x0.08m) contra atravessamento
  const bsDividerJambMargin = 0.08; // Margem extra na quina/ombreira alem do batente (0.032m), vao central 100% livre
  const bsDividerOuterMinX = -BS_HALF_W - BS_WALL_THICKNESS - BS_CORNER_OVERLAP;
  const bsDividerOuterMaxX = BS_HALF_W + BS_WALL_THICKNESS + BS_CORNER_OVERLAP;
  const bsDividerMinZ = BS_HALF_D - bsDividerZMargin;
  const bsDividerMaxZ = BS_HALF_D + BS_WALL_THICKNESS + bsDividerZMargin;
  const bsDividerWestMaxX = -BS_PORTAL_OPEN_W * 0.5 + 0.032 + bsDividerJambMargin;
  const bsDividerEastMinX = BS_PORTAL_OPEN_W * 0.5 - 0.032 - bsDividerJambMargin;
  obstacleBoxes.push(
    new THREE.Box3(
      new THREE.Vector3(bsDividerOuterMinX, 0, bsDividerMinZ),
      new THREE.Vector3(bsDividerWestMaxX, BS_ROOM_HEIGHT, bsDividerMaxZ)
    ),
    new THREE.Box3(
      new THREE.Vector3(bsDividerEastMinX, 0, bsDividerMinZ),
      new THREE.Vector3(bsDividerOuterMaxX, BS_ROOM_HEIGHT, bsDividerMaxZ)
    )
  );
  // #endregion

  // Texturas procedurais PBR
  const wallPorcelainTex = createCalacattaPorcelainWallTextures();
  trackTex(wallPorcelainTex.map);
  trackTex(wallPorcelainTex.roughnessMap);

  const flutedBoxTex = createFlutedTravertineBoxTextures();
  trackTex(flutedBoxTex.map);
  trackTex(flutedBoxTex.roughnessMap);

  const freijoTex = createFreijoWalnutCabinetTextures();
  trackTex(freijoTex.map);
  trackTex(freijoTex.roughnessMap);

  const daylightSkyTex = trackTex(createBathroomDaylightSkyTexture());
  const steamTex = trackTex(createSpaSteamParticleTexture());
  const thresholdStoneTex = trackTex(createGraniteThresholdTexture());

  // Materiais PBR compartilhados (paredes internas obrigatoriamente com THREE.DoubleSide)
  const wallPorcelainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: wallPorcelainTex.map,
      roughnessMap: wallPorcelainTex.roughnessMap,
      roughness: 0.34,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const boxAccentWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: flutedBoxTex.map,
      roughnessMap: flutedBoxTex.roughnessMap,
      roughness: 0.56,
      metalness: 0.03,
      side: THREE.DoubleSide,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f5f0,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const ceilingCoveEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xffe4b5,
      emissiveIntensity: 0.72,
      roughness: 0.3,
      metalness: 0.0,
    })
  );

  const exteriorSealerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2927,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const quartzCounterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5f2ec,
      map: wallPorcelainTex.map,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
    })
  );

  const ceramicFixtureMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbfaf8,
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    })
  );

  const freijoWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: freijoTex.map,
      roughnessMap: freijoTex.roughnessMap,
      roughness: 0.52,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const freijoDarkRecessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b3421,
      roughness: 0.68,
      metalness: 0.03,
    })
  );

  const brushedGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4b374,
      roughness: 0.24,
      metalness: 0.88,
    })
  );

  const brushedStainlessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.82,
    })
  );

  const showerGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdceef2,
      roughness: 0.05,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const frostedWindowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xebf5fa,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.45,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const mirrorSurfaceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9e4ec,
      roughness: 0.04,
      metalness: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    })
  );

  const mirrorBacklightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e0,
      emissive: 0xffdfa8,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.0,
    })
  );

  const doorLacqueredMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xece6dc,
      roughness: 0.36,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const doorInlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8bfb0,
      roughness: 0.48,
      metalness: 0.06,
    })
  );

  const spaTowelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2ede4,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const amberBottleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x854d0e,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.86,
    })
  );

  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.48,
      metalness: 0.55,
    })
  );

  const thresholdStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: thresholdStoneTex,
      roughness: 0.32,
      metalness: 0.05,
    })
  );

  const windowSkyBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: daylightSkyTex,
      side: THREE.DoubleSide,
    })
  );

  // #region Banheiro Spa - Conexao Textura Real vidro_spa.webp (Janela e Paisagem)
  // Fallback procedural daylightSkyTex mantido ativo imediatamente ate a imagem carregar
  const bs_win_frosted_glass_mat = frostedWindowGlassMat;
  bs_win_frosted_glass_mat.userData.bs_win_frosted_glass_mat = true;

  loadSafeRoomTexture(
    VIDRO_SPA_TEXTURE_URL,
    (tex) => {
      if (group.children.length === 0 && !group.parent) {
        tex.dispose();
        return;
      }
      trackTex(tex);
      windowSkyBackdropMat.map = tex;
      windowSkyBackdropMat.needsUpdate = true;
      // Garante que a vista real (vidro_spa.webp) apareca nitidamente atraves da janela
      frostedWindowGlassMat.opacity = 0.16;
      frostedWindowGlassMat.roughness = 0.06;
      frostedWindowGlassMat.needsUpdate = true;
    },
    'vidro_spa.webp'
  );
  // #endregion

  const steamMat = trackMat(
    new THREE.PointsMaterial({
      map: steamTex,
      color: '#f8fafc',
      size: 0.095,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Helper interno de construcao de caixas arquitetonicas
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name: string,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PAREDES INTERNAS HERMETICAS NOS 4 LADOS (4.00m x 4.00m x 2.80m, DoubleSide)
  //    Quinas com sobreposicao dupla de 12cm + altura estendida [-0.04, 2.86]
  //    para vedacao absoluta sem vazamento de fundo.
  // =========================================================================
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'bs_walls_hermetic_shell';
  group.add(wallsGroup);

  const wallFullH = BS_ROOM_HEIGHT + 0.10; // de y = -0.04 ate y = 2.86
  const wallCenterY = -0.04 + wallFullH * 0.5;
  const wallSpanTotal = BS_ROOM_WIDTH + (BS_WALL_THICKNESS + BS_CORNER_OVERLAP) * 2;
  const southZ = BS_HALF_D + BS_WALL_THICKNESS * 0.5;
  const northZ = -BS_HALF_D - BS_WALL_THICKNESS * 0.5;
  const westX = -BS_HALF_W - BS_WALL_THICKNESS * 0.5;
  const eastX = BS_HALF_W + BS_WALL_THICKNESS * 0.5;

  // #region Banheiro Suite 16m2 - Portal Aberto Sul (+Z), Soleira de Pedra/Fita Azul e Hall Seco de Entrada
  const bsPortalHeaderH = BS_ROOM_HEIGHT + 0.06 - BS_PORTAL_HEAD_Y;
  const bsPortalPierSpanW = BS_PORTAL_PIER_W + BS_WALL_THICKNESS + BS_CORNER_OVERLAP;
  const bsSouthOuterMinX = -BS_HALF_W - BS_WALL_THICKNESS - BS_CORNER_OVERLAP;
  const bsSouthOuterMaxX = BS_HALF_W + BS_WALL_THICKNESS + BS_CORNER_OVERLAP;

  addBox(
    wallsGroup,
    bsPortalPierSpanW,
    wallFullH,
    BS_WALL_THICKNESS,
    bsSouthOuterMinX + bsPortalPierSpanW * 0.5,
    wallCenterY,
    southZ,
    wallPorcelainMat,
    'bs_wall_south_portal_west_pier'
  );
  addBox(
    wallsGroup,
    bsPortalPierSpanW,
    wallFullH,
    BS_WALL_THICKNESS,
    bsSouthOuterMaxX - bsPortalPierSpanW * 0.5,
    wallCenterY,
    southZ,
    wallPorcelainMat,
    'bs_wall_south_portal_east_pier'
  );
  addBox(
    wallsGroup,
    BS_PORTAL_OPEN_W + 0.06,
    bsPortalHeaderH,
    BS_WALL_THICKNESS,
    0,
    BS_PORTAL_HEAD_Y + bsPortalHeaderH * 0.5,
    southZ,
    wallPorcelainMat,
    'bs_wall_south_portal_header'
  );

  // Mochetas / Batentes internos do portal aberto em madeira nobre (THREE.DoubleSide, sem colisor no vao)
  const bsJambD = BS_WALL_THICKNESS + 0.024;
  const bsJambT = 0.032;
  addBox(
    wallsGroup,
    bsJambT,
    BS_PORTAL_HEAD_Y,
    bsJambD,
    -BS_PORTAL_OPEN_W * 0.5 + bsJambT * 0.5,
    BS_PORTAL_HEAD_Y * 0.5,
    southZ,
    freijoWoodMat,
    'bs_portal_jamb_west'
  );
  addBox(
    wallsGroup,
    bsJambT,
    BS_PORTAL_HEAD_Y,
    bsJambD,
    BS_PORTAL_OPEN_W * 0.5 - bsJambT * 0.5,
    BS_PORTAL_HEAD_Y * 0.5,
    southZ,
    freijoWoodMat,
    'bs_portal_jamb_east'
  );
  addBox(
    wallsGroup,
    BS_PORTAL_OPEN_W,
    bsJambT,
    bsJambD,
    0,
    BS_PORTAL_HEAD_Y - bsJambT * 0.5,
    southZ,
    freijoWoodMat,
    'bs_portal_jamb_top'
  );

  // Soleira de granito Sao Gabriel + Fita Crepe Azul de Contencao demarcando o limite exato dos 16.0 m²
  const bsThresholdStone = addBox(
    wallsGroup,
    BS_PORTAL_OPEN_W,
    0.006,
    BS_WALL_THICKNESS + 0.04,
    0,
    0.0048,
    BS_HALF_D + 0.02,
    thresholdStoneMat,
    'bs_portal_threshold_stone',
    false,
    true
  );
  bsThresholdStone.raycast = () => {};

  const bsThresholdBlueTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const bsThresholdTape = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(BS_PORTAL_OPEN_W, 0.042)),
    bsThresholdBlueTapeMat
  );
  bsThresholdTape.name = 'bs_portal_threshold_blue_tape';
  bsThresholdTape.rotation.x = -Math.PI * 0.5;
  bsThresholdTape.position.set(0, 0.0084, BS_HALF_D - 0.018);
  bsThresholdTape.receiveShadow = true;
  bsThresholdTape.raycast = () => {};
  wallsGroup.add(bsThresholdTape);

  // Hall / Corredor Seco de Entrada da Suite (z in [+2.00, +4.40], x in [-2.00, +2.00])
  const bsDryRecessGroup = new THREE.Group();
  bsDryRecessGroup.name = 'bs_dry_recess_entry_hall_group';
  group.add(bsDryRecessGroup);

  const bsRecessCenterZ = BS_RECESS_MIN_Z + BS_RECESS_DEPTH * 0.5; // +3.20
  const bsRecessBackZ = BS_RECESS_MAX_Z + BS_WALL_THICKNESS * 0.5;
  const bsRecessFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6cfc2,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const bsDryFloorMesh = addBox(
    bsDryRecessGroup,
    BS_ROOM_WIDTH,
    0.04,
    BS_RECESS_DEPTH,
    0,
    -0.0152,
    bsRecessCenterZ,
    bsRecessFloorMat,
    'bs_dry_recess_secondary_floor',
    false,
    true
  );
  bsDryFloorMesh.raycast = () => {};

  const bsDryCeilingMesh = addBox(
    bsDryRecessGroup,
    wallSpanTotal,
    0.14,
    BS_RECESS_DEPTH + BS_WALL_THICKNESS * 2,
    0,
    BS_ROOM_HEIGHT + 0.07,
    bsRecessCenterZ,
    ceilingMat,
    'bs_dry_recess_ceiling',
    false,
    true
  );
  bsDryCeilingMesh.raycast = () => {};

  addBox(
    bsDryRecessGroup,
    wallSpanTotal,
    wallFullH,
    BS_WALL_THICKNESS,
    0,
    wallCenterY,
    bsRecessBackZ,
    wallPorcelainMat,
    'bs_dry_recess_back_wall'
  );
  addBox(
    bsDryRecessGroup,
    BS_WALL_THICKNESS,
    wallFullH,
    BS_RECESS_DEPTH + BS_WALL_THICKNESS * 2,
    westX,
    wallCenterY,
    bsRecessCenterZ,
    wallPorcelainMat,
    'bs_dry_recess_west_wall'
  );
  addBox(
    bsDryRecessGroup,
    BS_WALL_THICKNESS,
    wallFullH,
    BS_RECESS_DEPTH + BS_WALL_THICKNESS * 2,
    eastX,
    wallCenterY,
    bsRecessCenterZ,
    wallPorcelainMat,
    'bs_dry_recess_east_wall'
  );

  // Rodapes e vedacao hermetica das quinas do Hall Seco
  addBox(
    bsDryRecessGroup,
    BS_ROOM_WIDTH,
    0.10,
    0.018,
    0,
    0.05,
    BS_RECESS_MAX_Z - 0.009,
    thresholdStoneMat,
    'bs_dry_recess_baseboard_south',
    false,
    true
  );
  addBox(
    bsDryRecessGroup,
    0.018,
    0.10,
    BS_RECESS_DEPTH,
    -BS_HALF_W + 0.009,
    0.05,
    bsRecessCenterZ,
    thresholdStoneMat,
    'bs_dry_recess_baseboard_west',
    false,
    true
  );
  addBox(
    bsDryRecessGroup,
    0.018,
    0.10,
    BS_RECESS_DEPTH,
    BS_HALF_W - 0.009,
    0.05,
    bsRecessCenterZ,
    thresholdStoneMat,
    'bs_dry_recess_baseboard_east',
    false,
    true
  );

  for (const [rcx, rcz, rtag] of [
    [-BS_HALF_W - BS_WALL_THICKNESS * 0.5, BS_RECESS_MAX_Z + BS_WALL_THICKNESS * 0.5, 'sw_ext'],
    [BS_HALF_W + BS_WALL_THICKNESS * 0.5, BS_RECESS_MAX_Z + BS_WALL_THICKNESS * 0.5, 'se_ext'],
  ] as const) {
    const rSeal = addBox(
      bsDryRecessGroup,
      BS_WALL_THICKNESS + BS_CORNER_OVERLAP,
      wallFullH + 0.08,
      BS_WALL_THICKNESS + BS_CORNER_OVERLAP,
      rcx,
      wallCenterY,
      rcz,
      exteriorSealerMat,
      `bs_dry_recess_corner_seal_${rtag}`,
      false,
      false
    );
    rSeal.raycast = () => {};
  }

  const bsRecessLight = new THREE.PointLight(0xfff4e0, 0.88, 6.2, 1.55);
  bsRecessLight.name = 'bs_dry_recess_ceiling_light';
  bsRecessLight.position.set(0, BS_ROOM_HEIGHT - 0.16, bsRecessCenterZ);
  bsDryRecessGroup.add(bsRecessLight);
  // #endregion

  // Parede Oeste (-X) totalmente fechada com transpasse nas duas quinas oeste
  addBox(
    wallsGroup,
    BS_WALL_THICKNESS,
    wallFullH,
    wallSpanTotal,
    westX,
    wallCenterY,
    0,
    wallPorcelainMat,
    'bs_wall_west_closed'
  );

  // Parede Norte (-Z) com abertura real da janela basculante alta (x in [0.14, 1.50], y in [1.72, 2.38])
  const winMinX = BS_WIN_CENTER_X - BS_WIN_WIDTH * 0.5; // +0.14
  const winMaxX = BS_WIN_CENTER_X + BS_WIN_WIDTH * 0.5; // +1.50
  const northOuterMinX = -BS_HALF_W - BS_WALL_THICKNESS - BS_CORNER_OVERLAP; // -2.28
  const northOuterMaxX = BS_HALF_W + BS_WALL_THICKNESS + BS_CORNER_OVERLAP; // +2.28

  const northLeftW = winMinX - northOuterMinX;
  const northRightW = northOuterMaxX - winMaxX;
  const apronH = BS_WIN_SILL_Y + 0.04; // de y = -0.04 ate BS_WIN_SILL_Y
  const headerH = BS_ROOM_HEIGHT + 0.06 - BS_WIN_HEAD_Y; // de BS_WIN_HEAD_Y ate y = 2.86

  addBox(
    wallsGroup,
    northLeftW,
    wallFullH,
    BS_WALL_THICKNESS,
    northOuterMinX + northLeftW * 0.5,
    wallCenterY,
    northZ,
    wallPorcelainMat,
    'bs_wall_north_left_pier'
  );
  addBox(
    wallsGroup,
    northRightW,
    wallFullH,
    BS_WALL_THICKNESS,
    winMaxX + northRightW * 0.5,
    wallCenterY,
    northZ,
    wallPorcelainMat,
    'bs_wall_north_right_pier'
  );
  addBox(
    wallsGroup,
    BS_WIN_WIDTH + 0.04,
    apronH,
    BS_WALL_THICKNESS,
    BS_WIN_CENTER_X,
    -0.04 + apronH * 0.5,
    northZ,
    wallPorcelainMat,
    'bs_wall_north_window_apron'
  );
  addBox(
    wallsGroup,
    BS_WIN_WIDTH + 0.04,
    headerH,
    BS_WALL_THICKNESS,
    BS_WIN_CENTER_X,
    BS_WIN_HEAD_Y + headerH * 0.5,
    northZ,
    wallPorcelainMat,
    'bs_wall_north_window_header'
  );

  // Parede Leste (+X) com abertura da porta de entrada (z in [0.87, 1.73], y in [0, 2.12])
  const doorMinZ = BS_DOOR_CENTER_Z - BS_DOOR_WIDTH * 0.5; // +0.87
  const doorMaxZ = BS_DOOR_CENTER_Z + BS_DOOR_WIDTH * 0.5; // +1.73
  const eastOuterMinZ = -BS_HALF_D - BS_WALL_THICKNESS - BS_CORNER_OVERLAP; // -2.28
  const eastOuterMaxZ = BS_HALF_D + BS_WALL_THICKNESS + BS_CORNER_OVERLAP; // +2.28

  const eastNorthD = doorMinZ - eastOuterMinZ;
  const eastSouthD = eastOuterMaxZ - doorMaxZ;
  const doorHeaderH = BS_ROOM_HEIGHT + 0.06 - BS_DOOR_HEIGHT;

  addBox(
    wallsGroup,
    BS_WALL_THICKNESS,
    wallFullH,
    eastNorthD,
    eastX,
    wallCenterY,
    eastOuterMinZ + eastNorthD * 0.5,
    wallPorcelainMat,
    'bs_wall_east_north_pier'
  );
  addBox(
    wallsGroup,
    BS_WALL_THICKNESS,
    wallFullH,
    eastSouthD,
    eastX,
    wallCenterY,
    doorMaxZ + eastSouthD * 0.5,
    wallPorcelainMat,
    'bs_wall_east_south_pier'
  );
  addBox(
    wallsGroup,
    BS_WALL_THICKNESS,
    doorHeaderH,
    BS_DOOR_WIDTH + 0.04,
    eastX,
    BS_DOOR_HEIGHT + doorHeaderH * 0.5,
    BS_DOOR_CENTER_Z,
    wallPorcelainMat,
    'bs_wall_east_door_header'
  );

  // Fechamento opaco de vedacao atras da folha da porta fechada (zero vazamento de fundo)
  const doorBackSeal = addBox(
    wallsGroup,
    0.04,
    BS_DOOR_HEIGHT + 0.16,
    BS_DOOR_WIDTH + 0.16,
    BS_HALF_W + BS_WALL_THICKNESS + 0.02,
    (BS_DOOR_HEIGHT + 0.16) * 0.5 - 0.04,
    BS_DOOR_CENTER_Z,
    exteriorSealerMat,
    'bs_wall_east_door_back_seal',
    false,
    false
  );
  doorBackSeal.raycast = () => {};

  // Pilares de travamento de quina externos (garantia absoluta contra frestas diagonais)
  const cornerPostSize = BS_WALL_THICKNESS + BS_CORNER_OVERLAP;
  const cornerCoords: readonly [number, number, string][] = [
    [-BS_HALF_W - cornerPostSize * 0.5 + 0.01, -BS_HALF_D - cornerPostSize * 0.5 + 0.01, 'nw'],
    [BS_HALF_W + cornerPostSize * 0.5 - 0.01, -BS_HALF_D - cornerPostSize * 0.5 + 0.01, 'ne'],
    [-BS_HALF_W - cornerPostSize * 0.5 + 0.01, BS_HALF_D + cornerPostSize * 0.5 - 0.01, 'sw'],
    [BS_HALF_W + cornerPostSize * 0.5 - 0.01, BS_HALF_D + cornerPostSize * 0.5 - 0.01, 'se'],
  ];
  for (let i = 0; i < cornerCoords.length; i++) {
    const [cx, cz, tag] = cornerCoords[i];
    const post = addBox(
      wallsGroup,
      cornerPostSize,
      wallFullH + 0.08,
      cornerPostSize,
      cx,
      wallCenterY,
      cz,
      exteriorSealerMat,
      `bs_corner_seal_${tag}`,
      false,
      false
    );
    post.raycast = () => {};
  }

  // =========================================================================
  // 2. TETO REBAIXADO EM GESSO + SANCA ILUMINADA + 4 SPOTS LED EMBUTIDOS
  // =========================================================================
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'bs_ceiling_cove_and_spots';
  group.add(ceilingGroup);

  // Laje superior estendida alem de todas as paredes (vedacao hermetica superior)
  addBox(
    ceilingGroup,
    wallSpanTotal + 0.12,
    0.14,
    wallSpanTotal + 0.12,
    0,
    BS_ROOM_HEIGHT + 0.07,
    0,
    ceilingMat,
    'bs_ceiling_slab',
    false,
    true
  );

  // Tabica / sanca perimetral em gesso com fita LED indireta morna
  const dropCeilingY = BS_ROOM_HEIGHT - 0.07;
  const coveInset = 0.16;
  const dropW = BS_ROOM_WIDTH - coveInset * 2;
  const dropD = BS_ROOM_DEPTH - coveInset * 2;
  addBox(
    ceilingGroup,
    dropW,
    0.055,
    dropD,
    0,
    dropCeilingY,
    0,
    ceilingMat,
    'bs_ceiling_gypsum_drop',
    false,
    true
  );

  // Filetes luminosos da sanca nos 4 lados do rebaixo
  const ledStripH = 0.014;
  const ledStripT = 0.018;
  addBox(ceilingGroup, dropW - 0.04, ledStripH, ledStripT, 0, dropCeilingY + 0.032, -dropD * 0.5 - 0.008, ceilingCoveEmissiveMat, 'bs_cove_led_n', false, false);
  addBox(ceilingGroup, dropW - 0.04, ledStripH, ledStripT, 0, dropCeilingY + 0.032, dropD * 0.5 + 0.008, ceilingCoveEmissiveMat, 'bs_cove_led_s', false, false);
  addBox(ceilingGroup, ledStripT, ledStripH, dropD - 0.04, -dropW * 0.5 - 0.008, dropCeilingY + 0.032, 0, ceilingCoveEmissiveMat, 'bs_cove_led_w', false, false);
  addBox(ceilingGroup, ledStripT, ledStripH, dropD - 0.04, dropW * 0.5 + 0.008, dropCeilingY + 0.032, 0, ceilingCoveEmissiveMat, 'bs_cove_led_e', false, false);

  // 4 spots embutidos arquitetonicos no forro rebaixado
  const spotBezelGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20));
  const spotLensGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 20));
  const spotCoords: readonly [number, number][] = [
    [-0.95, -0.95],
    [0.95, -0.95],
    [-0.95, 0.95],
    [0.95, 0.95],
  ];
  for (let i = 0; i < spotCoords.length; i++) {
    const [sx, sz] = spotCoords[i];
    const bezel = new THREE.Mesh(spotBezelGeo, brushedGoldMat);
    bezel.name = `bs_ceiling_spot_bezel_${i}`;
    bezel.position.set(sx, dropCeilingY - 0.03, sz);
    const lens = new THREE.Mesh(spotLensGeo, ceilingCoveEmissiveMat);
    lens.name = `bs_ceiling_spot_lens_${i}`;
    lens.position.set(sx, dropCeilingY - 0.032, sz);
    ceilingGroup.add(bezel, lens);
  }

  // =========================================================================
  // 3. RECUO DE BOX WALK-IN (x in [-2.00, -0.35], z in [-2.00, -0.75])
  //    Parede ripada travertino com nicho iluminado, ducha teto + coluna,
  //    ralo linear inox, soleira baixa e painel de vidro temperado + dourado
  // =========================================================================
  const showerBoxGroup = new THREE.Group();
  showerBoxGroup.name = 'bs_shower_recess_group';
  group.add(showerBoxGroup);

  // 3A. Painel de pedra travertino ripado na parede norte do box com recorte de nicho embutido
  const boxPanelDepth = 0.048;
  const boxPanelZ = BS_BOX_MIN_Z + boxPanelDepth * 0.5;
  const nicheCenterX = -1.22;
  const nicheW = 0.68;
  const nicheH = 0.34;
  const nicheBottomY = 1.16;
  const nicheTopY = nicheBottomY + nicheH; // 1.50
  const nicheMinX = nicheCenterX - nicheW * 0.5; // -1.56
  const nicheMaxX = nicheCenterX + nicheW * 0.5; // -0.88
  const boxBackEndX = BS_BOX_MAX_X - BS_BOX_PILASTER_W; // -0.43

  const panelLeftW = nicheMinX - BS_BOX_MIN_X; // 0.44
  const panelRightW = boxBackEndX - nicheMaxX; // 0.45
  const panelTopH = BS_ROOM_HEIGHT - nicheTopY;

  addBox(
    showerBoxGroup,
    panelLeftW,
    BS_ROOM_HEIGHT,
    boxPanelDepth,
    BS_BOX_MIN_X + panelLeftW * 0.5,
    BS_ROOM_HEIGHT * 0.5,
    boxPanelZ,
    boxAccentWallMat,
    'bs_box_accent_left'
  );
  addBox(
    showerBoxGroup,
    panelRightW,
    BS_ROOM_HEIGHT,
    boxPanelDepth,
    nicheMaxX + panelRightW * 0.5,
    BS_ROOM_HEIGHT * 0.5,
    boxPanelZ,
    boxAccentWallMat,
    'bs_box_accent_right'
  );
  addBox(
    showerBoxGroup,
    nicheW,
    nicheBottomY,
    boxPanelDepth,
    nicheCenterX,
    nicheBottomY * 0.5,
    boxPanelZ,
    boxAccentWallMat,
    'bs_box_accent_below_niche'
  );
  addBox(
    showerBoxGroup,
    nicheW,
    panelTopH,
    boxPanelDepth,
    nicheCenterX,
    nicheTopY + panelTopH * 0.5,
    boxPanelZ,
    boxAccentWallMat,
    'bs_box_accent_above_niche'
  );

  // Moldura em quartzo branco + fita LED quente + 3 frascos spa dentro do nicho embutido
  const nicheTrimT = 0.016;
  const nicheInnerD = boxPanelDepth + 0.012;
  addBox(showerBoxGroup, nicheW, nicheTrimT, nicheInnerD, nicheCenterX, nicheBottomY + nicheTrimT * 0.5, BS_BOX_MIN_Z + nicheInnerD * 0.5, quartzCounterMat, 'bs_box_niche_shelf_bot');
  addBox(showerBoxGroup, nicheW, nicheTrimT, nicheInnerD, nicheCenterX, nicheTopY - nicheTrimT * 0.5, BS_BOX_MIN_Z + nicheInnerD * 0.5, quartzCounterMat, 'bs_box_niche_shelf_top');
  addBox(showerBoxGroup, nicheTrimT, nicheH, nicheInnerD, nicheMinX + nicheTrimT * 0.5, nicheBottomY + nicheH * 0.5, BS_BOX_MIN_Z + nicheInnerD * 0.5, quartzCounterMat, 'bs_box_niche_side_l');
  addBox(showerBoxGroup, nicheTrimT, nicheH, nicheInnerD, nicheMaxX - nicheTrimT * 0.5, nicheBottomY + nicheH * 0.5, BS_BOX_MIN_Z + nicheInnerD * 0.5, quartzCounterMat, 'bs_box_niche_side_r');
  addBox(showerBoxGroup, nicheW - 0.05, 0.008, 0.012, nicheCenterX, nicheTopY - nicheTrimT - 0.004, BS_BOX_MIN_Z + 0.02, mirrorBacklightMat, 'bs_box_niche_led_strip', false, false);

  // Frascos minimalistas de shampoo/condicionador no nicho
  const bottleBodyGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.145, 14));
  const bottleNeckGeo = trackGeo(new THREE.CylinderGeometry(0.010, 0.013, 0.032, 12));
  const bottlePumpGeo = trackGeo(new THREE.BoxGeometry(0.034, 0.008, 0.010));
  for (let b = 0; b < 3; b++) {
    const bx = nicheCenterX - 0.18 + b * 0.14;
    const by = nicheBottomY + nicheTrimT;
    const bz = BS_BOX_MIN_Z + 0.032;
    const bMat = b === 1 ? ceramicFixtureMat : amberBottleMat;
    const body = new THREE.Mesh(bottleBodyGeo, bMat);
    body.name = `bs_niche_bottle_body_${b}`;
    body.position.set(bx, by + 0.0725, bz);
    const neck = new THREE.Mesh(bottleNeckGeo, brushedGoldMat);
    neck.position.set(bx, by + 0.158, bz);
    const pump = new THREE.Mesh(bottlePumpGeo, brushedGoldMat);
    pump.position.set(bx + 0.012, by + 0.172, bz);
    showerBoxGroup.add(body, neck, pump);
  }

  // 3B. Mocheta arquitetonica na borda leste do box (x in [-0.43, -0.35], z in [-2.00, -1.62])
  addBox(
    showerBoxGroup,
    BS_BOX_PILASTER_W,
    BS_ROOM_HEIGHT,
    BS_BOX_PILASTER_D,
    BS_BOX_MAX_X - BS_BOX_PILASTER_W * 0.5,
    BS_ROOM_HEIGHT * 0.5,
    BS_BOX_MIN_Z + BS_BOX_PILASTER_D * 0.5,
    wallPorcelainMat,
    'bs_box_east_pilaster'
  );

  // 3C. Ducha de teto quadrada (rain shower) + misturador monocomando + ducha higienica de mao
  const rainHeadX = -1.22;
  const rainHeadZ = -1.42;
  const rainPipe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 14)),
    brushedGoldMat
  );
  rainPipe.name = 'bs_rain_shower_stem';
  rainPipe.position.set(rainHeadX, dropCeilingY - 0.095, rainHeadZ);
  showerBoxGroup.add(rainPipe);
  addBox(showerBoxGroup, 0.30, 0.016, 0.30, rainHeadX, dropCeilingY - 0.165, rainHeadZ, brushedGoldMat, 'bs_rain_shower_head');
  addBox(showerBoxGroup, 0.26, 0.006, 0.26, rainHeadX, dropCeilingY - 0.176, rainHeadZ, brushedStainlessMat, 'bs_rain_shower_nozzle_plate', false, false);

  // Misturador monocomando e registro na parede oeste (-X) dentro do box
  const valveZ = -1.42;
  addBox(showerBoxGroup, 0.018, 0.16, 0.12, BS_BOX_MIN_X + 0.009, 1.12, valveZ, brushedGoldMat, 'bs_shower_mixer_plate');
  const mixerKnob = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.055, 16)),
    brushedGoldMat
  );
  mixerKnob.rotation.z = Math.PI * 0.5;
  mixerKnob.position.set(BS_BOX_MIN_X + 0.042, 1.12, valveZ);
  showerBoxGroup.add(mixerKnob);
  addBox(showerBoxGroup, 0.016, 0.016, 0.085, BS_BOX_MIN_X + 0.068, 1.12, valveZ + 0.028, brushedGoldMat, 'bs_shower_mixer_lever');

  // Barra deslizante + chuveirinho manual com mangueira curva (TubeGeometry)
  const slideRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.68, 12)),
    brushedGoldMat
  );
  slideRail.position.set(BS_BOX_MIN_X + 0.058, 1.56, valveZ + 0.22);
  showerBoxGroup.add(slideRail);
  addBox(showerBoxGroup, 0.06, 0.024, 0.024, BS_BOX_MIN_X + 0.03, 1.88, valveZ + 0.22, brushedGoldMat, 'bs_slide_rail_top_bracket');
  addBox(showerBoxGroup, 0.06, 0.024, 0.024, BS_BOX_MIN_X + 0.03, 1.24, valveZ + 0.22, brushedGoldMat, 'bs_slide_rail_bot_bracket');

  const handWand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.012, 0.21, 14)),
    brushedGoldMat
  );
  handWand.rotation.z = -0.32;
  handWand.position.set(BS_BOX_MIN_X + 0.092, 1.66, valveZ + 0.22);
  showerBoxGroup.add(handWand);

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(BS_BOX_MIN_X + 0.025, 1.02, valveZ + 0.16),
    new THREE.Vector3(BS_BOX_MIN_X + 0.085, 0.72, valveZ + 0.19),
    new THREE.Vector3(BS_BOX_MIN_X + 0.105, 1.12, valveZ + 0.22),
    new THREE.Vector3(BS_BOX_MIN_X + 0.065, 1.56, valveZ + 0.22),
  ]);
  const showerHose = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(hoseCurve, 24, 0.007, 8, false)),
    brushedGoldMat
  );
  showerHose.name = 'bs_hand_shower_hose';
  showerBoxGroup.add(showerHose);

  // 3D. Ralo linear em aco inox rente ao piso (preservando o piso receptor de resina!)
  const linearDrainFrame = addBox(
    showerBoxGroup,
    0.82,
    0.004,
    0.068,
    nicheCenterX,
    0.002,
    BS_BOX_MIN_Z + 0.16,
    brushedStainlessMat,
    'bs_box_linear_drain_frame',
    false,
    true
  );
  linearDrainFrame.raycast = () => {};
  const linearDrainSlot = addBox(
    showerBoxGroup,
    0.76,
    0.005,
    0.044,
    nicheCenterX,
    0.0025,
    BS_BOX_MIN_Z + 0.16,
    darkMetalMat,
    'bs_box_linear_drain_slot',
    false,
    false
  );
  linearDrainSlot.raycast = () => {};

  // 3E. Soleira baixa de quartzo sob o painel fixo + painel de vidro temperado + perfis dourados
  const glassSpanW = BS_BOX_GLASS_END_X - BS_BOX_MIN_X; // 1.00m
  const glassCenterX = BS_BOX_MIN_X + glassSpanW * 0.5; // -1.50
  const curbMesh = addBox(
    showerBoxGroup,
    glassSpanW + 0.02,
    BS_BOX_CURB_HEIGHT,
    0.075,
    glassCenterX,
    BS_BOX_CURB_HEIGHT * 0.5,
    BS_BOX_MAX_Z,
    quartzCounterMat,
    'bs_box_curb_threshold',
    false,
    true
  );
  curbMesh.raycast = () => {};

  // Perfis U em aluminio champagne/dourado escovado (base, parede oeste, barra estabilizadora superior)
  addBox(showerBoxGroup, glassSpanW, 0.024, 0.026, glassCenterX, BS_BOX_CURB_HEIGHT + 0.012, BS_BOX_MAX_Z, brushedGoldMat, 'bs_box_glass_channel_bottom');
  addBox(showerBoxGroup, 0.024, BS_BOX_GLASS_HEIGHT, 0.026, BS_BOX_MIN_X + 0.012, BS_BOX_CURB_HEIGHT + BS_BOX_GLASS_HEIGHT * 0.5, BS_BOX_MAX_Z, brushedGoldMat, 'bs_box_glass_channel_wall');
  addBox(showerBoxGroup, 0.018, BS_BOX_GLASS_HEIGHT, 0.022, BS_BOX_GLASS_END_X - 0.009, BS_BOX_CURB_HEIGHT + BS_BOX_GLASS_HEIGHT * 0.5, BS_BOX_MAX_Z, brushedGoldMat, 'bs_box_glass_edge_trim');
  addBox(showerBoxGroup, BS_BOX_MAX_X - BS_BOX_MIN_X, 0.024, 0.024, (BS_BOX_MIN_X + BS_BOX_MAX_X) * 0.5, BS_BOX_CURB_HEIGHT + BS_BOX_GLASS_HEIGHT + 0.012, BS_BOX_MAX_Z, brushedGoldMat, 'bs_box_top_stabilizer_bar');

  const showerGlassMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(glassSpanW - 0.03, BS_BOX_GLASS_HEIGHT - 0.02, 0.010)),
    showerGlassMat
  );
  showerGlassMesh.name = 'bs_box_tempered_glass_panel';
  showerGlassMesh.position.set(
    glassCenterX,
    BS_BOX_CURB_HEIGHT + BS_BOX_GLASS_HEIGHT * 0.5,
    BS_BOX_MAX_Z
  );
  showerGlassMesh.renderOrder = 3;
  showerBoxGroup.add(showerGlassMesh);

  // =========================================================================
  // 4. BANCADA DA PIA DUPLA PREMIUM + ESPELHO RETROILUMINADO (PAREDE LESTE +X)
  // =========================================================================
  const vanityGroup = new THREE.Group();
  vanityGroup.name = 'bs_double_vanity_group';
  group.add(vanityGroup);

  const vanityW = BS_VANITY_MAX_Z - BS_VANITY_MIN_Z; // 1.90m ao longo de Z
  const vanityD = BS_VANITY_MAX_X - BS_VANITY_MIN_X; // 0.58m ao longo de X
  const vanityCenterZ = (BS_VANITY_MIN_Z + BS_VANITY_MAX_Z) * 0.5; // -0.50
  const vanityCenterX = (BS_VANITY_MIN_X + BS_VANITY_MAX_X) * 0.5; // +1.71
  const cabinetH = BS_VANITY_TOP_Y - BS_VANITY_SLAB_THICKNESS - BS_VANITY_CABINET_BOTTOM_Y; // 0.54m

  // 4A. Gabinete suspenso em madeira freijo + ripado frontal em InstancedMesh
  addBox(
    vanityGroup,
    vanityD - 0.04,
    cabinetH,
    vanityW - 0.04,
    vanityCenterX + 0.02,
    BS_VANITY_CABINET_BOTTOM_Y + cabinetH * 0.5,
    vanityCenterZ,
    freijoWoodMat,
    'bs_vanity_cabinet_core'
  );

  // Friso sombreado superior e divisoria central das gavetas
  addBox(vanityGroup, 0.016, 0.016, vanityW - 0.04, BS_VANITY_MIN_X + 0.026, BS_VANITY_CABINET_BOTTOM_Y + cabinetH - 0.008, vanityCenterZ, freijoDarkRecessMat, 'bs_vanity_shadow_gap_top');
  addBox(vanityGroup, 0.018, 0.014, vanityW - 0.04, BS_VANITY_MIN_X + 0.018, BS_VANITY_CABINET_BOTTOM_Y + cabinetH * 0.5, vanityCenterZ, brushedGoldMat, 'bs_vanity_drawer_gold_trim');

  // Ripas verticais frontais do gabinete (InstancedMesh para zero overhead de draw calls)
  const slatCount = 38;
  const slatStepZ = (vanityW - 0.08) / slatCount;
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.018, cabinetH - 0.03, slatStepZ * 0.58));
  const slatsInstanced = new THREE.InstancedMesh(slatGeo, freijoWoodMat, slatCount);
  slatsInstanced.name = 'bs_vanity_fluted_slats_instanced';
  slatsInstanced.castShadow = true;
  slatsInstanced.receiveShadow = true;
  const slatMatrix = new THREE.Matrix4();
  const slatStartZ = BS_VANITY_MIN_Z + 0.04 + slatStepZ * 0.5;
  for (let i = 0; i < slatCount; i++) {
    slatMatrix.makeTranslation(
      BS_VANITY_MIN_X + 0.018,
      BS_VANITY_CABINET_BOTTOM_Y + cabinetH * 0.5,
      slatStartZ + i * slatStepZ
    );
    slatsInstanced.setMatrixAt(i, slatMatrix);
  }
  slatsInstanced.instanceMatrix.needsUpdate = true;
  slatsInstanced.computeBoundingSphere();
  vanityGroup.add(slatsInstanced);

  // Fita LED quente discreta sob o gabinete suspenso
  addBox(
    vanityGroup,
    0.022,
    0.010,
    vanityW - 0.16,
    vanityCenterX + 0.08,
    BS_VANITY_CABINET_BOTTOM_Y - 0.005,
    vanityCenterZ,
    mirrorBacklightMat,
    'bs_vanity_under_led',
    false,
    false
  );

  // 4B. Tampo esculpido em quartzo Calacatta + frontao (backsplash) na parede leste
  addBox(
    vanityGroup,
    vanityD,
    BS_VANITY_SLAB_THICKNESS,
    vanityW,
    vanityCenterX,
    BS_VANITY_TOP_Y - BS_VANITY_SLAB_THICKNESS * 0.5,
    vanityCenterZ,
    quartzCounterMat,
    'bs_vanity_quartz_countertop'
  );
  addBox(
    vanityGroup,
    0.024,
    0.11,
    vanityW,
    BS_VANITY_MAX_X - 0.012,
    BS_VANITY_TOP_Y + 0.055,
    vanityCenterZ,
    quartzCounterMat,
    'bs_vanity_quartz_backsplash'
  );

  // 4C. Duas cubas de apoio em porcelana branca + torneiras altas douradas escovadas
  const basinOuterGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.175, 0.135, 24));
  const basinInnerGeo = trackGeo(new THREE.CylinderGeometry(0.198, 0.155, 0.032, 24));
  const drainDiscGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 16));
  const faucetStemGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.021, 0.25, 16));
  const faucetSpoutGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.012, 0.135, 14));
  const faucetBaseGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.012, 16));

  const sinkZPositions: readonly number[] = [vanityCenterZ - 0.48, vanityCenterZ + 0.48];
  for (let s = 0; s < sinkZPositions.length; s++) {
    const sz = sinkZPositions[s];
    const sinkX = vanityCenterX - 0.03;

    // Cuba ovalada (escala em Z para formato eliptico sofisticado)
    const basinOuter = new THREE.Mesh(basinOuterGeo, ceramicFixtureMat);
    basinOuter.name = `bs_vanity_basin_${s}`;
    basinOuter.scale.set(0.84, 1.0, 1.18);
    basinOuter.position.set(sinkX, BS_VANITY_TOP_Y + 0.0675, sz);
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    vanityGroup.add(basinOuter);

    const basinRecess = new THREE.Mesh(basinInnerGeo, doorInlayMat);
    basinRecess.scale.set(0.84, 1.0, 1.18);
    basinRecess.position.set(sinkX, BS_VANITY_TOP_Y + 0.122, sz);
    vanityGroup.add(basinRecess);

    const drainDisc = new THREE.Mesh(drainDiscGeo, brushedGoldMat);
    drainDisc.position.set(sinkX, BS_VANITY_TOP_Y + 0.137, sz);
    vanityGroup.add(drainDisc);

    // Torneira monocomando alta dourada escovada atras da cuba
    const faucetX = BS_VANITY_MAX_X - 0.11;
    const fBase = new THREE.Mesh(faucetBaseGeo, brushedGoldMat);
    fBase.position.set(faucetX, BS_VANITY_TOP_Y + 0.006, sz);
    const fStem = new THREE.Mesh(faucetStemGeo, brushedGoldMat);
    fStem.name = `bs_vanity_faucet_${s}`;
    fStem.position.set(faucetX, BS_VANITY_TOP_Y + 0.125, sz);
    fStem.castShadow = true;
    const fSpout = new THREE.Mesh(faucetSpoutGeo, brushedGoldMat);
    fSpout.rotation.z = Math.PI * 0.5 + 0.22;
    fSpout.position.set(faucetX - 0.068, BS_VANITY_TOP_Y + 0.215, sz);
    const fLever = addBox(
      vanityGroup,
      0.016,
      0.012,
      0.075,
      faucetX,
      BS_VANITY_TOP_Y + 0.252,
      sz + 0.025,
      brushedGoldMat,
      `bs_vanity_faucet_lever_${s}`,
      false,
      false
    );
    fLever.castShadow = false;
    vanityGroup.add(fBase, fStem, fSpout);
  }

  // Bandeja decorativa central com saboneteira e toalhinhas enroladas sobre a bancada
  addBox(vanityGroup, 0.22, 0.014, 0.30, vanityCenterX - 0.01, BS_VANITY_TOP_Y + 0.007, vanityCenterZ, brushedGoldMat, 'bs_vanity_spa_tray');
  const soapDispenser = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.12, 16)),
    amberBottleMat
  );
  soapDispenser.position.set(vanityCenterX + 0.02, BS_VANITY_TOP_Y + 0.074, vanityCenterZ - 0.06);
  vanityGroup.add(soapDispenser);

  const rolledTowelGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 14));
  for (let t = 0; t < 2; t++) {
    const towel = new THREE.Mesh(rolledTowelGeo, spaTowelMat);
    towel.rotation.z = Math.PI * 0.5;
    towel.position.set(vanityCenterX - 0.02, BS_VANITY_TOP_Y + 0.044, vanityCenterZ + 0.035 + t * 0.068);
    vanityGroup.add(towel);
  }

  // 4D. Espelho panoramico amplo com moldura dourada fina, halo LED retroiluminado e 2 arandelas
  const mirrorW = vanityW - 0.12; // 1.78m
  const mirrorH = 1.08;
  const mirrorCenterY = 1.62;
  const mirrorWallX = BS_HALF_W;

  // Halo retroiluminado atras do espelho
  addBox(
    vanityGroup,
    0.014,
    mirrorH + 0.04,
    mirrorW + 0.04,
    mirrorWallX - 0.008,
    mirrorCenterY,
    vanityCenterZ,
    mirrorBacklightMat,
    'bs_vanity_mirror_led_halo',
    false,
    false
  );
  // Moldura metalica dourada + superficie espelhada
  addBox(
    vanityGroup,
    0.024,
    mirrorH,
    mirrorW,
    mirrorWallX - 0.024,
    mirrorCenterY,
    vanityCenterZ,
    brushedGoldMat,
    'bs_vanity_mirror_frame'
  );
  // #region Banheiro Suite - Reflector 3D Real no Espelho SPA
  const mirrorGlassW = mirrorW - 0.036;
  const mirrorGlassH = mirrorH - 0.036;
  const vanityMirrorReflector = new Reflector(
    trackGeo(new THREE.PlaneGeometry(mirrorGlassW, mirrorGlassH)),
    {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0xd8e0e6,
    }
  );
  vanityMirrorReflector.name = 'bs_vanity_mirror_glass';
  vanityMirrorReflector.rotation.y = -Math.PI / 2;
  vanityMirrorReflector.position.set(mirrorWallX - 0.037, mirrorCenterY, vanityCenterZ);
  vanityMirrorReflector.castShadow = false;
  vanityMirrorReflector.receiveShadow = false;
  vanityGroup.add(vanityMirrorReflector);
  // #endregion

  // #region Banheiro Suite - Paulao Mirror Reflection Override (Zero-GC)
  const mirrorReflector = vanityMirrorReflector;
  const baseOnBeforeRender = mirrorReflector.onBeforeRender;
  let cachedMirrorOverride: ((active: boolean) => void) | null = null;
  let cachedFpHands: THREE.Object3D | null = null;

  mirrorReflector.onBeforeRender = function (
    this: any,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    group: THREE.Group
  ) {
    if (!cachedMirrorOverride) {
      cachedMirrorOverride =
        (scene.getObjectByName('modelPivot')?.userData?.setMirrorReflectionOverride as ((active: boolean) => void) | undefined) ?? null;
    }
    if (!cachedFpHands) {
      cachedFpHands = scene.getObjectByName('fp_mixer_hands_root') ?? null;
    }

    const prevFpHandsVisible = cachedFpHands ? cachedFpHands.visible : false;
    if (cachedFpHands && prevFpHandsVisible) {
      cachedFpHands.visible = false;
    }
    cachedMirrorOverride?.(true);

    try {
      if (baseOnBeforeRender) {
        baseOnBeforeRender.call(this, renderer, scene, camera, geometry, material, group);
      }
    } finally {
      cachedMirrorOverride?.(false);
      if (cachedFpHands) {
        cachedFpHands.visible = prevFpHandsVisible;
      }
    }
  };
  // #endregion


  // Duas arandelas verticais de alabastro/dourado ladeando o espelho
  const sconceTubeGeo = trackGeo(new THREE.CylinderGeometry(0.020, 0.020, 0.34, 14));
  for (const side of [-1, 1]) {
    const sz = vanityCenterZ + side * (mirrorW * 0.5 + 0.09);
    addBox(vanityGroup, 0.045, 0.075, 0.045, mirrorWallX - 0.022, mirrorCenterY, sz, brushedGoldMat, `bs_sconce_base_${side}`);
    const sconceGlass = new THREE.Mesh(sconceTubeGeo, ceilingCoveEmissiveMat);
    sconceGlass.name = `bs_sconce_diffuser_${side}`;
    sconceGlass.position.set(mirrorWallX - 0.062, mirrorCenterY, sz);
    vanityGroup.add(sconceGlass);
  }

  // =========================================================================
  // 5. VASO SANITARIO MONOBLOCO PREMIUM + MURETA HIDRAULICA (PAREDE OESTE -X)
  // =========================================================================
  const toiletGroup = new THREE.Group();
  toiletGroup.name = 'bs_toilet_monoblock_group';
  group.add(toiletGroup);

  // Mureta de caixa acoplada embutida com tampo de quartzo e placa de acionamento dourada
  const ledgeD = 0.18;
  const ledgeH = 1.16;
  const ledgeW = 0.96;
  addBox(
    toiletGroup,
    ledgeD,
    ledgeH,
    ledgeW,
    BS_TOILET_MIN_X + ledgeD * 0.5,
    ledgeH * 0.5,
    BS_TOILET_CENTER_Z,
    wallPorcelainMat,
    'bs_toilet_cistern_ledge'
  );
  addBox(
    toiletGroup,
    ledgeD + 0.02,
    0.028,
    ledgeW + 0.02,
    BS_TOILET_MIN_X + (ledgeD + 0.02) * 0.5,
    ledgeH + 0.014,
    BS_TOILET_CENTER_Z,
    quartzCounterMat,
    'bs_toilet_ledge_quartz_cap'
  );
  // Placa de descarga dupla dourada escovada
  addBox(toiletGroup, 0.012, 0.145, 0.22, BS_TOILET_MIN_X + ledgeD + 0.006, 0.96, BS_TOILET_CENTER_Z, brushedGoldMat, 'bs_toilet_flush_plate');
  addBox(toiletGroup, 0.008, 0.072, 0.075, BS_TOILET_MIN_X + ledgeD + 0.012, 0.96, BS_TOILET_CENTER_Z - 0.044, doorInlayMat, 'bs_toilet_flush_btn_small', false, false);
  addBox(toiletGroup, 0.008, 0.072, 0.095, BS_TOILET_MIN_X + ledgeD + 0.012, 0.96, BS_TOILET_CENTER_Z + 0.046, doorInlayMat, 'bs_toilet_flush_btn_full', false, false);

  // Bacia ceramica monobloco esculpida (base, bojo curvo e assento/tampa fechada)
  const toiletBaseX = BS_TOILET_MIN_X + ledgeD + 0.23;
  addBox(toiletGroup, 0.38, 0.28, 0.32, toiletBaseX - 0.04, 0.14, BS_TOILET_CENTER_Z, ceramicFixtureMat, 'bs_toilet_pedestal');
  const bowlCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.195, 0.155, 0.34, 22)),
    ceramicFixtureMat
  );
  bowlCyl.name = 'bs_toilet_ceramic_bowl';
  bowlCyl.scale.set(1.25, 1.0, 0.96);
  bowlCyl.position.set(toiletBaseX + 0.06, 0.23, BS_TOILET_CENTER_Z);
  bowlCyl.castShadow = true;
  bowlCyl.receiveShadow = true;
  toiletGroup.add(bowlCyl);

  const seatLid = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.198, 0.198, 0.028, 22)),
    ceramicFixtureMat
  );
  seatLid.name = 'bs_toilet_seat_lid';
  seatLid.scale.set(1.26, 1.0, 0.97);
  seatLid.position.set(toiletBaseX + 0.06, 0.415, BS_TOILET_CENTER_Z);
  toiletGroup.add(seatLid);
  addBox(toiletGroup, 0.025, 0.022, 0.19, toiletBaseX - 0.14, 0.425, BS_TOILET_CENTER_Z, brushedGoldMat, 'bs_toilet_lid_hinge');

  // Porta-papel higienico dourado na lateral da mureta
  addBox(toiletGroup, 0.075, 0.014, 0.14, BS_TOILET_MIN_X + ledgeD + 0.038, 0.62, BS_TOILET_CENTER_Z + 0.36, brushedGoldMat, 'bs_toilet_paper_holder');
  const tpRoll = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.105, 16)),
    spaTowelMat
  );
  tpRoll.rotation.x = Math.PI * 0.5;
  tpRoll.position.set(BS_TOILET_MIN_X + ledgeD + 0.045, 0.585, BS_TOILET_CENTER_Z + 0.36);
  toiletGroup.add(tpRoll);

  // =========================================================================
  // 6. JANELA BASCULANTE ALTA ANIMADA + CAIXA DE LUZ EXTERNA SELADA (PAREDE NORTE -Z)
  // =========================================================================
  const windowGroup = new THREE.Group();
  windowGroup.name = 'bs_clerestory_window_group';
  windowGroup.position.set(BS_WIN_CENTER_X, BS_WIN_SILL_Y, -BS_HALF_D);
  group.add(windowGroup);

  // Peitoril em quartzo branco + marco externo dourado/champagne
  addBox(windowGroup, BS_WIN_WIDTH + 0.08, 0.032, BS_WALL_THICKNESS + 0.06, 0, -0.012, -BS_WALL_THICKNESS * 0.5, quartzCounterMat, 'bs_win_quartz_sill');

  const winFrameD = 0.075;
  const winBarT = 0.032;
  const winFrameZ = -BS_WALL_THICKNESS * 0.5;
  addBox(windowGroup, BS_WIN_WIDTH, winBarT, winFrameD, 0, winBarT * 0.5, winFrameZ, brushedGoldMat, 'bs_win_frame_bottom');
  addBox(windowGroup, BS_WIN_WIDTH, winBarT, winFrameD, 0, BS_WIN_HEIGHT - winBarT * 0.5, winFrameZ, brushedGoldMat, 'bs_win_frame_top');
  addBox(windowGroup, winBarT, BS_WIN_HEIGHT, winFrameD, -BS_WIN_WIDTH * 0.5 + winBarT * 0.5, BS_WIN_HEIGHT * 0.5, winFrameZ, brushedGoldMat, 'bs_win_frame_left');
  addBox(windowGroup, winBarT, BS_WIN_HEIGHT, winFrameD, BS_WIN_WIDTH * 0.5 - winBarT * 0.5, BS_WIN_HEIGHT * 0.5, winFrameZ, brushedGoldMat, 'bs_win_frame_right');

  // Folha basculante articulada no topo (animada via updateWindowAnimation sem GC)
  const sashW = BS_WIN_WIDTH - winBarT * 2 - 0.008;
  const sashH = BS_WIN_HEIGHT - winBarT * 2 - 0.008;
  const sashBar = 0.026;
  const windowSashPivot = new THREE.Group();
  windowSashPivot.name = 'bs_window_tilt_sash_pivot';
  windowSashPivot.position.set(0, BS_WIN_HEIGHT - winBarT - 0.004, winFrameZ);
  windowGroup.add(windowSashPivot);

  addBox(windowSashPivot, sashW, sashBar, 0.022, 0, -sashBar * 0.5, 0, brushedGoldMat, 'bs_win_sash_top');
  addBox(windowSashPivot, sashW, sashBar, 0.022, 0, -sashH + sashBar * 0.5, 0, brushedGoldMat, 'bs_win_sash_bot');
  addBox(windowSashPivot, sashBar, sashH, 0.022, -sashW * 0.5 + sashBar * 0.5, -sashH * 0.5, 0, brushedGoldMat, 'bs_win_sash_left');
  addBox(windowSashPivot, sashBar, sashH, 0.022, sashW * 0.5 - sashBar * 0.5, -sashH * 0.5, 0, brushedGoldMat, 'bs_win_sash_right');

  const winGlassMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(sashW - sashBar * 2, sashH - sashBar * 2)),
    frostedWindowGlassMat
  );
  winGlassMesh.name = 'bs_win_sash_frosted_glass';
  winGlassMesh.position.set(0, -sashH * 0.5, 0);
  winGlassMesh.renderOrder = 3;
  windowSashPivot.add(winGlassMesh);

  // Caixa externa selada atras da janela (ceu iluminado + paredes laterais opacas => ZERO vazamento de fundo)
  const lightBoxW = BS_WIN_WIDTH + 0.36;
  const lightBoxH = BS_WIN_HEIGHT + 0.36;
  const lightBoxD = 0.28;
  const lightBoxBackZ = -BS_WALL_THICKNESS - lightBoxD;
  const skyPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(lightBoxW, lightBoxH)),
    windowSkyBackdropMat
  );
  skyPlane.name = 'bs_win_exterior_sky_backdrop';
  skyPlane.position.set(0, BS_WIN_HEIGHT * 0.5, lightBoxBackZ + 0.01);
  skyPlane.raycast = () => {};
  windowGroup.add(skyPlane);

  const lbBackSeal = addBox(windowGroup, lightBoxW + 0.08, lightBoxH + 0.08, 0.04, 0, BS_WIN_HEIGHT * 0.5, lightBoxBackZ - 0.02, exteriorSealerMat, 'bs_win_lightbox_back_seal', false, false);
  const lbTopSeal = addBox(windowGroup, lightBoxW + 0.08, 0.04, lightBoxD + 0.06, 0, BS_WIN_HEIGHT * 0.5 + lightBoxH * 0.5, -BS_WALL_THICKNESS - lightBoxD * 0.5, exteriorSealerMat, 'bs_win_lightbox_top_seal', false, false);
  const lbBotSeal = addBox(windowGroup, lightBoxW + 0.08, 0.04, lightBoxD + 0.06, 0, BS_WIN_HEIGHT * 0.5 - lightBoxH * 0.5, -BS_WALL_THICKNESS - lightBoxD * 0.5, exteriorSealerMat, 'bs_win_lightbox_bot_seal', false, false);
  const lbLeftSeal = addBox(windowGroup, 0.04, lightBoxH + 0.08, lightBoxD + 0.06, -lightBoxW * 0.5, BS_WIN_HEIGHT * 0.5, -BS_WALL_THICKNESS - lightBoxD * 0.5, exteriorSealerMat, 'bs_win_lightbox_left_seal', false, false);
  const lbRightSeal = addBox(windowGroup, 0.04, lightBoxH + 0.08, lightBoxD + 0.06, lightBoxW * 0.5, BS_WIN_HEIGHT * 0.5, -BS_WALL_THICKNESS - lightBoxD * 0.5, exteriorSealerMat, 'bs_win_lightbox_right_seal', false, false);
  lbBackSeal.raycast = () => {};
  lbTopSeal.raycast = () => {};
  lbBotSeal.raycast = () => {};
  lbLeftSeal.raycast = () => {};
  lbRightSeal.raycast = () => {};

  // =========================================================================
  // 7. PORTA DE ENTRADA LAQUEADA + TOALHEIRO TERMICO + RODAPES E TOMADAS
  // =========================================================================
  const doorGroup = new THREE.Group();
  doorGroup.name = 'bs_suite_entrance_door';
  doorGroup.position.set(BS_HALF_W, 0, BS_DOOR_CENTER_Z);
  group.add(doorGroup);

  const dFrameT = 0.04;
  const dTrimW = 0.072;
  const dTrimT = 0.018;
  addBox(doorGroup, BS_WALL_THICKNESS + 0.01, BS_DOOR_HEIGHT, dFrameT, BS_WALL_THICKNESS * 0.5, BS_DOOR_HEIGHT * 0.5, -BS_DOOR_WIDTH * 0.5 + dFrameT * 0.5, doorLacqueredMat, 'bs_door_jamb_n');
  addBox(doorGroup, BS_WALL_THICKNESS + 0.01, BS_DOOR_HEIGHT, dFrameT, BS_WALL_THICKNESS * 0.5, BS_DOOR_HEIGHT * 0.5, BS_DOOR_WIDTH * 0.5 - dFrameT * 0.5, doorLacqueredMat, 'bs_door_jamb_s');
  addBox(doorGroup, BS_WALL_THICKNESS + 0.01, dFrameT, BS_DOOR_WIDTH, BS_WALL_THICKNESS * 0.5, BS_DOOR_HEIGHT - dFrameT * 0.5, 0, doorLacqueredMat, 'bs_door_jamb_top');
  addBox(doorGroup, dTrimT, BS_DOOR_HEIGHT + dTrimW, dTrimW, -dTrimT * 0.5, (BS_DOOR_HEIGHT + dTrimW) * 0.5, -BS_DOOR_WIDTH * 0.5 - dTrimW * 0.35, doorLacqueredMat, 'bs_door_trim_n');
  addBox(doorGroup, dTrimT, BS_DOOR_HEIGHT + dTrimW, dTrimW, -dTrimT * 0.5, (BS_DOOR_HEIGHT + dTrimW) * 0.5, BS_DOOR_WIDTH * 0.5 + dTrimW * 0.35, doorLacqueredMat, 'bs_door_trim_s');
  addBox(doorGroup, dTrimT, dTrimW, BS_DOOR_WIDTH + dTrimW * 1.4, -dTrimT * 0.5, BS_DOOR_HEIGHT + dTrimW * 0.35, 0, doorLacqueredMat, 'bs_door_trim_top');

  const dLeafW = BS_DOOR_WIDTH - dFrameT * 2;
  const dLeafH = BS_DOOR_HEIGHT - dFrameT - 0.008;
  addBox(doorGroup, 0.042, dLeafH, dLeafW, 0.042, dLeafH * 0.5 + 0.006, 0, doorLacqueredMat, 'bs_door_leaf_lacquered');

  // Frisos minimalistas na folha da porta
  const doorGrooveYs: readonly number[] = [0.50, 0.96, 1.42, 1.82];
  for (let i = 0; i < doorGrooveYs.length; i++) {
    addBox(doorGroup, 0.005, 0.010, dLeafW - 0.10, 0.02, doorGrooveYs[i], 0, doorInlayMat, `bs_door_inlay_${i}`);
  }

  // Macaneta dourada escovada + espelho + soleira em pedra
  addBox(doorGroup, 0.008, 0.14, 0.034, 0.017, 1.02, -dLeafW * 0.38, brushedGoldMat, 'bs_door_lock_plate');
  addBox(doorGroup, 0.016, 0.018, 0.115, -0.022, 1.05, -dLeafW * 0.38 + 0.046, brushedGoldMat, 'bs_door_lever');
  const doorThreshold = addBox(doorGroup, 0.14, 0.005, BS_DOOR_WIDTH, 0.02, 0.0025, 0, thresholdStoneMat, 'bs_door_stone_threshold', false, true);
  doorThreshold.raycast = () => {};

  // #region Banheiro Suite - Ocultar Toalheiro Termico Dourado (bs_heated_towel_rail)
  // Toalheiro termico aquecido dourado na parede Sul (+Z) + toalha dobrada
  // Ocultado (visible = false) para liberar 100% a visao e passagem do portal Sul para a bancada e caixa de ferramentas
  const towelRailGroup = new THREE.Group();
  towelRailGroup.name = 'bs_heated_towel_rail';
  towelRailGroup.position.set(0.55, 1.28, BS_HALF_D - 0.055);
  towelRailGroup.visible = false;
  group.add(towelRailGroup);

  const railPostGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.84, 12));
  const railBarGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.52, 12));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(railPostGeo, brushedGoldMat);
    post.position.set(side * 0.26, 0, 0);
    towelRailGroup.add(post);
    addBox(towelRailGroup, 0.024, 0.024, 0.06, side * 0.26, 0.36, 0.03, brushedGoldMat, `bs_towel_mount_top_${side}`);
    addBox(towelRailGroup, 0.024, 0.024, 0.06, side * 0.26, -0.36, 0.03, brushedGoldMat, `bs_towel_mount_bot_${side}`);
  }
  for (let b = 0; b < 6; b++) {
    const bar = new THREE.Mesh(railBarGeo, brushedGoldMat);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, -0.30 + b * 0.12, 0);
    towelRailGroup.add(bar);
  }
  // Toalha de banho dobrada pendurada no toalheiro termico
  addBox(towelRailGroup, 0.34, 0.30, 0.036, 0, 0.06, -0.004, spaTowelMat, 'bs_heated_rail_bath_towel');
  // #endregion

  // Rodapes finos em porcelanato nas paredes secas (nao obstruem o piso de resina)
  const bbGroup = new THREE.Group();
  bbGroup.name = 'bs_baseboards';
  group.add(bbGroup);
  const bbH = 0.075;
  const bbT = 0.014;
  addBox(bbGroup, BS_ROOM_WIDTH, bbH, bbT, 0, bbH * 0.5, BS_HALF_D - bbT * 0.5, quartzCounterMat, 'bs_bb_south', false, true);
  addBox(bbGroup, BS_HALF_W - BS_BOX_MAX_X, bbH, bbT, (BS_BOX_MAX_X + BS_HALF_W) * 0.5, bbH * 0.5, -BS_HALF_D + bbT * 0.5, quartzCounterMat, 'bs_bb_north_dry', false, true);
  addBox(bbGroup, bbT, bbH, BS_HALF_D - BS_BOX_MAX_Z, -BS_HALF_W + bbT * 0.5, bbH * 0.5, (BS_BOX_MAX_Z + BS_HALF_D) * 0.5, quartzCounterMat, 'bs_bb_west_dry', false, true);
  addBox(bbGroup, bbT, bbH, doorMinZ + BS_HALF_D, BS_HALF_W - bbT * 0.5, bbH * 0.5, (-BS_HALF_D + doorMinZ) * 0.5, quartzCounterMat, 'bs_bb_east_north', false, true);
  addBox(bbGroup, bbT, bbH, BS_HALF_D - doorMaxZ, BS_HALF_W - bbT * 0.5, bbH * 0.5, (doorMaxZ + BS_HALF_D) * 0.5, quartzCounterMat, 'bs_bb_east_south', false, true);

  // Interruptores e tomadas ao lado da porta e acima da bancada
  const bsPlateGeo = trackGeo(new THREE.BoxGeometry(0.082, 0.122, 0.010));
  const bsSlotGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.018, 0.006));
  const addBsOutlet = (x: number, y: number, z: number, rotY: number) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = rotY;
    const plate = new THREE.Mesh(bsPlateGeo, ceramicFixtureMat);
    const slotA = new THREE.Mesh(bsSlotGeo, darkMetalMat);
    slotA.position.set(0, 0.022, 0.004);
    const slotB = new THREE.Mesh(bsSlotGeo, darkMetalMat);
    slotB.position.set(0, -0.022, 0.004);
    holder.add(plate, slotA, slotB);
    group.add(holder);
  };
  addBsOutlet(BS_HALF_W - 0.006, 1.16, doorMinZ - 0.14, -Math.PI * 0.5);
  addBsOutlet(BS_HALF_W - 0.006, 1.06, BS_VANITY_MIN_Z + 0.14, -Math.PI * 0.5);
  addBsOutlet(BS_HALF_W - 0.006, 1.06, BS_VANITY_MAX_Z - 0.14, -Math.PI * 0.5);

  // Desabilitar raycast em acabamentos puramente decorativos para nao atrapalhar o piso/ferramentas
  bbGroup.traverse((obj) => {
    obj.raycast = () => {};
  });
  // #region Banheiro Suite - Desativar Visibilidade e Raycast do Toalheiro Termico Dourado
  towelRailGroup.traverse((obj) => {
    obj.visible = false;
    obj.raycast = () => {};
  });
  // #endregion

  // =========================================================================
  // 8. PARTICULAS PRE-ALOCADAS DE VAPOR SUAVE SPA (ZERO-GC NO UPDATE)
  // =========================================================================
  const STEAM_COUNT = 28;
  const steamPositions = new Float32Array(STEAM_COUNT * 3);
  const steamBaseX = new Float32Array(STEAM_COUNT);
  const steamBaseZ = new Float32Array(STEAM_COUNT);
  const steamProgress = new Float32Array(STEAM_COUNT);
  const steamSpeed = new Float32Array(STEAM_COUNT);
  const steamPhase = new Float32Array(STEAM_COUNT);
  const steamRng = createSeededRng(90517);

  for (let i = 0; i < STEAM_COUNT; i++) {
    const bx = BS_BOX_MIN_X + 0.25 + steamRng() * (BS_BOX_MAX_X - BS_BOX_MIN_X - 0.45);
    const bz = BS_BOX_MIN_Z + 0.25 + steamRng() * (BS_BOX_MAX_Z - BS_BOX_MIN_Z - 0.40);
    const prog = steamRng();
    steamBaseX[i] = bx;
    steamBaseZ[i] = bz;
    steamProgress[i] = prog;
    steamSpeed[i] = 0.05 + steamRng() * 0.06;
    steamPhase[i] = steamRng() * Math.PI * 2;

    const i3 = i * 3;
    steamPositions[i3] = bx;
    steamPositions[i3 + 1] = 0.85 + prog * 1.45;
    steamPositions[i3 + 2] = bz;
  }

  const steamGeo = trackGeo(new THREE.BufferGeometry());
  const steamPosAttr = new THREE.BufferAttribute(steamPositions, 3);
  steamGeo.setAttribute('position', steamPosAttr);
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.name = 'bs_spa_ambient_steam_particles';
  steamPoints.frustumCulled = false;
  steamPoints.raycast = () => {};
  group.add(steamPoints);

  // =========================================================================
  // 9. ILUMINACAO ARQUITETURAL DE SUITE 5 ESTRELAS
  // =========================================================================
  const mainCeilingLight = new THREE.PointLight(0xfff9f0, 1.55, 8.5, 1.5);
  mainCeilingLight.name = 'bs_ceiling_main_light';
  mainCeilingLight.position.set(0.0, BS_ROOM_HEIGHT - 0.25, 0.15);
  group.add(mainCeilingLight);

  const vanityHaloLight = new THREE.PointLight(0xffe9c8, 1.15, 5.2, 1.6);
  vanityHaloLight.name = 'bs_vanity_mirror_halo_light';
  vanityHaloLight.position.set(BS_VANITY_MIN_X - 0.18, 1.62, vanityCenterZ);
  group.add(vanityHaloLight);

  const windowDaylight = new THREE.PointLight(0xe4f3ff, 1.05, 6.2, 1.6);
  windowDaylight.name = 'bs_window_daylight_bounce';
  windowDaylight.position.set(BS_WIN_CENTER_X, BS_WIN_SILL_Y + 0.18, -BS_HALF_D + 0.45);
  group.add(windowDaylight);

  const boxNicheLight = new THREE.PointLight(0xffe6bc, 0.72, 3.6, 1.8);
  boxNicheLight.name = 'bs_box_niche_accent_light';
  boxNicheLight.position.set(nicheCenterX, nicheBottomY + 0.22, BS_BOX_MIN_Z + 0.38);
  group.add(boxNicheLight);

  // =========================================================================
  // 10. ANIMACAO ZERO-GC DA JANELA BASCULANTE E VAPOR AMBIENTE + DISPOSE
  // =========================================================================
  let windowOpenTarget = modeProfile.initialWindowOpen ? 1 : 0;
  let windowOpenProgress = windowOpenTarget;
  let animElapsed = 0;
  let steamVisibility = 1 - windowOpenProgress * 0.55;
  let disposed = false;

  const MAX_TILT_ANGLE_RAD = 0.48; // ~27.5 graus de abertura da janela basculante
  windowSashPivot.rotation.x = -MAX_TILT_ANGLE_RAD * windowOpenProgress;

  const setWindowOpen = (open: boolean) => {
    windowOpenTarget = open ? 1 : 0;
  };

  const updateWindowAnimation = (dt: number, elapsed?: number, isWindowOpen?: boolean) => {
    if (disposed) return;
    if (typeof isWindowOpen === 'boolean') {
      windowOpenTarget = isWindowOpen ? 1 : 0;
    }

    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    animElapsed += safeDt;
    const waveTime = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : animElapsed;

    if (Math.abs(windowOpenProgress - windowOpenTarget) > 0.0005) {
      if (safeDt > 0) {
        windowOpenProgress = THREE.MathUtils.damp(
          windowOpenProgress,
          windowOpenTarget,
          6.8,
          safeDt
        );
      }
      if (Math.abs(windowOpenProgress - windowOpenTarget) <= 0.0005) {
        windowOpenProgress = windowOpenTarget;
      }
    } else {
      windowOpenProgress = windowOpenTarget;
    }

    windowSashPivot.rotation.x = -MAX_TILT_ANGLE_RAD * windowOpenProgress;
    windowDaylight.intensity = 0.78 + 0.34 * windowOpenProgress;

    // Vapor spa suave dissipa parcialmente quando a janela basculante esta aberta
    const targetSteam = 0.45 + 0.55 * (1 - windowOpenProgress);
    steamVisibility =
      safeDt > 0
        ? THREE.MathUtils.damp(steamVisibility, targetSteam, 3.2, safeDt)
        : targetSteam;

    steamPoints.visible = steamVisibility > 0.02;
    if (steamPoints.visible) {
      steamMat.opacity = 0.15 * steamVisibility;
      if (safeDt > 0) {
        for (let i = 0; i < STEAM_COUNT; i++) {
          let prog = steamProgress[i] + steamSpeed[i] * safeDt;
          if (prog >= 1) prog -= 1;
          steamProgress[i] = prog;

          const ph = steamPhase[i];
          const i3 = i * 3;
          steamPositions[i3] = steamBaseX[i] + Math.sin(waveTime * 0.75 + ph) * 0.06;
          steamPositions[i3 + 1] = 0.85 + prog * 1.45;
          steamPositions[i3 + 2] = steamBaseZ[i] + Math.cos(waveTime * 0.68 + ph * 1.2) * 0.06;
        }
        steamPosAttr.needsUpdate = true;
      }
    }
  };

  const getModeProfile = (mode: CustomRoomMode): BanheiroSuiteModeProfile =>
    BANHEIRO_SUITE_ROOM_CONFIG.modes[mode];

  const getObstacleBoxes = (): readonly THREE.Box3[] => obstacleBoxes;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    group.clear();

    for (let i = 0; i < geometries.length; i++) {
      geometries[i].dispose();
    }
    geometries.length = 0;

    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    materials.length = 0;

    // #region Banheiro Suite Dispose - Zeramento de CanvasTexture Procedural
    for (let i = 0; i < textures.length; i++) {
      disposeProceduralCanvasTexture(textures[i]);
    }
    textures.length = 0;
    // #endregion

    // #region Banheiro Suite Dispose - Reflector 3D Espelho
    cachedMirrorOverride = null;
    cachedFpHands = null;
    if (vanityMirrorReflector) {
      vanityMirrorReflector.dispose();
      try {
        vanityMirrorReflector.getRenderTarget()?.dispose();
      } catch {
        // no-op guard
      }
    }
    // #endregion
  };

  return {
    group,
    layout: BANHEIRO_SUITE_ROOM_LAYOUT,
    config: BANHEIRO_SUITE_ROOM_CONFIG,
    authoritativeBounds: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
    solidObstacles: BANHEIRO_SUITE_SOLID_OBSTACLES,
    getModeProfile,
    getObstacleBoxes,
    setWindowOpen,
    updateWindowAnimation,
    update: updateWindowAnimation,
    dispose,
  };
}

// #endregion

// #region Cozinha Gourmet com Ilha 24m2 - Configuracao e Limites Compartilhados

export interface CozinhaGourmetContainmentTapeSegment {
  id: string;
  label: string;
  zone: 'island' | 'north_counter' | 'appliance_tower' | 'door_threshold';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  widthM: number;
  depthM: number;
  y: number;
}

export interface CozinhaGourmetFloorAreaMetrics {
  grossAreaM2: number;
  islandDeductionAreaM2: number;
  perimeterCabinetryDeductionAreaM2: number;
  totalBlockedAreaM2: number;
  netApplicableAreaM2: number;
}

export interface CozinhaGourmetModeProfile {
  mode: CustomRoomMode;
  environmentId: 'kitchen';
  campaignContractId?: 'c3_metallic_kitchen';
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  workstationAnchorXZ: { x: number; z: number };
  workstationRotationY: number;
  playerSpawnXZ: { x: number; z: number };
  playerSpawnYaw: number;
  initialWindowOpen: boolean;
  initialContainmentTapeVisible: boolean;
}

export interface CozinhaGourmetRoomConfig {
  layout: ActiveRoomLayout;
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorApplicationBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorAreaMetrics: CozinhaGourmetFloorAreaMetrics;
  islandBenchBounds: RoomSolidObstacleBounds;
  northCounterBounds: RoomSolidObstacleBounds;
  applianceTowerBounds: RoomSolidObstacleBounds;
  floorExclusionZones: readonly RoomSolidObstacleBounds[];
  solidObstacles: readonly RoomSolidObstacleBounds[];
  containmentTapeSegments: readonly CozinhaGourmetContainmentTapeSegment[];
  doorCenterPos: { x: number; y: number; z: number };
  windowTriggerPos: { x: number; y: number; z: number };
  modes: Record<CustomRoomMode, CozinhaGourmetModeProfile>;
}

export interface CozinhaGourmetRoomShellResult {
  group: THREE.Group;
  layout: ActiveRoomLayout;
  config: CozinhaGourmetRoomConfig;
  authoritativeBounds: AuthoritativeRoomBounds;
  solidObstacles: readonly RoomSolidObstacleBounds[];
  floorAreaMetrics: CozinhaGourmetFloorAreaMetrics;
  containmentTapeSegments: readonly CozinhaGourmetContainmentTapeSegment[];
  getModeProfile: (mode: CustomRoomMode) => CozinhaGourmetModeProfile;
  getObstacleBoxes: () => readonly THREE.Box3[];
  setContainmentTapeVisible: (visible: boolean) => void;
  setWindowOpen: (open: boolean) => void;
  updateWindowAnimation: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  update: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  dispose: () => void;
}

// Dimensoes exatas da Cozinha Gourmet com Ilha: 6.00m x 4.00m = 24.0 m²
const CG_ROOM_WIDTH = 6.0;
const CG_ROOM_DEPTH = 4.0;
const CG_ROOM_HEIGHT = 2.85;
const CG_GROSS_AREA_M2 = Number((CG_ROOM_WIDTH * CG_ROOM_DEPTH).toFixed(1)); // 24.0 m²
const CG_WALL_THICKNESS = 0.16;
const CG_CORNER_OVERLAP = 0.12;

const CG_HALF_W = CG_ROOM_WIDTH * 0.5; // 3.00
const CG_HALF_D = CG_ROOM_DEPTH * 0.5; // 2.00

// Ilha Gourmet Central (2.00m x 0.90m = 1.80 m² para desconto na trena e aplicacao)
const CG_ISLAND_MIN_X = -0.90;
const CG_ISLAND_MAX_X = 1.10;
const CG_ISLAND_MIN_Z = -0.30;
const CG_ISLAND_MAX_Z = 0.60;
const CG_ISLAND_TOP_Y = 0.92;
const CG_ISLAND_SLAB_THICKNESS = 0.068;
const CG_ISLAND_TOEKICK_H = 0.10;

// Bancada Gourmet Norte com Pia Inox e Armarios Planejados (3.60m x 0.60m = 2.16 m²)
const CG_COUNTER_MIN_X = -1.50;
const CG_COUNTER_MAX_X = 2.10;
const CG_COUNTER_MIN_Z = -CG_HALF_D; // -2.00
const CG_COUNTER_MAX_Z = -1.40;
const CG_COUNTER_TOP_Y = 0.90;
const CG_COUNTER_SLAB_THICKNESS = 0.06;
const CG_COUNTER_TOEKICK_H = 0.10;

// Torre Quente + Geladeira Inox Side-by-Side no canto noroeste (1.50m x 0.68m = 1.02 m²)
const CG_TOWER_MIN_X = -CG_HALF_W; // -3.00
const CG_TOWER_MAX_X = -1.50;
const CG_TOWER_MIN_Z = -CG_HALF_D; // -2.00
const CG_TOWER_MAX_Z = -1.32;
const CG_TOWER_HEIGHT = 2.38;

// Janela Panoramica de Correr em Aluminio Preto Fosco (parede oeste -X)
const CG_WIN_CENTER_Z = 0.25;
const CG_WIN_WIDTH = 2.20;
const CG_WIN_SILL_Y = 1.02;
const CG_WIN_HEAD_Y = 2.28;
const CG_WIN_HEIGHT = CG_WIN_HEAD_Y - CG_WIN_SILL_Y; // 1.26

// Porta Gourmet de Entrada / Integracao (parede leste +X)
const CG_DOOR_CENTER_Z = 0.95;
const CG_DOOR_WIDTH = 1.00;
const CG_DOOR_HEIGHT = 2.16;

// Faixa de Contencao com Fita Crepe rente ao piso (y = 0.0055m, largura 3.6cm)
const CG_TAPE_WIDTH = 0.036;
const CG_TAPE_Y = 0.0055;

const CG_ISLAND_AREA_M2 = Number(
  ((CG_ISLAND_MAX_X - CG_ISLAND_MIN_X) * (CG_ISLAND_MAX_Z - CG_ISLAND_MIN_Z)).toFixed(2)
); // 1.80 m²
const CG_COUNTER_AREA_M2 = Number(
  ((CG_COUNTER_MAX_X - CG_COUNTER_MIN_X) * (CG_COUNTER_MAX_Z - CG_COUNTER_MIN_Z)).toFixed(2)
); // 2.16 m²
const CG_TOWER_AREA_M2 = Number(
  ((CG_TOWER_MAX_X - CG_TOWER_MIN_X) * (CG_TOWER_MAX_Z - CG_TOWER_MIN_Z)).toFixed(2)
); // 1.02 m²
const CG_PERIMETER_CABINETRY_AREA_M2 = Number((CG_COUNTER_AREA_M2 + CG_TOWER_AREA_M2).toFixed(2)); // 3.18 m²
const CG_TOTAL_BLOCKED_AREA_M2 = Number(
  (CG_ISLAND_AREA_M2 + CG_PERIMETER_CABINETRY_AREA_M2).toFixed(2)
); // 4.98 m²
const CG_NET_APPLICABLE_AREA_M2 = Number(
  (CG_GROSS_AREA_M2 - CG_TOTAL_BLOCKED_AREA_M2).toFixed(2)
); // 19.02 m²

// Recuo Lateral / Area de Servico Seca anexa a Cozinha Gourmet (+Z fora dos 24.0 m² da cozinha)
const CG_RECESS_DEPTH = 3.20;
const CG_RECESS_MIN_Z = CG_HALF_D; // +2.00
const CG_RECESS_MAX_Z = CG_HALF_D + CG_RECESS_DEPTH; // +5.20
const CG_PORTAL_PIER_W = 0.60;
const CG_PORTAL_OPEN_W = CG_ROOM_WIDTH - CG_PORTAL_PIER_W * 2; // 4.80m livre sem colisor fantasma
const CG_PORTAL_HEAD_Y = 2.36;
const CG_WORKSTATION_ANCHOR_XZ = { x: 0.90, z: 4.60 } as const;
const CG_WORKSTATION_ROT_Y = Math.PI;

export const COZINHA_GOURMET_DRY_RECESS_BOUNDS = {
  minX: -CG_HALF_W,
  maxX: CG_HALF_W,
  minZ: CG_RECESS_MIN_Z,
  maxZ: CG_RECESS_MAX_Z,
} as const;

export const COZINHA_GOURMET_AUTHORITATIVE_BOUNDS: AuthoritativeRoomBounds = {
  minX: -CG_HALF_W,
  maxX: CG_HALF_W,
  minZ: -CG_HALF_D,
  maxZ: CG_RECESS_MAX_Z,
  bodyRadius: 0.34,
};

export const COZINHA_GOURMET_SOLID_OBSTACLES: readonly RoomSolidObstacleBounds[] = [
  {
    id: 'cg_central_island',
    label: 'Ilha Gourmet Central',
    minX: CG_ISLAND_MIN_X,
    maxX: CG_ISLAND_MAX_X,
    minY: 0,
    maxY: CG_ISLAND_TOP_Y + 0.08,
    minZ: CG_ISLAND_MIN_Z,
    maxZ: CG_ISLAND_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'cg_north_gourmet_counter',
    label: 'Bancada Gourmet Norte com Pia',
    minX: CG_COUNTER_MIN_X,
    maxX: CG_COUNTER_MAX_X,
    minY: 0,
    maxY: CG_COUNTER_TOP_Y + 0.14,
    minZ: CG_COUNTER_MIN_Z,
    maxZ: CG_COUNTER_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'cg_appliance_tower',
    label: 'Torre Quente e Geladeira Inox',
    minX: CG_TOWER_MIN_X,
    maxX: CG_TOWER_MAX_X,
    minY: 0,
    maxY: CG_TOWER_HEIGHT,
    minZ: CG_TOWER_MIN_Z,
    maxZ: CG_TOWER_MAX_Z,
    blocksFloorApplication: true,
  },
];

export const COZINHA_GOURMET_FLOOR_AREA_METRICS: CozinhaGourmetFloorAreaMetrics = {
  grossAreaM2: CG_GROSS_AREA_M2,
  islandDeductionAreaM2: CG_ISLAND_AREA_M2,
  perimeterCabinetryDeductionAreaM2: CG_PERIMETER_CABINETRY_AREA_M2,
  totalBlockedAreaM2: CG_TOTAL_BLOCKED_AREA_M2,
  netApplicableAreaM2: CG_NET_APPLICABLE_AREA_M2,
};

const cgDoorMinZ = CG_DOOR_CENTER_Z - CG_DOOR_WIDTH * 0.5;
const cgDoorMaxZ = CG_DOOR_CENTER_Z + CG_DOOR_WIDTH * 0.5;
const CG_TAPE_CLEARANCE = Math.min(0.003, CG_TAPE_WIDTH);
const CG_TAPE_BB_T = 0.015;
const CG_TAPE_WALL_INSET = CG_TAPE_BB_T + CG_TAPE_CLEARANCE;
const CG_TAPE_VERTICAL_HEIGHT = 0.048;
const CG_TAPE_VERTICAL_CENTER_Y = CG_TAPE_Y + 0.0225; // Y = 0.028m (cobre de 0.004m ate 0.052m)

export const COZINHA_GOURMET_CONTAINMENT_TAPE_SEGMENTS: readonly CozinhaGourmetContainmentTapeSegment[] =
  [
    {
      id: 'cg_tape_island_north',
      label: 'Fita Crepe Ilha (Norte)',
      zone: 'island',
      minX: CG_ISLAND_MIN_X - CG_TAPE_CLEARANCE,
      maxX: CG_ISLAND_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_ISLAND_MIN_Z - CG_TAPE_CLEARANCE,
      maxZ: CG_ISLAND_MIN_Z - CG_TAPE_CLEARANCE,
      widthM: CG_ISLAND_MAX_X - CG_ISLAND_MIN_X + CG_TAPE_CLEARANCE * 2,
      depthM: 0.002,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_island_south',
      label: 'Fita Crepe Ilha (Sul)',
      zone: 'island',
      minX: CG_ISLAND_MIN_X - CG_TAPE_CLEARANCE,
      maxX: CG_ISLAND_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_ISLAND_MAX_Z + CG_TAPE_CLEARANCE,
      maxZ: CG_ISLAND_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: CG_ISLAND_MAX_X - CG_ISLAND_MIN_X + CG_TAPE_CLEARANCE * 2,
      depthM: 0.002,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_island_west',
      label: 'Fita Crepe Ilha (Oeste)',
      zone: 'island',
      minX: CG_ISLAND_MIN_X - CG_TAPE_CLEARANCE,
      maxX: CG_ISLAND_MIN_X - CG_TAPE_CLEARANCE,
      minZ: CG_ISLAND_MIN_Z - CG_TAPE_CLEARANCE,
      maxZ: CG_ISLAND_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: 0.002,
      depthM: CG_ISLAND_MAX_Z - CG_ISLAND_MIN_Z + CG_TAPE_CLEARANCE * 2,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_island_east',
      label: 'Fita Crepe Ilha (Leste)',
      zone: 'island',
      minX: CG_ISLAND_MAX_X + CG_TAPE_CLEARANCE,
      maxX: CG_ISLAND_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_ISLAND_MIN_Z - CG_TAPE_CLEARANCE,
      maxZ: CG_ISLAND_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: 0.002,
      depthM: CG_ISLAND_MAX_Z - CG_ISLAND_MIN_Z + CG_TAPE_CLEARANCE * 2,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_north_counter_front',
      label: 'Fita Crepe Bancada Norte (Frente)',
      zone: 'north_counter',
      minX: CG_COUNTER_MIN_X,
      maxX: CG_COUNTER_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_COUNTER_MAX_Z + CG_TAPE_CLEARANCE,
      maxZ: CG_COUNTER_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: CG_COUNTER_MAX_X - CG_COUNTER_MIN_X + CG_TAPE_CLEARANCE,
      depthM: 0.002,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_north_counter_east',
      label: 'Fita Crepe Bancada Norte (Lateral Leste)',
      zone: 'north_counter',
      minX: CG_COUNTER_MAX_X + CG_TAPE_CLEARANCE,
      maxX: CG_COUNTER_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_COUNTER_MIN_Z,
      maxZ: CG_COUNTER_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: 0.002,
      depthM: CG_COUNTER_MAX_Z - CG_COUNTER_MIN_Z + CG_TAPE_CLEARANCE,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_tower_front',
      label: 'Fita Crepe Torre Quente e Geladeira (Frente)',
      zone: 'appliance_tower',
      minX: CG_TOWER_MIN_X,
      maxX: CG_TOWER_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_TOWER_MAX_Z + CG_TAPE_CLEARANCE,
      maxZ: CG_TOWER_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: CG_TOWER_MAX_X - CG_TOWER_MIN_X + CG_TAPE_CLEARANCE,
      depthM: 0.002,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_tower_step',
      label: 'Fita Crepe Degrau Torre-Bancada',
      zone: 'appliance_tower',
      minX: CG_TOWER_MAX_X + CG_TAPE_CLEARANCE,
      maxX: CG_TOWER_MAX_X + CG_TAPE_CLEARANCE,
      minZ: CG_COUNTER_MAX_Z + CG_TAPE_CLEARANCE,
      maxZ: CG_TOWER_MAX_Z + CG_TAPE_CLEARANCE,
      widthM: 0.002,
      depthM: CG_TOWER_MAX_Z - CG_COUNTER_MAX_Z,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
    {
      id: 'cg_tape_door_threshold',
      label: 'Fita Crepe Contencao Soleira da Porta',
      zone: 'door_threshold',
      minX: CG_HALF_W - CG_TAPE_WALL_INSET,
      maxX: CG_HALF_W - CG_TAPE_WALL_INSET,
      minZ: cgDoorMinZ,
      maxZ: cgDoorMaxZ,
      widthM: 0.002,
      depthM: CG_DOOR_WIDTH,
      y: CG_TAPE_VERTICAL_CENTER_Y,
    },
  ];

export const COZINHA_GOURMET_ROOM_LAYOUT: ActiveRoomLayout = {
  id: 'cozinha_gourmet_ilha_24m2',
  width: CG_ROOM_WIDTH,
  depth: CG_ROOM_DEPTH,
  height: CG_ROOM_HEIGHT,
  netAreaM2: CG_GROSS_AREA_M2,
  workstationAnchorXZ: { x: CG_WORKSTATION_ANCHOR_XZ.x, z: CG_WORKSTATION_ANCHOR_XZ.z },
  workstationRotationY: CG_WORKSTATION_ROT_Y,
  dryRecessBounds: COZINHA_GOURMET_DRY_RECESS_BOUNDS,
  authoritativeBounds: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
  windowTriggerPos: { x: -CG_HALF_W + 0.45, y: 1.42, z: CG_WIN_CENTER_Z },
};

export const COZINHA_GOURMET_ROOM_CONFIG: CozinhaGourmetRoomConfig = {
  layout: COZINHA_GOURMET_ROOM_LAYOUT,
  authoritativeBounds: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
  dryRecessBounds: COZINHA_GOURMET_DRY_RECESS_BOUNDS,
  floorApplicationBounds: {
    minX: -CG_HALF_W,
    maxX: CG_HALF_W,
    minZ: -CG_HALF_D,
    maxZ: CG_HALF_D,
  },
  floorAreaMetrics: COZINHA_GOURMET_FLOOR_AREA_METRICS,
  islandBenchBounds: COZINHA_GOURMET_SOLID_OBSTACLES[0],
  northCounterBounds: COZINHA_GOURMET_SOLID_OBSTACLES[1],
  applianceTowerBounds: COZINHA_GOURMET_SOLID_OBSTACLES[2],
  floorExclusionZones: COZINHA_GOURMET_SOLID_OBSTACLES,
  solidObstacles: COZINHA_GOURMET_SOLID_OBSTACLES,
  containmentTapeSegments: COZINHA_GOURMET_CONTAINMENT_TAPE_SEGMENTS,
  doorCenterPos: { x: CG_HALF_W, y: 1.08, z: CG_DOOR_CENTER_Z },
  windowTriggerPos: COZINHA_GOURMET_ROOM_LAYOUT.windowTriggerPos,
  modes: {
    campaign: {
      mode: 'campaign',
      environmentId: 'kitchen',
      campaignContractId: 'c3_metallic_kitchen',
      authoritativeBounds: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: COZINHA_GOURMET_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: CG_WORKSTATION_ANCHOR_XZ.x, z: CG_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: CG_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 1.95, z: 1.25 },
      playerSpawnYaw: 0.72,
      initialWindowOpen: true,
      initialContainmentTapeVisible: true,
    },
    sandbox: {
      mode: 'sandbox',
      environmentId: 'kitchen',
      authoritativeBounds: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: COZINHA_GOURMET_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: CG_WORKSTATION_ANCHOR_XZ.x, z: CG_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: CG_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 1.85, z: 1.18 },
      playerSpawnYaw: 0.65,
      initialWindowOpen: true,
      initialContainmentTapeVisible: true,
    },
  },
};

export function getCozinhaGourmetModeProfile(mode: CustomRoomMode): CozinhaGourmetModeProfile {
  return COZINHA_GOURMET_ROOM_CONFIG.modes[mode];
}

// #endregion

// #region Cozinha Gourmet com Ilha 24m2 - Texturas Procedurais PBR

function createGourmetMicrocementWallTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([228, 224, 217, 255], true),
      roughnessMap: createFallbackTexture([196, 196, 196, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(61823);

  // Parede arquitetonica greige claro acetinado (cozinha gourmet contemporanea)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0.0, '#eae6df');
  baseGrad.addColorStop(0.55, '#e3ded6');
  baseGrad.addColorStop(1.0, '#d9d3c9');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(198, 198, 198)';
  rCtx.fillRect(0, 0, 512, 512);

  // Nuances suaves de microcimento queimado leve / tinta acrilica fosca premium
  for (let i = 0; i < 320; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rad = 16 + rand() * 48;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    const bright = rand() > 0.48;
    grad.addColorStop(
      0,
      bright ? 'rgba(250, 248, 244, 0.055)' : 'rgba(154, 148, 138, 0.05)'
    );
    grad.addColorStop(1, 'rgba(227, 222, 214, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    const rv = Math.round(176 + rand() * 46);
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.18)`;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad * 0.75, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.4, 1.2);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.4, 1.2);
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

function createSubwayMetroTileTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([244, 243, 239, 255], true),
      roughnessMap: createFallbackTexture([74, 74, 74, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(73419);

  // Rejunte cinza-claro no fundo
  ctx.fillStyle = '#c5c2bc';
  ctx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = 'rgb(228, 228, 228)';
  rCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const tileH = 512 / rows;
  const tileW = 512 / cols;
  const grout = 3;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? tileW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x0 = c * tileW + offset;
      const y0 = r * tileH;
      const toneShift = Math.round((rand() - 0.5) * 6);
      const baseR = 246 + toneShift;
      const baseG = 245 + toneShift;
      const baseB = 241 + toneShift;

      const tileGrad = ctx.createLinearGradient(x0, y0, x0, y0 + tileH);
      tileGrad.addColorStop(0.0, `rgb(${Math.min(255, baseR + 5)}, ${Math.min(255, baseG + 5)}, ${Math.min(255, baseB + 5)})`);
      tileGrad.addColorStop(0.18, `rgb(${baseR}, ${baseG}, ${baseB})`);
      tileGrad.addColorStop(0.84, `rgb(${baseR - 4}, ${baseG - 4}, ${baseB - 4})`);
      tileGrad.addColorStop(1.0, `rgb(${baseR - 14}, ${baseG - 14}, ${baseB - 14})`);

      ctx.fillStyle = tileGrad;
      ctx.fillRect(x0 + grout, y0 + grout, tileW - grout * 2, tileH - grout * 2);

      // Bisel brilhante interno do azulejo metro
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x0 + grout + 2, y0 + grout + 2, tileW - grout * 2 - 4, tileH - grout * 2 - 4);

      // Superficie esmaltada brilhante no mapa de rugosidade
      rCtx.fillStyle = 'rgb(52, 52, 52)';
      rCtx.fillRect(x0 + grout, y0 + grout, tileW - grout * 2, tileH - grout * 2);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 1.1);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.2, 1.1);
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

function createNeroQuartzCounterTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([42, 45, 50, 255], true),
      roughnessMap: createFallbackTexture([64, 64, 64, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(84211);

  // Pedra quartzo Nero Marquina / Grafite Gourmet com veios minerais finos
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 512);
  baseGrad.addColorStop(0.0, '#25282d');
  baseGrad.addColorStop(0.5, '#1e2126');
  baseGrad.addColorStop(1.0, '#272a30');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(58, 58, 58)';
  rCtx.fillRect(0, 0, 512, 512);

  // Micro-granulacao mineral discreta
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 2.2;
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(92, 98, 108, ${0.06 + rand() * 0.08})`
        : `rgba(14, 16, 20, ${0.12 + rand() * 0.14})`;
    ctx.fillRect(x, y, r, r);
  }

  // Veios brancos e champagne sutis do marmore/quartzo escuro
  for (let v = 0; v < 18; v++) {
    const sx = rand() * 512;
    const sy = rand() * 512;
    const angle = 0.25 + (rand() - 0.5) * 0.85;
    const len = 130 + rand() * 260;
    const warm = v % 4 === 0;
    ctx.strokeStyle = warm
      ? `rgba(218, 198, 162, ${0.16 + rand() * 0.16})`
      : `rgba(228, 232, 238, ${0.14 + rand() * 0.20})`;
    ctx.lineWidth = 0.7 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    let px = sx;
    let py = sy;
    for (let s = 1; s <= 6; s++) {
      px += Math.cos(angle) * (len / 6) + (rand() - 0.5) * 20;
      py += Math.sin(angle) * (len / 6) + (rand() - 0.5) * 20;
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    rCtx.strokeStyle = 'rgba(104, 104, 104, 0.35)';
    rCtx.lineWidth = ctx.lineWidth + 1;
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.8, 1.0);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.8, 1.0);
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

function createCrepeMaskingTapeTexture(): THREE.Texture {
  const surface = createCanvas2D(256, 64);
  if (!surface) {
    return createFallbackTexture([235, 214, 152, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(41907);

  // Papel crepado amarelo-creme classico de fita crepe profissional para isolamento de obra
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0.0, '#e5cc88');
  grad.addColorStop(0.18, '#f0dc9e');
  grad.addColorStop(0.82, '#ebd492');
  grad.addColorStop(1.0, '#d8be78');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  // Micro-vincos transversais caracteristicos do papel crepado
  for (let x = 0; x < 256; x += 2) {
    const a = 0.06 + rand() * 0.10;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255, 250, 232, ${a})` : `rgba(156, 128, 66, ${a})`;
    ctx.fillRect(x, 0, 1, 64);
  }

  // Borda de corte limpa superior e inferior
  ctx.fillStyle = 'rgba(138, 112, 54, 0.38)';
  ctx.fillRect(0, 0, 256, 2);
  ctx.fillRect(0, 62, 256, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createGourmetGardenPanoramaTexture(): THREE.Texture {
  const surface = createCanvas2D(1024, 512);
  if (!surface) {
    return createFallbackTexture([166, 212, 240, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(95131);

  // Ceu ensolarado de fim de manha visto da cozinha gourmet
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 340);
  skyGrad.addColorStop(0.0, '#6bb5e6');
  skyGrad.addColorStop(0.5, '#a8d6f3');
  skyGrad.addColorStop(0.85, '#dceff9');
  skyGrad.addColorStop(1.0, '#f3ece0');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Sol suave no alto a esquerda
  const sunGlow = ctx.createRadialGradient(260, 88, 10, 260, 88, 180);
  sunGlow.addColorStop(0, 'rgba(255, 252, 232, 0.92)');
  sunGlow.addColorStop(0.45, 'rgba(255, 244, 206, 0.34)');
  sunGlow.addColorStop(1, 'rgba(255, 244, 206, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 520, 280);

  drawPaintedCloud(ctx, 210, 105, 175, 52);
  drawPaintedCloud(ctx, 590, 92, 210, 60);
  drawPaintedCloud(ctx, 860, 120, 170, 50);

  // Muro de jardim residencial contemporaneo com madeira ripada e jardim vertical
  const gardenWallY = 318;
  ctx.fillStyle = '#ddd6ca';
  ctx.fillRect(0, gardenWallY, 1024, 512 - gardenWallY);
  ctx.fillStyle = '#c4baa8';
  ctx.fillRect(0, gardenWallY - 8, 1024, 10);

  // Textura discreta do muro externo
  for (let i = 0; i < 900; i++) {
    const mx = rand() * 1024;
    const my = gardenWallY + rand() * (512 - gardenWallY);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(116, 104, 88, 0.08)';
    ctx.fillRect(mx, my, 2, 2);
  }

  // Folhagens tropicais do jardim gourmet
  drawNaturalLeafCluster(ctx, 145, 395, 230, 165, 7011, false);
  drawNaturalLeafCluster(ctx, 485, 408, 250, 145, 7022, true);
  drawNaturalLeafCluster(ctx, 845, 398, 260, 175, 7033, false);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createInductionCooktopTexture(): THREE.Texture {
  const surface = createCanvas2D(512, 320);
  if (!surface) {
    return createFallbackTexture([16, 18, 22, 255], true);
  }
  const { canvas, ctx } = surface;

  // Vidro vitroceramico preto profundo
  ctx.fillStyle = '#101216';
  ctx.fillRect(0, 0, 512, 320);

  // Moldura serigrafada sutil
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 300);

  // 5 zonas de inducao (4 perimetrais + 1 central dupla)
  const burners: readonly [number, number, number][] = [
    [112, 92, 54],
    [112, 214, 46],
    [256, 148, 66],
    [400, 92, 50],
    [400, 214, 54],
  ];
  for (let i = 0; i < burners.length; i++) {
    const [bx, by, rad] = burners[i];
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.56)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, rad * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Cruz central discreta da zona de inducao
    ctx.beginPath();
    ctx.moveTo(bx - 8, by);
    ctx.lineTo(bx + 8, by);
    ctx.moveTo(bx, by - 8);
    ctx.lineTo(bx, by + 8);
    ctx.stroke();
  }

  // Painel touch frontal em vermelho suave / branco
  ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
  ctx.fillRect(210, 282, 92, 6);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  for (let k = 0; k < 6; k++) {
    ctx.fillRect(154 + k * 40, 268, 14, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// #endregion

// #region Cozinha Gourmet com Ilha 24m2 - Construtor 3D Compartilhado

export function buildCozinhaGourmetRoomShell(options?: {
  mode?: CustomRoomMode;
}): CozinhaGourmetRoomShellResult {
  const activeMode: CustomRoomMode = options?.mode ?? 'campaign';
  const modeProfile = COZINHA_GOURMET_ROOM_CONFIG.modes[activeMode];

  const group = new THREE.Group();
  group.name = 'cozinha_gourmet_ilha_24m2_room_shell';
  group.userData.roomId = COZINHA_GOURMET_ROOM_LAYOUT.id;
  group.userData.roomMode = activeMode;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Pre-alocar Box3 de obstaculos solidos (Zero-GC em consultas por frame)
  const obstacleBoxes: THREE.Box3[] = COZINHA_GOURMET_SOLID_OBSTACLES.map(
    (obs) =>
      new THREE.Box3(
        new THREE.Vector3(obs.minX, obs.minY, obs.minZ),
        new THREE.Vector3(obs.maxX, obs.maxY, obs.maxZ)
      )
  );
  // #region Cozinha Gourmet - Colisores das Divisas/Ombreiras do Portal Sul para o Recuo (Zero-GC)
  const cgDividerZMargin = 0.08; // Espessura total 0.32m (0.16m parede + 2x0.08m) contra atravessamento
  const cgDividerJambMargin = 0.08; // Margem extra na quina/ombreira alem do batente (0.036m), vao central 100% livre
  const cgDividerOuterMinX = -CG_HALF_W - CG_WALL_THICKNESS - CG_CORNER_OVERLAP;
  const cgDividerOuterMaxX = CG_HALF_W + CG_WALL_THICKNESS + CG_CORNER_OVERLAP;
  const cgDividerMinZ = CG_HALF_D - cgDividerZMargin;
  const cgDividerMaxZ = CG_HALF_D + CG_WALL_THICKNESS + cgDividerZMargin;
  const cgDividerWestMaxX = -CG_PORTAL_OPEN_W * 0.5 + 0.036 + cgDividerJambMargin;
  const cgDividerEastMinX = CG_PORTAL_OPEN_W * 0.5 - 0.036 - cgDividerJambMargin;
  obstacleBoxes.push(
    new THREE.Box3(
      new THREE.Vector3(cgDividerOuterMinX, 0, cgDividerMinZ),
      new THREE.Vector3(cgDividerWestMaxX, CG_ROOM_HEIGHT, cgDividerMaxZ)
    ),
    new THREE.Box3(
      new THREE.Vector3(cgDividerEastMinX, 0, cgDividerMinZ),
      new THREE.Vector3(cgDividerOuterMaxX, CG_ROOM_HEIGHT, cgDividerMaxZ)
    )
  );
  // #endregion

  // Texturas procedurais PBR
  const wallMicroTex = createGourmetMicrocementWallTextures();
  trackTex(wallMicroTex.map);
  trackTex(wallMicroTex.roughnessMap);

  const subwayTileTex = createSubwayMetroTileTextures();
  trackTex(subwayTileTex.map);
  trackTex(subwayTileTex.roughnessMap);

  const neroQuartzTex = createNeroQuartzCounterTextures();
  trackTex(neroQuartzTex.map);
  trackTex(neroQuartzTex.roughnessMap);

  const freijoTex = createFreijoWalnutCabinetTextures();
  trackTex(freijoTex.map);
  trackTex(freijoTex.roughnessMap);

  const crepeTapeTex = trackTex(createCrepeMaskingTapeTexture());
  const gardenPanoramaTex = trackTex(createGourmetGardenPanoramaTexture());
  const cooktopTex = trackTex(createInductionCooktopTexture());
  const thresholdStoneTex = trackTex(createGraniteThresholdTexture());
  const dustTex = trackTex(createSpaSteamParticleTexture());

  // Materiais PBR compartilhados (paredes internas obrigatoriamente com THREE.DoubleSide)
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: wallMicroTex.map,
      roughnessMap: wallMicroTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const backsplashTileMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: subwayTileTex.map,
      roughnessMap: subwayTileTex.roughnessMap,
      roughness: 0.22,
      metalness: 0.03,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f4ef,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const exteriorSealerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26272b,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const warmLedEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xffe4b5,
      emissiveIntensity: 0.82,
      roughness: 0.26,
      metalness: 0.0,
    })
  );

  const neroQuartzMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: neroQuartzTex.map,
      roughnessMap: neroQuartzTex.roughnessMap,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.78,
      clearcoatRoughness: 0.10,
    })
  );

  const graphiteCabinetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b3038,
      roughness: 0.56,
      metalness: 0.06,
    })
  );

  const graphitePlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const freijoWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: freijoTex.map,
      roughnessMap: freijoTex.roughnessMap,
      roughness: 0.50,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const matteBlackMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1d22,
      roughness: 0.36,
      metalness: 0.78,
    })
  );

  const brushedStainlessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.26,
      metalness: 0.86,
    })
  );

  const darkSinkInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x85909d,
      roughness: 0.32,
      metalness: 0.82,
    })
  );

  const brushedBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4b374,
      roughness: 0.25,
      metalness: 0.88,
    })
  );

  const cooktopGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: cooktopTex,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );

  const ovenGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x12151a,
      roughness: 0.06,
      metalness: 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff2fb,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const displayGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6edf2,
      roughness: 0.26,
      metalness: 0.05,
      clearcoat: 0.65,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const crepeTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: crepeTapeTex,
      roughness: 0.78,
      metalness: 0.01,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const thresholdStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: thresholdStoneTex,
      roughness: 0.34,
      metalness: 0.06,
    })
  );

  const ceramicPropMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f1ea,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.7,
    })
  );

  const oliveBottleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4d6b2a,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.88,
    })
  );

  const windowSkyBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: gardenPanoramaTex,
      side: THREE.DoubleSide,
    })
  );

  // #region Cozinha Gourmet - Conexao Textura Real cozinha_jardim.webp (cg_window_exterior_landscape)
  // Fallback procedural gardenPanoramaTex mantido ativo imediatamente ate a imagem carregar
  loadSafeRoomTexture(
    COZINHA_JARDIM_TEXTURE_URL,
    (tex) => {
      if (group.children.length === 0 && !group.parent) {
        tex.dispose();
        return;
      }
      trackTex(tex);
      windowSkyBackdropMat.map = tex;
      windowSkyBackdropMat.needsUpdate = true;
    },
    'cozinha_jardim.webp'
  );
  // #endregion

  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: '#fff7e4',
      size: 0.018,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Helper interno de construcao de caixas arquitetonicas
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name: string,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PAREDES INTERNAS HERMETICAS NOS 4 LADOS (6.00m x 4.00m x 2.85m, DoubleSide)
  //    Quinas fechadas com sobreposicao dupla de 12cm + pilares externos de vedacao
  //    para garantia absoluta contra vazamento de fundo.
  // =========================================================================
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'cg_walls_hermetic_shell';
  group.add(wallsGroup);

  const wallFullH = CG_ROOM_HEIGHT + 0.10; // y in [-0.04, 2.91]
  const wallCenterY = -0.04 + wallFullH * 0.5;
  const wallSpanX = CG_ROOM_WIDTH + (CG_WALL_THICKNESS + CG_CORNER_OVERLAP) * 2;
  const wallSpanZ = CG_ROOM_DEPTH + (CG_WALL_THICKNESS + CG_CORNER_OVERLAP) * 2;
  const northZ = -CG_HALF_D - CG_WALL_THICKNESS * 0.5;
  const southZ = CG_HALF_D + CG_WALL_THICKNESS * 0.5;
  const westX = -CG_HALF_W - CG_WALL_THICKNESS * 0.5;
  const eastX = CG_HALF_W + CG_WALL_THICKNESS * 0.5;

  // Parede Norte (-Z) totalmente fechada com transpasse nas duas quinas norte
  addBox(
    wallsGroup,
    wallSpanX,
    wallFullH,
    CG_WALL_THICKNESS,
    0,
    wallCenterY,
    northZ,
    wallMat,
    'cg_wall_north_closed'
  );

  // #region Cozinha Gourmet 24m2 - Portal Aberto Sul (+Z), Soleira Demarcada e Area de Servico Seca
  const cgPortalHeaderH = CG_ROOM_HEIGHT + 0.06 - CG_PORTAL_HEAD_Y;
  const cgPortalPierSpanW = CG_PORTAL_PIER_W + CG_WALL_THICKNESS + CG_CORNER_OVERLAP;
  const cgSouthOuterMinX = -CG_HALF_W - CG_WALL_THICKNESS - CG_CORNER_OVERLAP;
  const cgSouthOuterMaxX = CG_HALF_W + CG_WALL_THICKNESS + CG_CORNER_OVERLAP;

  addBox(
    wallsGroup,
    cgPortalPierSpanW,
    wallFullH,
    CG_WALL_THICKNESS,
    cgSouthOuterMinX + cgPortalPierSpanW * 0.5,
    wallCenterY,
    southZ,
    wallMat,
    'cg_wall_south_portal_west_pier'
  );
  addBox(
    wallsGroup,
    cgPortalPierSpanW,
    wallFullH,
    CG_WALL_THICKNESS,
    cgSouthOuterMaxX - cgPortalPierSpanW * 0.5,
    wallCenterY,
    southZ,
    wallMat,
    'cg_wall_south_portal_east_pier'
  );
  addBox(
    wallsGroup,
    CG_PORTAL_OPEN_W + 0.06,
    cgPortalHeaderH,
    CG_WALL_THICKNESS,
    0,
    CG_PORTAL_HEAD_Y + cgPortalHeaderH * 0.5,
    southZ,
    wallMat,
    'cg_wall_south_portal_header'
  );

  // Mochetas / Batentes do portal em nogueira (THREE.DoubleSide, vao 100% livre de colisor fantasma)
  const cgJambD = CG_WALL_THICKNESS + 0.024;
  const cgJambT = 0.036;
  addBox(
    wallsGroup,
    cgJambT,
    CG_PORTAL_HEAD_Y,
    cgJambD,
    -CG_PORTAL_OPEN_W * 0.5 + cgJambT * 0.5,
    CG_PORTAL_HEAD_Y * 0.5,
    southZ,
    freijoWoodMat,
    'cg_portal_jamb_west'
  );
  addBox(
    wallsGroup,
    cgJambT,
    CG_PORTAL_HEAD_Y,
    cgJambD,
    CG_PORTAL_OPEN_W * 0.5 - cgJambT * 0.5,
    CG_PORTAL_HEAD_Y * 0.5,
    southZ,
    freijoWoodMat,
    'cg_portal_jamb_east'
  );
  addBox(
    wallsGroup,
    CG_PORTAL_OPEN_W,
    cgJambT,
    cgJambD,
    0,
    CG_PORTAL_HEAD_Y - cgJambT * 0.5,
    southZ,
    freijoWoodMat,
    'cg_portal_jamb_top'
  );

  // Soleira de granito Sao Gabriel + Fita Azul de Contencao separando a Cozinha da Area de Servico Seca
  const cgPortalThresholdStone = addBox(
    wallsGroup,
    CG_PORTAL_OPEN_W,
    0.006,
    CG_WALL_THICKNESS + 0.04,
    0,
    0.0048,
    CG_HALF_D + 0.02,
    thresholdStoneMat,
    'cg_portal_threshold_stone',
    false,
    true
  );
  cgPortalThresholdStone.raycast = () => {};

  const cgPortalBlueTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const cgPortalThresholdTape = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(CG_PORTAL_OPEN_W, 0.042)),
    cgPortalBlueTapeMat
  );
  cgPortalThresholdTape.name = 'cg_portal_threshold_blue_tape';
  cgPortalThresholdTape.rotation.x = -Math.PI * 0.5;
  cgPortalThresholdTape.position.set(0, 0.0084, CG_HALF_D - 0.018);
  cgPortalThresholdTape.receiveShadow = true;
  cgPortalThresholdTape.raycast = () => {};
  wallsGroup.add(cgPortalThresholdTape);

  // Recuo Lateral / Area de Servico Seca (z in [+2.00, +4.60], x in [-3.00, +3.00])
  const cgDryServiceGroup = new THREE.Group();
  cgDryServiceGroup.name = 'cg_dry_service_recess_group';
  group.add(cgDryServiceGroup);

  const cgRecessCenterZ = CG_RECESS_MIN_Z + CG_RECESS_DEPTH * 0.5; // +3.30
  const cgRecessBackZ = CG_RECESS_MAX_Z + CG_WALL_THICKNESS * 0.5;
  const cgDryServiceFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcfc9be,
      roughness: 0.76,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const cgDryFloorMesh = addBox(
    cgDryServiceGroup,
    CG_ROOM_WIDTH,
    0.04,
    CG_RECESS_DEPTH,
    0,
    -0.0152,
    cgRecessCenterZ,
    cgDryServiceFloorMat,
    'cg_dry_service_secondary_floor',
    false,
    true
  );
  cgDryFloorMesh.raycast = () => {};

  const cgDryCeilingMesh = addBox(
    cgDryServiceGroup,
    wallSpanX,
    0.14,
    CG_RECESS_DEPTH + CG_WALL_THICKNESS * 2,
    0,
    CG_ROOM_HEIGHT + 0.07,
    cgRecessCenterZ,
    ceilingMat,
    'cg_dry_service_ceiling',
    false,
    true
  );
  cgDryCeilingMesh.raycast = () => {};

  addBox(
    cgDryServiceGroup,
    wallSpanX,
    wallFullH,
    CG_WALL_THICKNESS,
    0,
    wallCenterY,
    cgRecessBackZ,
    wallMat,
    'cg_dry_service_back_wall'
  );
  addBox(
    cgDryServiceGroup,
    CG_WALL_THICKNESS,
    wallFullH,
    CG_RECESS_DEPTH + CG_WALL_THICKNESS * 2,
    westX,
    wallCenterY,
    cgRecessCenterZ,
    wallMat,
    'cg_dry_service_west_wall'
  );
  addBox(
    cgDryServiceGroup,
    CG_WALL_THICKNESS,
    wallFullH,
    CG_RECESS_DEPTH + CG_WALL_THICKNESS * 2,
    eastX,
    wallCenterY,
    cgRecessCenterZ,
    wallMat,
    'cg_dry_service_east_wall'
  );

  addBox(
    cgDryServiceGroup,
    CG_ROOM_WIDTH,
    0.10,
    0.018,
    0,
    0.05,
    CG_RECESS_MAX_Z - 0.009,
    thresholdStoneMat,
    'cg_dry_service_baseboard_south',
    false,
    true
  );
  addBox(
    cgDryServiceGroup,
    0.018,
    0.10,
    CG_RECESS_DEPTH,
    -CG_HALF_W + 0.009,
    0.05,
    cgRecessCenterZ,
    thresholdStoneMat,
    'cg_dry_service_baseboard_west',
    false,
    true
  );
  addBox(
    cgDryServiceGroup,
    0.018,
    0.10,
    CG_RECESS_DEPTH,
    CG_HALF_W - 0.009,
    0.05,
    cgRecessCenterZ,
    thresholdStoneMat,
    'cg_dry_service_baseboard_east',
    false,
    true
  );

  for (const [rcx, rcz, rtag] of [
    [-CG_HALF_W - CG_WALL_THICKNESS * 0.5, CG_RECESS_MAX_Z + CG_WALL_THICKNESS * 0.5, 'sw_ext'],
    [CG_HALF_W + CG_WALL_THICKNESS * 0.5, CG_RECESS_MAX_Z + CG_WALL_THICKNESS * 0.5, 'se_ext'],
  ] as const) {
    const rSeal = addBox(
      cgDryServiceGroup,
      CG_WALL_THICKNESS + CG_CORNER_OVERLAP,
      wallFullH + 0.08,
      CG_WALL_THICKNESS + CG_CORNER_OVERLAP,
      rcx,
      wallCenterY,
      rcz,
      exteriorSealerMat,
      `cg_dry_service_corner_seal_${rtag}`,
      false,
      false
    );
    rSeal.raycast = () => {};
  }

  const cgServiceLight = new THREE.PointLight(0xfff4e0, 0.96, 7.2, 1.5);
  cgServiceLight.name = 'cg_dry_service_ceiling_light';
  cgServiceLight.position.set(0, CG_ROOM_HEIGHT - 0.16, cgRecessCenterZ);
  cgDryServiceGroup.add(cgServiceLight);
  // #endregion

  // Parede Oeste (-X) com abertura real da janela panoramica (z in [-0.85, +1.35], y in [1.02, 2.28])
  const winMinZ = CG_WIN_CENTER_Z - CG_WIN_WIDTH * 0.5; // -0.85
  const winMaxZ = CG_WIN_CENTER_Z + CG_WIN_WIDTH * 0.5; // +1.35
  const westOuterMinZ = -CG_HALF_D - CG_WALL_THICKNESS - CG_CORNER_OVERLAP; // -2.28
  const westOuterMaxZ = CG_HALF_D + CG_WALL_THICKNESS + CG_CORNER_OVERLAP; // +2.28

  const westNorthD = winMinZ - westOuterMinZ;
  const westSouthD = westOuterMaxZ - winMaxZ;
  const winApronH = CG_WIN_SILL_Y + 0.04;
  const winHeaderH = CG_ROOM_HEIGHT + 0.06 - CG_WIN_HEAD_Y;

  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    wallFullH,
    westNorthD,
    westX,
    wallCenterY,
    westOuterMinZ + westNorthD * 0.5,
    wallMat,
    'cg_wall_west_north_pier'
  );
  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    wallFullH,
    westSouthD,
    westX,
    wallCenterY,
    winMaxZ + westSouthD * 0.5,
    wallMat,
    'cg_wall_west_south_pier'
  );
  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    winApronH,
    CG_WIN_WIDTH + 0.04,
    westX,
    -0.04 + winApronH * 0.5,
    CG_WIN_CENTER_Z,
    wallMat,
    'cg_wall_west_window_apron'
  );
  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    winHeaderH,
    CG_WIN_WIDTH + 0.04,
    westX,
    CG_WIN_HEAD_Y + winHeaderH * 0.5,
    CG_WIN_CENTER_Z,
    wallMat,
    'cg_wall_west_window_header'
  );

  // Parede Leste (+X) com abertura da porta gourmet (z in [0.45, 1.45], y in [0, 2.16])
  const eastOuterMinZ = westOuterMinZ;
  const eastOuterMaxZ = westOuterMaxZ;
  const eastNorthD = cgDoorMinZ - eastOuterMinZ;
  const eastSouthD = eastOuterMaxZ - cgDoorMaxZ;
  const doorHeaderH = CG_ROOM_HEIGHT + 0.06 - CG_DOOR_HEIGHT;

  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    wallFullH,
    eastNorthD,
    eastX,
    wallCenterY,
    eastOuterMinZ + eastNorthD * 0.5,
    wallMat,
    'cg_wall_east_north_pier'
  );
  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    wallFullH,
    eastSouthD,
    eastX,
    wallCenterY,
    cgDoorMaxZ + eastSouthD * 0.5,
    wallMat,
    'cg_wall_east_south_pier'
  );
  addBox(
    wallsGroup,
    CG_WALL_THICKNESS,
    doorHeaderH,
    CG_DOOR_WIDTH + 0.04,
    eastX,
    CG_DOOR_HEIGHT + doorHeaderH * 0.5,
    CG_DOOR_CENTER_Z,
    wallMat,
    'cg_wall_east_door_header'
  );

  // Vedacao opaca atras da porta fechada (zero vazamento de fundo)
  const doorBackSeal = addBox(
    wallsGroup,
    0.04,
    CG_DOOR_HEIGHT + 0.16,
    CG_DOOR_WIDTH + 0.16,
    CG_HALF_W + CG_WALL_THICKNESS + 0.02,
    (CG_DOOR_HEIGHT + 0.16) * 0.5 - 0.04,
    CG_DOOR_CENTER_Z,
    exteriorSealerMat,
    'cg_wall_east_door_back_seal',
    false,
    false
  );
  doorBackSeal.raycast = () => {};

  // 4 pilares externos de travamento de quina (vedacao hermetica absoluta)
  const cornerPostSize = CG_WALL_THICKNESS + CG_CORNER_OVERLAP;
  const cornerCoords: readonly [number, number, string][] = [
    [-CG_HALF_W - cornerPostSize * 0.5 + 0.01, -CG_HALF_D - cornerPostSize * 0.5 + 0.01, 'nw'],
    [CG_HALF_W + cornerPostSize * 0.5 - 0.01, -CG_HALF_D - cornerPostSize * 0.5 + 0.01, 'ne'],
    [-CG_HALF_W - cornerPostSize * 0.5 + 0.01, CG_HALF_D + cornerPostSize * 0.5 - 0.01, 'sw'],
    [CG_HALF_W + cornerPostSize * 0.5 - 0.01, CG_HALF_D + cornerPostSize * 0.5 - 0.01, 'se'],
  ];
  for (let i = 0; i < cornerCoords.length; i++) {
    const [cx, cz, tag] = cornerCoords[i];
    const post = addBox(
      wallsGroup,
      cornerPostSize,
      wallFullH + 0.08,
      cornerPostSize,
      cx,
      wallCenterY,
      cz,
      exteriorSealerMat,
      `cg_corner_seal_${tag}`,
      false,
      false
    );
    post.raycast = () => {};
  }

  // Painel de revestimento azulejo metro na parede norte entre a bancada e os armarios aereos
  const backsplashW = CG_COUNTER_MAX_X - CG_COUNTER_MIN_X; // 3.60m
  const backsplashH = 0.72;
  const backsplashCenterX = (CG_COUNTER_MIN_X + CG_COUNTER_MAX_X) * 0.5;
  addBox(
    wallsGroup,
    backsplashW,
    backsplashH,
    0.016,
    backsplashCenterX,
    CG_COUNTER_TOP_Y + backsplashH * 0.5,
    -CG_HALF_D + 0.008,
    backsplashTileMat,
    'cg_north_subway_backsplash',
    false,
    true
  );

  // =========================================================================
  // 2. TETO REBAIXADO EM GESSO + SANCA ILUMINADA + 6 SPOTS EMBUTIDOS
  // =========================================================================
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'cg_ceiling_cove_and_spots';
  group.add(ceilingGroup);

  // Laje superior estendida alem de todas as paredes
  addBox(
    ceilingGroup,
    wallSpanX + 0.16,
    0.14,
    wallSpanZ + 0.16,
    0,
    CG_ROOM_HEIGHT + 0.07,
    0,
    ceilingMat,
    'cg_ceiling_slab',
    false,
    true
  );

  // Forro rebaixado em gesso com sanca iluminada perimetral
  const dropCeilingY = CG_ROOM_HEIGHT - 0.075;
  const coveInset = 0.18;
  const dropW = CG_ROOM_WIDTH - coveInset * 2;
  const dropD = CG_ROOM_DEPTH - coveInset * 2;
  addBox(
    ceilingGroup,
    dropW,
    0.055,
    dropD,
    0,
    dropCeilingY,
    0,
    ceilingMat,
    'cg_ceiling_gypsum_drop',
    false,
    true
  );

  const ledStripH = 0.014;
  const ledStripT = 0.018;
  addBox(ceilingGroup, dropW - 0.04, ledStripH, ledStripT, 0, dropCeilingY + 0.032, -dropD * 0.5 - 0.008, warmLedEmissiveMat, 'cg_cove_led_n', false, false);
  addBox(ceilingGroup, dropW - 0.04, ledStripH, ledStripT, 0, dropCeilingY + 0.032, dropD * 0.5 + 0.008, warmLedEmissiveMat, 'cg_cove_led_s', false, false);
  addBox(ceilingGroup, ledStripT, ledStripH, dropD - 0.04, -dropW * 0.5 - 0.008, dropCeilingY + 0.032, 0, warmLedEmissiveMat, 'cg_cove_led_w', false, false);
  addBox(ceilingGroup, ledStripT, ledStripH, dropD - 0.04, dropW * 0.5 + 0.008, dropCeilingY + 0.032, 0, warmLedEmissiveMat, 'cg_cove_led_e', false, false);

  // 6 spots LED embutidos distribuidos sobre a circulacao e bancada
  const spotBezelGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.054, 0.012, 20));
  const spotLensGeo = trackGeo(new THREE.CylinderGeometry(0.040, 0.040, 0.014, 20));
  const spotCoords: readonly [number, number][] = [
    [-1.95, -0.85],
    [0.10, -0.85],
    [2.05, -0.85],
    [-1.95, 1.15],
    [0.10, 1.15],
    [2.05, 1.15],
  ];
  for (let i = 0; i < spotCoords.length; i++) {
    const [sx, sz] = spotCoords[i];
    const bezel = new THREE.Mesh(spotBezelGeo, matteBlackMetalMat);
    bezel.name = `cg_ceiling_spot_bezel_${i}`;
    bezel.position.set(sx, dropCeilingY - 0.03, sz);
    const lens = new THREE.Mesh(spotLensGeo, warmLedEmissiveMat);
    lens.name = `cg_ceiling_spot_lens_${i}`;
    lens.position.set(sx, dropCeilingY - 0.032, sz);
    ceilingGroup.add(bezel, lens);
  }

  // =========================================================================
  // 3. ILHA GOURMET CENTRAL (2.00m x 0.90m, OBSTACULO SOLIDO + DESCONTO DE AREA)
  //    Tampo cascata em quartzo Nero Marquina, frente ripada em freijo,
  //    cooktop inducao 5 bocas, coifa de ilha suspensa e 2 pendentes modernos.
  // =========================================================================
  const islandGroup = new THREE.Group();
  islandGroup.name = 'cg_central_island_group';
  group.add(islandGroup);

  const islandW = CG_ISLAND_MAX_X - CG_ISLAND_MIN_X; // 2.00m
  const islandD = CG_ISLAND_MAX_Z - CG_ISLAND_MIN_Z; // 0.90m
  const islandCenterX = (CG_ISLAND_MIN_X + CG_ISLAND_MAX_X) * 0.5; // +0.10
  const islandCenterZ = (CG_ISLAND_MIN_Z + CG_ISLAND_MAX_Z) * 0.5; // +0.15
  const islandBodyH = CG_ISLAND_TOP_Y - CG_ISLAND_SLAB_THICKNESS - CG_ISLAND_TOEKICK_H; // 0.752m
  const waterfallT = 0.062;

  // Rodape recuado da ilha (base firme no piso y = 0)
  addBox(
    islandGroup,
    islandW - waterfallT * 2 - 0.02,
    CG_ISLAND_TOEKICK_H,
    islandD - 0.08,
    islandCenterX,
    CG_ISLAND_TOEKICK_H * 0.5,
    islandCenterZ,
    graphitePlinthMat,
    'cg_island_recessed_plinth'
  );

  // Corpo estrutural de marcenaria grafite fosco
  addBox(
    islandGroup,
    islandW - waterfallT * 2,
    islandBodyH,
    islandD - 0.04,
    islandCenterX,
    CG_ISLAND_TOEKICK_H + islandBodyH * 0.5,
    islandCenterZ,
    graphiteCabinetMat,
    'cg_island_cabinet_core'
  );

  // Ripado frontal em madeira freijo voltado para a face Sul (+Z) via InstancedMesh
  const islandSlatCount = 34;
  const islandInnerW = islandW - waterfallT * 2 - 0.06;
  const islandSlatStep = islandInnerW / islandSlatCount;
  const islandSlatGeo = trackGeo(
    new THREE.BoxGeometry(islandSlatStep * 0.58, islandBodyH - 0.025, 0.018)
  );
  const islandSlatsInstanced = new THREE.InstancedMesh(
    islandSlatGeo,
    freijoWoodMat,
    islandSlatCount
  );
  islandSlatsInstanced.name = 'cg_island_south_freijo_slats';
  islandSlatsInstanced.castShadow = true;
  islandSlatsInstanced.receiveShadow = true;
  const reusableMatrix = new THREE.Matrix4();
  const slatStartX = islandCenterX - islandInnerW * 0.5 + islandSlatStep * 0.5;
  for (let i = 0; i < islandSlatCount; i++) {
    reusableMatrix.makeTranslation(
      slatStartX + i * islandSlatStep,
      CG_ISLAND_TOEKICK_H + islandBodyH * 0.5,
      CG_ISLAND_MAX_Z - 0.014
    );
    islandSlatsInstanced.setMatrixAt(i, reusableMatrix);
  }
  islandSlatsInstanced.instanceMatrix.needsUpdate = true;
  islandSlatsInstanced.computeBoundingSphere();
  islandGroup.add(islandSlatsInstanced);

  // Frentes de gavetoes gourmet na face de trabalho Norte (-Z) com puxadores em latao escovado
  const drawerCols = 3;
  const drawerW = (islandW - waterfallT * 2 - 0.06) / drawerCols;
  for (let c = 0; c < drawerCols; c++) {
    const dx = CG_ISLAND_MIN_X + waterfallT + 0.03 + drawerW * (c + 0.5);
    // Gaveta superior
    addBox(
      islandGroup,
      drawerW - 0.014,
      0.22,
      0.018,
      dx,
      CG_ISLAND_TOEKICK_H + islandBodyH - 0.12,
      CG_ISLAND_MIN_Z + 0.016,
      graphiteCabinetMat,
      `cg_island_drawer_top_${c}`
    );
    addBox(
      islandGroup,
      0.22,
      0.012,
      0.022,
      dx,
      CG_ISLAND_TOEKICK_H + islandBodyH - 0.04,
      CG_ISLAND_MIN_Z + 0.002,
      brushedBrassMat,
      `cg_island_drawer_top_pull_${c}`
    );
    // Gavetao inferior
    addBox(
      islandGroup,
      drawerW - 0.014,
      islandBodyH - 0.26,
      0.018,
      dx,
      CG_ISLAND_TOEKICK_H + (islandBodyH - 0.26) * 0.5 + 0.01,
      CG_ISLAND_MIN_Z + 0.016,
      graphiteCabinetMat,
      `cg_island_drawer_bot_${c}`
    );
    addBox(
      islandGroup,
      0.22,
      0.012,
      0.022,
      dx,
      CG_ISLAND_TOEKICK_H + islandBodyH - 0.27,
      CG_ISLAND_MIN_Z + 0.002,
      brushedBrassMat,
      `cg_island_drawer_bot_pull_${c}`
    );
  }

  // Tampo principal + laterais em cascata (waterfall) de quartzo Nero Marquina
  addBox(
    islandGroup,
    islandW,
    CG_ISLAND_SLAB_THICKNESS,
    islandD,
    islandCenterX,
    CG_ISLAND_TOP_Y - CG_ISLAND_SLAB_THICKNESS * 0.5,
    islandCenterZ,
    neroQuartzMat,
    'cg_island_quartz_top_slab'
  );
  const waterfallH = CG_ISLAND_TOP_Y - CG_ISLAND_SLAB_THICKNESS;
  addBox(
    islandGroup,
    waterfallT,
    waterfallH,
    islandD,
    CG_ISLAND_MIN_X + waterfallT * 0.5,
    waterfallH * 0.5,
    islandCenterZ,
    neroQuartzMat,
    'cg_island_waterfall_west'
  );
  addBox(
    islandGroup,
    waterfallT,
    waterfallH,
    islandD,
    CG_ISLAND_MAX_X - waterfallT * 0.5,
    waterfallH * 0.5,
    islandCenterZ,
    neroQuartzMat,
    'cg_island_waterfall_east'
  );

  // Fita LED quente discreta sob a projecao sul da ilha
  addBox(
    islandGroup,
    islandInnerW - 0.08,
    0.010,
    0.014,
    islandCenterX,
    CG_ISLAND_TOEKICK_H + 0.006,
    CG_ISLAND_MAX_Z - 0.03,
    warmLedEmissiveMat,
    'cg_island_under_led',
    false,
    false
  );

  // Cooktop de inducao 5 bocas embutido no centro da ilha
  addBox(
    islandGroup,
    0.84,
    0.010,
    0.52,
    islandCenterX - 0.14,
    CG_ISLAND_TOP_Y + 0.005,
    islandCenterZ,
    cooktopGlassMat,
    'cg_island_induction_cooktop',
    false,
    true
  );

  // Props gourmet discretos na ponta leste da ilha (tabua freijo + tigela ceramica + galheteiro azeite)
  const propBaseX = islandCenterX + 0.58;
  addBox(
    islandGroup,
    0.34,
    0.022,
    0.24,
    propBaseX,
    CG_ISLAND_TOP_Y + 0.011,
    islandCenterZ + 0.08,
    freijoWoodMat,
    'cg_island_cutting_board'
  );
  const fruitBowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.075, 0.072, 20)),
    ceramicPropMat
  );
  fruitBowl.name = 'cg_island_ceramic_bowl';
  fruitBowl.position.set(propBaseX - 0.02, CG_ISLAND_TOP_Y + 0.036, islandCenterZ - 0.18);
  fruitBowl.castShadow = true;
  islandGroup.add(fruitBowl);

  const oliveBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.16, 16)),
    oliveBottleMat
  );
  oliveBody.position.set(propBaseX + 0.12, CG_ISLAND_TOP_Y + 0.08, islandCenterZ - 0.16);
  const oliveSpout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.055, 12)),
    brushedBrassMat
  );
  oliveSpout.position.set(propBaseX + 0.12, CG_ISLAND_TOP_Y + 0.185, islandCenterZ - 0.16);
  islandGroup.add(oliveBody, oliveSpout);

  // 3B. Coifa de Ilha Suspensa em Aco Preto Fosco + 2 Pendentes Gourmet
  const hoodGroup = new THREE.Group();
  hoodGroup.name = 'cg_island_range_hood_group';
  group.add(hoodGroup);

  const hoodX = islandCenterX - 0.14;
  const hoodZ = islandCenterZ;
  const hoodBottomY = 1.84;
  const hoodCanopyH = 0.085;
  const hoodDuctH = dropCeilingY - (hoodBottomY + hoodCanopyH);

  addBox(
    hoodGroup,
    0.92,
    hoodCanopyH,
    0.58,
    hoodX,
    hoodBottomY + hoodCanopyH * 0.5,
    hoodZ,
    matteBlackMetalMat,
    'cg_hood_canopy'
  );
  addBox(
    hoodGroup,
    0.34,
    hoodDuctH,
    0.28,
    hoodX,
    hoodBottomY + hoodCanopyH + hoodDuctH * 0.5,
    hoodZ,
    matteBlackMetalMat,
    'cg_hood_chimney_duct'
  );
  // Filtros defletores inox + LED de trabalho sob a coifa
  addBox(
    hoodGroup,
    0.72,
    0.010,
    0.42,
    hoodX,
    hoodBottomY - 0.002,
    hoodZ,
    brushedStainlessMat,
    'cg_hood_baffle_filters',
    false,
    false
  );
  addBox(
    hoodGroup,
    0.78,
    0.008,
    0.022,
    hoodX,
    hoodBottomY - 0.003,
    hoodZ - 0.24,
    warmLedEmissiveMat,
    'cg_hood_task_led_n',
    false,
    false
  );
  addBox(
    hoodGroup,
    0.78,
    0.008,
    0.022,
    hoodX,
    hoodBottomY - 0.003,
    hoodZ + 0.24,
    warmLedEmissiveMat,
    'cg_hood_task_led_s',
    false,
    false
  );

  // Dois pendentes de globo opalino com haste dourada ao lado da coifa sobre a ponta leste da ilha
  const pendantCordGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.78, 10));
  const pendantCapGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.045, 16));
  const pendantGlobeGeo = trackGeo(new THREE.SphereGeometry(0.088, 18, 14));
  const pendantXs: readonly number[] = [islandCenterX + 0.52, islandCenterX + 0.86];
  for (let p = 0; p < pendantXs.length; p++) {
    const px = pendantXs[p];
    const cord = new THREE.Mesh(pendantCordGeo, matteBlackMetalMat);
    cord.position.set(px, dropCeilingY - 0.41, hoodZ);
    const cap = new THREE.Mesh(pendantCapGeo, brushedBrassMat);
    cap.position.set(px, dropCeilingY - 0.80, hoodZ);
    const globe = new THREE.Mesh(pendantGlobeGeo, warmLedEmissiveMat);
    globe.name = `cg_island_pendant_globe_${p}`;
    globe.position.set(px, dropCeilingY - 0.89, hoodZ);
    hoodGroup.add(cord, cap, globe);
  }

  // =========================================================================
  // 4. BANCADA GOURMET NORTE (PIA INOX + TORNEIRA GOURMET + ARMARIOS AEREOS)
  // =========================================================================
  const northCounterGroup = new THREE.Group();
  northCounterGroup.name = 'cg_north_counter_group';
  group.add(northCounterGroup);

  const counterW = CG_COUNTER_MAX_X - CG_COUNTER_MIN_X; // 3.60m
  const counterD = CG_COUNTER_MAX_Z - CG_COUNTER_MIN_Z; // 0.60m
  const counterCenterX = (CG_COUNTER_MIN_X + CG_COUNTER_MAX_X) * 0.5; // +0.30
  const counterCenterZ = (CG_COUNTER_MIN_Z + CG_COUNTER_MAX_Z) * 0.5; // -1.70
  const counterBodyH = CG_COUNTER_TOP_Y - CG_COUNTER_SLAB_THICKNESS - CG_COUNTER_TOEKICK_H; // 0.74m

  // Rodape recuado + gabinete base grafite
  addBox(
    northCounterGroup,
    counterW - 0.04,
    CG_COUNTER_TOEKICK_H,
    counterD - 0.06,
    counterCenterX,
    CG_COUNTER_TOEKICK_H * 0.5,
    counterCenterZ - 0.02,
    graphitePlinthMat,
    'cg_north_counter_plinth'
  );
  addBox(
    northCounterGroup,
    counterW,
    counterBodyH,
    counterD - 0.03,
    counterCenterX,
    CG_COUNTER_TOEKICK_H + counterBodyH * 0.5,
    counterCenterZ - 0.015,
    graphiteCabinetMat,
    'cg_north_counter_base_cabinets'
  );

  // Portas modulares frontais com puxadores em latao
  const baseDoors = 6;
  const baseDoorW = (counterW - 0.06) / baseDoors;
  for (let d = 0; d < baseDoors; d++) {
    const dx = CG_COUNTER_MIN_X + 0.03 + baseDoorW * (d + 0.5);
    addBox(
      northCounterGroup,
      baseDoorW - 0.012,
      counterBodyH - 0.02,
      0.018,
      dx,
      CG_COUNTER_TOEKICK_H + counterBodyH * 0.5,
      CG_COUNTER_MAX_Z - 0.016,
      graphiteCabinetMat,
      `cg_north_base_door_${d}`
    );
    addBox(
      northCounterGroup,
      0.16,
      0.012,
      0.020,
      dx,
      CG_COUNTER_TOEKICK_H + counterBodyH - 0.05,
      CG_COUNTER_MAX_Z - 0.002,
      brushedBrassMat,
      `cg_north_base_pull_${d}`
    );
  }

  // Tampo em quartzo Nero Marquina + frontao baixo
  addBox(
    northCounterGroup,
    counterW,
    CG_COUNTER_SLAB_THICKNESS,
    counterD,
    counterCenterX,
    CG_COUNTER_TOP_Y - CG_COUNTER_SLAB_THICKNESS * 0.5,
    counterCenterZ,
    neroQuartzMat,
    'cg_north_quartz_countertop'
  );
  addBox(
    northCounterGroup,
    counterW,
    0.09,
    0.022,
    counterCenterX,
    CG_COUNTER_TOP_Y + 0.045,
    CG_COUNTER_MIN_Z + 0.011,
    neroQuartzMat,
    'cg_north_quartz_backsplash_lip'
  );

  // Cuba inox dupla gourmet embutida + torneira gourmet flexivel (TubeGeometry)
  const sinkX = 0.28;
  const sinkZ = counterCenterZ + 0.02;
  addBox(
    northCounterGroup,
    0.78,
    0.008,
    0.44,
    sinkX,
    CG_COUNTER_TOP_Y + 0.004,
    sinkZ,
    brushedStainlessMat,
    'cg_north_sink_rim',
    false,
    true
  );
  addBox(
    northCounterGroup,
    0.70,
    0.012,
    0.36,
    sinkX,
    CG_COUNTER_TOP_Y + 0.002,
    sinkZ,
    darkSinkInteriorMat,
    'cg_north_sink_basin',
    false,
    true
  );
  const sinkDrain = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 16)),
    brushedStainlessMat
  );
  sinkDrain.position.set(sinkX + 0.14, CG_COUNTER_TOP_Y + 0.009, sinkZ);
  northCounterGroup.add(sinkDrain);

  const faucetBaseZ = CG_COUNTER_MIN_Z + 0.095;
  const faucetNeckBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.09, 16)),
    matteBlackMetalMat
  );
  faucetNeckBase.position.set(sinkX, CG_COUNTER_TOP_Y + 0.045, faucetBaseZ);
  northCounterGroup.add(faucetNeckBase);

  const gooseneckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sinkX, CG_COUNTER_TOP_Y + 0.08, faucetBaseZ),
    new THREE.Vector3(sinkX, CG_COUNTER_TOP_Y + 0.36, faucetBaseZ + 0.02),
    new THREE.Vector3(sinkX, CG_COUNTER_TOP_Y + 0.43, faucetBaseZ + 0.13),
    new THREE.Vector3(sinkX, CG_COUNTER_TOP_Y + 0.31, faucetBaseZ + 0.21),
  ]);
  const gooseneckMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(gooseneckCurve, 22, 0.012, 10, false)),
    matteBlackMetalMat
  );
  gooseneckMesh.name = 'cg_north_gourmet_faucet_arc';
  gooseneckMesh.castShadow = true;
  northCounterGroup.add(gooseneckMesh);

  const faucetNozzle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.055, 14)),
    brushedBrassMat
  );
  faucetNozzle.position.set(sinkX, CG_COUNTER_TOP_Y + 0.285, faucetBaseZ + 0.21);
  northCounterGroup.add(faucetNozzle);

  // Armarios aereos planejados em madeira freijo + cristaleira iluminada + fita LED sob aereos
  const upperCabBottomY = 1.62;
  const upperCabH = 0.76;
  const upperCabD = 0.36;
  const upperCabZ = CG_COUNTER_MIN_Z + upperCabD * 0.5;
  addBox(
    northCounterGroup,
    counterW,
    upperCabH,
    upperCabD,
    counterCenterX,
    upperCabBottomY + upperCabH * 0.5,
    upperCabZ,
    freijoWoodMat,
    'cg_north_upper_cabinets_core'
  );
  // Modulo central com moldura preta e vidro fumê/canelado
  const vitrineW = 1.18;
  addBox(
    northCounterGroup,
    vitrineW,
    upperCabH - 0.06,
    0.022,
    counterCenterX,
    upperCabBottomY + upperCabH * 0.5,
    CG_COUNTER_MIN_Z + upperCabD + 0.008,
    matteBlackMetalMat,
    'cg_upper_vitrine_frame'
  );
  const vitrineGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(vitrineW - 0.07, upperCabH - 0.13, 0.010)),
    displayGlassMat
  );
  vitrineGlass.position.set(
    counterCenterX,
    upperCabBottomY + upperCabH * 0.5,
    CG_COUNTER_MIN_Z + upperCabD + 0.016
  );
  vitrineGlass.renderOrder = 3;
  northCounterGroup.add(vitrineGlass);

  // Fita LED quente sob toda a extensao dos armarios aereos iluminando a bancada
  addBox(
    northCounterGroup,
    counterW - 0.12,
    0.010,
    0.020,
    counterCenterX,
    upperCabBottomY - 0.005,
    CG_COUNTER_MIN_Z + upperCabD - 0.05,
    warmLedEmissiveMat,
    'cg_north_under_cabinet_led',
    false,
    false
  );

  // =========================================================================
  // 5. TORRE QUENTE (FORNO + MICRO-ONDAS) E GELADEIRA INOX SIDE-BY-SIDE
  // =========================================================================
  const towerGroup = new THREE.Group();
  towerGroup.name = 'cg_appliance_tower_group';
  group.add(towerGroup);

  const towerD = CG_TOWER_MAX_Z - CG_TOWER_MIN_Z; // 0.68m
  const towerCenterZ = (CG_TOWER_MIN_Z + CG_TOWER_MAX_Z) * 0.5; // -1.66

  // 5A. Geladeira Side-by-Side Inox Escovado (x in [-2.96, -2.14])
  const fridgeW = 0.82;
  const fridgeH = 1.84;
  const fridgeCenterX = CG_TOWER_MIN_X + 0.04 + fridgeW * 0.5; // -2.55
  addBox(
    towerGroup,
    fridgeW,
    fridgeH,
    towerD - 0.06,
    fridgeCenterX,
    fridgeH * 0.5,
    towerCenterZ - 0.02,
    brushedStainlessMat,
    'cg_fridge_inox_body'
  );
  // Duas portas frontais verticais + puxadores longos + painel dispenser de agua/gelo
  const fridgeDoorW = fridgeW * 0.5 - 0.01;
  addBox(
    towerGroup,
    fridgeDoorW,
    fridgeH - 0.04,
    0.042,
    fridgeCenterX - fridgeDoorW * 0.5 - 0.005,
    fridgeH * 0.5,
    CG_TOWER_MAX_Z - 0.022,
    brushedStainlessMat,
    'cg_fridge_door_left'
  );
  addBox(
    towerGroup,
    fridgeDoorW,
    fridgeH - 0.04,
    0.042,
    fridgeCenterX + fridgeDoorW * 0.5 + 0.005,
    fridgeH * 0.5,
    CG_TOWER_MAX_Z - 0.022,
    brushedStainlessMat,
    'cg_fridge_door_right'
  );
  addBox(
    towerGroup,
    0.018,
    0.86,
    0.032,
    fridgeCenterX - 0.035,
    1.18,
    CG_TOWER_MAX_Z + 0.014,
    matteBlackMetalMat,
    'cg_fridge_handle_left'
  );
  addBox(
    towerGroup,
    0.018,
    0.86,
    0.032,
    fridgeCenterX + 0.035,
    1.18,
    CG_TOWER_MAX_Z + 0.014,
    matteBlackMetalMat,
    'cg_fridge_handle_right'
  );
  addBox(
    towerGroup,
    0.18,
    0.26,
    0.012,
    fridgeCenterX - fridgeDoorW * 0.5 - 0.02,
    1.28,
    CG_TOWER_MAX_Z + 0.002,
    ovenGlassMat,
    'cg_fridge_dispenser_panel'
  );

  // Armario superior embutido sobre a geladeira ate y = CG_TOWER_HEIGHT (2.38m)
  const overFridgeH = CG_TOWER_HEIGHT - fridgeH - 0.04;
  addBox(
    towerGroup,
    fridgeW + 0.06,
    overFridgeH,
    towerD,
    fridgeCenterX,
    fridgeH + 0.04 + overFridgeH * 0.5,
    towerCenterZ,
    freijoWoodMat,
    'cg_fridge_overhead_cabinet'
  );

  // 5B. Torre Quente em Marcenaria Grafite/Freijo com Forno Eletrico + Micro-ondas (x in [-2.12, -1.50])
  const ovenColW = 0.62;
  const ovenColX = CG_TOWER_MAX_X - ovenColW * 0.5; // -1.81
  addBox(
    towerGroup,
    ovenColW,
    CG_TOWER_HEIGHT,
    towerD,
    ovenColX,
    CG_TOWER_HEIGHT * 0.5,
    towerCenterZ,
    graphiteCabinetMat,
    'cg_oven_tower_cabinet'
  );
  // Forno eletrico de embutir (y in [0.76, 1.34])
  addBox(
    towerGroup,
    0.56,
    0.56,
    0.026,
    ovenColX,
    1.05,
    CG_TOWER_MAX_Z + 0.006,
    ovenGlassMat,
    'cg_builtin_oven_glass'
  );
  addBox(
    towerGroup,
    0.46,
    0.018,
    0.032,
    ovenColX,
    1.25,
    CG_TOWER_MAX_Z + 0.028,
    brushedStainlessMat,
    'cg_builtin_oven_handle'
  );
  // Micro-ondas de embutir (y in [1.40, 1.78])
  addBox(
    towerGroup,
    0.56,
    0.36,
    0.024,
    ovenColX,
    1.59,
    CG_TOWER_MAX_Z + 0.006,
    ovenGlassMat,
    'cg_builtin_microwave_glass'
  );
  addBox(
    towerGroup,
    0.018,
    0.26,
    0.028,
    ovenColX - 0.22,
    1.59,
    CG_TOWER_MAX_Z + 0.024,
    brushedStainlessMat,
    'cg_builtin_microwave_handle'
  );

  // =========================================================================
  // 6. FAIXA DE CONTENCAO COM FITA CREPE VERTICAL NO RODAPE (ISOLAMENTO DE RESINA)
  //    Demarca a ilha central (desconto de area), bancada norte, torre e soleira.
  // =========================================================================
  const containmentTapeGroup = new THREE.Group();
  containmentTapeGroup.name = 'cg_containment_masking_tape_group';
  containmentTapeGroup.visible = modeProfile.initialContainmentTapeVisible;
  group.add(containmentTapeGroup);

  const cgVerticalCrepeTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8dec0,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  if (!crepeTapeMat) {
    containmentTapeGroup.visible = false;
  }

  for (let i = 0; i < COZINHA_GOURMET_CONTAINMENT_TAPE_SEGMENTS.length; i++) {
    const seg = COZINHA_GOURMET_CONTAINMENT_TAPE_SEGMENTS[i];
    const runsAlongZ = seg.depthM > seg.widthM;
    const tapeLengthM = runsAlongZ ? seg.depthM : seg.widthM;
    const tapeMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(tapeLengthM, CG_TAPE_VERTICAL_HEIGHT)),
      cgVerticalCrepeTapeMat
    );
    tapeMesh.name = seg.id;
    tapeMesh.rotation.set(0, runsAlongZ ? Math.PI * 0.5 : 0, 0);
    tapeMesh.position.set(
      (seg.minX + seg.maxX) * 0.5,
      seg.y,
      (seg.minZ + seg.maxZ) * 0.5
    );
    tapeMesh.receiveShadow = true;
    tapeMesh.castShadow = false;
    tapeMesh.raycast = () => {};
    containmentTapeGroup.add(tapeMesh);
  }

  // =========================================================================
  // 7. JANELA PANORAMICA DE CORRER + CAIXA EXTERNA SELADA (PAREDE OESTE -X)
  // =========================================================================
  const windowGroup = new THREE.Group();
  windowGroup.name = 'cg_panoramic_sliding_window_group';
  windowGroup.position.set(-CG_HALF_W, CG_WIN_SILL_Y, CG_WIN_CENTER_Z);
  group.add(windowGroup);

  // Peitoril em quartzo escuro + marco externo preto fosco
  addBox(
    windowGroup,
    CG_WALL_THICKNESS + 0.08,
    0.036,
    CG_WIN_WIDTH + 0.10,
    -CG_WALL_THICKNESS * 0.5,
    -0.014,
    0,
    neroQuartzMat,
    'cg_win_quartz_sill'
  );

  const winFrameD = 0.082;
  const winBarT = 0.038;
  const frameCenterX = -CG_WALL_THICKNESS * 0.5;
  addBox(windowGroup, winFrameD, winBarT, CG_WIN_WIDTH, frameCenterX, winBarT * 0.5, 0, matteBlackMetalMat, 'cg_win_frame_bottom');
  addBox(windowGroup, winFrameD, winBarT, CG_WIN_WIDTH, frameCenterX, CG_WIN_HEIGHT - winBarT * 0.5, 0, matteBlackMetalMat, 'cg_win_frame_top');
  addBox(windowGroup, winFrameD, CG_WIN_HEIGHT, winBarT, frameCenterX, CG_WIN_HEIGHT * 0.5, -CG_WIN_WIDTH * 0.5 + winBarT * 0.5, matteBlackMetalMat, 'cg_win_frame_north');
  addBox(windowGroup, winFrameD, CG_WIN_HEIGHT, winBarT, frameCenterX, CG_WIN_HEIGHT * 0.5, CG_WIN_WIDTH * 0.5 - winBarT * 0.5, matteBlackMetalMat, 'cg_win_frame_south');

  const innerSpanW = CG_WIN_WIDTH - winBarT * 2;
  const sashW = innerSpanW * 0.5 + 0.034;
  const sashH = CG_WIN_HEIGHT - winBarT * 2 - 0.008;
  const sashBar = 0.030;

  const buildKitchenSash = (name: string, withLatch: boolean): THREE.Group => {
    const sash = new THREE.Group();
    sash.name = name;
    addBox(sash, 0.024, sashBar, sashW, 0, -sashH * 0.5 + sashBar * 0.5, 0, matteBlackMetalMat, `${name}_bot`);
    addBox(sash, 0.024, sashBar, sashW, 0, sashH * 0.5 - sashBar * 0.5, 0, matteBlackMetalMat, `${name}_top`);
    addBox(sash, 0.024, sashH, sashBar, 0, 0, -sashW * 0.5 + sashBar * 0.5, matteBlackMetalMat, `${name}_n`);
    addBox(sash, 0.024, sashH, sashBar, 0, 0, sashW * 0.5 - sashBar * 0.5, matteBlackMetalMat, `${name}_s`);

    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(sashW - sashBar * 2, sashH - sashBar * 2)),
      windowGlassMat
    );
    glassMesh.name = `${name}_glass`;
    glassMesh.rotation.y = Math.PI * 0.5;
    glassMesh.renderOrder = 3;
    sash.add(glassMesh);

    if (withLatch) {
      addBox(sash, 0.016, 0.11, 0.018, 0.018, 0, sashW * 0.5 - sashBar * 0.5, brushedBrassMat, `${name}_latch`, false, false);
    }
    return sash;
  };

  // Folha fixa norte (trilho externo) + folha deslizante sul (trilho interno)
  const fixedSashZ = -innerSpanW * 0.25 + 0.008;
  const fixedSash = buildKitchenSash('cg_win_sash_fixed_north', false);
  fixedSash.position.set(frameCenterX - 0.016, CG_WIN_HEIGHT * 0.5, fixedSashZ);
  windowGroup.add(fixedSash);

  const closedSlidingSashZ = innerSpanW * 0.25 - 0.008;
  const openSlidingSashZ = fixedSashZ + 0.08;
  const slidingSashGroup = buildKitchenSash('cg_win_sash_sliding_south', true);
  slidingSashGroup.position.set(frameCenterX + 0.016, CG_WIN_HEIGHT * 0.5, openSlidingSashZ);
  windowGroup.add(slidingSashGroup);

  // Caixa externa selada atras da janela (panorama de jardim + 5 faces opacas => ZERO vazamento)
  const lightBoxW = CG_WIN_WIDTH + 0.44;
  const lightBoxH = CG_WIN_HEIGHT + 0.44;
  const lightBoxD = 0.34;
  const lightBoxBackX = -CG_WALL_THICKNESS - lightBoxD;

  const skyPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(lightBoxW, lightBoxH)),
    windowSkyBackdropMat
  );
  skyPlane.name = 'cg_win_exterior_garden_backdrop';
  skyPlane.rotation.y = Math.PI * 0.5;
  skyPlane.position.set(lightBoxBackX + 0.01, CG_WIN_HEIGHT * 0.5, 0);
  skyPlane.raycast = () => {};
  windowGroup.add(skyPlane);

  const lbBackSeal = addBox(windowGroup, 0.04, lightBoxH + 0.08, lightBoxW + 0.08, lightBoxBackX - 0.02, CG_WIN_HEIGHT * 0.5, 0, exteriorSealerMat, 'cg_win_lightbox_back_seal', false, false);
  const lbTopSeal = addBox(windowGroup, lightBoxD + 0.06, 0.04, lightBoxW + 0.08, -CG_WALL_THICKNESS - lightBoxD * 0.5, CG_WIN_HEIGHT * 0.5 + lightBoxH * 0.5, 0, exteriorSealerMat, 'cg_win_lightbox_top_seal', false, false);
  const lbBotSeal = addBox(windowGroup, lightBoxD + 0.06, 0.04, lightBoxW + 0.08, -CG_WALL_THICKNESS - lightBoxD * 0.5, CG_WIN_HEIGHT * 0.5 - lightBoxH * 0.5, 0, exteriorSealerMat, 'cg_win_lightbox_bot_seal', false, false);
  const lbNorthSeal = addBox(windowGroup, lightBoxD + 0.06, lightBoxH + 0.08, 0.04, -CG_WALL_THICKNESS - lightBoxD * 0.5, CG_WIN_HEIGHT * 0.5, -lightBoxW * 0.5, exteriorSealerMat, 'cg_win_lightbox_north_seal', false, false);
  const lbSouthSeal = addBox(windowGroup, lightBoxD + 0.06, lightBoxH + 0.08, 0.04, -CG_WALL_THICKNESS - lightBoxD * 0.5, CG_WIN_HEIGHT * 0.5, lightBoxW * 0.5, exteriorSealerMat, 'cg_win_lightbox_south_seal', false, false);
  lbBackSeal.raycast = () => {};
  lbTopSeal.raycast = () => {};
  lbBotSeal.raycast = () => {};
  lbNorthSeal.raycast = () => {};
  lbSouthSeal.raycast = () => {};

  // =========================================================================
  // 8. PORTA GOURMET EM FREIJO + RODAPES + TOMADAS DE BANCADA
  // =========================================================================
  const doorGroup = new THREE.Group();
  doorGroup.name = 'cg_gourmet_entrance_door';
  doorGroup.position.set(CG_HALF_W, 0, CG_DOOR_CENTER_Z);
  group.add(doorGroup);

  const dFrameT = 0.042;
  const dTrimW = 0.075;
  const dTrimT = 0.018;
  addBox(doorGroup, CG_WALL_THICKNESS + 0.01, CG_DOOR_HEIGHT, dFrameT, CG_WALL_THICKNESS * 0.5, CG_DOOR_HEIGHT * 0.5, -CG_DOOR_WIDTH * 0.5 + dFrameT * 0.5, matteBlackMetalMat, 'cg_door_jamb_n');
  addBox(doorGroup, CG_WALL_THICKNESS + 0.01, CG_DOOR_HEIGHT, dFrameT, CG_WALL_THICKNESS * 0.5, CG_DOOR_HEIGHT * 0.5, CG_DOOR_WIDTH * 0.5 - dFrameT * 0.5, matteBlackMetalMat, 'cg_door_jamb_s');
  addBox(doorGroup, CG_WALL_THICKNESS + 0.01, dFrameT, CG_DOOR_WIDTH, CG_WALL_THICKNESS * 0.5, CG_DOOR_HEIGHT - dFrameT * 0.5, 0, matteBlackMetalMat, 'cg_door_jamb_top');
  addBox(doorGroup, dTrimT, CG_DOOR_HEIGHT + dTrimW, dTrimW, -dTrimT * 0.5, (CG_DOOR_HEIGHT + dTrimW) * 0.5, -CG_DOOR_WIDTH * 0.5 - dTrimW * 0.35, matteBlackMetalMat, 'cg_door_trim_n');
  addBox(doorGroup, dTrimT, CG_DOOR_HEIGHT + dTrimW, dTrimW, -dTrimT * 0.5, (CG_DOOR_HEIGHT + dTrimW) * 0.5, CG_DOOR_WIDTH * 0.5 + dTrimW * 0.35, matteBlackMetalMat, 'cg_door_trim_s');
  addBox(doorGroup, dTrimT, dTrimW, CG_DOOR_WIDTH + dTrimW * 1.4, -dTrimT * 0.5, CG_DOOR_HEIGHT + dTrimW * 0.35, 0, matteBlackMetalMat, 'cg_door_trim_top');

  const dLeafW = CG_DOOR_WIDTH - dFrameT * 2;
  const dLeafH = CG_DOOR_HEIGHT - dFrameT - 0.008;
  addBox(doorGroup, 0.044, dLeafH, dLeafW, 0.044, dLeafH * 0.5 + 0.006, 0, freijoWoodMat, 'cg_door_leaf_freijo');
  // Puxador barra vertical contemporaneo em aco preto fosco + soleira em granito
  addBox(doorGroup, 0.022, 0.88, 0.022, -0.008, 1.12, -dLeafW * 0.34, matteBlackMetalMat, 'cg_door_vertical_pull');
  addBox(doorGroup, 0.036, 0.020, 0.020, 0.008, 1.48, -dLeafW * 0.34, matteBlackMetalMat, 'cg_door_pull_mount_top');
  addBox(doorGroup, 0.036, 0.020, 0.020, 0.008, 0.76, -dLeafW * 0.34, matteBlackMetalMat, 'cg_door_pull_mount_bot');
  const doorThreshold = addBox(
    doorGroup,
    0.16,
    0.005,
    CG_DOOR_WIDTH,
    0.02,
    0.0025,
    0,
    thresholdStoneMat,
    'cg_door_granite_threshold',
    false,
    true
  );
  doorThreshold.raycast = () => {};

  // Rodapes finos grafite nas paredes livres (nao interferem no piso receptor de resina)
  const bbGroup = new THREE.Group();
  bbGroup.name = 'cg_baseboards';
  group.add(bbGroup);
  const bbH = 0.08;
  const bbT = 0.015;
  addBox(bbGroup, CG_ROOM_WIDTH, bbH, bbT, 0, bbH * 0.5, CG_HALF_D - bbT * 0.5, graphitePlinthMat, 'cg_bb_south', false, true);
  addBox(bbGroup, CG_HALF_W - CG_COUNTER_MAX_X, bbH, bbT, (CG_COUNTER_MAX_X + CG_HALF_W) * 0.5, bbH * 0.5, -CG_HALF_D + bbT * 0.5, graphitePlinthMat, 'cg_bb_north_east', false, true);
  addBox(bbGroup, bbT, bbH, CG_HALF_D - CG_TOWER_MAX_Z, -CG_HALF_W + bbT * 0.5, bbH * 0.5, (CG_TOWER_MAX_Z + CG_HALF_D) * 0.5, graphitePlinthMat, 'cg_bb_west_south', false, true);
  addBox(bbGroup, bbT, bbH, cgDoorMinZ + CG_HALF_D, CG_HALF_W - bbT * 0.5, bbH * 0.5, (-CG_HALF_D + cgDoorMinZ) * 0.5, graphitePlinthMat, 'cg_bb_east_north', false, true);
  addBox(bbGroup, bbT, bbH, CG_HALF_D - cgDoorMaxZ, CG_HALF_W - bbT * 0.5, bbH * 0.5, (cgDoorMaxZ + CG_HALF_D) * 0.5, graphitePlinthMat, 'cg_bb_east_south', false, true);
  bbGroup.traverse((obj) => {
    obj.raycast = () => {};
  });

  // Tomadas gourmet sobre a bancada e interruptor ao lado da porta
  const cgPlateGeo = trackGeo(new THREE.BoxGeometry(0.082, 0.122, 0.010));
  const cgSlotGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.018, 0.006));
  const addCgOutlet = (x: number, y: number, z: number, rotY: number) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = rotY;
    const plate = new THREE.Mesh(cgPlateGeo, matteBlackMetalMat);
    const slotA = new THREE.Mesh(cgSlotGeo, brushedStainlessMat);
    slotA.position.set(0, 0.022, 0.004);
    const slotB = new THREE.Mesh(cgSlotGeo, brushedStainlessMat);
    slotB.position.set(0, -0.022, 0.004);
    holder.add(plate, slotA, slotB);
    holder.traverse((obj) => {
      obj.raycast = () => {};
    });
    group.add(holder);
  };
  addCgOutlet(-0.85, 1.12, -CG_HALF_D + 0.022, 0);
  addCgOutlet(1.45, 1.12, -CG_HALF_D + 0.022, 0);
  addCgOutlet(CG_HALF_W - 0.006, 1.18, cgDoorMinZ - 0.16, -Math.PI * 0.5);

  // =========================================================================
  // 9. PARTICULAS PRE-ALOCADAS DE LUZ SOLAR NA JANELA (ZERO-GC NO UPDATE)
  // =========================================================================
  const DUST_COUNT = 36;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustBaseY = new Float32Array(DUST_COUNT);
  const dustBaseZ = new Float32Array(DUST_COUNT);
  const dustProgress = new Float32Array(DUST_COUNT);
  const dustSpeed = new Float32Array(DUST_COUNT);
  const dustPhase = new Float32Array(DUST_COUNT);
  const dustRng = createSeededRng(77409);

  for (let i = 0; i < DUST_COUNT; i++) {
    const prog = dustRng();
    const by = CG_WIN_SILL_Y + 0.14 + dustRng() * (CG_WIN_HEIGHT - 0.24);
    const bz = CG_WIN_CENTER_Z - CG_WIN_WIDTH * 0.20 + dustRng() * (CG_WIN_WIDTH * 0.62);
    dustProgress[i] = prog;
    dustBaseY[i] = by;
    dustBaseZ[i] = bz;
    dustSpeed[i] = 0.032 + dustRng() * 0.048;
    dustPhase[i] = dustRng() * Math.PI * 2;

    const i3 = i * 3;
    dustPositions[i3] = -CG_HALF_W + 0.06 + prog * 1.15;
    dustPositions[i3 + 1] = by - prog * 0.14;
    dustPositions[i3 + 2] = bz;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'cg_window_sunbeam_dust_particles';
  dustPoints.frustumCulled = false;
  dustPoints.raycast = () => {};
  group.add(dustPoints);

  // =========================================================================
  // 10. ILUMINACAO ARQUITETURAL DE COZINHA GOURMET ALTO PADRAO
  // =========================================================================
  const mainCeilingLight = new THREE.PointLight(0xfff9f0, 1.65, 10.5, 1.45);
  mainCeilingLight.name = 'cg_ceiling_main_light';
  mainCeilingLight.position.set(0.15, CG_ROOM_HEIGHT - 0.25, 0.25);
  group.add(mainCeilingLight);

  const islandPendantLight = new THREE.PointLight(0xffe7c2, 1.25, 6.2, 1.55);
  islandPendantLight.name = 'cg_island_pendant_accent_light';
  islandPendantLight.position.set(islandCenterX + 0.35, 1.72, islandCenterZ);
  group.add(islandPendantLight);

  const counterTaskLight = new THREE.PointLight(0xfff1d6, 0.95, 5.8, 1.65);
  counterTaskLight.name = 'cg_north_counter_task_light';
  counterTaskLight.position.set(counterCenterX, 1.52, CG_COUNTER_MAX_Z + 0.16);
  group.add(counterTaskLight);

  const windowDaylight = new THREE.PointLight(0xe6f4ff, 1.18, 7.6, 1.5);
  windowDaylight.name = 'cg_window_daylight_bounce';
  windowDaylight.position.set(-CG_HALF_W + 0.62, 1.62, CG_WIN_CENTER_Z);
  group.add(windowDaylight);

  // =========================================================================
  // 11. ANIMACAO ZERO-GC DA JANELA DE CORRER E POEIRA SOLAR + DISPOSE
  // =========================================================================
  let windowOpenTarget = modeProfile.initialWindowOpen ? 1 : 0;
  let windowOpenProgress = windowOpenTarget;
  let animElapsed = 0;
  let dustVisibility = windowOpenProgress;
  let disposed = false;

  slidingSashGroup.position.z =
    closedSlidingSashZ + (openSlidingSashZ - closedSlidingSashZ) * windowOpenProgress;

  const setWindowOpen = (open: boolean) => {
    windowOpenTarget = open ? 1 : 0;
  };

  const setContainmentTapeVisible = (visible: boolean) => {
    containmentTapeGroup.visible = Boolean(visible);
  };

  const updateWindowAnimation = (dt: number, elapsed?: number, isWindowOpen?: boolean) => {
    if (disposed) return;
    if (typeof isWindowOpen === 'boolean') {
      windowOpenTarget = isWindowOpen ? 1 : 0;
    }

    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    animElapsed += safeDt;
    const waveTime = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : animElapsed;

    if (Math.abs(windowOpenProgress - windowOpenTarget) > 0.0005) {
      if (safeDt > 0) {
        windowOpenProgress = THREE.MathUtils.damp(
          windowOpenProgress,
          windowOpenTarget,
          7.2,
          safeDt
        );
      }
      if (Math.abs(windowOpenProgress - windowOpenTarget) <= 0.0005) {
        windowOpenProgress = windowOpenTarget;
      }
    } else {
      windowOpenProgress = windowOpenTarget;
    }

    slidingSashGroup.position.z =
      closedSlidingSashZ + (openSlidingSashZ - closedSlidingSashZ) * windowOpenProgress;
    windowDaylight.intensity = 0.88 + 0.34 * windowOpenProgress;

    // Poeira solar entra suavemente quando a janela panoramica esta aberta (Zero-GC)
    const targetDust = windowOpenProgress > 0.03 ? windowOpenProgress : 0;
    dustVisibility =
      safeDt > 0
        ? THREE.MathUtils.damp(dustVisibility, targetDust, 3.6, safeDt)
        : targetDust;

    dustPoints.visible = dustVisibility > 0.015;
    if (dustPoints.visible) {
      dustMat.opacity = 0.22 * dustVisibility;
      if (safeDt > 0) {
        for (let i = 0; i < DUST_COUNT; i++) {
          let prog = dustProgress[i] + dustSpeed[i] * safeDt * (0.45 + 0.55 * dustVisibility);
          if (prog >= 1) prog -= 1;
          dustProgress[i] = prog;

          const ph = dustPhase[i];
          const i3 = i * 3;
          dustPositions[i3] = -CG_HALF_W + 0.06 + prog * 1.15;
          dustPositions[i3 + 1] =
            dustBaseY[i] - prog * 0.14 + Math.sin(waveTime * 0.92 + ph) * 0.02;
          dustPositions[i3 + 2] =
            dustBaseZ[i] + Math.cos(waveTime * 0.80 + ph * 1.25) * 0.024;
        }
        dustPosAttr.needsUpdate = true;
      }
    }
  };

  const getModeProfile = (mode: CustomRoomMode): CozinhaGourmetModeProfile =>
    COZINHA_GOURMET_ROOM_CONFIG.modes[mode];

  const getObstacleBoxes = (): readonly THREE.Box3[] => obstacleBoxes;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    group.clear();

    for (let i = 0; i < geometries.length; i++) {
      geometries[i].dispose();
    }
    geometries.length = 0;

    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    materials.length = 0;

    // #region Cozinha Gourmet Dispose - Zeramento de CanvasTexture Procedural
    for (let i = 0; i < textures.length; i++) {
      disposeProceduralCanvasTexture(textures[i]);
    }
    textures.length = 0;
    // #endregion
  };

  return {
    group,
    layout: COZINHA_GOURMET_ROOM_LAYOUT,
    config: COZINHA_GOURMET_ROOM_CONFIG,
    authoritativeBounds: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
    solidObstacles: COZINHA_GOURMET_SOLID_OBSTACLES,
    floorAreaMetrics: COZINHA_GOURMET_FLOOR_AREA_METRICS,
    containmentTapeSegments: COZINHA_GOURMET_CONTAINMENT_TAPE_SEGMENTS,
    getModeProfile,
    getObstacleBoxes,
    setContainmentTapeVisible,
    setWindowOpen,
    updateWindowAnimation,
    update: updateWindowAnimation,
    dispose,
  };
}

// #endregion

// #region Oficina / Garagem 35m2 - Configuracao e Limites Compartilhados

export interface OficinaGaragemOilStainZone {
  id: string;
  label: string;
  contaminantType: 'motor_oil' | 'transmission_grease' | 'hydraulic_lubricant';
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  areaM2: number;
  y: number;
  requiresDegreaserBeforeSanding: true;
  requiredCareStepId: 'chemical_degrease';
}

export interface OficinaGaragemContainmentTapeSegment {
  id: string;
  label: string;
  zone:
    | 'workshop_bench'
    | 'tool_cabinet_compressor'
    | 'tire_parts_rack'
    | 'roll_up_gate_threshold'
    | 'service_door_threshold';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  widthM: number;
  depthM: number;
  y: number;
}

export interface OficinaGaragemFloorAreaMetrics {
  grossAreaM2: number;
  workshopBenchDeductionAreaM2: number;
  toolCabinetCompressorDeductionAreaM2: number;
  tireRackDeductionAreaM2: number;
  totalBlockedAreaM2: number;
  netApplicableAreaM2: number;
  oilStainTotalAreaM2: number;
}

export interface OficinaGaragemModeProfile {
  mode: CustomRoomMode;
  environmentId: 'garage';
  campaignContractId?: 'c4_garage_high_res';
  substrateId: 'concrete';
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  workstationAnchorXZ: { x: number; z: number };
  workstationRotationY: number;
  playerSpawnXZ: { x: number; z: number };
  playerSpawnYaw: number;
  initialWindowOpen: boolean;
  initialContainmentTapeVisible: boolean;
  requiresDegreaserBeforeSanding: boolean;
}

export interface OficinaGaragemRoomConfig {
  layout: ActiveRoomLayout;
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorApplicationBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorAreaMetrics: OficinaGaragemFloorAreaMetrics;
  workshopBenchBounds: RoomSolidObstacleBounds;
  toolCabinetCompressorBounds: RoomSolidObstacleBounds;
  tireAndPartsRackBounds: RoomSolidObstacleBounds;
  floorExclusionZones: readonly RoomSolidObstacleBounds[];
  solidObstacles: readonly RoomSolidObstacleBounds[];
  oilStainZones: readonly OficinaGaragemOilStainZone[];
  containmentTapeSegments: readonly OficinaGaragemContainmentTapeSegment[];
  rollUpGateCenterPos: { x: number; y: number; z: number };
  serviceDoorCenterPos: { x: number; y: number; z: number };
  windowTriggerPos: { x: number; y: number; z: number };
  modes: Record<CustomRoomMode, OficinaGaragemModeProfile>;
}

export interface OficinaGaragemRoomShellResult {
  group: THREE.Group;
  layout: ActiveRoomLayout;
  config: OficinaGaragemRoomConfig;
  authoritativeBounds: AuthoritativeRoomBounds;
  solidObstacles: readonly RoomSolidObstacleBounds[];
  floorAreaMetrics: OficinaGaragemFloorAreaMetrics;
  oilStainZones: readonly OficinaGaragemOilStainZone[];
  containmentTapeSegments: readonly OficinaGaragemContainmentTapeSegment[];
  getModeProfile: (mode: CustomRoomMode) => OficinaGaragemModeProfile;
  getObstacleBoxes: () => readonly THREE.Box3[];
  getOilStainZones: () => readonly OficinaGaragemOilStainZone[];
  setOilStainDegreasedProgress: (progress01: number, zoneId?: string) => void;
  setPreSandingCompleted: (completed: boolean) => void;
  setContainmentTapeVisible: (visible: boolean) => void;
  setWindowOpen: (open: boolean) => void;
  updateWindowAnimation: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  update: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  dispose: () => void;
}

// Dimensoes exatas da Oficina / Garagem Compartilhada: 7.00m x 5.00m = 35.0 m²
const OG_ROOM_WIDTH = 7.0;
const OG_ROOM_DEPTH = 5.0;
const OG_ROOM_HEIGHT = 3.10;
const OG_GROSS_AREA_M2 = Number((OG_ROOM_WIDTH * OG_ROOM_DEPTH).toFixed(1)); // 35.0 m²
const OG_WALL_THICKNESS = 0.16;
const OG_CORNER_OVERLAP = 0.12;

const OG_HALF_W = OG_ROOM_WIDTH * 0.5; // 3.50
const OG_HALF_D = OG_ROOM_DEPTH * 0.5; // 2.50

// 1. Bancada Pesada de Oficina & Painel de Ferramentas na parede Norte (-Z) (3.00m x 0.70m = 2.10 m²)
const OG_BENCH_MIN_X = -2.60;
const OG_BENCH_MAX_X = 0.40;
const OG_BENCH_MIN_Z = -OG_HALF_D; // -2.50
const OG_BENCH_MAX_Z = -1.80;
const OG_BENCH_TOP_Y = 0.92;
const OG_BENCH_SLAB_THICKNESS = 0.055;

// 2. Armario Industrial de Ferramentas + Compressor Vertical no canto Noroeste (0.90m x 0.75m = 0.68 m²)
const OG_CABINET_MIN_X = -OG_HALF_W; // -3.50
const OG_CABINET_MAX_X = -2.60;
const OG_CABINET_MIN_Z = -OG_HALF_D; // -2.50
const OG_CABINET_MAX_Z = -1.75;
const OG_CABINET_HEIGHT = 1.98;

// 3. Rack de Pneus Classicos, Macaco Hidraulico e Insumos Automotivos na parede Leste (+X) (0.65m x 1.80m = 1.17 m²)
const OG_RACK_MIN_X = 2.85;
const OG_RACK_MAX_X = OG_HALF_W; // 3.50
const OG_RACK_MIN_Z = -2.30;
const OG_RACK_MAX_Z = -0.50;
const OG_RACK_HEIGHT = 1.92;

// Portao Seccional Industrial Roll-Up na parede Sul (+Z) (fechado e vedado durante a aplicacao)
const OG_GATE_CENTER_X = -0.25;
const OG_GATE_WIDTH = 3.80;
const OG_GATE_HEIGHT = 2.42;

// Porta Lateral de Servico da Oficina na parede Leste (+X, quadrante sudeste)
const OG_DOOR_CENTER_Z = 1.35;
const OG_DOOR_WIDTH = 0.96;
const OG_DOOR_HEIGHT = 2.16;

// Janela Industrial Basculante/Correr de Ventilacao na parede Oeste (-X)
const OG_WIN_CENTER_Z = 0.15;
const OG_WIN_WIDTH = 2.40;
const OG_WIN_SILL_Y = 1.28;
const OG_WIN_HEAD_Y = 2.36;
const OG_WIN_HEIGHT = OG_WIN_HEAD_Y - OG_WIN_SILL_Y; // 1.08

// Faixa de Contencao com Fita Crepe Industrial rente ao piso (y = 0.0056m, largura 3.8cm)
const OG_TAPE_WIDTH = 0.038;
const OG_TAPE_Y = 0.0056;

const OG_BENCH_AREA_M2 = Number(
  ((OG_BENCH_MAX_X - OG_BENCH_MIN_X) * (OG_BENCH_MAX_Z - OG_BENCH_MIN_Z)).toFixed(2)
); // 2.10 m²
const OG_CABINET_AREA_M2 = Number(
  ((OG_CABINET_MAX_X - OG_CABINET_MIN_X) * (OG_CABINET_MAX_Z - OG_CABINET_MIN_Z)).toFixed(2)
); // 0.68 m²
const OG_RACK_AREA_M2 = Number(
  ((OG_RACK_MAX_X - OG_RACK_MIN_X) * (OG_RACK_MAX_Z - OG_RACK_MIN_Z)).toFixed(2)
); // 1.17 m²
const OG_TOTAL_BLOCKED_AREA_M2 = Number(
  (OG_BENCH_AREA_M2 + OG_CABINET_AREA_M2 + OG_RACK_AREA_M2).toFixed(2)
); // 3.95 m²
const OG_NET_APPLICABLE_AREA_M2 = Number(
  (OG_GROSS_AREA_M2 - OG_TOTAL_BLOCKED_AREA_M2).toFixed(2)
); // 31.05 m²

// Baia Tecnica Seca de Apoio da Oficina / Garagem (+Z fora da laje de 35.0 m² com manchas de oleo)
const OG_RECESS_DEPTH = 3.40;
const OG_RECESS_MIN_Z = OG_HALF_D; // +2.50
const OG_RECESS_MAX_Z = OG_HALF_D + OG_RECESS_DEPTH; // +5.90
const OG_WORKSTATION_ANCHOR_XZ = { x: 1.05, z: 5.15 } as const;
const OG_WORKSTATION_ROT_Y = Math.PI;

export const OFICINA_GARAGEM_DRY_RECESS_BOUNDS = {
  minX: -OG_HALF_W,
  maxX: OG_HALF_W,
  minZ: OG_RECESS_MIN_Z,
  maxZ: OG_RECESS_MAX_Z,
} as const;

export const OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS: AuthoritativeRoomBounds = {
  minX: -OG_HALF_W,
  maxX: OG_HALF_W,
  minZ: -OG_HALF_D,
  maxZ: OG_RECESS_MAX_Z,
  bodyRadius: 0.34,
};

export const OFICINA_GARAGEM_SOLID_OBSTACLES: readonly RoomSolidObstacleBounds[] = [
  {
    id: 'og_workshop_heavy_bench',
    label: 'Bancada Pesada de Oficina e Ferramentas',
    minX: OG_BENCH_MIN_X,
    maxX: OG_BENCH_MAX_X,
    minY: 0,
    maxY: OG_BENCH_TOP_Y + 0.24,
    minZ: OG_BENCH_MIN_Z,
    maxZ: OG_BENCH_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'og_tool_cabinet_compressor',
    label: 'Armario Industrial e Compressor Vertical',
    minX: OG_CABINET_MIN_X,
    maxX: OG_CABINET_MAX_X,
    minY: 0,
    maxY: OG_CABINET_HEIGHT,
    minZ: OG_CABINET_MIN_Z,
    maxZ: OG_CABINET_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'og_tire_and_parts_rack',
    label: 'Rack de Pneus Classicos e Insumos Automotivos',
    minX: OG_RACK_MIN_X,
    maxX: OG_RACK_MAX_X,
    minY: 0,
    maxY: OG_RACK_HEIGHT,
    minZ: OG_RACK_MIN_Z,
    maxZ: OG_RACK_MAX_Z,
    blocksFloorApplication: true,
  },
];

export const OFICINA_GARAGEM_OIL_STAIN_ZONES: readonly OficinaGaragemOilStainZone[] = [
  {
    id: 'og_oil_stain_bay_west',
    label: 'Mancha de Oleo de Motor — Vaga Oeste',
    contaminantType: 'motor_oil',
    centerX: -1.15,
    centerZ: 0.18,
    radiusX: 0.88,
    radiusZ: 0.64,
    minX: -2.03,
    maxX: -0.27,
    minZ: -0.46,
    maxZ: 0.82,
    areaM2: 1.77,
    y: 0.0038,
    requiresDegreaserBeforeSanding: true,
    requiredCareStepId: 'chemical_degrease',
  },
  {
    id: 'og_oil_stain_bay_east',
    label: 'Mancha de Fluido de Cambio e Graxa — Vaga Leste',
    contaminantType: 'transmission_grease',
    centerX: 1.25,
    centerZ: -0.08,
    radiusX: 0.82,
    radiusZ: 0.58,
    minX: 0.43,
    maxX: 2.07,
    minZ: -0.66,
    maxZ: 0.50,
    areaM2: 1.49,
    y: 0.0039,
    requiresDegreaserBeforeSanding: true,
    requiredCareStepId: 'chemical_degrease',
  },
  {
    id: 'og_oil_stain_bench_front',
    label: 'Respingos de Lubrificante Hidraulico — Frente da Bancada',
    contaminantType: 'hydraulic_lubricant',
    centerX: -0.95,
    centerZ: -1.32,
    radiusX: 0.72,
    radiusZ: 0.42,
    minX: -1.67,
    maxX: -0.23,
    minZ: -1.74,
    maxZ: -0.90,
    areaM2: 0.95,
    y: 0.0040,
    requiresDegreaserBeforeSanding: true,
    requiredCareStepId: 'chemical_degrease',
  },
];

const OG_OIL_STAIN_TOTAL_AREA_M2 = Number(
  OFICINA_GARAGEM_OIL_STAIN_ZONES.reduce((acc, z) => acc + z.areaM2, 0).toFixed(2)
); // 4.21 m²

export const OFICINA_GARAGEM_FLOOR_AREA_METRICS: OficinaGaragemFloorAreaMetrics = {
  grossAreaM2: OG_GROSS_AREA_M2,
  workshopBenchDeductionAreaM2: OG_BENCH_AREA_M2,
  toolCabinetCompressorDeductionAreaM2: OG_CABINET_AREA_M2,
  tireRackDeductionAreaM2: OG_RACK_AREA_M2,
  totalBlockedAreaM2: OG_TOTAL_BLOCKED_AREA_M2,
  netApplicableAreaM2: OG_NET_APPLICABLE_AREA_M2,
  oilStainTotalAreaM2: OG_OIL_STAIN_TOTAL_AREA_M2,
};

const ogGateMinX = OG_GATE_CENTER_X - OG_GATE_WIDTH * 0.5;
const ogGateMaxX = OG_GATE_CENTER_X + OG_GATE_WIDTH * 0.5;
const ogDoorMinZ = OG_DOOR_CENTER_Z - OG_DOOR_WIDTH * 0.5;
const ogDoorMaxZ = OG_DOOR_CENTER_Z + OG_DOOR_WIDTH * 0.5;

export const OFICINA_GARAGEM_CONTAINMENT_TAPE_SEGMENTS: readonly OficinaGaragemContainmentTapeSegment[] =
  [
    {
      id: 'og_tape_workshop_bench_front',
      label: 'Fita Crepe Bancada de Oficina (Frente)',
      zone: 'workshop_bench',
      minX: OG_BENCH_MIN_X,
      maxX: OG_BENCH_MAX_X + OG_TAPE_WIDTH,
      minZ: OG_BENCH_MAX_Z,
      maxZ: OG_BENCH_MAX_Z + OG_TAPE_WIDTH,
      widthM: OG_BENCH_MAX_X - OG_BENCH_MIN_X + OG_TAPE_WIDTH,
      depthM: OG_TAPE_WIDTH,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_workshop_bench_east',
      label: 'Fita Crepe Bancada de Oficina (Lateral Leste)',
      zone: 'workshop_bench',
      minX: OG_BENCH_MAX_X,
      maxX: OG_BENCH_MAX_X + OG_TAPE_WIDTH,
      minZ: OG_BENCH_MIN_Z,
      maxZ: OG_BENCH_MAX_Z,
      widthM: OG_TAPE_WIDTH,
      depthM: OG_BENCH_MAX_Z - OG_BENCH_MIN_Z,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_cabinet_compressor_front',
      label: 'Fita Crepe Armario e Compressor (Frente)',
      zone: 'tool_cabinet_compressor',
      minX: OG_CABINET_MIN_X,
      maxX: OG_CABINET_MAX_X + OG_TAPE_WIDTH,
      minZ: OG_CABINET_MAX_Z,
      maxZ: OG_CABINET_MAX_Z + OG_TAPE_WIDTH,
      widthM: OG_CABINET_MAX_X - OG_CABINET_MIN_X + OG_TAPE_WIDTH,
      depthM: OG_TAPE_WIDTH,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_cabinet_bench_step',
      label: 'Fita Crepe Degrau Compressor-Bancada',
      zone: 'tool_cabinet_compressor',
      minX: OG_CABINET_MAX_X,
      maxX: OG_CABINET_MAX_X + OG_TAPE_WIDTH,
      minZ: OG_BENCH_MAX_Z,
      maxZ: OG_CABINET_MAX_Z,
      widthM: OG_TAPE_WIDTH,
      depthM: OG_CABINET_MAX_Z - OG_BENCH_MAX_Z,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_tire_rack_west',
      label: 'Fita Crepe Rack de Pneus (Frente Oeste)',
      zone: 'tire_parts_rack',
      minX: OG_RACK_MIN_X - OG_TAPE_WIDTH,
      maxX: OG_RACK_MIN_X,
      minZ: OG_RACK_MIN_Z - OG_TAPE_WIDTH,
      maxZ: OG_RACK_MAX_Z + OG_TAPE_WIDTH,
      widthM: OG_TAPE_WIDTH,
      depthM: OG_RACK_MAX_Z - OG_RACK_MIN_Z + OG_TAPE_WIDTH * 2,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_tire_rack_north',
      label: 'Fita Crepe Rack de Pneus (Lateral Norte)',
      zone: 'tire_parts_rack',
      minX: OG_RACK_MIN_X,
      maxX: OG_RACK_MAX_X,
      minZ: OG_RACK_MIN_Z - OG_TAPE_WIDTH,
      maxZ: OG_RACK_MIN_Z,
      widthM: OG_RACK_MAX_X - OG_RACK_MIN_X,
      depthM: OG_TAPE_WIDTH,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_tire_rack_south',
      label: 'Fita Crepe Rack de Pneus (Lateral Sul)',
      zone: 'tire_parts_rack',
      minX: OG_RACK_MIN_X,
      maxX: OG_RACK_MAX_X,
      minZ: OG_RACK_MAX_Z,
      maxZ: OG_RACK_MAX_Z + OG_TAPE_WIDTH,
      widthM: OG_RACK_MAX_X - OG_RACK_MIN_X,
      depthM: OG_TAPE_WIDTH,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_roll_up_gate_threshold',
      label: 'Fita Crepe Contencao Soleira do Portao Roll-Up',
      zone: 'roll_up_gate_threshold',
      minX: ogGateMinX,
      maxX: ogGateMaxX,
      minZ: OG_HALF_D - OG_TAPE_WIDTH - 0.012,
      maxZ: OG_HALF_D - 0.012,
      widthM: OG_GATE_WIDTH,
      depthM: OG_TAPE_WIDTH,
      y: OG_TAPE_Y,
    },
    {
      id: 'og_tape_service_door_threshold',
      label: 'Fita Crepe Contencao Soleira da Porta de Servico',
      zone: 'service_door_threshold',
      minX: OG_HALF_W - OG_TAPE_WIDTH - 0.008,
      maxX: OG_HALF_W - 0.008,
      minZ: ogDoorMinZ,
      maxZ: ogDoorMaxZ,
      widthM: OG_TAPE_WIDTH,
      depthM: OG_DOOR_WIDTH,
      y: OG_TAPE_Y,
    },
  ];

export const OFICINA_GARAGEM_ROOM_LAYOUT: ActiveRoomLayout = {
  id: 'oficina_garagem_35m2',
  width: OG_ROOM_WIDTH,
  depth: OG_ROOM_DEPTH,
  height: OG_ROOM_HEIGHT,
  netAreaM2: OG_GROSS_AREA_M2,
  workstationAnchorXZ: { x: OG_WORKSTATION_ANCHOR_XZ.x, z: OG_WORKSTATION_ANCHOR_XZ.z },
  workstationRotationY: OG_WORKSTATION_ROT_Y,
  dryRecessBounds: OFICINA_GARAGEM_DRY_RECESS_BOUNDS,
  authoritativeBounds: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
  windowTriggerPos: { x: -OG_HALF_W + 0.45, y: 1.48, z: OG_WIN_CENTER_Z },
};

export const OFICINA_GARAGEM_ROOM_CONFIG: OficinaGaragemRoomConfig = {
  layout: OFICINA_GARAGEM_ROOM_LAYOUT,
  authoritativeBounds: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
  dryRecessBounds: OFICINA_GARAGEM_DRY_RECESS_BOUNDS,
  floorApplicationBounds: {
    minX: -OG_HALF_W,
    maxX: OG_HALF_W,
    minZ: -OG_HALF_D,
    maxZ: OG_HALF_D,
  },
  floorAreaMetrics: OFICINA_GARAGEM_FLOOR_AREA_METRICS,
  workshopBenchBounds: OFICINA_GARAGEM_SOLID_OBSTACLES[0],
  toolCabinetCompressorBounds: OFICINA_GARAGEM_SOLID_OBSTACLES[1],
  tireAndPartsRackBounds: OFICINA_GARAGEM_SOLID_OBSTACLES[2],
  floorExclusionZones: OFICINA_GARAGEM_SOLID_OBSTACLES,
  solidObstacles: OFICINA_GARAGEM_SOLID_OBSTACLES,
  oilStainZones: OFICINA_GARAGEM_OIL_STAIN_ZONES,
  containmentTapeSegments: OFICINA_GARAGEM_CONTAINMENT_TAPE_SEGMENTS,
  rollUpGateCenterPos: { x: OG_GATE_CENTER_X, y: OG_GATE_HEIGHT * 0.5, z: OG_RECESS_MAX_Z },
  serviceDoorCenterPos: { x: OG_HALF_W, y: OG_DOOR_HEIGHT * 0.5, z: OG_DOOR_CENTER_Z },
  windowTriggerPos: OFICINA_GARAGEM_ROOM_LAYOUT.windowTriggerPos,
  modes: {
    campaign: {
      mode: 'campaign',
      environmentId: 'garage',
      campaignContractId: 'c4_garage_high_res',
      substrateId: 'concrete',
      authoritativeBounds: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: OFICINA_GARAGEM_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: OG_WORKSTATION_ANCHOR_XZ.x, z: OG_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: OG_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 2.15, z: 1.42 },
      playerSpawnYaw: 0.68,
      initialWindowOpen: true,
      initialContainmentTapeVisible: true,
      requiresDegreaserBeforeSanding: true,
    },
    sandbox: {
      mode: 'sandbox',
      environmentId: 'garage',
      substrateId: 'concrete',
      authoritativeBounds: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: OFICINA_GARAGEM_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: OG_WORKSTATION_ANCHOR_XZ.x, z: OG_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: OG_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 2.05, z: 1.35 },
      playerSpawnYaw: 0.62,
      initialWindowOpen: true,
      initialContainmentTapeVisible: true,
      requiresDegreaserBeforeSanding: true,
    },
  },
};

export function getOficinaGaragemModeProfile(mode: CustomRoomMode): OficinaGaragemModeProfile {
  return OFICINA_GARAGEM_ROOM_CONFIG.modes[mode];
}

// #endregion

// #region Oficina / Garagem 35m2 - Texturas Procedurais PBR

// #region OFICINA_TIRES_AND_CLADDING
function createIndustrialMasonryWallTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const size = 1024;
  const surface = createCanvas2D(size, size);
  const roughSurface = createCanvas2D(size, size);
  if (!surface || !roughSurface) {
    const fallbackMap = createFallbackTexture([206, 211, 217, 255], true);
    fallbackMap.wrapS = THREE.RepeatWrapping;
    fallbackMap.wrapT = THREE.RepeatWrapping;
    const fallbackRough = createFallbackTexture([200, 200, 200, 255], false);
    fallbackRough.wrapS = THREE.RepeatWrapping;
    fallbackRough.wrapT = THREE.RepeatWrapping;
    return {
      map: fallbackMap,
      roughnessMap: fallbackRough,
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(104729);

  // Revestimento 2D continuo de alvenaria / bloco estrutural industrial em concreto aparente claro
  // (100% tileable em S e T, sem divisao metade preto / metade cinza)
  ctx.fillStyle = '#c8cfd7';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(200, 200, 200)';
  rCtx.fillRect(0, 0, size, size);

  const blockRows = 8;
  const blockCols = 4;
  const rowH = size / blockRows; // 128px (~20cm por fiada em tile de 1.60m)
  const colW = size / blockCols; // 256px (~40cm por bloco em tile de 1.60m)
  const mortarPx = 6;

  // Fundo das juntas de argamassa
  ctx.fillStyle = '#9aa3ae';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(232, 232, 232)';
  rCtx.fillRect(0, 0, size, size);

  const drawTileableBlock = (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    tone: number,
    roughVal: number
  ) => {
    const x0 = bx + mortarPx * 0.5;
    const y0 = by + mortarPx * 0.5;
    const w0 = bw - mortarPx;
    const h0 = bh - mortarPx;

    const r = Math.min(240, Math.max(176, Math.round(202 + tone)));
    const g = Math.min(242, Math.max(180, Math.round(208 + tone)));
    const b = Math.min(246, Math.max(186, Math.round(214 + tone)));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(x0, y0, w0, h0);

    // Chanfro suave de iluminacao superior e sombra inferior da junta
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x0, y0, w0, 3);
    ctx.fillStyle = 'rgba(72, 82, 94, 0.22)';
    ctx.fillRect(x0, y0 + h0 - 3, w0, 3);

    rCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
    rCtx.fillRect(x0, y0, w0, h0);
  };

  for (let row = 0; row < blockRows; row++) {
    const shift = row % 2 === 1 ? colW * 0.5 : 0;
    const by = row * rowH;
    for (let col = 0; col < blockCols; col++) {
      const tone = (rand() - 0.5) * 20;
      const roughVal = Math.round(188 + rand() * 24);
      const bx = (col * colW + shift) % size;
      drawTileableBlock(bx, by, colW, rowH, tone, roughVal);
      if (bx + colW > size) {
        drawTileableBlock(bx - size, by, colW, rowH, tone, roughVal);
      }
    }
  }

  // Granulacao mineral uniforme e poros sutis de concreto (wrap periodico sem emendas)
  for (let i = 0; i < 6400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rw = 1.2 + rand() * 3.0;
    const rh = 1.2 + rand() * 3.0;
    const bright = rand() > 0.48;
    ctx.fillStyle = bright
      ? `rgba(255, 255, 255, ${0.03 + rand() * 0.045})`
      : `rgba(74, 84, 96, ${0.03 + rand() * 0.05})`;
    ctx.fillRect(px, py, rw, rh);

    const rv = Math.round(176 + rand() * 52);
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.20)`;
    rCtx.fillRect(px, py, rw * 1.4, rh * 1.4);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 1);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 1);
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}
// #endregion

function createConcreteOilStainDecalTextures(seedOffset: number): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([28, 24, 20, 210], true),
      roughnessMap: createFallbackTexture([38, 38, 38, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(310811 + seedOffset * 997);

  ctx.clearRect(0, 0, 512, 512);
  // Base neutra fosca fora da mancha (concreto seco)
  rCtx.fillStyle = 'rgb(220, 220, 220)';
  rCtx.fillRect(0, 0, 512, 512);

  // Halo externo de impregnacao de hidrocarboneto no poro do concreto bruto
  const outerHalo = ctx.createRadialGradient(256, 256, 24, 256, 256, 236);
  outerHalo.addColorStop(0.0, 'rgba(20, 17, 14, 0.92)');
  outerHalo.addColorStop(0.38, 'rgba(34, 28, 22, 0.78)');
  outerHalo.addColorStop(0.68, 'rgba(58, 49, 38, 0.44)');
  outerHalo.addColorStop(0.88, 'rgba(78, 68, 54, 0.16)');
  outerHalo.addColorStop(1.0, 'rgba(78, 68, 54, 0.0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.fill();

  // Nucleo viscoso de oleo automotivo usado / graxa escura com reflexo baixo de rugosidade
  const roughGrad = rCtx.createRadialGradient(256, 256, 16, 256, 256, 220);
  roughGrad.addColorStop(0.0, 'rgb(24, 24, 24)');
  roughGrad.addColorStop(0.55, 'rgb(52, 52, 52)');
  roughGrad.addColorStop(0.85, 'rgb(148, 148, 148)');
  roughGrad.addColorStop(1.0, 'rgb(220, 220, 220)');
  rCtx.fillStyle = roughGrad;
  rCtx.beginPath();
  rCtx.arc(256, 256, 220, 0, Math.PI * 2);
  rCtx.fill();

  // Lobulos organicos e respingos satelites de oleo/fluido sobre o concreto
  for (let i = 0; i < 38; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 35 + rand() * 145;
    const lx = 256 + Math.cos(angle) * dist;
    const ly = 256 + Math.sin(angle) * dist;
    const rad = 14 + rand() * 44;

    const lobeGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
    const isAmber = i % 4 === 0;
    lobeGrad.addColorStop(
      0.0,
      isAmber ? 'rgba(62, 42, 18, 0.72)' : 'rgba(18, 16, 15, 0.82)'
    );
    lobeGrad.addColorStop(0.65, 'rgba(42, 35, 28, 0.36)');
    lobeGrad.addColorStop(1.0, 'rgba(42, 35, 28, 0.0)');
    ctx.fillStyle = lobeGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, rad, 0, Math.PI * 2);
    ctx.fill();

    rCtx.fillStyle = 'rgba(32, 32, 32, 0.55)';
    rCtx.beginPath();
    rCtx.arc(lx, ly, rad * 0.72, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Micro-gotas periféricas de gotejamento de carter/cambio
  for (let d = 0; d < 65; d++) {
    const angle = rand() * Math.PI * 2;
    const dist = 120 + rand() * 105;
    const dx = 256 + Math.cos(angle) * dist;
    const dy = 256 + Math.sin(angle) * dist;
    const dr = 2.2 + rand() * 6.5;
    ctx.fillStyle = `rgba(24, 20, 16, ${0.35 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

function createDegreaserFoamReactionTexture(): THREE.Texture {
  const surface = createCanvas2D(256, 256);
  if (!surface) {
    return createFallbackTexture([224, 242, 254, 160], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(418203);

  ctx.clearRect(0, 0, 256, 256);

  // Espuma alcalina emulsificante do desengraxante agindo sobre a mancha de oleo
  const baseFoam = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
  baseFoam.addColorStop(0.0, 'rgba(240, 249, 255, 0.78)');
  baseFoam.addColorStop(0.55, 'rgba(218, 236, 248, 0.52)');
  baseFoam.addColorStop(0.88, 'rgba(186, 218, 238, 0.20)');
  baseFoam.addColorStop(1.0, 'rgba(186, 218, 238, 0.0)');
  ctx.fillStyle = baseFoam;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 180; i++) {
    const a = rand() * Math.PI * 2;
    const r = rand() * 104;
    const bx = 128 + Math.cos(a) * r;
    const by = 128 + Math.sin(a) * r;
    const br = 2 + rand() * 7;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.32 + rand() * 0.45})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSectionalGarageDoorTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([64, 72, 82, 255], true),
      roughnessMap: createFallbackTexture([118, 118, 118, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;

  ctx.fillStyle = '#3b434e';
  ctx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = 'rgb(112, 112, 112)';
  rCtx.fillRect(0, 0, 512, 512);

  // Paineis horizontais articulados do portao seccional roll-up em aco galvanizado pintado
  const panelCount = 6;
  const panelH = 512 / panelCount;
  for (let p = 0; p < panelCount; p++) {
    const y0 = p * panelH;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + panelH);
    g.addColorStop(0.0, '#232830');
    g.addColorStop(0.08, '#4a5462');
    g.addColorStop(0.5, '#3e4753');
    g.addColorStop(0.92, '#2d343d');
    g.addColorStop(1.0, '#191d23');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, 512, panelH);

    // Nervuras horizontais de rigidez em cada folha seccional
    for (let rib = 1; rib <= 2; rib++) {
      const ry = y0 + (panelH * rib) / 3;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(0, ry - 2, 512, 2);
      ctx.fillStyle = 'rgba(15, 18, 22, 0.35)';
      ctx.fillRect(0, ry, 512, 2);
    }

    rCtx.fillStyle = 'rgb(164, 164, 164)';
    rCtx.fillRect(0, y0, 512, 4);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

function createPegboardPanelTexture(): THREE.Texture {
  const surface = createCanvas2D(512, 256);
  if (!surface) {
    return createFallbackTexture([44, 52, 64, 255], true);
  }
  const { canvas, ctx } = surface;

  ctx.fillStyle = '#262f3a';
  ctx.fillRect(0, 0, 512, 256);

  // Borda metalica do painel perfurado de ferramentas
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 250);

  // Matriz de furos de encaixe do pegboard
  ctx.fillStyle = '#0f141a';
  for (let y = 18; y < 242; y += 14) {
    for (let x = 18; x < 498; x += 14) {
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// #endregion

// #region Oficina / Garagem 35m2 - Construtor 3D Compartilhado

export function buildOficinaGaragemRoomShell(options?: {
  mode?: CustomRoomMode;
}): OficinaGaragemRoomShellResult {
  const activeMode: CustomRoomMode = options?.mode ?? 'campaign';
  const modeProfile = OFICINA_GARAGEM_ROOM_CONFIG.modes[activeMode];

  const group = new THREE.Group();
  group.name = 'oficina_garagem_35m2_room_shell';
  group.userData.roomId = OFICINA_GARAGEM_ROOM_LAYOUT.id;
  group.userData.roomMode = activeMode;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Pre-alocar Box3 de obstaculos solidos (Zero-GC em consultas por frame)
  const obstacleBoxes: THREE.Box3[] = OFICINA_GARAGEM_SOLID_OBSTACLES.map(
    (obs) =>
      new THREE.Box3(
        new THREE.Vector3(obs.minX, obs.minY, obs.minZ),
        new THREE.Vector3(obs.maxX, obs.maxY, obs.maxZ)
      )
  );
  // #region Oficina Garagem - Colisores das Divisas/Ombreiras do Portal Sul para a Baia Seca (Zero-GC)
  const ogDividerZMargin = 0.08; // Espessura total 0.32m (0.16m parede + 2x0.08m) contra atravessamento
  const ogDividerJambMargin = 0.08; // Margem extra na quina/ombreira alem do batente (0.045m), vao central 100% livre
  const ogDividerOuterMinX = -OG_HALF_W - OG_WALL_THICKNESS - OG_CORNER_OVERLAP;
  const ogDividerOuterMaxX = OG_HALF_W + OG_WALL_THICKNESS + OG_CORNER_OVERLAP;
  const ogDividerMinZ = OG_HALF_D - ogDividerZMargin;
  const ogDividerMaxZ = OG_HALF_D + OG_WALL_THICKNESS + ogDividerZMargin;
  const ogDividerWestMaxX = ogGateMinX + 0.045 + ogDividerJambMargin;
  const ogDividerEastMinX = ogGateMaxX - 0.045 - ogDividerJambMargin;
  obstacleBoxes.push(
    new THREE.Box3(
      new THREE.Vector3(ogDividerOuterMinX, 0, ogDividerMinZ),
      new THREE.Vector3(ogDividerWestMaxX, OG_ROOM_HEIGHT, ogDividerMaxZ)
    ),
    new THREE.Box3(
      new THREE.Vector3(ogDividerEastMinX, 0, ogDividerMinZ),
      new THREE.Vector3(ogDividerOuterMaxX, OG_ROOM_HEIGHT, ogDividerMaxZ)
    )
  );
  // #endregion

  // Texturas procedurais PBR
  const wallMasonryTex = createIndustrialMasonryWallTextures();
  trackTex(wallMasonryTex.map);
  trackTex(wallMasonryTex.roughnessMap);

  const gateTex = createSectionalGarageDoorTextures();
  trackTex(gateTex.map);
  trackTex(gateTex.roughnessMap);

  const pegboardTex = trackTex(createPegboardPanelTexture());
  const butcherBlockTex = createFreijoWalnutCabinetTextures();
  trackTex(butcherBlockTex.map);
  trackTex(butcherBlockTex.roughnessMap);

  const crepeTapeTex = trackTex(createCrepeMaskingTapeTexture());
  const exteriorPanoramaTex = trackTex(createNeighborhoodPanoramaTexture());
  const thresholdStoneTex = trackTex(createGraniteThresholdTexture());
  const degreaserFoamTex = trackTex(createDegreaserFoamReactionTexture());
  const dustTex = trackTex(createSpaSteamParticleTexture());

  // #region OFICINA_TIRES_AND_CLADDING
  // Materiais PBR compartilhados (paredes internas obrigatoriamente em branco puro + DoubleSide)
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallMasonryTex.map,
      roughnessMap: wallMasonryTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  // #endregion

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6dbe0,
      roughness: 0.90,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const steelTrussMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x28303a,
      roughness: 0.46,
      metalness: 0.76,
      side: THREE.DoubleSide,
    })
  );

  const exteriorSealerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c2026,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const sectionalGateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: gateTex.map,
      roughnessMap: gateTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.68,
      side: THREE.DoubleSide,
    })
  );

  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      roughness: 0.38,
      metalness: 0.82,
    })
  );

  const galvanizedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.30,
      metalness: 0.86,
    })
  );

  const chromeMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.94,
    })
  );

  const workshopRedMetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      roughness: 0.26,
      metalness: 0.62,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    })
  );

  const workshopYellowSafetyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.36,
      metalness: 0.24,
    })
  );

  const viseBlueMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.34,
      metalness: 0.68,
    })
  );

  const butcherWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: butcherBlockTex.map,
      roughnessMap: butcherBlockTex.roughnessMap,
      roughness: 0.54,
      metalness: 0.04,
    })
  );

  // #region Oficina Garagem - Texturas 2D Realistas e Materiais PBR
  // 1. Material frontal do painel perfurado (pegboard) com fallback procedural
  const pegboardFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pegboardTex,
      roughness: 0.65,
      metalness: 0.35,
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const pegboardMat = pegboardFrontMat;

  // 2. Material das calotas / rodas dos pneus com fallback metalico
  const wheelHubCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.75,
      side: THREE.DoubleSide,
    })
  );

  // 3. Material da placa metalica decorativa da oficina
  const placaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.55,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  // #region Oficina Garagem - Material Borracha Escura Vulcanizada dos Pneus
  // 4. Material de borracha dos pneus (TorusGeometry) com estrias 3D/2D
  const tireRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x343438,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.15,
    })
  );
  // #endregion

  // 5. Material da folha metalica da porta lateral de servico
  const serviceDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.45,
    })
  );

  // 6. Material da paisagem diurna externa vista atras do vidro da janela (toneMapped: false)
  const windowLandscapeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );

  // Carregamento assincrono seguro via THREE.TextureLoader (SRGBColorSpace + fallback intacto)
  if (typeof document !== 'undefined') {
    const garageTexLoader = getSharedCustomRoomTextureLoader()!;

    garageTexLoader.load(
      '/assets/garage/pegboard_ferramentas.webp',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        trackTex(tex);
        pegboardFrontMat.map = tex;
        pegboardFrontMat.needsUpdate = true;
      },
      undefined,
      (err) => {
        console.warn('[OficinaGaragem] Falha ao carregar pegboard_ferramentas.webp, mantendo fallback procedural', err);
      }
    );

    garageTexLoader.load(
      '/assets/garage/roda_pneu.webp',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        trackTex(tex);
        wheelHubCapMat.map = tex;
        wheelHubCapMat.needsUpdate = true;
      },
      undefined,
      (err) => {
        console.warn('[OficinaGaragem] Falha ao carregar roda_pneu.webp, mantendo fallback metalico', err);
      }
    );

    // #region Oficina Garagem - Conexao Textura Real oficina_roberto_motores.webp (Letreiro Roberto Motores)
    // Fallback metalico procedural placaMat mantido imediatamente ate a imagem carregar
    if (!isTecnopoxiEditionActive()) {
      loadSafeRoomTexture(
        OFICINA_ROBERTO_MOTORES_TEXTURE_URL,
        (tex) => {
          if (group.children.length === 0 && !group.parent) {
            tex.dispose();
            return;
          }
          tex.anisotropy = 4;
          trackTex(tex);
          placaMat.map = tex;
          placaMat.needsUpdate = true;
        },
        'oficina_roberto_motores.webp'
      );
    }
    // #endregion

    // #region Oficina Garagem - Carregamento Textura Pneu Estrias Escura
    garageTexLoader.load(
      '/assets/garage/pneu_estrias.webp',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(8, 2);
        tex.anisotropy = 4;
        trackTex(tex);
        tireRubberMat.map = tex;
        tireRubberMat.bumpMap = tex;
        tireRubberMat.bumpScale = 0.03;
        tireRubberMat.roughness = 0.95;
        tireRubberMat.metalness = 0.0;
        tireRubberMat.envMapIntensity = 0.15;
        tireRubberMat.color.setHex(0x343438);
        tireRubberMat.needsUpdate = true;
      },
      undefined,
      (err) => {
        console.warn('[OficinaGaragem] Falha ao carregar pneu_estrias.webp, mantendo fallback de borracha', err);
      }
    );
    // #endregion

    garageTexLoader.load(
      '/assets/garage/porta_oficina.webp',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        trackTex(tex);
        serviceDoorMat.map = tex;
        serviceDoorMat.roughness = 0.55;
        serviceDoorMat.metalness = 0.45;
        serviceDoorMat.color.setHex(0xffffff);
        serviceDoorMat.needsUpdate = true;
      },
      undefined,
      (err) => {
        console.warn('[OficinaGaragem] Falha ao carregar porta_oficina.webp, mantendo fallback metalico', err);
      }
    );

    garageTexLoader.load(
      '/assets/garage/paisagem_janela_garagem.webp',
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        trackTex(tex);
        windowLandscapeMat.map = tex;
        windowLandscapeMat.needsUpdate = true;
      },
      undefined,
      (err) => {
        console.warn('[OficinaGaragem] Falha ao carregar paisagem_janela_garagem.webp, mantendo fallback de janela', err);
      }
    );
  }
  // #endregion

  const ledTubeEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.0,
    })
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const crepeTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: crepeTapeTex,
      roughness: 0.78,
      metalness: 0.01,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const thresholdStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: thresholdStoneTex,
      roughness: 0.36,
      metalness: 0.06,
    })
  );

  const windowBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: exteriorPanoramaTex,
      side: THREE.DoubleSide,
    })
  );

  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: '#f1f5f9',
      size: 0.018,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Helper interno de construcao de caixas arquitetonicas
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name: string,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PAREDES INTERNAS HERMETICAS NOS 4 LADOS (7.00m x 5.00m x 3.10m, DoubleSide)
  //    Quinas com sobreposicao dupla de 12cm + altura estendida [-0.04, 3.16]
  //    para vedacao absoluta sem vazamento de fundo.
  // =========================================================================
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'og_walls_hermetic_shell';
  group.add(wallsGroup);

  const wallFullH = OG_ROOM_HEIGHT + 0.10; // de y = -0.04 ate y = 3.16
  const wallCenterY = -0.04 + wallFullH * 0.5;
  const wallSpanW = OG_ROOM_WIDTH + (OG_WALL_THICKNESS + OG_CORNER_OVERLAP) * 2;
  const wallSpanD = OG_ROOM_DEPTH + (OG_WALL_THICKNESS + OG_CORNER_OVERLAP) * 2;
  const northZ = -OG_HALF_D - OG_WALL_THICKNESS * 0.5;
  const southZ = OG_HALF_D + OG_WALL_THICKNESS * 0.5;
  const westX = -OG_HALF_W - OG_WALL_THICKNESS * 0.5;
  const eastX = OG_HALF_W + OG_WALL_THICKNESS * 0.5;

  // #region OFICINA_TIRES_AND_CLADDING
  // Helper de parede com UVs metricos proporcionais a largura/altura real de cada face (tile 1.60m x 1.60m)
  // e normais recalculadas, eliminando esticamento e qualquer artefato metade preto / metade cinza.
  const OG_CLADDING_TILE_M = 1.60;
  const addCladWallBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    name: string
  ): THREE.Mesh => {
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const posAttr = geo.getAttribute('position');
    const normAttr = geo.getAttribute('normal');
    const uvAttr = geo.getAttribute('uv');
    if (posAttr && normAttr && uvAttr) {
      for (let vi = 0; vi < posAttr.count; vi++) {
        const wx = x + posAttr.getX(vi);
        const wy = y + posAttr.getY(vi);
        const wz = z + posAttr.getZ(vi);
        const nx = Math.abs(normAttr.getX(vi));
        const nz = Math.abs(normAttr.getZ(vi));
        if (nx > 0.5) {
          uvAttr.setXY(vi, wz / OG_CLADDING_TILE_M, wy / OG_CLADDING_TILE_M);
        } else if (nz > 0.5) {
          uvAttr.setXY(vi, wx / OG_CLADDING_TILE_M, wy / OG_CLADDING_TILE_M);
        } else {
          uvAttr.setXY(vi, wx / OG_CLADDING_TILE_M, wz / OG_CLADDING_TILE_M);
        }
      }
      uvAttr.needsUpdate = true;
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Parede Norte (-Z) totalmente fechada atras da bancada de oficina e armario
  addCladWallBox(
    wallsGroup,
    wallSpanW,
    wallFullH,
    OG_WALL_THICKNESS,
    0,
    wallCenterY,
    northZ,
    'og_wall_north_closed'
  );

  // Parede Sul (+Z) com abertura do Portao Seccional Roll-Up e fechamento hermetico
  const southOuterMinX = -OG_HALF_W - OG_WALL_THICKNESS - OG_CORNER_OVERLAP;
  const southOuterMaxX = OG_HALF_W + OG_WALL_THICKNESS + OG_CORNER_OVERLAP;
  const southWestPierW = ogGateMinX - southOuterMinX;
  const southEastPierW = southOuterMaxX - ogGateMaxX;
  const gateHeaderH = OG_ROOM_HEIGHT + 0.06 - OG_GATE_HEIGHT;

  addCladWallBox(
    wallsGroup,
    southWestPierW,
    wallFullH,
    OG_WALL_THICKNESS,
    southOuterMinX + southWestPierW * 0.5,
    wallCenterY,
    southZ,
    'og_wall_south_west_pier'
  );
  addCladWallBox(
    wallsGroup,
    southEastPierW,
    wallFullH,
    OG_WALL_THICKNESS,
    ogGateMaxX + southEastPierW * 0.5,
    wallCenterY,
    southZ,
    'og_wall_south_east_pier'
  );
  addCladWallBox(
    wallsGroup,
    OG_GATE_WIDTH + 0.04,
    gateHeaderH,
    OG_WALL_THICKNESS,
    OG_GATE_CENTER_X,
    OG_GATE_HEIGHT + gateHeaderH * 0.5,
    southZ,
    'og_wall_south_gate_header'
  );

  // Parede Oeste (-X) com abertura real da Janela Industrial de Ventilacao
  const winMinZ = OG_WIN_CENTER_Z - OG_WIN_WIDTH * 0.5; // -1.05
  const winMaxZ = OG_WIN_CENTER_Z + OG_WIN_WIDTH * 0.5; // +1.35
  const westOuterMinZ = -OG_HALF_D - OG_WALL_THICKNESS - OG_CORNER_OVERLAP;
  const westOuterMaxZ = OG_HALF_D + OG_WALL_THICKNESS + OG_CORNER_OVERLAP;
  const westNorthPierD = winMinZ - westOuterMinZ;
  const westSouthPierD = westOuterMaxZ - winMaxZ;
  const winApronH = OG_WIN_SILL_Y + 0.04;
  const winHeaderH = OG_ROOM_HEIGHT + 0.06 - OG_WIN_HEAD_Y;

  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    wallFullH,
    westNorthPierD,
    westX,
    wallCenterY,
    westOuterMinZ + westNorthPierD * 0.5,
    'og_wall_west_north_pier'
  );
  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    wallFullH,
    westSouthPierD,
    westX,
    wallCenterY,
    winMaxZ + westSouthPierD * 0.5,
    'og_wall_west_south_pier'
  );
  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    winApronH,
    OG_WIN_WIDTH + 0.04,
    westX,
    -0.04 + winApronH * 0.5,
    OG_WIN_CENTER_Z,
    'og_wall_west_window_apron'
  );
  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    winHeaderH,
    OG_WIN_WIDTH + 0.04,
    westX,
    OG_WIN_HEAD_Y + winHeaderH * 0.5,
    OG_WIN_CENTER_Z,
    'og_wall_west_window_header'
  );

  // Parede Leste (+X) com abertura da Porta Lateral de Servico
  const eastOuterMinZ = -OG_HALF_D - OG_WALL_THICKNESS - OG_CORNER_OVERLAP;
  const eastOuterMaxZ = OG_HALF_D + OG_WALL_THICKNESS + OG_CORNER_OVERLAP;
  const eastNorthPierD = ogDoorMinZ - eastOuterMinZ;
  const eastSouthPierD = eastOuterMaxZ - ogDoorMaxZ;
  const doorHeaderH = OG_ROOM_HEIGHT + 0.06 - OG_DOOR_HEIGHT;

  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    wallFullH,
    eastNorthPierD,
    eastX,
    wallCenterY,
    eastOuterMinZ + eastNorthPierD * 0.5,
    'og_wall_east_north_pier'
  );
  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    wallFullH,
    eastSouthPierD,
    eastX,
    wallCenterY,
    ogDoorMaxZ + eastSouthPierD * 0.5,
    'og_wall_east_south_pier'
  );
  addCladWallBox(
    wallsGroup,
    OG_WALL_THICKNESS,
    doorHeaderH,
    OG_DOOR_WIDTH + 0.04,
    eastX,
    OG_DOOR_HEIGHT + doorHeaderH * 0.5,
    OG_DOOR_CENTER_Z,
    'og_wall_east_door_header'
  );
  // #endregion

  // Pilares de travamento de quina externos (vedacao absoluta contra frestas nas 4 quinas)
  const cornerPostSize = OG_WALL_THICKNESS + OG_CORNER_OVERLAP;
  const cornerCoords: readonly [number, number, string][] = [
    [-OG_HALF_W - cornerPostSize * 0.5 + 0.01, -OG_HALF_D - cornerPostSize * 0.5 + 0.01, 'nw'],
    [OG_HALF_W + cornerPostSize * 0.5 - 0.01, -OG_HALF_D - cornerPostSize * 0.5 + 0.01, 'ne'],
    [-OG_HALF_W - cornerPostSize * 0.5 + 0.01, OG_HALF_D + cornerPostSize * 0.5 - 0.01, 'sw'],
    [OG_HALF_W + cornerPostSize * 0.5 - 0.01, OG_HALF_D + cornerPostSize * 0.5 - 0.01, 'se'],
  ];
  for (let i = 0; i < cornerCoords.length; i++) {
    const [cx, cz, tag] = cornerCoords[i];
    const post = addBox(
      wallsGroup,
      cornerPostSize,
      wallFullH + 0.08,
      cornerPostSize,
      cx,
      wallCenterY,
      cz,
      exteriorSealerMat,
      `og_corner_seal_${tag}`,
      false,
      false
    );
    post.raycast = () => {};
  }

  // Pilares estruturais aparentes nas paredes laterais da oficina (fora da area util de piso)
  const wallColumnZs: readonly number[] = [-1.45, 1.45];
  for (let i = 0; i < wallColumnZs.length; i++) {
    const cz = wallColumnZs[i];
    const westCol = addBox(
      wallsGroup,
      0.06,
      OG_ROOM_HEIGHT,
      0.18,
      -OG_HALF_W + 0.03,
      OG_ROOM_HEIGHT * 0.5,
      cz,
      steelTrussMat,
      `og_west_steel_pilaster_${i}`,
      false,
      true
    );
    westCol.raycast = () => {};
  }

  // =========================================================================
  // 2. LAJE INDUSTRIAL + TESOURAS METALICAS + CALHAS LED DUPLAS DE OFICINA
  // =========================================================================
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'og_industrial_ceiling_and_trusses';
  group.add(ceilingGroup);

  addBox(
    ceilingGroup,
    wallSpanW + 0.14,
    0.16,
    wallSpanD + 0.14,
    0,
    OG_ROOM_HEIGHT + 0.08,
    0,
    ceilingMat,
    'og_ceiling_concrete_slab',
    false,
    true
  );

  // 3 vigas/perfis I metalicos transversais no teto + 6 luminarias industriais LED High-Bay
  const beamZs: readonly number[] = [-1.45, 0.0, 1.45];
  const fixtureXs: readonly number[] = [-1.85, 1.85];
  for (let b = 0; b < beamZs.length; b++) {
    const bz = beamZs[b];
    addBox(
      ceilingGroup,
      OG_ROOM_WIDTH - 0.04,
      0.12,
      0.11,
      0,
      OG_ROOM_HEIGHT - 0.06,
      bz,
      steelTrussMat,
      `og_ceiling_i_beam_${b}`,
      false,
      true
    );

    for (let f = 0; f < fixtureXs.length; f++) {
      const fx = fixtureXs[f];
      addBox(
        ceilingGroup,
        1.24,
        0.036,
        0.16,
        fx,
        OG_ROOM_HEIGHT - 0.135,
        bz,
        darkSteelMat,
        `og_led_troffer_housing_${b}_${f}`,
        false,
        false
      );
      addBox(
        ceilingGroup,
        1.16,
        0.014,
        0.11,
        fx,
        OG_ROOM_HEIGHT - 0.156,
        bz,
        ledTubeEmissiveMat,
        `og_led_troffer_diffuser_${b}_${f}`,
        false,
        false
      );
    }
  }

  // =========================================================================
  // 3. ZONAS DE CONCRETO BRUTO COM MANCHAS DE OLEO / GRAXA (PRE-LIXAMENTO)
  //    Exigem aplicacao de Desengraxante Quimico antes do lixamento do concreto.
  // =========================================================================
  const oilStainsGroup = new THREE.Group();
  oilStainsGroup.name = 'og_concrete_oil_stain_zones_group';
  group.add(oilStainsGroup);

  const oilStainMaterials: THREE.MeshStandardMaterial[] = [];
  const oilFoamMaterials: THREE.MeshStandardMaterial[] = [];
  const oilZoneBaseOpacities: number[] = [0.88, 0.84, 0.80];
  const oilZoneDegreasedProgress = new Float32Array(OFICINA_GARAGEM_OIL_STAIN_ZONES.length);

  for (let i = 0; i < OFICINA_GARAGEM_OIL_STAIN_ZONES.length; i++) {
    const zone = OFICINA_GARAGEM_OIL_STAIN_ZONES[i];
    const stainTex = createConcreteOilStainDecalTextures(i + 1);
    trackTex(stainTex.map);
    trackTex(stainTex.roughnessMap);

    const stainMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: stainTex.map,
        roughnessMap: stainTex.roughnessMap,
        roughness: 0.24,
        metalness: 0.08,
        transparent: true,
        opacity: oilZoneBaseOpacities[i] ?? 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    oilStainMaterials.push(stainMat);

    const stainMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(zone.radiusX * 2, zone.radiusZ * 2)),
      stainMat
    );
    stainMesh.name = zone.id;
    stainMesh.rotation.x = -Math.PI * 0.5;
    stainMesh.position.set(zone.centerX, zone.y, zone.centerZ);
    stainMesh.receiveShadow = true;
    stainMesh.userData.oilStainZoneId = zone.id;
    stainMesh.userData.contaminantType = zone.contaminantType;
    stainMesh.userData.requiresDegreaserBeforeSanding = true;
    stainMesh.raycast = () => {};
    oilStainsGroup.add(stainMesh);

    // Camada de emulsao/espuma de desengraxante (visivel durante a acao quimica antes do enxague/lixamento)
    const foamMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: degreaserFoamTex,
        roughness: 0.42,
        metalness: 0.02,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    oilFoamMaterials.push(foamMat);

    const foamMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(zone.radiusX * 1.75, zone.radiusZ * 1.75)),
      foamMat
    );
    foamMesh.name = `${zone.id}_degreaser_foam`;
    foamMesh.rotation.x = -Math.PI * 0.5;
    foamMesh.position.set(zone.centerX, zone.y + 0.0006, zone.centerZ);
    foamMesh.visible = false;
    foamMesh.raycast = () => {};
    oilStainsGroup.add(foamMesh);
  }

  // =========================================================================
  // 4. BANCADA PESADA DE OFICINA & FERRAMENTAS (3.00m x 0.70m, PAREDE NORTE -Z)
  //    Estrutura em aco chumbo, tampo butcher-block, morsa, esmeril duplo,
  //    painel pegboard perfurado com ferramentas suspensas e prateleira superior.
  // =========================================================================
  const benchGroup = new THREE.Group();
  benchGroup.name = 'og_workshop_heavy_bench_group';
  group.add(benchGroup);

  const benchW = OG_BENCH_MAX_X - OG_BENCH_MIN_X; // 3.00m
  const benchD = OG_BENCH_MAX_Z - OG_BENCH_MIN_Z; // 0.70m
  const benchCenterX = (OG_BENCH_MIN_X + OG_BENCH_MAX_X) * 0.5; // -1.10
  const benchCenterZ = (OG_BENCH_MIN_Z + OG_BENCH_MAX_Z) * 0.5; // -2.15
  const benchFrameH = OG_BENCH_TOP_Y - OG_BENCH_SLAB_THICKNESS; // 0.865m

  // 6 colunas pesadas de aco + travessas inferiores + prateleira metalica baixa
  const legXs: readonly number[] = [
    OG_BENCH_MIN_X + 0.06,
    benchCenterX,
    OG_BENCH_MAX_X - 0.06,
  ];
  const legZs: readonly number[] = [OG_BENCH_MIN_Z + 0.06, OG_BENCH_MAX_Z - 0.06];
  for (let ix = 0; ix < legXs.length; ix++) {
    for (let iz = 0; iz < legZs.length; iz++) {
      addBox(
        benchGroup,
        0.065,
        benchFrameH,
        0.065,
        legXs[ix],
        benchFrameH * 0.5,
        legZs[iz],
        darkSteelMat,
        `og_bench_leg_${ix}_${iz}`
      );
    }
  }

  // Prateleira inferior reforçada em chapa de aco + modulo de 4 gavetas vermelhas sob o lado direito
  addBox(
    benchGroup,
    benchW - 0.14,
    0.032,
    benchD - 0.12,
    benchCenterX,
    0.18,
    benchCenterZ,
    darkSteelMat,
    'og_bench_lower_steel_shelf'
  );

  const underDrawerW = 0.88;
  const underDrawerH = 0.62;
  const underDrawerX = OG_BENCH_MAX_X - underDrawerW * 0.5 - 0.10;
  addBox(
    benchGroup,
    underDrawerW,
    underDrawerH,
    benchD - 0.10,
    underDrawerX,
    0.18 + underDrawerH * 0.5 + 0.016,
    benchCenterZ,
    workshopRedMetalMat,
    'og_bench_under_drawer_cabinet'
  );
  for (let d = 0; d < 4; d++) {
    const dy = 0.27 + d * 0.145;
    addBox(
      benchGroup,
      underDrawerW - 0.06,
      0.115,
      0.018,
      underDrawerX,
      dy,
      OG_BENCH_MAX_Z - 0.045,
      workshopRedMetalMat,
      `og_bench_drawer_face_${d}`
    );
    addBox(
      benchGroup,
      0.34,
      0.014,
      0.022,
      underDrawerX,
      dy + 0.025,
      OG_BENCH_MAX_Z - 0.032,
      chromeMetalMat,
      `og_bench_drawer_pull_${d}`
    );
  }

  // Tampo pesado butcher-block em madeira macica + borda frontal de protecao em cantoneira de aco
  addBox(
    benchGroup,
    benchW,
    OG_BENCH_SLAB_THICKNESS,
    benchD,
    benchCenterX,
    OG_BENCH_TOP_Y - OG_BENCH_SLAB_THICKNESS * 0.5,
    benchCenterZ,
    butcherWoodMat,
    'og_bench_butcher_block_top'
  );
  addBox(
    benchGroup,
    benchW + 0.01,
    OG_BENCH_SLAB_THICKNESS + 0.006,
    0.018,
    benchCenterX,
    OG_BENCH_TOP_Y - OG_BENCH_SLAB_THICKNESS * 0.5,
    OG_BENCH_MAX_Z + 0.004,
    darkSteelMat,
    'og_bench_front_steel_angle'
  );

  // 4A. Morsa de Bancada (Torno de Bancada Azul Industrial) na ponta esquerda da bancada
  const viseX = OG_BENCH_MIN_X + 0.36;
  const viseZ = OG_BENCH_MAX_Z - 0.14;
  addBox(benchGroup, 0.18, 0.045, 0.22, viseX, OG_BENCH_TOP_Y + 0.0225, viseZ, viseBlueMetalMat, 'og_bench_vise_base');
  addBox(benchGroup, 0.14, 0.11, 0.08, viseX, OG_BENCH_TOP_Y + 0.095, viseZ - 0.04, viseBlueMetalMat, 'og_bench_vise_fixed_jaw');
  addBox(benchGroup, 0.14, 0.11, 0.07, viseX, OG_BENCH_TOP_Y + 0.095, viseZ + 0.055, viseBlueMetalMat, 'og_bench_vise_moving_jaw');
  const viseSpindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 12)),
    chromeMetalMat
  );
  viseSpindle.rotation.x = Math.PI * 0.5;
  viseSpindle.position.set(viseX, OG_BENCH_TOP_Y + 0.075, viseZ + 0.08);
  const viseLever = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 10)),
    chromeMetalMat
  );
  viseLever.rotation.z = 0.45;
  viseLever.position.set(viseX, OG_BENCH_TOP_Y + 0.075, viseZ + 0.155);
  benchGroup.add(viseSpindle, viseLever);

  // 4B. Esmeril de Bancada Duplo (Moto-Esmeril) no centro-direita da bancada
  const grinderX = benchCenterX + 0.52;
  const grinderZ = benchCenterZ - 0.04;
  addBox(benchGroup, 0.22, 0.04, 0.18, grinderX, OG_BENCH_TOP_Y + 0.02, grinderZ, darkSteelMat, 'og_grinder_pedestal');
  const grinderMotor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.22, 18)),
    workshopRedMetalMat
  );
  grinderMotor.rotation.z = Math.PI * 0.5;
  grinderMotor.position.set(grinderX, OG_BENCH_TOP_Y + 0.115, grinderZ);
  benchGroup.add(grinderMotor);

  const wheelGuardGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.042, 18));
  for (const side of [-1, 1]) {
    const guard = new THREE.Mesh(wheelGuardGeo, darkSteelMat);
    guard.rotation.z = Math.PI * 0.5;
    guard.position.set(grinderX + side * 0.135, OG_BENCH_TOP_Y + 0.115, grinderZ);
    benchGroup.add(guard);
  }

  // #region Oficina Garagem - Limpeza de Props Abstratos sobre o Tampo da Bancada
  // Maleta metalica auxiliar + lata de solvente (geometrias abstratas irreconheciveis ocultas com .visible = false para tampo limpo)
  const benchToolChest = addBox(
    benchGroup,
    0.42,
    0.16,
    0.22,
    benchCenterX - 0.22,
    OG_BENCH_TOP_Y + 0.08,
    benchCenterZ - 0.08,
    workshopRedMetalMat,
    'og_bench_top_tool_chest'
  );
  benchToolChest.visible = false;

  const benchDegreaserCan = addBox(
    benchGroup,
    0.12,
    0.19,
    0.08,
    benchCenterX + 0.12,
    OG_BENCH_TOP_Y + 0.095,
    benchCenterZ - 0.12,
    workshopYellowSafetyMat,
    'og_bench_degreaser_can'
  );
  benchDegreaserCan.visible = false;
  // #endregion

  // #region Oficina Garagem - Painel Perfurado Pegboard Frontal Texturizado
  // 4C. Painel Perfurado Pegboard na Parede Norte + Ferramentas Suspensas + Luminaria de Bancada
  const pegboardW = benchW - 0.12;
  const pegboardH = 0.88;
  const pegboardCenterY = OG_BENCH_TOP_Y + 0.12 + pegboardH * 0.5;
  const pegboardMaterials: THREE.Material[] = [
    darkSteelMat,
    darkSteelMat,
    darkSteelMat,
    darkSteelMat,
    pegboardFrontMat, // face frontal (+Z) voltada para o interior da oficina
    darkSteelMat,
  ];
  const pegboardMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(pegboardW, pegboardH, 0.024)),
    pegboardMaterials
  );
  pegboardMesh.name = 'og_north_wall_pegboard_panel';
  pegboardMesh.position.set(benchCenterX, pegboardCenterY, -OG_HALF_D + 0.018);
  pegboardMesh.castShadow = true;
  pegboardMesh.receiveShadow = true;
  benchGroup.add(pegboardMesh);
  // #endregion

  // Jogo de 6 chaves combinadas cromadas organizadas no pegboard (InstancedMesh)
  const wrenchCount = 6;
  const wrenchGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.24, 0.008));
  const wrenchInstanced = new THREE.InstancedMesh(wrenchGeo, chromeMetalMat, wrenchCount);
  wrenchInstanced.name = 'og_pegboard_wrenches_instanced';
  const wrenchMat4 = new THREE.Matrix4();
  for (let w = 0; w < wrenchCount; w++) {
    const scaleY = 1.0 - w * 0.08;
    wrenchMat4.compose(
      new THREE.Vector3(benchCenterX - 0.92 + w * 0.075, pegboardCenterY + 0.06, -OG_HALF_D + 0.036),
      new THREE.Quaternion(),
      new THREE.Vector3(1, scaleY, 1)
    );
    wrenchInstanced.setMatrixAt(w, wrenchMat4);
  }
  wrenchInstanced.instanceMatrix.needsUpdate = true;
  wrenchInstanced.computeBoundingSphere();
  benchGroup.add(wrenchInstanced);

  // Esquadro de aco, serra de arco e chaves de fenda pendurados no pegboard
  addBox(benchGroup, 0.22, 0.024, 0.008, benchCenterX - 0.15, pegboardCenterY + 0.18, -OG_HALF_D + 0.036, workshopYellowSafetyMat, 'og_pegboard_carpenter_square_h');
  addBox(benchGroup, 0.024, 0.18, 0.008, benchCenterX - 0.25, pegboardCenterY + 0.10, -OG_HALF_D + 0.036, chromeMetalMat, 'og_pegboard_carpenter_square_v');
  addBox(benchGroup, 0.34, 0.12, 0.012, benchCenterX + 0.38, pegboardCenterY + 0.12, -OG_HALF_D + 0.036, workshopRedMetalMat, 'og_pegboard_hacksaw_frame');

  // Prateleira metalica superior sobre o pegboard com LED de bancada embutido
  const topShelfY = pegboardCenterY + pegboardH * 0.5 + 0.04;
  addBox(
    benchGroup,
    pegboardW,
    0.032,
    0.28,
    benchCenterX,
    topShelfY,
    -OG_HALF_D + 0.14,
    darkSteelMat,
    'og_pegboard_top_shelf'
  );
  addBox(
    benchGroup,
    pegboardW - 0.24,
    0.012,
    0.024,
    benchCenterX,
    topShelfY - 0.020,
    -OG_HALF_D + 0.22,
    ledTubeEmissiveMat,
    'og_bench_task_led_bar',
    false,
    false
  );

  // #region Oficina Garagem - Placa Metalica Decorativa 2D
  const placaGeo = trackGeo(new THREE.PlaneGeometry(0.90, 0.60));
  const placaMesh = new THREE.Mesh(placaGeo, placaMat);
  placaMesh.name = 'og_workshop_metal_sign';
  // Posicionada na parede Norte acima da prateleira superior da bancada, sem sobrepor a barra de LED nem a caixa de ferramentas
  placaMesh.position.set(benchCenterX, topShelfY + 0.04 + 0.30, -OG_HALF_D + 0.012);
  placaMesh.castShadow = true;
  placaMesh.receiveShadow = true;
  placaMesh.raycast = () => {};
  if (isTecnopoxiEditionActive()) {
    placaMesh.visible = false;
  }
  benchGroup.add(placaMesh);
  // #endregion

  // =========================================================================
  // 5. ARMARIO INDUSTRIAL DE FERRAMENTAS & COMPRESSOR VERTICAL (CANTO NOROESTE)
  // =========================================================================
  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'og_tool_cabinet_and_compressor_group';
  group.add(cabinetGroup);

  // 5A. Armario Alto Industrial Vermelho/Grafite (x in [-3.46, -2.98])
  const tallCabW = 0.48;
  const tallCabD = 0.66;
  const tallCabX = OG_CABINET_MIN_X + 0.04 + tallCabW * 0.5; // -3.22
  const tallCabZ = OG_CABINET_MIN_Z + tallCabD * 0.5; // -2.17
  addBox(
    cabinetGroup,
    tallCabW,
    OG_CABINET_HEIGHT,
    tallCabD,
    tallCabX,
    OG_CABINET_HEIGHT * 0.5,
    tallCabZ,
    darkSteelMat,
    'og_tall_tool_cabinet_body'
  );
  addBox(
    cabinetGroup,
    tallCabW - 0.04,
    OG_CABINET_HEIGHT - 0.12,
    0.022,
    tallCabX,
    OG_CABINET_HEIGHT * 0.5,
    OG_CABINET_MIN_Z + tallCabD + 0.008,
    workshopRedMetalMat,
    'og_tall_tool_cabinet_door'
  );
  addBox(
    cabinetGroup,
    0.018,
    0.32,
    0.026,
    tallCabX + tallCabW * 0.34,
    1.05,
    OG_CABINET_MIN_Z + tallCabD + 0.024,
    chromeMetalMat,
    'og_tall_tool_cabinet_handle'
  );

  // 5B. Compressor de Ar Vertical Industrial (x in [-2.94, -2.62])
  const compX = -2.77;
  const compZ = -2.12;
  const tankRadius = 0.165;
  const tankH = 1.12;
  const compTank = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(tankRadius, tankRadius, tankH, 22)),
    workshopRedMetalMat
  );
  compTank.name = 'og_air_compressor_vertical_tank';
  compTank.position.set(compX, 0.08 + tankH * 0.5, compZ);
  compTank.castShadow = true;
  compTank.receiveShadow = true;
  cabinetGroup.add(compTank);

  const compDomeTop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(tankRadius, 20, 12)),
    workshopRedMetalMat
  );
  compDomeTop.scale.set(1, 0.45, 1);
  compDomeTop.position.set(compX, 0.08 + tankH, compZ);
  cabinetGroup.add(compDomeTop);

  // Base de apoio + cabecote do motor + manometro
  addBox(cabinetGroup, 0.36, 0.08, 0.36, compX, 0.04, compZ, darkSteelMat, 'og_compressor_base_feet');
  addBox(cabinetGroup, 0.24, 0.24, 0.22, compX, 0.08 + tankH + 0.16, compZ, darkSteelMat, 'og_compressor_pump_head');
  const gaugeDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 16)),
    chromeMetalMat
  );
  gaugeDisc.rotation.x = Math.PI * 0.5;
  gaugeDisc.position.set(compX + 0.08, 0.08 + tankH - 0.08, compZ + tankRadius + 0.012);
  cabinetGroup.add(gaugeDisc);

  // =========================================================================
  // 6. RACK DE PNEUS CLASSICOS & INSUMOS AUTOMOTIVOS (PAREDE LESTE +X)
  // =========================================================================
  const rackGroup = new THREE.Group();
  rackGroup.name = 'og_tire_and_parts_rack_group';
  group.add(rackGroup);

  const rackW = OG_RACK_MAX_X - OG_RACK_MIN_X; // 0.65m
  const rackD = OG_RACK_MAX_Z - OG_RACK_MIN_Z; // 1.80m
  const rackCenterX = (OG_RACK_MIN_X + OG_RACK_MAX_X) * 0.5; // 3.175
  const rackCenterZ = (OG_RACK_MIN_Z + OG_RACK_MAX_Z) * 0.5; // -1.40

  // 4 colunas verticais da estante industrial
  const rackColXs: readonly number[] = [OG_RACK_MIN_X + 0.04, OG_RACK_MAX_X - 0.04];
  const rackColZs: readonly number[] = [OG_RACK_MIN_Z + 0.04, OG_RACK_MAX_Z - 0.04];
  for (let ix = 0; ix < rackColXs.length; ix++) {
    for (let iz = 0; iz < rackColZs.length; iz++) {
      addBox(
        rackGroup,
        0.048,
        OG_RACK_HEIGHT,
        0.048,
        rackColXs[ix],
        OG_RACK_HEIGHT * 0.5,
        rackColZs[iz],
        darkSteelMat,
        `og_rack_upright_${ix}_${iz}`
      );
    }
  }

  // #region OFICINA_TIRES_AND_CLADDING
  // Longarinas horizontais em 3 niveis (0.22m, 0.90m, 1.88m) com vao livre vertical de 0.944m para pneus +22.4% maiores
  const shelfDeckThickness = 0.036;
  const tireSupportShelfY = 0.90;
  const shelfYs: readonly number[] = [0.22, tireSupportShelfY, 1.88];
  for (let s = 0; s < shelfYs.length; s++) {
    const sy = shelfYs[s];
    addBox(
      rackGroup,
      rackW - 0.04,
      shelfDeckThickness,
      rackD - 0.04,
      rackCenterX,
      sy,
      rackCenterZ,
      galvanizedSteelMat,
      `og_rack_shelf_deck_${s}`
    );
    addBox(
      rackGroup,
      0.024,
      0.055,
      rackD,
      OG_RACK_MIN_X + 0.014,
      sy,
      rackCenterZ,
      workshopYellowSafetyMat,
      `og_rack_front_beam_${s}`
    );
  }

  // #region Oficina Garagem - Calotas 2D Texturizadas dos Pneus
  // 4 pneus automotivos classicos com diametro externo +22.4% maior (0.670m -> 0.820m),
  // apoiados exatamente rente ao tampo da prateleira (y = 0.918m) e com folga limpa da parede Leste (x <= 3.485m)
  const tireMajorRadius = 0.295;
  const tireTubeRadius = 0.115;
  const tireOuterRadius = tireMajorRadius + tireTubeRadius; // 0.410m (diametro 0.820m = +22.4%)
  const tireBaseSurfaceY = tireSupportShelfY + shelfDeckThickness * 0.5; // 0.918m
  const tireCenterY = tireBaseSurfaceY + tireOuterRadius; // 1.328m (topo 1.738m < prateleira superior 1.862m)
  const tireCenterX = OG_RACK_MAX_X - tireOuterRadius - 0.015; // 3.075m (borda traseira 3.485m < parede 3.50m)

  // Fallback procedural nitido de estrias (ativo imediatamente ate /assets/garage/pneu_estrias.webp carregar)
  const createRackTireFallbackTreadTexture = (): THREE.Texture => {
    const surface = createCanvas2D(256, 256);
    if (!surface) {
      return createFallbackTexture([74, 78, 84, 255], true);
    }
    const { canvas, ctx } = surface;
    ctx.fillStyle = '#24272b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#4e535a';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(8, y + 4, 46, 22);
      ctx.fillRect(202, y + 4, 46, 22);
      ctx.beginPath();
      ctx.moveTo(68, y + 26);
      ctx.lineTo(116, y + 6);
      ctx.lineTo(116, y + 20);
      ctx.lineTo(68, y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(188, y + 26);
      ctx.lineTo(140, y + 6);
      ctx.lineTo(140, y + 20);
      ctx.lineTo(188, y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(122, y + 4, 12, 24);
    }
    const fallbackTex = new THREE.CanvasTexture(canvas);
    fallbackTex.colorSpace = THREE.SRGBColorSpace;
    fallbackTex.wrapS = THREE.RepeatWrapping;
    fallbackTex.wrapT = THREE.RepeatWrapping;
    fallbackTex.center.set(0.5, 0.5);
    fallbackTex.rotation = Math.PI * 0.5;
    fallbackTex.repeat.set(2, 6);
    fallbackTex.anisotropy = 4;
    fallbackTex.needsUpdate = true;
    return fallbackTex;
  };

  const rackTireFallbackTex = trackTex(createRackTireFallbackTreadTexture());
  const rackTireTreadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e6ea, // Cor base clara para nao escurecer a textura escura da borracha
      map: rackTireFallbackTex,
      bumpMap: rackTireFallbackTex,
      bumpScale: 0.025,
      roughness: 0.82,
      metalness: 0.05,
      envMapIntensity: 0.45,
    })
  );

  if (typeof document !== 'undefined') {
    const rackTireTexLoader = getSharedCustomRoomTextureLoader();
    rackTireTexLoader?.load(
      '/assets/garage/pneu_estrias.webp',
      (tex) => {
        if (group.children.length === 0 && !group.parent) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.center.set(0.5, 0.5);
        tex.rotation = Math.PI * 0.5; // Alinha sulcos longitudinais ao redor da circunferencia do TorusGeometry
        tex.repeat.set(2, 6); // Proporcional a circunferencia (2.58m) vs secao do tubo (0.72m), sem esticar
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        trackTex(tex);
        rackTireTreadMat.map = tex;
        rackTireTreadMat.bumpMap = tex;
        rackTireTreadMat.bumpScale = 0.025;
        rackTireTreadMat.color.setHex(0xe2e6ea);
        rackTireTreadMat.roughness = 0.82;
        rackTireTreadMat.metalness = 0.05;
        rackTireTreadMat.needsUpdate = true;
      },
      undefined,
      (err) => {
        console.warn('[OficinaGaragem] Falha ao carregar /assets/garage/pneu_estrias.webp, mantendo fallback procedural de estrias', err);
      }
    );
  }

  const tireTorusGeo = trackGeo(new THREE.TorusGeometry(tireMajorRadius, tireTubeRadius, 20, 36));
  const wheelHubGeo = trackGeo(new THREE.CylinderGeometry(0.186, 0.186, 0.196, 20));
  const wheelHubMaterials: THREE.Material[] = [
    chromeMetalMat, // corpo cilindrico do aro (aco cromado)
    wheelHubCapMat, // tampa circular superior (calota roda_pneu.webp)
    wheelHubCapMat, // tampa circular inferior (calota roda_pneu.webp)
  ];
  for (let t = 0; t < 4; t++) {
    const tz = OG_RACK_MIN_Z + 0.30 + t * 0.40;
    const tireMesh = new THREE.Mesh(tireTorusGeo, rackTireTreadMat);
    tireMesh.name = `og_rack_classic_tire_${t}`;
    tireMesh.position.set(tireCenterX, tireCenterY, tz);
    tireMesh.castShadow = true;
    tireMesh.receiveShadow = true;

    const hubMesh = new THREE.Mesh(wheelHubGeo, wheelHubMaterials);
    hubMesh.rotation.x = Math.PI * 0.5;
    hubMesh.position.set(tireCenterX, tireCenterY, tz);
    hubMesh.castShadow = true;
    hubMesh.receiveShadow = true;
    rackGroup.add(tireMesh, hubMesh);
  }
  // #endregion
  // #endregion

  // #region Oficina Garagem - Caixas Organizadoras do Rack Refinadas
  // 3 caixas organizadoras / baterias industriais sob os pneus com acabamento refinado (tampa, alca e cores industriais)
  const crateLidMats: readonly THREE.Material[] = [workshopYellowSafetyMat, darkSteelMat, galvanizedSteelMat];
  for (let c = 0; c < 3; c++) {
    const cz = OG_RACK_MIN_Z + 0.36 + c * 0.52;
    const crateH = 0.28;
    const crateBaseY = 0.22 + 0.158;
    // Caixa base principal
    addBox(
      rackGroup,
      0.38,
      crateH,
      0.38,
      rackCenterX,
      crateBaseY,
      cz,
      c === 1 ? workshopRedMetalMat : darkSteelMat,
      `og_rack_bottom_crate_${c}`
    );
    // Acabamento discreto 1: Tampa superior industrial saliente
    addBox(
      rackGroup,
      0.40,
      0.024,
      0.40,
      rackCenterX,
      0.22 + crateH + 0.012,
      cz,
      crateLidMats[c] ?? darkSteelMat,
      `og_rack_bottom_crate_lid_${c}`
    );
    // Acabamento discreto 2: Alca frontal de puxar em aco cromado
    addBox(
      rackGroup,
      0.018,
      0.024,
      0.14,
      rackCenterX - 0.19 - 0.009,
      crateBaseY + 0.04,
      cz,
      chromeMetalMat,
      `og_rack_bottom_crate_handle_${c}`
    );
  }
  // #endregion

  // =========================================================================
  // 7. FAIXA DE CONTENCAO COM FITA CREPE RENTE AO PISO (ISOLAMENTO DE RESINA)
  // =========================================================================
  const containmentTapeGroup = new THREE.Group();
  containmentTapeGroup.name = 'og_containment_masking_tape_group';
  containmentTapeGroup.visible = modeProfile.initialContainmentTapeVisible;
  group.add(containmentTapeGroup);

  for (let i = 0; i < OFICINA_GARAGEM_CONTAINMENT_TAPE_SEGMENTS.length; i++) {
    const seg = OFICINA_GARAGEM_CONTAINMENT_TAPE_SEGMENTS[i];
    const tapeMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(seg.widthM, seg.depthM)),
      crepeTapeMat
    );
    tapeMesh.name = seg.id;
    tapeMesh.rotation.x = -Math.PI * 0.5;
    tapeMesh.position.set(
      (seg.minX + seg.maxX) * 0.5,
      seg.y,
      (seg.minZ + seg.maxZ) * 0.5
    );
    tapeMesh.receiveShadow = true;
    tapeMesh.castShadow = false;
    tapeMesh.raycast = () => {};
    containmentTapeGroup.add(tapeMesh);
  }

  // =========================================================================
  // 8. PORTAL DE TRANSIÇÃO + BAIA TÉCNICA SECA DE APOIO (+Z) + PORTÃO ROLL-UP
  //    Portal livre sem colisor fantasma em z = +2.50 (soleira demarcada fora
  //    da laje com manchas de óleo) e Baia Técnica Seca em z in [+2.50, +5.30]
  //    fechada pelo Portão Seccional Roll-Up em z = +5.30.
  // =========================================================================
  // #region Oficina / Garagem 35m2 - Baia Tecnica Seca de Apoio e Soleira Demarcada
  const ogPortalJambD = OG_WALL_THICKNESS + 0.03;
  const ogPortalJambT = 0.045;
  addBox(
    wallsGroup,
    ogPortalJambT,
    OG_GATE_HEIGHT,
    ogPortalJambD,
    ogGateMinX + ogPortalJambT * 0.5,
    OG_GATE_HEIGHT * 0.5,
    southZ,
    darkSteelMat,
    'og_portal_jamb_west'
  );
  addBox(
    wallsGroup,
    ogPortalJambT,
    OG_GATE_HEIGHT,
    ogPortalJambD,
    ogGateMaxX - ogPortalJambT * 0.5,
    OG_GATE_HEIGHT * 0.5,
    southZ,
    darkSteelMat,
    'og_portal_jamb_east'
  );
  addBox(
    wallsGroup,
    OG_GATE_WIDTH,
    ogPortalJambT,
    ogPortalJambD,
    OG_GATE_CENTER_X,
    OG_GATE_HEIGHT - ogPortalJambT * 0.5,
    southZ,
    darkSteelMat,
    'og_portal_jamb_header'
  );

  // Soleira de concreto/granito + fita azul de contencao no portal de transicao (z = +2.50)
  const ogPortalThresholdStone = addBox(
    wallsGroup,
    OG_GATE_WIDTH + 0.08,
    0.006,
    OG_WALL_THICKNESS + 0.04,
    OG_GATE_CENTER_X,
    0.0048,
    OG_HALF_D + 0.02,
    thresholdStoneMat,
    'og_portal_threshold_stone',
    false,
    true
  );
  ogPortalThresholdStone.raycast = () => {};

  const ogPortalBlueTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const ogPortalThresholdTape = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(OG_GATE_WIDTH, 0.042)),
    ogPortalBlueTapeMat
  );
  ogPortalThresholdTape.name = 'og_portal_threshold_blue_tape';
  ogPortalThresholdTape.rotation.x = -Math.PI * 0.5;
  ogPortalThresholdTape.position.set(OG_GATE_CENTER_X, 0.0084, OG_HALF_D - 0.018);
  ogPortalThresholdTape.receiveShadow = true;
  ogPortalThresholdTape.raycast = () => {};
  wallsGroup.add(ogPortalThresholdTape);

  // Baia Tecnica Seca de Apoio (z in [+2.50, +5.30], x in [-3.50, +3.50])
  const ogDryBayGroup = new THREE.Group();
  ogDryBayGroup.name = 'og_dry_technical_support_bay_group';
  group.add(ogDryBayGroup);

  const ogBayCenterZ = OG_RECESS_MIN_Z + OG_RECESS_DEPTH * 0.5; // +3.90
  const ogBayBackZ = OG_RECESS_MAX_Z + OG_WALL_THICKNESS * 0.5;
  const ogDryBayFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b929a,
      roughness: 0.80,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const ogDryBayFloorMesh = addBox(
    ogDryBayGroup,
    OG_ROOM_WIDTH,
    0.04,
    OG_RECESS_DEPTH,
    0,
    -0.0152,
    ogBayCenterZ,
    ogDryBayFloorMat,
    'og_dry_bay_secondary_concrete_floor',
    false,
    true
  );
  ogDryBayFloorMesh.raycast = () => {};

  const ogDryBayCeilingMesh = addBox(
    ogDryBayGroup,
    wallSpanW + 0.12,
    0.16,
    OG_RECESS_DEPTH + OG_WALL_THICKNESS * 2,
    0,
    OG_ROOM_HEIGHT + 0.08,
    ogBayCenterZ,
    ceilingMat,
    'og_dry_bay_ceiling_slab',
    false,
    true
  );
  ogDryBayCeilingMesh.raycast = () => {};

  // #region OFICINA_TIRES_AND_CLADDING
  // Paredes laterais e pilares do fundo da Baia Tecnica Seca (UVs metricos proporcionais + DoubleSide)
  addCladWallBox(
    ogDryBayGroup,
    OG_WALL_THICKNESS,
    wallFullH,
    OG_RECESS_DEPTH + OG_WALL_THICKNESS * 2,
    westX,
    wallCenterY,
    ogBayCenterZ,
    'og_dry_bay_west_wall'
  );
  addCladWallBox(
    ogDryBayGroup,
    OG_WALL_THICKNESS,
    wallFullH,
    OG_RECESS_DEPTH + OG_WALL_THICKNESS * 2,
    eastX,
    wallCenterY,
    ogBayCenterZ,
    'og_dry_bay_east_wall'
  );
  addCladWallBox(
    ogDryBayGroup,
    southWestPierW,
    wallFullH,
    OG_WALL_THICKNESS,
    southOuterMinX + southWestPierW * 0.5,
    wallCenterY,
    ogBayBackZ,
    'og_dry_bay_south_west_pier'
  );
  addCladWallBox(
    ogDryBayGroup,
    southEastPierW,
    wallFullH,
    OG_WALL_THICKNESS,
    ogGateMaxX + southEastPierW * 0.5,
    wallCenterY,
    ogBayBackZ,
    'og_dry_bay_south_east_pier'
  );
  addCladWallBox(
    ogDryBayGroup,
    OG_GATE_WIDTH + 0.04,
    gateHeaderH,
    OG_WALL_THICKNESS,
    OG_GATE_CENTER_X,
    OG_GATE_HEIGHT + gateHeaderH * 0.5,
    ogBayBackZ,
    'og_dry_bay_south_gate_header'
  );
  if (isTecnopoxiEditionActive() && typeof document !== 'undefined') {
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 1024;
    bannerCanvas.height = 256;
    const bCtx = bannerCanvas.getContext('2d');
    if (bCtx) {
      bCtx.fillStyle = '#0b2545';
      bCtx.fillRect(0, 0, 1024, 256);

      bCtx.fillStyle = '#1d4ed8';
      bCtx.fillRect(0, 0, 1024, 18);
      bCtx.fillRect(0, 238, 1024, 18);

      bCtx.strokeStyle = '#ffffff';
      bCtx.lineWidth = 6;
      bCtx.strokeRect(20, 26, 984, 204);

      bCtx.fillStyle = '#ffffff';
      bCtx.textAlign = 'center';
      bCtx.textBaseline = 'middle';
      bCtx.font = '900 48px sans-serif';
      bCtx.fillText('CENTRO DE TREINAMENTO TECNÓPOXI', 512, 102);

      bCtx.fillStyle = '#bfdbfe';
      bCtx.font = '700 28px sans-serif';
      bCtx.fillText('PADRÃO DE APLICAÇÃO · MÓDULO 2:1', 512, 174);

      const bannerTex = trackTex(new THREE.CanvasTexture(bannerCanvas));
      bannerTex.colorSpace = THREE.SRGBColorSpace;
      bannerTex.needsUpdate = true;

      const bannerMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: bannerTex,
          roughness: 0.45,
          metalness: 0.05,
        })
      );
      const bannerMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.40, 0.60)), bannerMat);
      bannerMesh.name = 'og_tecnopoxi_training_banner';
      bannerMesh.position.set(OG_GATE_CENTER_X, OG_GATE_HEIGHT + 0.34, OG_RECESS_MAX_Z - 0.014);
      bannerMesh.rotation.y = Math.PI;
      bannerMesh.raycast = () => {};
      ogDryBayGroup.add(bannerMesh);

      if (typeof Image !== 'undefined') {
        const logoImg = new Image();
        logoImg.onload = () => {
          if (disposed) return;
          bCtx.fillStyle = '#0b2545';
          bCtx.fillRect(0, 0, 1024, 256);

          bCtx.fillStyle = '#1d4ed8';
          bCtx.fillRect(0, 0, 1024, 18);
          bCtx.fillRect(0, 238, 1024, 18);

          bCtx.strokeStyle = '#ffffff';
          bCtx.lineWidth = 6;
          bCtx.strokeRect(20, 26, 984, 204);

          // Fundo claro para destacar as cores oficiais da marca Tecnopoxi
          bCtx.fillStyle = '#ffffff';
          bCtx.fillRect(48, 52, 260, 152);
          const pad = 12;
          const maxW = 260 - pad * 2;
          const maxH = 152 - pad * 2;
          const natW = logoImg.naturalWidth || logoImg.width || maxW;
          const natH = logoImg.naturalHeight || logoImg.height || maxH;
          const scale = Math.min(maxW / natW, maxH / natH);
          const drawW = natW * scale;
          const drawH = natH * scale;
          bCtx.drawImage(
            logoImg,
            48 + (260 - drawW) * 0.5,
            52 + (152 - drawH) * 0.5,
            drawW,
            drawH
          );

          bCtx.fillStyle = '#ffffff';
          bCtx.textAlign = 'left';
          bCtx.textBaseline = 'middle';
          bCtx.font = '900 40px sans-serif';
          bCtx.fillText('CENTRO DE TREINAMENTO', 340, 104);

          bCtx.fillStyle = '#bfdbfe';
          bCtx.font = '700 26px sans-serif';
          bCtx.fillText('PADRÃO DE APLICAÇÃO · MÓDULO 2:1', 340, 168);

          bannerTex.needsUpdate = true;
        };
        logoImg.onerror = () => {
          // Mantem fallback textual Canvas 2D intacto
        };
        logoImg.src = '/assets/logo-tecnopoxi.jpg';
      }
    }
  }
  // #endregion

  for (const [rcx, rcz, rtag] of [
    [-OG_HALF_W - OG_WALL_THICKNESS * 0.5, OG_RECESS_MAX_Z + OG_WALL_THICKNESS * 0.5, 'sw_ext'],
    [OG_HALF_W + OG_WALL_THICKNESS * 0.5, OG_RECESS_MAX_Z + OG_WALL_THICKNESS * 0.5, 'se_ext'],
  ] as const) {
    const rSeal = addBox(
      ogDryBayGroup,
      OG_WALL_THICKNESS + OG_CORNER_OVERLAP,
      wallFullH + 0.08,
      OG_WALL_THICKNESS + OG_CORNER_OVERLAP,
      rcx,
      wallCenterY,
      rcz,
      exteriorSealerMat,
      `og_dry_bay_corner_seal_${rtag}`,
      false,
      false
    );
    rSeal.raycast = () => {};
  }

  const ogDryBayLight = new THREE.PointLight(0xf1f5f9, 1.25, 8.5, 1.45);
  ogDryBayLight.name = 'og_dry_bay_ceiling_light';
  ogDryBayLight.position.set(0, OG_ROOM_HEIGHT - 0.24, ogBayCenterZ);
  ogDryBayGroup.add(ogDryBayLight);
  // #endregion

  const gateGroup = new THREE.Group();
  gateGroup.name = 'og_sectional_rollup_gate_group';
  gateGroup.position.set(OG_GATE_CENTER_X, 0, OG_RECESS_MAX_Z);
  group.add(gateGroup);

  // Folha seccional articulada fechada + trilhos laterais galvanizados + soleira de concreto/granito
  addBox(
    gateGroup,
    OG_GATE_WIDTH - 0.04,
    OG_GATE_HEIGHT - 0.02,
    0.055,
    0,
    (OG_GATE_HEIGHT - 0.02) * 0.5 + 0.01,
    0.032,
    sectionalGateMat,
    'og_rollup_gate_sectional_leaf'
  );
  addBox(
    gateGroup,
    0.065,
    OG_GATE_HEIGHT + 0.08,
    0.085,
    -OG_GATE_WIDTH * 0.5 + 0.02,
    (OG_GATE_HEIGHT + 0.08) * 0.5,
    -0.01,
    galvanizedSteelMat,
    'og_rollup_gate_track_west'
  );
  addBox(
    gateGroup,
    0.065,
    OG_GATE_HEIGHT + 0.08,
    0.085,
    OG_GATE_WIDTH * 0.5 - 0.02,
    (OG_GATE_HEIGHT + 0.08) * 0.5,
    -0.01,
    galvanizedSteelMat,
    'og_rollup_gate_track_east'
  );

  // Trilhos horizontais superiores do portao roll-up sob o teto
  for (const side of [-1, 1]) {
    addBox(
      gateGroup,
      0.055,
      0.055,
      1.85,
      side * (OG_GATE_WIDTH * 0.5 - 0.02),
      OG_GATE_HEIGHT + 0.05,
      -0.94,
      galvanizedSteelMat,
      `og_rollup_gate_overhead_rail_${side}`,
      false,
      false
    );
  }

  const gateThreshold = addBox(
    gateGroup,
    OG_GATE_WIDTH + 0.08,
    0.005,
    0.16,
    0,
    0.0025,
    0.02,
    thresholdStoneMat,
    'og_rollup_gate_stone_threshold',
    false,
    true
  );
  gateThreshold.raycast = () => {};

  const gateBackSeal = addBox(
    gateGroup,
    OG_GATE_WIDTH + 0.24,
    OG_GATE_HEIGHT + 0.20,
    0.05,
    0,
    (OG_GATE_HEIGHT + 0.20) * 0.5 - 0.04,
    OG_WALL_THICKNESS + 0.025,
    exteriorSealerMat,
    'og_rollup_gate_back_seal',
    false,
    false
  );
  gateBackSeal.raycast = () => {};

  // 8B. Porta Lateral de Servico na Parede Leste (+X)
  const serviceDoorGroup = new THREE.Group();
  serviceDoorGroup.name = 'og_east_service_door_group';
  serviceDoorGroup.position.set(OG_HALF_W, 0, OG_DOOR_CENTER_Z);
  group.add(serviceDoorGroup);

  const sdFrameT = 0.044;
  addBox(
    serviceDoorGroup,
    OG_WALL_THICKNESS + 0.012,
    OG_DOOR_HEIGHT,
    sdFrameT,
    OG_WALL_THICKNESS * 0.5,
    OG_DOOR_HEIGHT * 0.5,
    -OG_DOOR_WIDTH * 0.5 + sdFrameT * 0.5,
    darkSteelMat,
    'og_service_door_jamb_n'
  );
  addBox(
    serviceDoorGroup,
    OG_WALL_THICKNESS + 0.012,
    OG_DOOR_HEIGHT,
    sdFrameT,
    OG_WALL_THICKNESS * 0.5,
    OG_DOOR_HEIGHT * 0.5,
    OG_DOOR_WIDTH * 0.5 - sdFrameT * 0.5,
    darkSteelMat,
    'og_service_door_jamb_s'
  );
  addBox(
    serviceDoorGroup,
    OG_WALL_THICKNESS + 0.012,
    sdFrameT,
    OG_DOOR_WIDTH,
    OG_WALL_THICKNESS * 0.5,
    OG_DOOR_HEIGHT - sdFrameT * 0.5,
    0,
    darkSteelMat,
    'og_service_door_jamb_top'
  );

  // #region Oficina Garagem - Folha da Porta Metalica de Servico Texturizada
  const sdLeafW = OG_DOOR_WIDTH - sdFrameT * 2;
  const sdLeafH = OG_DOOR_HEIGHT - sdFrameT - 0.008;
  addBox(
    serviceDoorGroup,
    0.044,
    sdLeafH,
    sdLeafW,
    0.044,
    sdLeafH * 0.5 + 0.006,
    0,
    serviceDoorMat,
    'og_service_door_steel_leaf'
  );
  // #endregion
  addBox(
    serviceDoorGroup,
    0.022,
    0.024,
    0.13,
    -0.014,
    1.04,
    -sdLeafW * 0.34,
    chromeMetalMat,
    'og_service_door_handle'
  );

  const serviceDoorThreshold = addBox(
    serviceDoorGroup,
    0.16,
    0.005,
    OG_DOOR_WIDTH,
    0.02,
    0.0025,
    0,
    thresholdStoneMat,
    'og_service_door_threshold',
    false,
    true
  );
  serviceDoorThreshold.raycast = () => {};

  const serviceDoorBackSeal = addBox(
    serviceDoorGroup,
    0.04,
    OG_DOOR_HEIGHT + 0.18,
    OG_DOOR_WIDTH + 0.18,
    OG_WALL_THICKNESS + 0.02,
    (OG_DOOR_HEIGHT + 0.18) * 0.5 - 0.04,
    0,
    exteriorSealerMat,
    'og_service_door_back_seal',
    false,
    false
  );
  serviceDoorBackSeal.raycast = () => {};

  // =========================================================================
  // 9. JANELA INDUSTRIAL DE CORRER + CAIXA EXTERNA SELADA (PAREDE OESTE -X)
  // =========================================================================
  const windowGroup = new THREE.Group();
  windowGroup.name = 'og_industrial_sliding_window_group';
  windowGroup.position.set(-OG_HALF_W, OG_WIN_SILL_Y, OG_WIN_CENTER_Z);
  group.add(windowGroup);

  addBox(
    windowGroup,
    OG_WALL_THICKNESS + 0.08,
    0.036,
    OG_WIN_WIDTH + 0.10,
    -OG_WALL_THICKNESS * 0.5,
    -0.016,
    0,
    thresholdStoneMat,
    'og_win_stone_sill'
  );

  const winFrameD = 0.082;
  const winBarT = 0.038;
  const frameCenterX = -OG_WALL_THICKNESS * 0.5;
  addBox(windowGroup, winFrameD, winBarT, OG_WIN_WIDTH, frameCenterX, winBarT * 0.5, 0, darkSteelMat, 'og_win_frame_bottom');
  addBox(windowGroup, winFrameD, winBarT, OG_WIN_WIDTH, frameCenterX, OG_WIN_HEIGHT - winBarT * 0.5, 0, darkSteelMat, 'og_win_frame_top');
  addBox(windowGroup, winFrameD, OG_WIN_HEIGHT, winBarT, frameCenterX, OG_WIN_HEIGHT * 0.5, -OG_WIN_WIDTH * 0.5 + winBarT * 0.5, darkSteelMat, 'og_win_frame_north');
  addBox(windowGroup, winFrameD, OG_WIN_HEIGHT, winBarT, frameCenterX, OG_WIN_HEIGHT * 0.5, OG_WIN_WIDTH * 0.5 - winBarT * 0.5, darkSteelMat, 'og_win_frame_south');

  const innerWinSpanW = OG_WIN_WIDTH - winBarT * 2;
  const sashW = innerWinSpanW * 0.5 + 0.034;
  const sashH = OG_WIN_HEIGHT - winBarT * 2 - 0.008;
  const sashBar = 0.030;

  const buildWorkshopSash = (name: string): THREE.Group => {
    const sash = new THREE.Group();
    sash.name = name;
    addBox(sash, 0.024, sashBar, sashW, 0, -sashH * 0.5 + sashBar * 0.5, 0, darkSteelMat, `${name}_bot`);
    addBox(sash, 0.024, sashBar, sashW, 0, sashH * 0.5 - sashBar * 0.5, 0, darkSteelMat, `${name}_top`);
    addBox(sash, 0.024, sashH, sashBar, 0, 0, -sashW * 0.5 + sashBar * 0.5, darkSteelMat, `${name}_n`);
    addBox(sash, 0.024, sashH, sashBar, 0, 0, sashW * 0.5 - sashBar * 0.5, darkSteelMat, `${name}_s`);
    addBox(sash, 0.018, sashH - sashBar * 2, 0.018, 0, 0, 0, darkSteelMat, `${name}_mullion`);

    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(sashW - sashBar * 2, sashH - sashBar * 2)),
      windowGlassMat
    );
    glassMesh.name = `${name}_glass`;
    glassMesh.rotation.y = Math.PI * 0.5;
    glassMesh.renderOrder = 3;
    sash.add(glassMesh);
    return sash;
  };

  const fixedSashZ = -innerWinSpanW * 0.25 + 0.008;
  const fixedSash = buildWorkshopSash('og_win_sash_fixed_north');
  fixedSash.position.set(frameCenterX - 0.016, OG_WIN_HEIGHT * 0.5, fixedSashZ);
  windowGroup.add(fixedSash);

  const closedSlidingSashZ = innerWinSpanW * 0.25 - 0.008;
  const openSlidingSashZ = fixedSashZ + 0.10;
  const slidingSashGroup = buildWorkshopSash('og_win_sash_sliding_south');
  slidingSashGroup.position.set(frameCenterX + 0.016, OG_WIN_HEIGHT * 0.5, openSlidingSashZ);
  windowGroup.add(slidingSashGroup);

  // Caixa externa selada atras da janela (5 faces opacas => ZERO vazamento de fundo)
  const lightBoxW = OG_WIN_WIDTH + 0.48;
  const lightBoxH = OG_WIN_HEIGHT + 0.44;
  const lightBoxD = 0.36;
  const lightBoxBackX = -OG_WALL_THICKNESS - lightBoxD;

  // #region Oficina Garagem - Paisagem Externa na Janela
  // Painel de paisagem externa diurna posicionado ~0.06m atras do vidro (lado externo)
  const windowLandscapePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(OG_WIN_WIDTH, OG_WIN_HEIGHT)),
    windowLandscapeMat
  );
  windowLandscapePlane.name = 'og_window_exterior_landscape';
  windowLandscapePlane.rotation.y = Math.PI * 0.5;
  windowLandscapePlane.position.set(frameCenterX - 0.06, OG_WIN_HEIGHT * 0.5, 0);
  windowLandscapePlane.raycast = () => {};
  windowGroup.add(windowLandscapePlane);

  const skyPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(lightBoxW, lightBoxH)),
    windowBackdropMat
  );
  skyPlane.name = 'og_win_exterior_backdrop';
  skyPlane.rotation.y = Math.PI * 0.5;
  skyPlane.position.set(lightBoxBackX + 0.01, OG_WIN_HEIGHT * 0.5, 0);
  skyPlane.visible = false;
  skyPlane.raycast = () => {};
  windowGroup.add(skyPlane);
  // #endregion

  const lbBackSeal = addBox(windowGroup, 0.04, lightBoxH + 0.08, lightBoxW + 0.08, lightBoxBackX - 0.02, OG_WIN_HEIGHT * 0.5, 0, exteriorSealerMat, 'og_win_lightbox_back_seal', false, false);
  const lbTopSeal = addBox(windowGroup, lightBoxD + 0.06, 0.04, lightBoxW + 0.08, -OG_WALL_THICKNESS - lightBoxD * 0.5, OG_WIN_HEIGHT * 0.5 + lightBoxH * 0.5, 0, exteriorSealerMat, 'og_win_lightbox_top_seal', false, false);
  const lbBotSeal = addBox(windowGroup, lightBoxD + 0.06, 0.04, lightBoxW + 0.08, -OG_WALL_THICKNESS - lightBoxD * 0.5, OG_WIN_HEIGHT * 0.5 - lightBoxH * 0.5, 0, exteriorSealerMat, 'og_win_lightbox_bot_seal', false, false);
  const lbNorthSeal = addBox(windowGroup, lightBoxD + 0.06, lightBoxH + 0.08, 0.04, -OG_WALL_THICKNESS - lightBoxD * 0.5, OG_WIN_HEIGHT * 0.5, -lightBoxW * 0.5, exteriorSealerMat, 'og_win_lightbox_north_seal', false, false);
  const lbSouthSeal = addBox(windowGroup, lightBoxD + 0.06, lightBoxH + 0.08, 0.04, -OG_WALL_THICKNESS - lightBoxD * 0.5, OG_WIN_HEIGHT * 0.5, lightBoxW * 0.5, exteriorSealerMat, 'og_win_lightbox_south_seal', false, false);
  lbBackSeal.raycast = () => {};
  lbTopSeal.raycast = () => {};
  lbBotSeal.raycast = () => {};
  lbNorthSeal.raycast = () => {};
  lbSouthSeal.raycast = () => {};

  // =========================================================================
  // 10. PARTICULAS PRE-ALOCADAS DE POEIRA SOLAR NA JANELA (ZERO-GC NO UPDATE)
  // =========================================================================
  const DUST_COUNT = 38;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustBaseY = new Float32Array(DUST_COUNT);
  const dustBaseZ = new Float32Array(DUST_COUNT);
  const dustProgress = new Float32Array(DUST_COUNT);
  const dustSpeed = new Float32Array(DUST_COUNT);
  const dustPhase = new Float32Array(DUST_COUNT);
  const dustRng = createSeededRng(119407);

  for (let i = 0; i < DUST_COUNT; i++) {
    const prog = dustRng();
    const by = OG_WIN_SILL_Y + 0.12 + dustRng() * (OG_WIN_HEIGHT - 0.22);
    const bz = OG_WIN_CENTER_Z - OG_WIN_WIDTH * 0.22 + dustRng() * (OG_WIN_WIDTH * 0.64);
    dustProgress[i] = prog;
    dustBaseY[i] = by;
    dustBaseZ[i] = bz;
    dustSpeed[i] = 0.034 + dustRng() * 0.050;
    dustPhase[i] = dustRng() * Math.PI * 2;

    const i3 = i * 3;
    dustPositions[i3] = -OG_HALF_W + 0.06 + prog * 1.35;
    dustPositions[i3 + 1] = by - prog * 0.16;
    dustPositions[i3 + 2] = bz;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'og_window_sunbeam_dust_particles';
  dustPoints.frustumCulled = false;
  dustPoints.raycast = () => {};
  group.add(dustPoints);

  // =========================================================================
  // 11. ILUMINACAO INDUSTRIAL DE OFICINA / GARAGEM ALTO PADRAO
  // =========================================================================
  const mainBayLightWest = new THREE.PointLight(0xf1f5f9, 1.55, 11.0, 1.45);
  mainBayLightWest.name = 'og_ceiling_bay_light_west';
  mainBayLightWest.position.set(-1.65, OG_ROOM_HEIGHT - 0.28, 0.15);
  group.add(mainBayLightWest);

  const mainBayLightEast = new THREE.PointLight(0xf1f5f9, 1.55, 11.0, 1.45);
  mainBayLightEast.name = 'og_ceiling_bay_light_east';
  mainBayLightEast.position.set(1.65, OG_ROOM_HEIGHT - 0.28, 0.15);
  group.add(mainBayLightEast);

  const benchTaskLight = new THREE.PointLight(0xfff1d6, 1.12, 6.2, 1.6);
  benchTaskLight.name = 'og_workshop_bench_task_light';
  benchTaskLight.position.set(benchCenterX, 1.96, OG_BENCH_MAX_Z + 0.18);
  group.add(benchTaskLight);

  const windowDaylight = new THREE.PointLight(0xe0f2fe, 1.15, 8.2, 1.5);
  windowDaylight.name = 'og_window_daylight_bounce';
  windowDaylight.position.set(-OG_HALF_W + 0.65, 1.72, OG_WIN_CENTER_Z);
  group.add(windowDaylight);

  // =========================================================================
  // 12. CONTROLE DE MANCHAS DE OLEO / DESENGRAXANTE + UPDATE ZERO-GC + DISPOSE
  // =========================================================================
  let windowOpenTarget = modeProfile.initialWindowOpen ? 1 : 0;
  let windowOpenProgress = windowOpenTarget;
  let animElapsed = 0;
  let dustVisibility = windowOpenProgress;
  let preSandingCompleted = false;
  let disposed = false;

  slidingSashGroup.position.z =
    closedSlidingSashZ + (openSlidingSashZ - closedSlidingSashZ) * windowOpenProgress;

  const syncOilStainZoneVisuals = (index: number) => {
    const prog = THREE.MathUtils.clamp(oilZoneDegreasedProgress[index] ?? 0, 0, 1);
    const baseOp = oilZoneBaseOpacities[index] ?? 0.85;
    const sandingFactor = preSandingCompleted ? 0.08 : 1.0;
    const isCleaned = prog >= 0.99;
    const stainMat = oilStainMaterials[index];
    const foamMat = oilFoamMaterials[index];
    const stainMesh = oilStainsGroup.children[index * 2];
    const foamMesh = oilStainsGroup.children[index * 2 + 1];
    if (stainMat) {
      // Mancha de oleo reduz gradualmente conforme o desengraxante age e zera completamente ao enxaguar/concluir
      stainMat.opacity = isCleaned ? 0 : baseOp * (1 - prog * 0.84) * sandingFactor;
      stainMat.roughness = 0.24 + prog * 0.58;
    }
    if (stainMesh) {
      stainMesh.visible = !isCleaned && (stainMat ? stainMat.opacity > 0.005 : true);
    }
    if (foamMat) {
      // Espuma emulsificante aparece no meio da aplicacao do desengraxante (pico em prog ~ 0.45) e some ao enxaguar/concluir
      const foamArc =
        !isCleaned && prog > 0.02 && prog < 0.96 && !preSandingCompleted
          ? Math.sin(prog * Math.PI)
          : 0;
      foamMat.opacity = isCleaned ? 0 : 0.62 * foamArc;
    }
    if (foamMesh) {
      foamMesh.visible = !isCleaned && (foamMat ? foamMat.opacity > 0.015 : false);
    }
  };

  const setOilStainDegreasedProgress = (progress01: number, zoneId?: string) => {
    const clamped = THREE.MathUtils.clamp(Number.isFinite(progress01) ? progress01 : 0, 0, 1);
    if (!zoneId) {
      for (let i = 0; i < OFICINA_GARAGEM_OIL_STAIN_ZONES.length; i++) {
        oilZoneDegreasedProgress[i] = clamped;
        syncOilStainZoneVisuals(i);
      }
      return;
    }
    let matched = false;
    for (let i = 0; i < OFICINA_GARAGEM_OIL_STAIN_ZONES.length; i++) {
      if (OFICINA_GARAGEM_OIL_STAIN_ZONES[i].id === zoneId) {
        oilZoneDegreasedProgress[i] = clamped;
        syncOilStainZoneVisuals(i);
        matched = true;
      }
    }
    if (!matched) {
      const numericIdx = Number(zoneId);
      if (
        Number.isInteger(numericIdx) &&
        numericIdx >= 0 &&
        numericIdx < OFICINA_GARAGEM_OIL_STAIN_ZONES.length
      ) {
        oilZoneDegreasedProgress[numericIdx] = clamped;
        syncOilStainZoneVisuals(numericIdx);
        matched = true;
      }
    }
    if (!matched) {
      for (let i = 0; i < OFICINA_GARAGEM_OIL_STAIN_ZONES.length; i++) {
        oilZoneDegreasedProgress[i] = clamped;
        syncOilStainZoneVisuals(i);
      }
    }
  };
  group.userData.setOilStainDegreasedProgress = setOilStainDegreasedProgress;

  const setPreSandingCompleted = (completed: boolean) => {
    preSandingCompleted = Boolean(completed);
    for (let i = 0; i < OFICINA_GARAGEM_OIL_STAIN_ZONES.length; i++) {
      syncOilStainZoneVisuals(i);
    }
  };

  const setWindowOpen = (open: boolean) => {
    windowOpenTarget = open ? 1 : 0;
  };

  const setContainmentTapeVisible = (visible: boolean) => {
    containmentTapeGroup.visible = Boolean(visible);
  };

  const updateWindowAnimation = (dt: number, elapsed?: number, isWindowOpen?: boolean) => {
    if (disposed) return;
    if (typeof isWindowOpen === 'boolean') {
      windowOpenTarget = isWindowOpen ? 1 : 0;
    }

    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    animElapsed += safeDt;
    const waveTime = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : animElapsed;

    if (Math.abs(windowOpenProgress - windowOpenTarget) > 0.0005) {
      if (safeDt > 0) {
        windowOpenProgress = THREE.MathUtils.damp(
          windowOpenProgress,
          windowOpenTarget,
          7.2,
          safeDt
        );
      }
      if (Math.abs(windowOpenProgress - windowOpenTarget) <= 0.0005) {
        windowOpenProgress = windowOpenTarget;
      }
    } else {
      windowOpenProgress = windowOpenTarget;
    }

    slidingSashGroup.position.z =
      closedSlidingSashZ + (openSlidingSashZ - closedSlidingSashZ) * windowOpenProgress;
    windowDaylight.intensity = 0.85 + 0.35 * windowOpenProgress;

    // Poeira externa na oficina quando a janela lateral esta aberta (Zero-GC)
    const targetDust = windowOpenProgress > 0.03 ? windowOpenProgress : 0;
    dustVisibility =
      safeDt > 0
        ? THREE.MathUtils.damp(dustVisibility, targetDust, 3.6, safeDt)
        : targetDust;

    dustPoints.visible = dustVisibility > 0.015;
    if (dustPoints.visible) {
      dustMat.opacity = 0.22 * dustVisibility;
      if (safeDt > 0) {
        for (let i = 0; i < DUST_COUNT; i++) {
          let prog = dustProgress[i] + dustSpeed[i] * safeDt * (0.45 + 0.55 * dustVisibility);
          if (prog >= 1) prog -= 1;
          dustProgress[i] = prog;

          const ph = dustPhase[i];
          const i3 = i * 3;
          dustPositions[i3] = -OG_HALF_W + 0.06 + prog * 1.35;
          dustPositions[i3 + 1] =
            dustBaseY[i] - prog * 0.16 + Math.sin(waveTime * 0.90 + ph) * 0.022;
          dustPositions[i3 + 2] =
            dustBaseZ[i] + Math.cos(waveTime * 0.78 + ph * 1.25) * 0.026;
        }
        dustPosAttr.needsUpdate = true;
      }
    }
  };

  const getModeProfile = (mode: CustomRoomMode): OficinaGaragemModeProfile =>
    OFICINA_GARAGEM_ROOM_CONFIG.modes[mode];

  const getObstacleBoxes = (): readonly THREE.Box3[] => obstacleBoxes;

  const getOilStainZones = (): readonly OficinaGaragemOilStainZone[] =>
    OFICINA_GARAGEM_OIL_STAIN_ZONES;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    group.removeFromParent();
    group.clear();

    for (let i = 0; i < geometries.length; i++) {
      geometries[i].dispose();
    }
    geometries.length = 0;

    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    materials.length = 0;

    // #region Oficina Garagem Dispose - Zeramento de CanvasTexture Procedural
    for (let i = 0; i < textures.length; i++) {
      disposeProceduralCanvasTexture(textures[i]);
    }
    textures.length = 0;
    // #endregion
  };

  return {
    group,
    layout: OFICINA_GARAGEM_ROOM_LAYOUT,
    config: OFICINA_GARAGEM_ROOM_CONFIG,
    authoritativeBounds: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
    solidObstacles: OFICINA_GARAGEM_SOLID_OBSTACLES,
    floorAreaMetrics: OFICINA_GARAGEM_FLOOR_AREA_METRICS,
    oilStainZones: OFICINA_GARAGEM_OIL_STAIN_ZONES,
    containmentTapeSegments: OFICINA_GARAGEM_CONTAINMENT_TAPE_SEGMENTS,
    getModeProfile,
    getObstacleBoxes,
    getOilStainZones,
    setOilStainDegreasedProgress,
    setPreSandingCompleted,
    setContainmentTapeVisible,
    setWindowOpen,
    updateWindowAnimation,
    update: updateWindowAnimation,
    dispose,
  };
}

// #endregion

// #region Cobertura Duplex 45m2 (Piso 3D) - Configuracao e Limites Compartilhados

export type CoberturaDuplexVinyl3DPresetId =
  | 'ocean_reef_3d'
  | 'abyssal_dolphin_lagoon_3d'
  | 'architectural_geode_3d';

export interface CoberturaDuplexCrystalEncapsulationSpec {
  readonly resinType: 'pure_crystal_epoxy_2_1';
  readonly pigmentPercentage: 0;
  readonly allowsPigment: false;
  readonly transparent: false;
  readonly opacity: 1.0;
  readonly transmission: number; // 0.94..0.96
  readonly transmissionRange: readonly [0.94, 0.96];
  readonly ior: number;
  readonly thickness: number;
  readonly roughness: number;
  readonly metalness: 0.0;
  readonly clearcoat: 1.0;
  readonly clearcoatRoughness: number;
  readonly envMapIntensity: number;
  readonly attenuationDistance: number;
  readonly attenuationColorHex: string;
}

export interface CoberturaDuplexFloor3DSubStepSpec {
  readonly subStepId: 'vinyl_3d_decal_and_pure_crystal_resin';
  readonly title: string;
  readonly description: string;
  readonly vinylDecalRequiredBeforeCrystalResin: true;
  readonly requiresBubbleFreeAlignment: true;
  readonly defaultVinylPresetId: CoberturaDuplexVinyl3DPresetId;
  readonly availableVinylPresets: readonly {
    readonly id: CoberturaDuplexVinyl3DPresetId;
    readonly label: string;
    readonly depthIllusionRating: string;
  }[];
  readonly vinylSheetBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly y: number;
    readonly areaM2: number;
  };
  readonly crystalEncapsulation: CoberturaDuplexCrystalEncapsulationSpec;
}

export interface CoberturaDuplexContainmentTapeSegment {
  id: string;
  label: string;
  zone:
    | 'duplex_staircase_spine'
    | 'penthouse_gourmet_bar'
    | 'architectural_hearth_totem'
    | 'panoramic_terrace_threshold'
    | 'social_entry_door_threshold';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  widthM: number;
  depthM: number;
  y: number;
}

export interface CoberturaDuplexFloorAreaMetrics {
  grossAreaM2: number;
  staircaseSpineDeductionAreaM2: number;
  gourmetWineBarDeductionAreaM2: number;
  hearthMediaTotemDeductionAreaM2: number;
  totalBlockedAreaM2: number;
  netApplicableAreaM2: number;
  vinyl3DShowcaseCoreAreaM2: number;
}

export interface CoberturaDuplexModeProfile {
  mode: CustomRoomMode;
  environmentId: 'living_room';
  campaignContractId?: 'c5_showcase_3d';
  substrateId: 'burnt_cement';
  finishId: 'ocean';
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  workstationAnchorXZ: { x: number; z: number };
  workstationRotationY: number;
  playerSpawnXZ: { x: number; z: number };
  playerSpawnYaw: number;
  initialWindowOpen: boolean;
  initialContainmentTapeVisible: boolean;
  requiresVinyl3DSubStep: true;
  requiresPureCrystalZeroPigmentResin: true;
}

export interface CoberturaDuplexRoomConfig {
  layout: ActiveRoomLayout;
  authoritativeBounds: AuthoritativeRoomBounds;
  dryRecessBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorApplicationBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  floorAreaMetrics: CoberturaDuplexFloorAreaMetrics;
  floor3DSubStepSpec: CoberturaDuplexFloor3DSubStepSpec;
  staircaseSpineBounds: RoomSolidObstacleBounds;
  gourmetWineBarBounds: RoomSolidObstacleBounds;
  hearthMediaTotemBounds: RoomSolidObstacleBounds;
  floorExclusionZones: readonly RoomSolidObstacleBounds[];
  solidObstacles: readonly RoomSolidObstacleBounds[];
  containmentTapeSegments: readonly CoberturaDuplexContainmentTapeSegment[];
  panoramicGlazingCenterPos: { x: number; y: number; z: number };
  socialDoorCenterPos: { x: number; y: number; z: number };
  windowTriggerPos: { x: number; y: number; z: number };
  modes: Record<CustomRoomMode, CoberturaDuplexModeProfile>;
}

export interface CoberturaDuplexRoomShellResult {
  group: THREE.Group;
  layout: ActiveRoomLayout;
  config: CoberturaDuplexRoomConfig;
  authoritativeBounds: AuthoritativeRoomBounds;
  solidObstacles: readonly RoomSolidObstacleBounds[];
  floorAreaMetrics: CoberturaDuplexFloorAreaMetrics;
  floor3DSubStepSpec: CoberturaDuplexFloor3DSubStepSpec;
  containmentTapeSegments: readonly CoberturaDuplexContainmentTapeSegment[];
  getModeProfile: (mode: CustomRoomMode) => CoberturaDuplexModeProfile;
  getObstacleBoxes: () => readonly THREE.Box3[];
  getFloor3DSubStepSpec: () => CoberturaDuplexFloor3DSubStepSpec;
  getCrystalEncapsulationMaterial: () => THREE.MeshPhysicalMaterial;
  setVinyl3DStickerAppliedProgress: (
    progress01: number,
    presetId?: CoberturaDuplexVinyl3DPresetId
  ) => void;
  setPureCrystalEncapsulationProgress: (progress01: number) => void;
  setContainmentTapeVisible: (visible: boolean) => void;
  setWindowOpen: (open: boolean) => void;
  updateWindowAnimation: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  update: (dt: number, elapsed?: number, isWindowOpen?: boolean) => void;
  dispose: () => void;
}

// Dimensoes exatas da Cobertura Duplex (Piso 3D): 7.50m x 6.00m = 45.0 m² (pe-direito duplex 3.40m)
const CD_ROOM_WIDTH = 7.5;
const CD_ROOM_DEPTH = 6.0;
const CD_ROOM_HEIGHT = 3.40;
const CD_GROSS_AREA_M2 = Number((CD_ROOM_WIDTH * CD_ROOM_DEPTH).toFixed(1)); // 45.0 m²
const CD_WALL_THICKNESS = 0.16;
const CD_CORNER_OVERLAP = 0.12;

const CD_HALF_W = CD_ROOM_WIDTH * 0.5; // 3.75
const CD_HALF_D = CD_ROOM_DEPTH * 0.5; // 3.00

// 1. Escada Escultural do Duplex com Espinha Metalica e Guarda-Corpo em Vidro na parede Norte (-Z, lado Noroeste) (2.40m x 0.90m = 2.16 m²)
const CD_STAIR_MIN_X = -CD_HALF_W; // -3.75
const CD_STAIR_MAX_X = -1.35;
const CD_STAIR_MIN_Z = -CD_HALF_D; // -3.00
const CD_STAIR_MAX_Z = -2.10;
const CD_MEZZANINE_FLOOR_Y = 2.18;

// 2. Bar Gourmet & Adega Climatizada da Cobertura na parede Norte (-Z, lado Nordeste) (2.40m x 0.70m = 1.68 m²)
const CD_BAR_MIN_X = 1.35;
const CD_BAR_MAX_X = CD_HALF_W; // 3.75
const CD_BAR_MIN_Z = -CD_HALF_D; // -3.00
const CD_BAR_MAX_Z = -2.30;
const CD_BAR_COUNTER_TOP_Y = 0.94;
const CD_BAR_TALL_WINE_H = 2.38;

// 3. Lareira Ecologica Linear & Totem Arquitetonico em Travertino na parede Leste (+X) (0.55m x 1.80m = 0.99 m²)
const CD_HEARTH_MIN_X = 3.20;
const CD_HEARTH_MAX_X = CD_HALF_W; // 3.75
const CD_HEARTH_MIN_Z = -1.10;
const CD_HEARTH_MAX_Z = 0.70;
const CD_HEARTH_HEIGHT = 2.45;

// Esquadria Panoramica Floor-to-Ceiling da Cobertura (Mirante Skyline) na parede Oeste (-X)
const CD_WIN_CENTER_Z = -0.05;
const CD_WIN_WIDTH = 3.80;
const CD_WIN_SILL_Y = 0.36;
const CD_WIN_HEAD_Y = 2.86;
const CD_WIN_HEIGHT = CD_WIN_HEAD_Y - CD_WIN_SILL_Y; // 2.50

// Porta Pivotante Social Alto Padrao em Nogueira & Latão Escovado na parede Leste (+X, quadrante sudeste)
const CD_DOOR_CENTER_Z = 1.92;
const CD_DOOR_WIDTH = 1.12;
const CD_DOOR_HEIGHT = 2.36;

// Faixa de Contencao com Fita Crepe Premium rente ao piso (y = 0.0056m, largura 3.8cm)
const CD_TAPE_WIDTH = 0.038;
const CD_TAPE_Y = 0.0056;

// Zona de Aplicacao do Adesivo Vinilico 3D + Resina Cristal Pura 0% Pigmento
const CD_VINYL_MIN_X = -3.45;
const CD_VINYL_MAX_X = 3.05;
const CD_VINYL_MIN_Z = -1.95;
const CD_VINYL_MAX_Z = 2.75;
const CD_VINYL_Y = 0.0034;
const CD_CRYSTAL_RESIN_Y = 0.0044;

const CD_STAIR_AREA_M2 = Number(
  ((CD_STAIR_MAX_X - CD_STAIR_MIN_X) * (CD_STAIR_MAX_Z - CD_STAIR_MIN_Z)).toFixed(2)
); // 2.16 m²
const CD_BAR_AREA_M2 = Number(
  ((CD_BAR_MAX_X - CD_BAR_MIN_X) * (CD_BAR_MAX_Z - CD_BAR_MIN_Z)).toFixed(2)
); // 1.68 m²
const CD_HEARTH_AREA_M2 = Number(
  ((CD_HEARTH_MAX_X - CD_HEARTH_MIN_X) * (CD_HEARTH_MAX_Z - CD_HEARTH_MIN_Z)).toFixed(2)
); // 0.99 m²
const CD_TOTAL_BLOCKED_AREA_M2 = Number(
  (CD_STAIR_AREA_M2 + CD_BAR_AREA_M2 + CD_HEARTH_AREA_M2).toFixed(2)
); // 4.83 m²
const CD_NET_APPLICABLE_AREA_M2 = Number(
  (CD_GROSS_AREA_M2 - CD_TOTAL_BLOCKED_AREA_M2).toFixed(2)
); // 40.17 m²
const CD_VINYL_SHOWCASE_CORE_AREA_M2 = Number(
  ((CD_VINYL_MAX_X - CD_VINYL_MIN_X) * (CD_VINYL_MAX_Z - CD_VINYL_MIN_Z)).toFixed(2)
); // 30.55 m²

// Hall Social Seco de Acesso da Cobertura Duplex (+Z fora dos 45.0 m² do Adesivo Vinilico 3D e camada cristal)
const CD_RECESS_DEPTH = 3.40;
const CD_RECESS_MIN_Z = CD_HALF_D; // +3.00
const CD_RECESS_MAX_Z = CD_HALF_D + CD_RECESS_DEPTH; // +6.40
const CD_PORTAL_PIER_W = 0.80;
const CD_PORTAL_OPEN_W = CD_ROOM_WIDTH - CD_PORTAL_PIER_W * 2; // 5.90m livre sem colisor fantasma
const CD_PORTAL_HEAD_Y = 2.68;
const CD_WORKSTATION_ANCHOR_XZ = { x: 1.10, z: 5.65 } as const;
const CD_WORKSTATION_ROT_Y = Math.PI;

export const COBERTURA_DUPLEX_DRY_RECESS_BOUNDS = {
  minX: -CD_HALF_W,
  maxX: CD_HALF_W,
  minZ: CD_RECESS_MIN_Z,
  maxZ: CD_RECESS_MAX_Z,
} as const;

export const COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS: AuthoritativeRoomBounds = {
  minX: -CD_HALF_W,
  maxX: CD_HALF_W,
  minZ: -CD_HALF_D,
  maxZ: CD_RECESS_MAX_Z,
  bodyRadius: 0.34,
};

export const COBERTURA_DUPLEX_SOLID_OBSTACLES: readonly RoomSolidObstacleBounds[] = [
  {
    id: 'cd_duplex_floating_staircase_spine',
    label: 'Escada Escultural do Duplex e Guarda-Corpo em Vidro',
    minX: CD_STAIR_MIN_X,
    maxX: CD_STAIR_MAX_X,
    minY: 0,
    maxY: CD_ROOM_HEIGHT,
    minZ: CD_STAIR_MIN_Z,
    maxZ: CD_STAIR_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'cd_penthouse_gourmet_wine_bar',
    label: 'Bar Gourmet e Adega Climatizada da Cobertura',
    minX: CD_BAR_MIN_X,
    maxX: CD_BAR_MAX_X,
    minY: 0,
    maxY: CD_BAR_TALL_WINE_H,
    minZ: CD_BAR_MIN_Z,
    maxZ: CD_BAR_MAX_Z,
    blocksFloorApplication: true,
  },
  {
    id: 'cd_architectural_hearth_media_totem',
    label: 'Lareira Ecologica Linear e Totem em Travertino',
    minX: CD_HEARTH_MIN_X,
    maxX: CD_HEARTH_MAX_X,
    minY: 0,
    maxY: CD_HEARTH_HEIGHT,
    minZ: CD_HEARTH_MIN_Z,
    maxZ: CD_HEARTH_MAX_Z,
    blocksFloorApplication: true,
  },
];

export const COBERTURA_DUPLEX_FLOOR_AREA_METRICS: CoberturaDuplexFloorAreaMetrics = {
  grossAreaM2: CD_GROSS_AREA_M2,
  staircaseSpineDeductionAreaM2: CD_STAIR_AREA_M2,
  gourmetWineBarDeductionAreaM2: CD_BAR_AREA_M2,
  hearthMediaTotemDeductionAreaM2: CD_HEARTH_AREA_M2,
  totalBlockedAreaM2: CD_TOTAL_BLOCKED_AREA_M2,
  netApplicableAreaM2: CD_NET_APPLICABLE_AREA_M2,
  vinyl3DShowcaseCoreAreaM2: CD_VINYL_SHOWCASE_CORE_AREA_M2,
};

export const COBERTURA_DUPLEX_CRYSTAL_ENCAPSULATION_SPEC: CoberturaDuplexCrystalEncapsulationSpec =
  {
    resinType: 'pure_crystal_epoxy_2_1',
    pigmentPercentage: 0,
    allowsPigment: false,
    transparent: false,
    opacity: 1.0,
    transmission: 0.95,
    transmissionRange: [0.94, 0.96],
    ior: 1.54,
    thickness: 1.45,
    roughness: 0.015,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.012,
    envMapIntensity: 2.35,
    attenuationDistance: 1.8,
    attenuationColorHex: '#f0f9ff',
  };

export const COBERTURA_DUPLEX_FLOOR_3D_SUBSTEP_SPEC: CoberturaDuplexFloor3DSubStepSpec = {
  subStepId: 'vinyl_3d_decal_and_pure_crystal_resin',
  title: 'Adesivo Vinílico 3D + Resina Cristal Pura (0% Pigmento)',
  description:
    'Aplicação alinhada do Adesivo Vinílico 3D sobre a base nivelada, seguida pelo encapsulamento vitrificado com Resina Epóxi Cristal Pura 2:1 (0% pigmento, transmission 0.94–0.96, opacity 1.0, transparent: false).',
  vinylDecalRequiredBeforeCrystalResin: true,
  requiresBubbleFreeAlignment: true,
  defaultVinylPresetId: 'ocean_reef_3d',
  availableVinylPresets: [
    {
      id: 'ocean_reef_3d',
      label: 'Oceano Abissal & Recife de Corais 3D',
      depthIllusionRating: 'Profundidade Óptica Alta (2.4m)',
    },
    {
      id: 'abyssal_dolphin_lagoon_3d',
      label: 'Lagoa Cristalina & Golfinhos 3D',
      depthIllusionRating: 'Profundidade Óptica Máxima (2.8m)',
    },
    {
      id: 'architectural_geode_3d',
      label: 'Geodo de Quartzo & Ouro Líquido 3D',
      depthIllusionRating: 'Profundidade Mineral (2.1m)',
    },
  ],
  vinylSheetBounds: {
    minX: CD_VINYL_MIN_X,
    maxX: CD_VINYL_MAX_X,
    minZ: CD_VINYL_MIN_Z,
    maxZ: CD_VINYL_MAX_Z,
    y: CD_VINYL_Y,
    areaM2: CD_VINYL_SHOWCASE_CORE_AREA_M2,
  },
  crystalEncapsulation: COBERTURA_DUPLEX_CRYSTAL_ENCAPSULATION_SPEC,
};

const cdWinMinZ = CD_WIN_CENTER_Z - CD_WIN_WIDTH * 0.5;
const cdWinMaxZ = CD_WIN_CENTER_Z + CD_WIN_WIDTH * 0.5;
const cdDoorMinZ = CD_DOOR_CENTER_Z - CD_DOOR_WIDTH * 0.5;
const cdDoorMaxZ = CD_DOOR_CENTER_Z + CD_DOOR_WIDTH * 0.5;

export const COBERTURA_DUPLEX_CONTAINMENT_TAPE_SEGMENTS: readonly CoberturaDuplexContainmentTapeSegment[] =
  [
    {
      id: 'cd_tape_staircase_front',
      label: 'Fita Crepe Escada Escultural do Duplex (Frente Sul)',
      zone: 'duplex_staircase_spine',
      minX: CD_STAIR_MIN_X,
      maxX: CD_STAIR_MAX_X + CD_TAPE_WIDTH,
      minZ: CD_STAIR_MAX_Z,
      maxZ: CD_STAIR_MAX_Z + CD_TAPE_WIDTH,
      widthM: CD_STAIR_MAX_X - CD_STAIR_MIN_X + CD_TAPE_WIDTH,
      depthM: CD_TAPE_WIDTH,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_staircase_east',
      label: 'Fita Crepe Escada Escultural do Duplex (Lateral Leste)',
      zone: 'duplex_staircase_spine',
      minX: CD_STAIR_MAX_X,
      maxX: CD_STAIR_MAX_X + CD_TAPE_WIDTH,
      minZ: CD_STAIR_MIN_Z,
      maxZ: CD_STAIR_MAX_Z,
      widthM: CD_TAPE_WIDTH,
      depthM: CD_STAIR_MAX_Z - CD_STAIR_MIN_Z,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_gourmet_bar_front',
      label: 'Fita Crepe Bar Gourmet & Adega (Frente Sul)',
      zone: 'penthouse_gourmet_bar',
      minX: CD_BAR_MIN_X - CD_TAPE_WIDTH,
      maxX: CD_BAR_MAX_X,
      minZ: CD_BAR_MAX_Z,
      maxZ: CD_BAR_MAX_Z + CD_TAPE_WIDTH,
      widthM: CD_BAR_MAX_X - CD_BAR_MIN_X + CD_TAPE_WIDTH,
      depthM: CD_TAPE_WIDTH,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_gourmet_bar_west',
      label: 'Fita Crepe Bar Gourmet & Adega (Lateral Oeste)',
      zone: 'penthouse_gourmet_bar',
      minX: CD_BAR_MIN_X - CD_TAPE_WIDTH,
      maxX: CD_BAR_MIN_X,
      minZ: CD_BAR_MIN_Z,
      maxZ: CD_BAR_MAX_Z,
      widthM: CD_TAPE_WIDTH,
      depthM: CD_BAR_MAX_Z - CD_BAR_MIN_Z,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_hearth_totem_west',
      label: 'Fita Crepe Lareira Ecologica Linear (Frente Oeste)',
      zone: 'architectural_hearth_totem',
      minX: CD_HEARTH_MIN_X - CD_TAPE_WIDTH,
      maxX: CD_HEARTH_MIN_X,
      minZ: CD_HEARTH_MIN_Z - CD_TAPE_WIDTH,
      maxZ: CD_HEARTH_MAX_Z + CD_TAPE_WIDTH,
      widthM: CD_TAPE_WIDTH,
      depthM: CD_HEARTH_MAX_Z - CD_HEARTH_MIN_Z + CD_TAPE_WIDTH * 2,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_hearth_totem_north',
      label: 'Fita Crepe Lareira Ecologica Linear (Topo Norte)',
      zone: 'architectural_hearth_totem',
      minX: CD_HEARTH_MIN_X,
      maxX: CD_HEARTH_MAX_X,
      minZ: CD_HEARTH_MIN_Z - CD_TAPE_WIDTH,
      maxZ: CD_HEARTH_MIN_Z,
      widthM: CD_HEARTH_MAX_X - CD_HEARTH_MIN_X,
      depthM: CD_TAPE_WIDTH,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_hearth_totem_south',
      label: 'Fita Crepe Lareira Ecologica Linear (Base Sul)',
      zone: 'architectural_hearth_totem',
      minX: CD_HEARTH_MIN_X,
      maxX: CD_HEARTH_MAX_X,
      minZ: CD_HEARTH_MAX_Z,
      maxZ: CD_HEARTH_MAX_Z + CD_TAPE_WIDTH,
      widthM: CD_HEARTH_MAX_X - CD_HEARTH_MIN_X,
      depthM: CD_TAPE_WIDTH,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_panoramic_glazing_threshold',
      label: 'Fita Crepe Contencao Soleira da Esquadria Panoramica',
      zone: 'panoramic_terrace_threshold',
      minX: -CD_HALF_W + 0.012,
      maxX: -CD_HALF_W + 0.012 + CD_TAPE_WIDTH,
      minZ: cdWinMinZ,
      maxZ: cdWinMaxZ,
      widthM: CD_TAPE_WIDTH,
      depthM: CD_WIN_WIDTH,
      y: CD_TAPE_Y,
    },
    {
      id: 'cd_tape_social_door_threshold',
      label: 'Fita Crepe Contencao Soleira da Porta Pivotante Social',
      zone: 'social_entry_door_threshold',
      minX: CD_HALF_W - CD_TAPE_WIDTH - 0.010,
      maxX: CD_HALF_W - 0.010,
      minZ: cdDoorMinZ,
      maxZ: cdDoorMaxZ,
      widthM: CD_TAPE_WIDTH,
      depthM: CD_DOOR_WIDTH,
      y: CD_TAPE_Y,
    },
  ];

export const COBERTURA_DUPLEX_ROOM_LAYOUT: ActiveRoomLayout = {
  id: 'cobertura_duplex_45m2_piso_3d',
  width: CD_ROOM_WIDTH,
  depth: CD_ROOM_DEPTH,
  height: CD_ROOM_HEIGHT,
  netAreaM2: CD_GROSS_AREA_M2,
  workstationAnchorXZ: { x: CD_WORKSTATION_ANCHOR_XZ.x, z: CD_WORKSTATION_ANCHOR_XZ.z },
  workstationRotationY: CD_WORKSTATION_ROT_Y,
  dryRecessBounds: COBERTURA_DUPLEX_DRY_RECESS_BOUNDS,
  authoritativeBounds: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
  windowTriggerPos: { x: -CD_HALF_W + 0.46, y: 1.42, z: CD_WIN_CENTER_Z },
};

export const COBERTURA_DUPLEX_ROOM_CONFIG: CoberturaDuplexRoomConfig = {
  layout: COBERTURA_DUPLEX_ROOM_LAYOUT,
  authoritativeBounds: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
  dryRecessBounds: COBERTURA_DUPLEX_DRY_RECESS_BOUNDS,
  floorApplicationBounds: {
    minX: -CD_HALF_W,
    maxX: CD_HALF_W,
    minZ: -CD_HALF_D,
    maxZ: CD_HALF_D,
  },
  floorAreaMetrics: COBERTURA_DUPLEX_FLOOR_AREA_METRICS,
  floor3DSubStepSpec: COBERTURA_DUPLEX_FLOOR_3D_SUBSTEP_SPEC,
  staircaseSpineBounds: COBERTURA_DUPLEX_SOLID_OBSTACLES[0],
  gourmetWineBarBounds: COBERTURA_DUPLEX_SOLID_OBSTACLES[1],
  hearthMediaTotemBounds: COBERTURA_DUPLEX_SOLID_OBSTACLES[2],
  floorExclusionZones: COBERTURA_DUPLEX_SOLID_OBSTACLES,
  solidObstacles: COBERTURA_DUPLEX_SOLID_OBSTACLES,
  containmentTapeSegments: COBERTURA_DUPLEX_CONTAINMENT_TAPE_SEGMENTS,
  panoramicGlazingCenterPos: {
    x: -CD_HALF_W,
    y: CD_WIN_SILL_Y + CD_WIN_HEIGHT * 0.5,
    z: CD_WIN_CENTER_Z,
  },
  socialDoorCenterPos: { x: CD_HALF_W, y: CD_DOOR_HEIGHT * 0.5, z: CD_DOOR_CENTER_Z },
  windowTriggerPos: COBERTURA_DUPLEX_ROOM_LAYOUT.windowTriggerPos,
  modes: {
    campaign: {
      mode: 'campaign',
      environmentId: 'living_room',
      campaignContractId: 'c5_showcase_3d',
      substrateId: 'burnt_cement',
      finishId: 'ocean',
      authoritativeBounds: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: COBERTURA_DUPLEX_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: CD_WORKSTATION_ANCHOR_XZ.x, z: CD_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: CD_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 2.25, z: 1.85 },
      playerSpawnYaw: 0.72,
      initialWindowOpen: true,
      initialContainmentTapeVisible: true,
      requiresVinyl3DSubStep: true,
      requiresPureCrystalZeroPigmentResin: true,
    },
    sandbox: {
      mode: 'sandbox',
      environmentId: 'living_room',
      substrateId: 'burnt_cement',
      finishId: 'ocean',
      authoritativeBounds: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
      dryRecessBounds: COBERTURA_DUPLEX_DRY_RECESS_BOUNDS,
      workstationAnchorXZ: { x: CD_WORKSTATION_ANCHOR_XZ.x, z: CD_WORKSTATION_ANCHOR_XZ.z },
      workstationRotationY: CD_WORKSTATION_ROT_Y,
      playerSpawnXZ: { x: 2.15, z: 1.75 },
      playerSpawnYaw: 0.68,
      initialWindowOpen: true,
      initialContainmentTapeVisible: true,
      requiresVinyl3DSubStep: true,
      requiresPureCrystalZeroPigmentResin: true,
    },
  },
};

export function getCoberturaDuplexModeProfile(mode: CustomRoomMode): CoberturaDuplexModeProfile {
  return COBERTURA_DUPLEX_ROOM_CONFIG.modes[mode];
}

export const SHARED_CUSTOM_ROOM_LAYOUTS: Record<CustomRoomId, ActiveRoomLayout> = {
  dona_marta_sala: DONA_MARTA_ROOM_LAYOUT,
  banheiro_suite_16m2: BANHEIRO_SUITE_ROOM_LAYOUT,
  cozinha_gourmet_ilha_24m2: COZINHA_GOURMET_ROOM_LAYOUT,
  oficina_garagem_35m2: OFICINA_GARAGEM_ROOM_LAYOUT,
  cobertura_duplex_45m2_piso_3d: COBERTURA_DUPLEX_ROOM_LAYOUT,
};

export const SHARED_CUSTOM_ROOM_AUTHORITATIVE_BOUNDS: Record<
  CustomRoomId | 'banheiro_suite' | 'cozinha_ilha' | 'garagem_oficina' | 'cobertura_duplex',
  AuthoritativeRoomBounds
> = {
  dona_marta_sala: { minX: -2.4, maxX: 2.4, minZ: -5.0, maxZ: 2.0, bodyRadius: 0.34 },
  banheiro_suite_16m2: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
  banheiro_suite: BANHEIRO_SUITE_AUTHORITATIVE_BOUNDS,
  cozinha_gourmet_ilha_24m2: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
  cozinha_ilha: COZINHA_GOURMET_AUTHORITATIVE_BOUNDS,
  oficina_garagem_35m2: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
  garagem_oficina: OFICINA_GARAGEM_AUTHORITATIVE_BOUNDS,
  cobertura_duplex_45m2_piso_3d: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
  cobertura_duplex: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
};

// #endregion

// #region Cobertura Duplex 45m2 (Piso 3D) - Texturas Procedurais PBR

function createPenthouseVenetianPlasterWallTextures(): {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  const surface = createCanvas2D(512, 512);
  const roughSurface = createCanvas2D(512, 512);
  if (!surface || !roughSurface) {
    return {
      map: createFallbackTexture([239, 235, 227, 255], true),
      roughnessMap: createFallbackTexture([168, 168, 168, 255], false),
    };
  }

  const { canvas, ctx } = surface;
  const { canvas: rCanvas, ctx: rCtx } = roughSurface;
  const rand = createSeededRng(509143);

  // Stucco Veneziano / Marmorino Champagne Perolado para Cobertura Duplex VIP
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0.0, '#f5f2eb');
  baseGrad.addColorStop(0.5, '#ede7dc');
  baseGrad.addColorStop(1.0, '#e3dccf');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(164, 164, 164)';
  rCtx.fillRect(0, 0, 512, 512);

  // Espatuladas organicas suaves de marmorino acetinado
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 6 + rand() * 24;
    const ry = 2 + rand() * 10;
    const angle = (rand() - 0.5) * 0.65;
    const bright = rand() > 0.46;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = bright
      ? `rgba(255, 253, 248, ${0.028 + rand() * 0.04})`
      : `rgba(192, 181, 164, ${0.025 + rand() * 0.038})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const rv = Math.round(125 + rand() * 75);
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.20)`;
    rCtx.fillRect(x, y, rx * 0.5, ry * 0.6);
  }

  // Boiserie arquitetonica contemporanea sutil nas paredes da cobertura
  ctx.strokeStyle = 'rgba(182, 169, 148, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 28, 212, 396);
  ctx.strokeRect(276, 28, 212, 396);
  ctx.strokeStyle = 'rgba(255, 253, 250, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(26, 30, 212, 396);
  ctx.strokeRect(278, 30, 212, 396);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(2.5, 1.0);
  map.anisotropy = 4;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.repeat.set(2.5, 1.0);
  roughnessMap.needsUpdate = true;

  return { map, roughnessMap };
}

function createPenthouseMiranteSkylinePanoramaTexture(): THREE.Texture {
  const surface = createCanvas2D(1024, 512);
  if (!surface) {
    return createFallbackTexture([38, 92, 152, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(618209);

  // 1. Ceu de final de tarde / golden hour visto do topo do Residencial Mirante (Cobertura Duplex)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 345);
  skyGrad.addColorStop(0.0, '#1e4e79');
  skyGrad.addColorStop(0.38, '#417ca8');
  skyGrad.addColorStop(0.72, '#8cb8d4');
  skyGrad.addColorStop(0.90, '#f3c68f');
  skyGrad.addColorStop(1.0, '#f7ae72');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Halo solar dourado no horizonte oeste
  const sunGlow = ctx.createRadialGradient(280, 235, 16, 280, 235, 240);
  sunGlow.addColorStop(0.0, 'rgba(255, 248, 214, 0.96)');
  sunGlow.addColorStop(0.35, 'rgba(255, 210, 142, 0.45)');
  sunGlow.addColorStop(1.0, 'rgba(255, 185, 110, 0.0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(20, 20, 540, 340);

  drawPaintedCloud(ctx, 190, 95, 210, 56);
  drawPaintedCloud(ctx, 560, 78, 250, 62);
  drawPaintedCloud(ctx, 865, 112, 190, 52);

  // 2. Cordilheira e baia oceânica distante no horizonte
  ctx.fillStyle = '#3d5a73';
  ctx.beginPath();
  ctx.moveTo(0, 332);
  for (let x = 0; x <= 1024; x += 32) {
    const y = 276 + Math.sin(x * 0.0085) * 22 + Math.cos(x * 0.021) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(1024, 360);
  ctx.lineTo(0, 360);
  ctx.closePath();
  ctx.fill();

  // Reflexo da baia / orla ao longe
  const bayGrad = ctx.createLinearGradient(0, 326, 0, 392);
  bayGrad.addColorStop(0.0, '#2a6f97');
  bayGrad.addColorStop(0.5, '#1d4e70');
  bayGrad.addColorStop(1.0, '#13344c');
  ctx.fillStyle = bayGrad;
  ctx.fillRect(0, 326, 1024, 68);

  // 3. Skyline de torres contemporaneas vistas de cima da cobertura
  const towers: readonly [number, number, number, string][] = [
    [42, 86, 152, '#243447'],
    [146, 68, 126, '#2d3e52'],
    [358, 92, 168, '#1e2c3d'],
    [468, 74, 138, '#2b3b4e'],
    [562, 104, 182, '#1b2838'],
    [688, 82, 146, '#27374a'],
    [792, 96, 174, '#1f2e40'],
    [906, 78, 134, '#2b3c50'],
  ];
  for (let t = 0; t < towers.length; t++) {
    const [tx, tw, th, col] = towers[t];
    const ty = 390 - th;
    ctx.fillStyle = col;
    ctx.fillRect(tx, ty, tw, th);
    ctx.fillStyle = 'rgba(255, 214, 150, 0.35)';
    ctx.fillRect(tx, ty, 3, th);

    // Janelas iluminadas das torres vizinhas
    for (let wy = ty + 12; wy < 380; wy += 11) {
      for (let wx = tx + 8; wx < tx + tw - 10; wx += 10) {
        if (rand() > 0.38) {
          ctx.fillStyle =
            rand() > 0.3
              ? 'rgba(255, 236, 179, 0.72)'
              : 'rgba(186, 230, 253, 0.55)';
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }
  }

  // 4. Guarda-corpo externo do terraco panoramico da cobertura + deck de madeira cumaru
  const deckTopY = 392;
  const deckGrad = ctx.createLinearGradient(0, deckTopY, 0, 512);
  deckGrad.addColorStop(0.0, '#7c5333');
  deckGrad.addColorStop(1.0, '#4f331d');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, deckTopY, 1024, 512 - deckTopY);

  ctx.strokeStyle = 'rgba(38, 22, 12, 0.45)';
  ctx.lineWidth = 2;
  for (let y = deckTopY + 14; y < 512; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Corrimao inox do guarda-corpo do terraco externo
  ctx.fillStyle = 'rgba(216, 236, 248, 0.18)';
  ctx.fillRect(0, 344, 1024, 48);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 340, 1024, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createVinyl3DOceanArtworkTexture(
  presetId: CoberturaDuplexVinyl3DPresetId
): THREE.Texture {
  const surface = createCanvas2D(1024, 1024);
  if (!surface) {
    return createFallbackTexture([14, 116, 144, 255], true);
  }
  const { canvas, ctx } = surface;
  const rand = createSeededRng(
    presetId === 'ocean_reef_3d'
      ? 902311
      : presetId === 'abyssal_dolphin_lagoon_3d'
        ? 902317
        : 902329
  );

  if (presetId === 'architectural_geode_3d') {
    // Geodo de Quartzo Azul Profundo, Turquesa e Veios de Ouro Liquido 3D
    const bg = ctx.createRadialGradient(512, 512, 36, 512, 512, 720);
    bg.addColorStop(0.0, '#042f4b');
    bg.addColorStop(0.32, '#0a5c78');
    bg.addColorStop(0.62, '#1389a3');
    bg.addColorStop(0.85, '#0c3b54');
    bg.addColorStop(1.0, '#061c2b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let ring = 0; ring < 14; ring++) {
      const rBase = 70 + ring * 44;
      ctx.strokeStyle =
        ring % 3 === 0
          ? 'rgba(245, 198, 92, 0.78)'
          : ring % 2 === 0
            ? 'rgba(165, 243, 252, 0.52)'
            : 'rgba(14, 165, 233, 0.42)';
      ctx.lineWidth = ring % 3 === 0 ? 4.5 : 2.4;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.06) {
        const wobble =
          Math.sin(a * 5 + ring) * 14 + Math.cos(a * 9 - ring * 0.7) * 8;
        const px = 512 + Math.cos(a) * (rBase + wobble);
        const py = 512 + Math.sin(a) * (rBase + wobble) * 0.86;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else {
    // Adesivo Vinilico 3D de Alta Definicao: Oceano Abissal, Recife de Corais, Bancos de Areia e Causticas Solares
    const oceanGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
    oceanGrad.addColorStop(0.0, '#031d33');
    oceanGrad.addColorStop(0.28, '#063d61');
    oceanGrad.addColorStop(0.58, '#087296');
    oceanGrad.addColorStop(0.84, '#14a9ba');
    oceanGrad.addColorStop(1.0, '#5eead4');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Fossa abissal central com ilusao de perspectiva trompe-l'oeil 3D
    const abyssGrad = ctx.createRadialGradient(480, 490, 32, 480, 490, 480);
    abyssGrad.addColorStop(0.0, 'rgba(2, 16, 31, 0.94)');
    abyssGrad.addColorStop(0.42, 'rgba(6, 52, 84, 0.78)');
    abyssGrad.addColorStop(0.75, 'rgba(11, 114, 148, 0.35)');
    abyssGrad.addColorStop(1.0, 'rgba(20, 184, 198, 0.0)');
    ctx.fillStyle = abyssGrad;
    ctx.beginPath();
    ctx.arc(480, 490, 480, 0, Math.PI * 2);
    ctx.fill();

    // Redes de causticas solares refratadas no fundo do oceano
    for (let c = 0; c < 110; c++) {
      const cx = rand() * 1024;
      const cy = rand() * 1024;
      const cr = 28 + rand() * 88;
      ctx.strokeStyle = `rgba(186, 247, 255, ${0.08 + rand() * 0.14})`;
      ctx.lineWidth = 1.2 + rand() * 2.2;
      ctx.beginPath();
      for (let s = 0; s <= 16; s++) {
        const ang = (s / 16) * Math.PI * 2;
        const rad = cr * (0.78 + 0.28 * Math.sin(ang * 3 + c));
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Recifes de corais multicoloridos nas bordas com sombra projetada para efeito 3D
    const coralPalette = ['#f97316', '#ec4899', '#eab308', '#a855f7', '#fb7185', '#2dd4bf'];
    for (let k = 0; k < 78; k++) {
      const edge = k % 4;
      const bx =
        edge === 0
          ? 40 + rand() * 180
          : edge === 1
            ? 804 + rand() * 180
            : 90 + rand() * 844;
      const by =
        edge === 2
          ? 40 + rand() * 170
          : edge === 3
            ? 814 + rand() * 170
            : 90 + rand() * 844;
      const radius = 14 + rand() * 34;

      // Sombra de profundidade 3D sob o coral
      ctx.fillStyle = 'rgba(1, 12, 24, 0.52)';
      ctx.beginPath();
      ctx.arc(bx + 8, by + 10, radius * 1.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coralPalette[k % coralPalette.length];
      ctx.beginPath();
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.arc(bx - radius * 0.28, by - radius * 0.28, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silhuetas realistas de golfinhos / arraias nadando com sombra projetada no fundo (ilusao 3D)
    const swimmers: readonly [number, number, number, number][] = [
      [370, 420, 1.0, -0.35],
      [615, 540, 0.88, -0.42],
      [490, 670, 0.68, -0.25],
    ];
    for (let s = 0; s < swimmers.length; s++) {
      const [sx, sy, sc, rot] = swimmers[s];
      // Sombra projetada deslocada (chave do efeito Piso 3D sob a resina cristal)
      ctx.save();
      ctx.translate(sx + 26 * sc, sy + 34 * sc);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(1, 10, 22, 0.56)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 68 * sc, 21 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Corpo iluminado do golfinho/peixe sob a coluna d'agua
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      const bodyGrad = ctx.createLinearGradient(-68 * sc, -20 * sc, 68 * sc, 20 * sc);
      bodyGrad.addColorStop(0.0, '#bae6fd');
      bodyGrad.addColorStop(0.5, '#0284c7');
      bodyGrad.addColorStop(1.0, '#0c4a6e');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 68 * sc, 20 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      // Nadadeira caudal e dorsal
      ctx.beginPath();
      ctx.moveTo(-64 * sc, 0);
      ctx.lineTo(-92 * sc, -24 * sc);
      ctx.lineTo(-82 * sc, 0);
      ctx.lineTo(-92 * sc, 24 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Marcacoes discretas de esquadro nas extremidades do adesivo vinilico
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 1012, 1012);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createCrystalResinMicroNormalTexture(): THREE.Texture {
  const surface = createCanvas2D(256, 256);
  if (!surface) {
    return createFallbackTexture([128, 128, 255, 255], false);
  }
  const { canvas, ctx } = surface;
  // Normal map ultra-liso autonivelante (flat normal RGB 128,128,255 para espelho vitrificado cristal)
  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

// #endregion

// #region Cobertura Duplex 45m2 (Piso 3D) - Construtor 3D Compartilhado

export function buildCoberturaDuplexRoomShell(options?: {
  mode?: CustomRoomMode;
  initialVinyl3DPreset?: CoberturaDuplexVinyl3DPresetId;
}): CoberturaDuplexRoomShellResult {
  const activeMode: CustomRoomMode = options?.mode ?? 'campaign';
  const modeProfile = COBERTURA_DUPLEX_ROOM_CONFIG.modes[activeMode];
  // #region Cobertura Duplex Mobile Detection
  const isMobile = detectMobileCustomRoomEnvironment();
  // #endregion
  let currentVinylPreset: CoberturaDuplexVinyl3DPresetId =
    options?.initialVinyl3DPreset ??
    COBERTURA_DUPLEX_FLOOR_3D_SUBSTEP_SPEC.defaultVinylPresetId;

  const group = new THREE.Group();
  group.name = 'cobertura_duplex_45m2_piso_3d_room_shell';
  group.userData.roomId = COBERTURA_DUPLEX_ROOM_LAYOUT.id;
  group.userData.roomMode = activeMode;
  group.userData.requiresVinyl3DSubStep = true;
  group.userData.requiresPureCrystalZeroPigmentResin = true;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Pre-alocar Box3 dos obstaculos solidos (Zero-GC em consultas por frame)
  const obstacleBoxes: THREE.Box3[] = COBERTURA_DUPLEX_SOLID_OBSTACLES.map(
    (obs) =>
      new THREE.Box3(
        new THREE.Vector3(obs.minX, obs.minY, obs.minZ),
        new THREE.Vector3(obs.maxX, obs.maxY, obs.maxZ)
      )
  );
  // #region Cobertura Duplex - Colisores das Divisas/Ombreiras do Portal Sul para o Hall Seco (Zero-GC)
  const cdDividerZMargin = 0.08; // Espessura total 0.32m (0.16m parede + 2x0.08m) contra atravessamento
  const cdDividerJambMargin = 0.08; // Margem extra na quina/ombreira alem do batente (0.042m), vao central 100% livre
  const cdDividerOuterMinX = -CD_HALF_W - CD_WALL_THICKNESS - CD_CORNER_OVERLAP;
  const cdDividerOuterMaxX = CD_HALF_W + CD_WALL_THICKNESS + CD_CORNER_OVERLAP;
  const cdDividerMinZ = CD_HALF_D - cdDividerZMargin;
  const cdDividerMaxZ = CD_HALF_D + CD_WALL_THICKNESS + cdDividerZMargin;
  const cdDividerWestMaxX = -CD_PORTAL_OPEN_W * 0.5 + 0.042 + cdDividerJambMargin;
  const cdDividerEastMinX = CD_PORTAL_OPEN_W * 0.5 - 0.042 - cdDividerJambMargin;
  obstacleBoxes.push(
    new THREE.Box3(
      new THREE.Vector3(cdDividerOuterMinX, 0, cdDividerMinZ),
      new THREE.Vector3(cdDividerWestMaxX, CD_ROOM_HEIGHT, cdDividerMaxZ)
    ),
    new THREE.Box3(
      new THREE.Vector3(cdDividerEastMinX, 0, cdDividerMinZ),
      new THREE.Vector3(cdDividerOuterMaxX, CD_ROOM_HEIGHT, cdDividerMaxZ)
    )
  );
  // #endregion

  // Texturas procedurais PBR
  const venetianWallTex = createPenthouseVenetianPlasterWallTextures();
  trackTex(venetianWallTex.map);
  trackTex(venetianWallTex.roughnessMap);

  const travertineTex = createFlutedTravertineBoxTextures();
  trackTex(travertineTex.map);
  trackTex(travertineTex.roughnessMap);

  const walnutWoodTex = createFreijoWalnutCabinetTextures();
  trackTex(walnutWoodTex.map);
  trackTex(walnutWoodTex.roughnessMap);

  const neroMarbleTex = createNeroQuartzCounterTextures();
  trackTex(neroMarbleTex.map);
  trackTex(neroMarbleTex.roughnessMap);

  const crepeTapeTex = trackTex(createCrepeMaskingTapeTexture());
  const skylinePanoramaTex = trackTex(createPenthouseMiranteSkylinePanoramaTexture());
  const thresholdStoneTex = trackTex(createGraniteThresholdTexture());
  const dustTex = trackTex(createSpaSteamParticleTexture());
  const crystalNormalTex = trackTex(createCrystalResinMicroNormalTexture());

  const vinylPresetTextures: Record<CoberturaDuplexVinyl3DPresetId, THREE.Texture> = {
    ocean_reef_3d: trackTex(createVinyl3DOceanArtworkTexture('ocean_reef_3d')),
    abyssal_dolphin_lagoon_3d: trackTex(
      createVinyl3DOceanArtworkTexture('abyssal_dolphin_lagoon_3d')
    ),
    architectural_geode_3d: trackTex(
      createVinyl3DOceanArtworkTexture('architectural_geode_3d')
    ),
  };

  // Materiais PBR compartilhados (paredes internas obrigatoriamente com THREE.DoubleSide)
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: venetianWallTex.map,
      roughnessMap: venetianWallTex.roughnessMap,
      roughness: 0.64,
      metalness: 0.03,
      side: THREE.DoubleSide,
    })
  );

  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: travertineTex.map,
      roughnessMap: travertineTex.roughnessMap,
      roughness: 0.56,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f4ee,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const exteriorSealerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const walnutWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: walnutWoodTex.map,
      roughnessMap: walnutWoodTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.05,
    })
  );

  const neroMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: neroMarbleTex.map,
      roughnessMap: neroMarbleTex.roughnessMap,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
    })
  );

  const brushedBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9b36c,
      roughness: 0.22,
      metalness: 0.90,
    })
  );

  const matteBlackSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181b20,
      roughness: 0.34,
      metalness: 0.82,
    })
  );

  const warmLedCoveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xffdfa8,
      emissiveIntensity: 0.92,
      roughness: 0.24,
      metalness: 0.0,
    })
  );

  const hearthFlameEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf97316,
      emissiveIntensity: 1.35,
      roughness: 0.20,
      metalness: 0.0,
    })
  );

  const balustradeGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.05,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcfce7,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const crepeTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: crepeTapeTex,
      roughness: 0.78,
      metalness: 0.01,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const thresholdStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: thresholdStoneTex,
      roughness: 0.34,
      metalness: 0.06,
    })
  );

  const windowBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: skylinePanoramaTex,
      side: THREE.DoubleSide,
    })
  );

  // #region DUPLEX_VIDEO_BACKDROP
  let fallbackBackdropTex: THREE.Texture = skylinePanoramaTex;
  let duplexVideoMapApplied = false;
  let duplexVideoReady = false;
  let duplexVideoPlayInFlight = false;
  let duplexVideoAwaitingGesture = false;
  let duplexVideoGestureListenersBound = false;
  let duplexVideoDisposed = false;
  let duplexVideoCurrentlyActive = false;
  let lastDuplexActiveFrameMs = 0;
  let duplexVideoWatchdogId: number | null = null;
  let duplexVideoTexture: THREE.VideoTexture | null = null;

  // Fallback estatico inicial (cobertura_cidade.webp) mantido ativo ate o video ficar pronto
  loadSafeRoomTexture(
    COBERTURA_CIDADE_TEXTURE_URL,
    (tex) => {
      if (duplexVideoDisposed || (group.children.length === 0 && !group.parent)) {
        tex.dispose();
        return;
      }
      trackTex(tex);
      fallbackBackdropTex = tex;
      if (!duplexVideoMapApplied) {
        windowBackdropMat.map = tex;
        windowBackdropMat.needsUpdate = true;
      }
    },
    'cobertura_cidade.webp'
  );

  const duplexVideoOwnerToken = ++sharedDuplexBackdropVideoOwnerToken;
  const skipHeavyVideoBackdrop = isMobile && isTecnopoxiEditionActive();
  const duplexVideoEl = skipHeavyVideoBackdrop ? null : getOrCreateSharedDuplexBackdropVideo();

  const isDuplexVideoOwner = (): boolean =>
    !duplexVideoDisposed && duplexVideoOwnerToken === sharedDuplexBackdropVideoOwnerToken;

  const isDuplexHierarchyVisible = (): boolean => {
    if (duplexVideoDisposed || !group.parent) return false;
    let node: THREE.Object3D | null = group;
    while (node) {
      if (!node.visible) return false;
      node = node.parent;
    }
    return true;
  };

  const pauseDuplexVideo = (): void => {
    if (!duplexVideoEl || duplexVideoOwnerToken !== sharedDuplexBackdropVideoOwnerToken) return;
    if (!duplexVideoEl.paused) {
      duplexVideoEl.pause();
    }
  };

  const detachDuplexGestureRetryListeners = (): void => {
    if (!duplexVideoGestureListenersBound || typeof window === 'undefined') return;
    duplexVideoGestureListenersBound = false;
    window.removeEventListener('pointerdown', onDuplexUserGestureUnlock);
    window.removeEventListener('touchstart', onDuplexUserGestureUnlock);
    window.removeEventListener('click', onDuplexUserGestureUnlock);
    window.removeEventListener('keydown', onDuplexUserGestureUnlock);
  };

  const attachDuplexGestureRetryListeners = (): void => {
    if (duplexVideoGestureListenersBound || duplexVideoDisposed || typeof window === 'undefined') {
      return;
    }
    duplexVideoGestureListenersBound = true;
    window.addEventListener('pointerdown', onDuplexUserGestureUnlock, { passive: true });
    window.addEventListener('touchstart', onDuplexUserGestureUnlock, { passive: true });
    window.addEventListener('click', onDuplexUserGestureUnlock, { passive: true });
    window.addEventListener('keydown', onDuplexUserGestureUnlock, { passive: true });
  };

  const tryPlayDuplexVideo = (): void => {
    if (
      !duplexVideoEl ||
      !duplexVideoReady ||
      !isDuplexVideoOwner() ||
      duplexVideoPlayInFlight ||
      !duplexVideoEl.paused
    ) {
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) return;

    duplexVideoPlayInFlight = true;
    let playPromise: Promise<void> | undefined;
    try {
      playPromise = duplexVideoEl.play();
    } catch {
      duplexVideoPlayInFlight = false;
      if (duplexVideoCurrentlyActive && isDuplexHierarchyVisible()) {
        duplexVideoAwaitingGesture = true;
        attachDuplexGestureRetryListeners();
      }
      return;
    }

    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          duplexVideoPlayInFlight = false;
          duplexVideoAwaitingGesture = false;
          detachDuplexGestureRetryListeners();
          if (
            !isDuplexVideoOwner() ||
            !duplexVideoCurrentlyActive ||
            (typeof document !== 'undefined' && document.hidden)
          ) {
            pauseDuplexVideo();
          }
        })
        .catch(() => {
          duplexVideoPlayInFlight = false;
          if (!isDuplexVideoOwner() || !duplexVideoCurrentlyActive || !isDuplexHierarchyVisible()) {
            return;
          }
          duplexVideoAwaitingGesture = true;
          attachDuplexGestureRetryListeners();
        });
    } else {
      duplexVideoPlayInFlight = false;
      duplexVideoAwaitingGesture = false;
      detachDuplexGestureRetryListeners();
    }
  };

  function onDuplexUserGestureUnlock(): void {
    detachDuplexGestureRetryListeners();
    duplexVideoAwaitingGesture = false;
    if (!isDuplexVideoOwner() || !duplexVideoReady) return;
    if (duplexVideoCurrentlyActive && isDuplexHierarchyVisible()) {
      tryPlayDuplexVideo();
    }
  }

  const applyDuplexVideoTextureWhenReady = (): void => {
    if (!isDuplexVideoOwner() || !duplexVideoEl || !duplexVideoTexture) return;
    duplexVideoReady = true;
    if (!duplexVideoMapApplied) {
      duplexVideoMapApplied = true;
      windowBackdropMat.map = duplexVideoTexture;
      windowBackdropMat.needsUpdate = true;
    }
    if (
      (duplexVideoCurrentlyActive || isDuplexHierarchyVisible()) &&
      (typeof document === 'undefined' || !document.hidden)
    ) {
      duplexVideoCurrentlyActive = true;
      lastDuplexActiveFrameMs =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      tryPlayDuplexVideo();
    }
  };

  const onDuplexVideoError = (): void => {
    if (!isDuplexVideoOwner()) return;
    duplexVideoReady = false;
    duplexVideoAwaitingGesture = false;
    detachDuplexGestureRetryListeners();
    if (duplexVideoMapApplied) {
      duplexVideoMapApplied = false;
      windowBackdropMat.map = fallbackBackdropTex;
      windowBackdropMat.needsUpdate = true;
    }
  };

  const onDuplexVisibilityChange = (): void => {
    if (!isDuplexVideoOwner()) return;
    if (typeof document !== 'undefined' && document.hidden) {
      pauseDuplexVideo();
    } else if (duplexVideoCurrentlyActive && duplexVideoReady && isDuplexHierarchyVisible()) {
      tryPlayDuplexVideo();
    }
  };

  const onDuplexPageHide = (): void => {
    if (!isDuplexVideoOwner()) return;
    duplexVideoCurrentlyActive = false;
    pauseDuplexVideo();
  };

  const pollDuplexVideoActivity = (): void => {
    if (!isDuplexVideoOwner() || !duplexVideoEl) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const isFrameStale = lastDuplexActiveFrameMs === 0 || nowMs - lastDuplexActiveFrameMs > 450;
    const isHidden = typeof document !== 'undefined' && document.hidden;
    if (isHidden || isFrameStale || !isDuplexHierarchyVisible()) {
      duplexVideoCurrentlyActive = false;
      pauseDuplexVideo();
    }
  };

  // Zero-GC por frame: apenas atualiza timestamp/visibilidade e alterna play/pause na transicao
  const syncDuplexVideoPlaybackOnFrame = (): void => {
    if (!duplexVideoEl || !isDuplexVideoOwner()) return;
    lastDuplexActiveFrameMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const shouldPlay =
      isDuplexHierarchyVisible() && (typeof document === 'undefined' || !document.hidden);
    duplexVideoCurrentlyActive = shouldPlay;

    if (!shouldPlay) {
      if (!duplexVideoEl.paused) {
        duplexVideoEl.pause();
      }
      return;
    }

    if (
      duplexVideoReady &&
      duplexVideoEl.paused &&
      !duplexVideoPlayInFlight &&
      !duplexVideoAwaitingGesture
    ) {
      tryPlayDuplexVideo();
    }
  };

  const disposeDuplexVideoBackdrop = (): void => {
    if (duplexVideoDisposed) return;
    duplexVideoDisposed = true;
    duplexVideoCurrentlyActive = false;
    duplexVideoReady = false;
    duplexVideoPlayInFlight = false;
    duplexVideoAwaitingGesture = false;

    if (duplexVideoWatchdogId !== null && typeof window !== 'undefined') {
      window.clearInterval(duplexVideoWatchdogId);
      duplexVideoWatchdogId = null;
    }
    detachDuplexGestureRetryListeners();

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onDuplexVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', onDuplexPageHide);
    }

    if (duplexVideoEl) {
      duplexVideoEl.removeEventListener('canplay', applyDuplexVideoTextureWhenReady);
      duplexVideoEl.removeEventListener('loadeddata', applyDuplexVideoTextureWhenReady);
      duplexVideoEl.removeEventListener('error', onDuplexVideoError);
      if (duplexVideoOwnerToken === sharedDuplexBackdropVideoOwnerToken) {
        duplexVideoEl.pause();
        duplexVideoEl.removeAttribute('src');
        duplexVideoEl.load();
      }
    }

    if (duplexVideoTexture) {
      if (windowBackdropMat.map === duplexVideoTexture) {
        windowBackdropMat.map = null;
      }
      duplexVideoTexture.dispose();
      duplexVideoTexture = null;
    }
    duplexVideoMapApplied = false;
  };

  if (duplexVideoEl) {
    duplexVideoTexture = new THREE.VideoTexture(duplexVideoEl);
    duplexVideoTexture.colorSpace = THREE.SRGBColorSpace;
    duplexVideoTexture.minFilter = THREE.LinearFilter;
    duplexVideoTexture.magFilter = THREE.LinearFilter;
    duplexVideoTexture.generateMipmaps = false;

    duplexVideoEl.addEventListener('canplay', applyDuplexVideoTextureWhenReady);
    duplexVideoEl.addEventListener('loadeddata', applyDuplexVideoTextureWhenReady);
    duplexVideoEl.addEventListener('error', onDuplexVideoError);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onDuplexVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', onDuplexPageHide);
      duplexVideoWatchdogId = window.setInterval(pollDuplexVideoActivity, 350);
    }

    duplexVideoEl.loop = true;
    duplexVideoEl.muted = true;
    duplexVideoEl.defaultMuted = true;
    duplexVideoEl.playsInline = true;
    duplexVideoEl.autoplay = true;
    duplexVideoEl.preload = 'auto';
    duplexVideoEl.crossOrigin = 'anonymous';
    duplexVideoEl.src = coberturaCidadeLoopUrl;
    duplexVideoEl.load();
    duplexVideoCurrentlyActive = true;
    duplexVideoEl.play().catch(() => {
      if (isDuplexVideoOwner() && duplexVideoCurrentlyActive) {
        duplexVideoAwaitingGesture = true;
        attachDuplexGestureRetryListeners();
      }
    });

    if (duplexVideoEl.readyState >= 2) {
      applyDuplexVideoTextureWhenReady();
    }
  }
  // #endregion

  // Material do Adesivo Vinilico 3D (sub-etapa 1 do Piso 3D)
  const vinyl3DDecalMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: vinylPresetTextures[currentVinylPreset],
      roughness: 0.32,
      metalness: 0.02,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  // Material Declarativo e Fisico da Resina Cristal Pura 0% Pigmento (sub-etapa 2 do Piso 3D)
  // Desktop (!isMobile): ESTRITAMENTE transparent: false, opacity: 1.0, transmission: 0.95 (em [0.94, 0.96])
  // Mobile (isMobile): fallback transmission: 0 com clearcoat liquido preservando nitidez do Vinilico 3D
  // #region Cobertura Duplex Crystal Encapsulation Material (Desktop Transmission / Mobile Fallback)
  const crystalSpec = COBERTURA_DUPLEX_CRYSTAL_ENCAPSULATION_SPEC;
  const crystalEncapsulationMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: isMobile ? true : crystalSpec.transparent, // desktop: false
      opacity: isMobile ? 0.16 : crystalSpec.opacity, // desktop: 1.0
      depthWrite: !isMobile,
      transmission: isMobile ? 0 : crystalSpec.transmission, // desktop: 0.95 (0.94–0.96)
      ior: crystalSpec.ior,
      thickness: isMobile ? 0.0 : crystalSpec.thickness,
      roughness: isMobile ? 0.04 : crystalSpec.roughness,
      metalness: crystalSpec.metalness,
      clearcoat: 1.0,
      clearcoatRoughness: isMobile ? 0.03 : crystalSpec.clearcoatRoughness,
      envMapIntensity: isMobile ? 1.35 : crystalSpec.envMapIntensity,
      attenuationDistance: crystalSpec.attenuationDistance,
      attenuationColor: new THREE.Color(crystalSpec.attenuationColorHex),
      normalMap: crystalNormalTex,
      normalScale: new THREE.Vector2(0.03, 0.03),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  crystalEncapsulationMat.userData.pigmentPercentage = 0;
  crystalEncapsulationMat.userData.isPureCrystalZeroPigment = true;
  crystalEncapsulationMat.userData.isMobileTransmissionFallback = isMobile;
  // #endregion

  const dustMat = trackMat(
    new THREE.PointsMaterial({
      map: dustTex,
      color: '#fef3c7',
      size: 0.017,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // Helper de construcao arquitetonica
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name: string,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PAREDES INTERNAS HERMETICAS NOS 4 LADOS (7.50m x 6.00m x 3.40m, DoubleSide)
  //    Quinas com sobreposicao dupla de 12cm + altura estendida [-0.04, 3.46]
  //    para vedacao absoluta sem vazamento de fundo.
  // =========================================================================
  const wallsGroup = new THREE.Group();
  wallsGroup.name = 'cd_walls_hermetic_shell';
  group.add(wallsGroup);

  const wallFullH = CD_ROOM_HEIGHT + 0.10; // de y = -0.04 ate y = 3.46
  const wallCenterY = -0.04 + wallFullH * 0.5;
  const wallSpanW = CD_ROOM_WIDTH + (CD_WALL_THICKNESS + CD_CORNER_OVERLAP) * 2;
  const wallSpanD = CD_ROOM_DEPTH + (CD_WALL_THICKNESS + CD_CORNER_OVERLAP) * 2;
  const northZ = -CD_HALF_D - CD_WALL_THICKNESS * 0.5;
  const southZ = CD_HALF_D + CD_WALL_THICKNESS * 0.5;
  const westX = -CD_HALF_W - CD_WALL_THICKNESS * 0.5;
  const eastX = CD_HALF_W + CD_WALL_THICKNESS * 0.5;

  // Parede Norte (-Z) e Parede Sul (+Z) continuas e hermeticas
  addBox(
    wallsGroup,
    wallSpanW,
    wallFullH,
    CD_WALL_THICKNESS,
    0,
    wallCenterY,
    northZ,
    wallMat,
    'cd_wall_north_closed'
  );
  // #region Cobertura Duplex 45m2 - Portal Aberto Sul (+Z), Soleira Nero Marquina e Hall Social Seco de Acesso
  const cdPortalHeaderH = CD_ROOM_HEIGHT + 0.06 - CD_PORTAL_HEAD_Y;
  const cdPortalPierSpanW = CD_PORTAL_PIER_W + CD_WALL_THICKNESS + CD_CORNER_OVERLAP;
  const cdSouthOuterMinX = -CD_HALF_W - CD_WALL_THICKNESS - CD_CORNER_OVERLAP;
  const cdSouthOuterMaxX = CD_HALF_W + CD_WALL_THICKNESS + CD_CORNER_OVERLAP;

  addBox(
    wallsGroup,
    cdPortalPierSpanW,
    wallFullH,
    CD_WALL_THICKNESS,
    cdSouthOuterMinX + cdPortalPierSpanW * 0.5,
    wallCenterY,
    southZ,
    wallMat,
    'cd_wall_south_portal_west_pier'
  );
  addBox(
    wallsGroup,
    cdPortalPierSpanW,
    wallFullH,
    CD_WALL_THICKNESS,
    cdSouthOuterMaxX - cdPortalPierSpanW * 0.5,
    wallCenterY,
    southZ,
    wallMat,
    'cd_wall_south_portal_east_pier'
  );
  addBox(
    wallsGroup,
    CD_PORTAL_OPEN_W + 0.06,
    cdPortalHeaderH,
    CD_WALL_THICKNESS,
    0,
    CD_PORTAL_HEAD_Y + cdPortalHeaderH * 0.5,
    southZ,
    wallMat,
    'cd_wall_south_portal_header'
  );

  // Mochetas / Batentes do portal em nogueira americana e latao escovado (THREE.DoubleSide, sem colisor no vao)
  const cdJambD = CD_WALL_THICKNESS + 0.028;
  const cdJambT = 0.042;
  addBox(
    wallsGroup,
    cdJambT,
    CD_PORTAL_HEAD_Y,
    cdJambD,
    -CD_PORTAL_OPEN_W * 0.5 + cdJambT * 0.5,
    CD_PORTAL_HEAD_Y * 0.5,
    southZ,
    walnutWoodMat,
    'cd_portal_jamb_west'
  );
  addBox(
    wallsGroup,
    cdJambT,
    CD_PORTAL_HEAD_Y,
    cdJambD,
    CD_PORTAL_OPEN_W * 0.5 - cdJambT * 0.5,
    CD_PORTAL_HEAD_Y * 0.5,
    southZ,
    walnutWoodMat,
    'cd_portal_jamb_east'
  );
  addBox(
    wallsGroup,
    CD_PORTAL_OPEN_W,
    cdJambT,
    cdJambD,
    0,
    CD_PORTAL_HEAD_Y - cdJambT * 0.5,
    southZ,
    walnutWoodMat,
    'cd_portal_jamb_top'
  );

  // Soleira de marmore Nero Marquina + Fita Azul de Contencao separando o Piso 3D do Hall Social Seco
  const cdPortalThresholdStone = addBox(
    wallsGroup,
    CD_PORTAL_OPEN_W,
    0.006,
    CD_WALL_THICKNESS + 0.04,
    0,
    0.0048,
    CD_HALF_D + 0.02,
    neroMarbleMat,
    'cd_portal_threshold_stone',
    false,
    true
  );
  cdPortalThresholdStone.raycast = () => {};

  const cdPortalBlueTapeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const cdPortalThresholdTape = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(CD_PORTAL_OPEN_W, 0.042)),
    cdPortalBlueTapeMat
  );
  cdPortalThresholdTape.name = 'cd_portal_threshold_blue_tape';
  cdPortalThresholdTape.rotation.x = -Math.PI * 0.5;
  cdPortalThresholdTape.position.set(0, 0.0084, CD_HALF_D - 0.018);
  cdPortalThresholdTape.receiveShadow = true;
  cdPortalThresholdTape.raycast = () => {};
  wallsGroup.add(cdPortalThresholdTape);

  // Hall Social Seco de Acesso da Cobertura Duplex (z in [+3.00, +5.80], x in [-3.75, +3.75])
  const cdDryHallGroup = new THREE.Group();
  cdDryHallGroup.name = 'cd_dry_social_access_hall_group';
  group.add(cdDryHallGroup);

  const cdRecessCenterZ = CD_RECESS_MIN_Z + CD_RECESS_DEPTH * 0.5; // +4.40
  const cdRecessBackZ = CD_RECESS_MAX_Z + CD_WALL_THICKNESS * 0.5;
  const cdDryHallFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8d0c2,
      roughness: 0.68,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const cdDryHallFloorMesh = addBox(
    cdDryHallGroup,
    CD_ROOM_WIDTH,
    0.04,
    CD_RECESS_DEPTH,
    0,
    -0.0148,
    cdRecessCenterZ,
    cdDryHallFloorMat,
    'cd_dry_social_hall_secondary_floor',
    false,
    true
  );
  cdDryHallFloorMesh.raycast = () => {};

  const cdDryHallCeilingMesh = addBox(
    cdDryHallGroup,
    wallSpanW + 0.14,
    0.16,
    CD_RECESS_DEPTH + CD_WALL_THICKNESS * 2,
    0,
    CD_ROOM_HEIGHT + 0.08,
    cdRecessCenterZ,
    ceilingMat,
    'cd_dry_social_hall_ceiling',
    false,
    true
  );
  cdDryHallCeilingMesh.raycast = () => {};

  addBox(
    cdDryHallGroup,
    wallSpanW,
    wallFullH,
    CD_WALL_THICKNESS,
    0,
    wallCenterY,
    cdRecessBackZ,
    wallMat,
    'cd_dry_social_hall_back_wall'
  );
  addBox(
    cdDryHallGroup,
    CD_WALL_THICKNESS,
    wallFullH,
    CD_RECESS_DEPTH + CD_WALL_THICKNESS * 2,
    westX,
    wallCenterY,
    cdRecessCenterZ,
    wallMat,
    'cd_dry_social_hall_west_wall'
  );
  addBox(
    cdDryHallGroup,
    CD_WALL_THICKNESS,
    wallFullH,
    CD_RECESS_DEPTH + CD_WALL_THICKNESS * 2,
    eastX,
    wallCenterY,
    cdRecessCenterZ,
    wallMat,
    'cd_dry_social_hall_east_wall'
  );

  addBox(
    cdDryHallGroup,
    CD_ROOM_WIDTH,
    0.11,
    0.018,
    0,
    0.055,
    CD_RECESS_MAX_Z - 0.009,
    neroMarbleMat,
    'cd_dry_social_hall_baseboard_south',
    false,
    true
  );
  addBox(
    cdDryHallGroup,
    0.018,
    0.11,
    CD_RECESS_DEPTH,
    -CD_HALF_W + 0.009,
    0.055,
    cdRecessCenterZ,
    neroMarbleMat,
    'cd_dry_social_hall_baseboard_west',
    false,
    true
  );
  addBox(
    cdDryHallGroup,
    0.018,
    0.11,
    CD_RECESS_DEPTH,
    CD_HALF_W - 0.009,
    0.055,
    cdRecessCenterZ,
    neroMarbleMat,
    'cd_dry_social_hall_baseboard_east',
    false,
    true
  );

  for (const [rcx, rcz, rtag] of [
    [-CD_HALF_W - CD_WALL_THICKNESS * 0.5, CD_RECESS_MAX_Z + CD_WALL_THICKNESS * 0.5, 'sw_ext'],
    [CD_HALF_W + CD_WALL_THICKNESS * 0.5, CD_RECESS_MAX_Z + CD_WALL_THICKNESS * 0.5, 'se_ext'],
  ] as const) {
    const rSeal = addBox(
      cdDryHallGroup,
      CD_WALL_THICKNESS + CD_CORNER_OVERLAP,
      wallFullH + 0.08,
      CD_WALL_THICKNESS + CD_CORNER_OVERLAP,
      rcx,
      wallCenterY,
      rcz,
      exteriorSealerMat,
      `cd_dry_social_hall_corner_seal_${rtag}`,
      false,
      false
    );
    rSeal.raycast = () => {};
  }

  const cdDryHallLight = new THREE.PointLight(0xfff1d6, 1.15, 8.5, 1.5);
  cdDryHallLight.name = 'cd_dry_social_hall_ceiling_light';
  cdDryHallLight.position.set(0, CD_ROOM_HEIGHT - 0.24, cdRecessCenterZ);
  cdDryHallGroup.add(cdDryHallLight);
  // #endregion

  // Parede Oeste (-X) com Esquadria Panoramica do Mirante da Cobertura
  const westOuterMinZ = -CD_HALF_D - CD_WALL_THICKNESS - CD_CORNER_OVERLAP;
  const westOuterMaxZ = CD_HALF_D + CD_WALL_THICKNESS + CD_CORNER_OVERLAP;
  const westNorthPierD = cdWinMinZ - westOuterMinZ;
  const westSouthPierD = westOuterMaxZ - cdWinMaxZ;
  const winApronH = CD_WIN_SILL_Y + 0.04;
  const winHeaderH = CD_ROOM_HEIGHT + 0.06 - CD_WIN_HEAD_Y;

  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    wallFullH,
    westNorthPierD,
    westX,
    wallCenterY,
    westOuterMinZ + westNorthPierD * 0.5,
    wallMat,
    'cd_wall_west_north_pier'
  );
  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    wallFullH,
    westSouthPierD,
    westX,
    wallCenterY,
    cdWinMaxZ + westSouthPierD * 0.5,
    wallMat,
    'cd_wall_west_south_pier'
  );
  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    winApronH,
    CD_WIN_WIDTH + 0.04,
    westX,
    -0.04 + winApronH * 0.5,
    CD_WIN_CENTER_Z,
    wallMat,
    'cd_wall_west_window_apron'
  );
  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    winHeaderH,
    CD_WIN_WIDTH + 0.04,
    westX,
    CD_WIN_HEAD_Y + winHeaderH * 0.5,
    CD_WIN_CENTER_Z,
    wallMat,
    'cd_wall_west_window_header'
  );

  // Parede Leste (+X) com abertura da Porta Pivotante Social da Cobertura
  const eastOuterMinZ = -CD_HALF_D - CD_WALL_THICKNESS - CD_CORNER_OVERLAP;
  const eastOuterMaxZ = CD_HALF_D + CD_WALL_THICKNESS + CD_CORNER_OVERLAP;
  const eastNorthPierD = cdDoorMinZ - eastOuterMinZ;
  const eastSouthPierD = eastOuterMaxZ - cdDoorMaxZ;
  const doorHeaderH = CD_ROOM_HEIGHT + 0.06 - CD_DOOR_HEIGHT;

  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    wallFullH,
    eastNorthPierD,
    eastX,
    wallCenterY,
    eastOuterMinZ + eastNorthPierD * 0.5,
    wallMat,
    'cd_wall_east_north_pier'
  );
  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    wallFullH,
    eastSouthPierD,
    eastX,
    wallCenterY,
    cdDoorMaxZ + eastSouthPierD * 0.5,
    wallMat,
    'cd_wall_east_south_pier'
  );
  addBox(
    wallsGroup,
    CD_WALL_THICKNESS,
    doorHeaderH,
    CD_DOOR_WIDTH + 0.04,
    eastX,
    CD_DOOR_HEIGHT + doorHeaderH * 0.5,
    CD_DOOR_CENTER_Z,
    wallMat,
    'cd_wall_east_door_header'
  );

  // Pilares externos de travamento de quina (vedacao 100% contra frestas nas 4 quinas)
  const cornerPostSize = CD_WALL_THICKNESS + CD_CORNER_OVERLAP;
  const cornerCoords: readonly [number, number, string][] = [
    [-CD_HALF_W - cornerPostSize * 0.5 + 0.01, -CD_HALF_D - cornerPostSize * 0.5 + 0.01, 'nw'],
    [CD_HALF_W + cornerPostSize * 0.5 - 0.01, -CD_HALF_D - cornerPostSize * 0.5 + 0.01, 'ne'],
    [-CD_HALF_W - cornerPostSize * 0.5 + 0.01, CD_HALF_D + cornerPostSize * 0.5 - 0.01, 'sw'],
    [CD_HALF_W + cornerPostSize * 0.5 - 0.01, CD_HALF_D + cornerPostSize * 0.5 - 0.01, 'se'],
  ];
  for (let i = 0; i < cornerCoords.length; i++) {
    const [cx, cz, tag] = cornerCoords[i];
    const post = addBox(
      wallsGroup,
      cornerPostSize,
      wallFullH + 0.08,
      cornerPostSize,
      cx,
      wallCenterY,
      cz,
      exteriorSealerMat,
      `cd_corner_seal_${tag}`,
      false,
      false
    );
    post.raycast = () => {};
  }

  // =========================================================================
  // 2. FORRO DE GESSO SANCA DUPLEX + GALERIA MEZANINO SUPERIOR + PENDENTES ESCULTURAIS
  // =========================================================================
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'cd_duplex_ceiling_and_mezzanine_gallery';
  group.add(ceilingGroup);

  addBox(
    ceilingGroup,
    wallSpanW + 0.14,
    0.16,
    wallSpanD + 0.14,
    0,
    CD_ROOM_HEIGHT + 0.08,
    0,
    ceilingMat,
    'cd_ceiling_main_slab',
    false,
    true
  );

  // Sanca perimetral iluminada com fita de LED quente embutida no teto da cobertura
  const coveInset = 0.36;
  const coveH = 0.08;
  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH,
    coveH,
    coveInset,
    0,
    CD_ROOM_HEIGHT - coveH * 0.5,
    -CD_HALF_D + coveInset * 0.5,
    ceilingMat,
    'cd_cove_drop_north',
    false,
    true
  );
  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH,
    coveH,
    coveInset,
    0,
    CD_ROOM_HEIGHT - coveH * 0.5,
    CD_HALF_D - coveInset * 0.5,
    ceilingMat,
    'cd_cove_drop_south',
    false,
    true
  );
  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH - coveInset * 2,
    0.014,
    0.024,
    0,
    CD_ROOM_HEIGHT - 0.025,
    -CD_HALF_D + coveInset + 0.01,
    warmLedCoveMat,
    'cd_cove_led_north',
    false,
    false
  );
  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH - coveInset * 2,
    0.014,
    0.024,
    0,
    CD_ROOM_HEIGHT - 0.025,
    CD_HALF_D - coveInset - 0.01,
    warmLedCoveMat,
    'cd_cove_led_south',
    false,
    false
  );

  // Passarela / Galeria do 2º pavimento do Duplex ao longo da parede Norte (y = 2.18m, livre para caminhada embaixo)
  const galleryD = 0.86;
  const galleryZ = -CD_HALF_D + galleryD * 0.5;
  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH - 0.08,
    0.14,
    galleryD,
    0,
    CD_MEZZANINE_FLOOR_Y,
    galleryZ,
    walnutWoodMat,
    'cd_duplex_upper_mezzanine_deck'
  );
  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH - 0.08,
    0.028,
    0.028,
    0,
    CD_MEZZANINE_FLOOR_Y - 0.075,
    -CD_HALF_D + galleryD,
    brushedBrassMat,
    'cd_duplex_mezzanine_brass_trim',
    false,
    false
  );
  // Guarda-corpo de vidro temperado + corrimao de latão escovado na galeria superior do duplex
  const upperRailH = 0.92;
  const upperGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CD_ROOM_WIDTH - 0.24, upperRailH, 0.016)),
    balustradeGlassMat
  );
  upperGlass.name = 'cd_duplex_upper_glass_balustrade';
  upperGlass.position.set(
    0,
    CD_MEZZANINE_FLOOR_Y + 0.07 + upperRailH * 0.5,
    -CD_HALF_D + galleryD - 0.02
  );
  upperGlass.renderOrder = 3;
  ceilingGroup.add(upperGlass);

  addBox(
    ceilingGroup,
    CD_ROOM_WIDTH - 0.20,
    0.028,
    0.036,
    0,
    CD_MEZZANINE_FLOOR_Y + 0.07 + upperRailH + 0.014,
    -CD_HALF_D + galleryD - 0.02,
    brushedBrassMat,
    'cd_duplex_upper_brass_handrail',
    false,
    false
  );

  // Lustre escultural duplo em aneis de latão escovado e LED sobre o centro do Piso 3D
  const chandelierGroup = new THREE.Group();
  chandelierGroup.name = 'cd_sculptural_ring_chandelier';
  chandelierGroup.position.set(-0.15, CD_ROOM_HEIGHT, 0.25);
  ceilingGroup.add(chandelierGroup);

  const outerRingMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.018, 14, 48)),
    brushedBrassMat
  );
  outerRingMesh.rotation.x = Math.PI * 0.5;
  outerRingMesh.position.y = -0.52;
  const innerRingMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.015, 14, 40)),
    warmLedCoveMat
  );
  innerRingMesh.rotation.x = Math.PI * 0.5;
  innerRingMesh.position.y = -0.68;
  chandelierGroup.add(outerRingMesh, innerRingMesh);

  // =========================================================================
  // 3. CAMADA DECLARATIVA E VISUAL DO PISO 3D:
  //    SUB-ETAPA 1: ADESIVO VINILICO 3D
  //    SUB-ETAPA 2: ENCAPSULAMENTO COM RESINA CRISTAL PURA 0% PIGMENTO
  //    (transparent: false, opacity: 1.0, transmission: 0.95 em [0.94, 0.96])
  // =========================================================================
  const floor3DSystemGroup = new THREE.Group();
  floor3DSystemGroup.name = 'cd_floor_3d_vinyl_and_pure_crystal_group';
  group.add(floor3DSystemGroup);

  const vinylW = CD_VINYL_MAX_X - CD_VINYL_MIN_X;
  const vinylD = CD_VINYL_MAX_Z - CD_VINYL_MIN_Z;
  const vinylCenterX = (CD_VINYL_MIN_X + CD_VINYL_MAX_X) * 0.5;
  const vinylCenterZ = (CD_VINYL_MIN_Z + CD_VINYL_MAX_Z) * 0.5;

  const vinyl3DMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(vinylW, vinylD)),
    vinyl3DDecalMat
  );
  vinyl3DMesh.name = 'cd_vinyl_3d_adhesive_layer';
  vinyl3DMesh.rotation.x = -Math.PI * 0.5;
  vinyl3DMesh.position.set(vinylCenterX, CD_VINYL_Y, vinylCenterZ);
  vinyl3DMesh.receiveShadow = true;
  vinyl3DMesh.visible = false;
  vinyl3DMesh.userData.subStepRole = 'vinyl_3d_decal';
  vinyl3DMesh.renderOrder = 1;
  vinyl3DMesh.raycast = () => {};
  floor3DSystemGroup.add(vinyl3DMesh);

  const crystalEncapsulationMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(vinylW, vinylD)),
    crystalEncapsulationMat
  );
  crystalEncapsulationMesh.name = 'cd_pure_crystal_resin_encapsulation_layer';
  crystalEncapsulationMesh.rotation.x = -Math.PI * 0.5;
  crystalEncapsulationMesh.position.set(vinylCenterX, CD_CRYSTAL_RESIN_Y, vinylCenterZ);
  crystalEncapsulationMesh.receiveShadow = true;
  crystalEncapsulationMesh.visible = false;
  crystalEncapsulationMesh.renderOrder = 2;
  crystalEncapsulationMesh.userData.subStepRole = 'pure_crystal_resin_0_pigment';
  crystalEncapsulationMesh.userData.pigmentPercentage = 0;
  crystalEncapsulationMesh.userData.transmission = isMobile ? 0 : crystalSpec.transmission;
  crystalEncapsulationMesh.raycast = () => {};
  floor3DSystemGroup.add(crystalEncapsulationMesh);

  // =========================================================================
  // 4. OBSTACULO SOLIDO 1: ESCADA ESCULTURAL DO DUPLEX (CANTO NOROESTE)
  //    (2.40m x 0.90m = 2.16 m²)
  // =========================================================================
  const stairGroup = new THREE.Group();
  stairGroup.name = 'cd_duplex_floating_staircase_group';
  group.add(stairGroup);

  const stairSpanX = CD_STAIR_MAX_X - CD_STAIR_MIN_X; // 2.40m
  const stairCenterZ = (CD_STAIR_MIN_Z + CD_STAIR_MAX_Z) * 0.5; // -2.55

  // Plinto basal monolitico em marmore Nero Marquina + espinha central inclinada em aco preto fosco
  addBox(
    stairGroup,
    stairSpanX,
    0.16,
    CD_STAIR_MAX_Z - CD_STAIR_MIN_Z,
    (CD_STAIR_MIN_X + CD_STAIR_MAX_X) * 0.5,
    0.08,
    stairCenterZ,
    neroMarbleMat,
    'cd_stair_base_marble_plinth'
  );

  // 10 degraus em balanço de nogueira maciça subindo de leste (-1.45) para oeste (-3.55) ate a galeria
  const stepCount = 10;
  for (let s = 0; s < stepCount; s++) {
    const t = s / (stepCount - 1);
    const sx = CD_STAIR_MAX_X - 0.18 - t * (stairSpanX - 0.36);
    const sy = 0.24 + t * (CD_MEZZANINE_FLOOR_Y - 0.32);
    addBox(
      stairGroup,
      0.28,
      0.055,
      0.76,
      sx,
      sy,
      stairCenterZ,
      walnutWoodMat,
      `cd_stair_floating_tread_${s}`
    );
    addBox(
      stairGroup,
      0.12,
      sy,
      0.14,
      sx,
      sy * 0.5,
      stairCenterZ - 0.18,
      matteBlackSteelMat,
      `cd_stair_spine_stanchion_${s}`
    );
  }

  // Guarda-corpo lateral de vidro temperado da escada
  const stairGlassGuard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(stairSpanX - 0.12, 1.05, 0.016)),
    balustradeGlassMat
  );
  stairGlassGuard.name = 'cd_stair_glass_guardrail';
  stairGlassGuard.position.set(
    (CD_STAIR_MIN_X + CD_STAIR_MAX_X) * 0.5,
    1.18,
    CD_STAIR_MAX_Z - 0.02
  );
  stairGlassGuard.renderOrder = 3;
  stairGroup.add(stairGlassGuard);

  // =========================================================================
  // 5. OBSTACULO SOLIDO 2: BAR GOURMET & ADEGA CLIMATIZADA (CANTO NORDESTE)
  //    (2.40m x 0.70m = 1.68 m²)
  // =========================================================================
  const barGroup = new THREE.Group();
  barGroup.name = 'cd_penthouse_gourmet_wine_bar_group';
  group.add(barGroup);

  const barW = CD_BAR_MAX_X - CD_BAR_MIN_X; // 2.40m
  const barD = CD_BAR_MAX_Z - CD_BAR_MIN_Z; // 0.70m
  const barCenterX = (CD_BAR_MIN_X + CD_BAR_MAX_X) * 0.5; // 2.55
  const barCenterZ = (CD_BAR_MIN_Z + CD_BAR_MAX_Z) * 0.5; // -2.65

  // Balcao inferior em nogueira e marmore Nero Marquina com filete de latão
  addBox(
    barGroup,
    barW,
    CD_BAR_COUNTER_TOP_Y - 0.06,
    barD - 0.04,
    barCenterX,
    (CD_BAR_COUNTER_TOP_Y - 0.06) * 0.5,
    barCenterZ - 0.02,
    walnutWoodMat,
    'cd_bar_lower_walnut_cabinet'
  );
  addBox(
    barGroup,
    barW,
    0.06,
    barD,
    barCenterX,
    CD_BAR_COUNTER_TOP_Y - 0.03,
    barCenterZ,
    neroMarbleMat,
    'cd_bar_nero_marble_countertop'
  );
  addBox(
    barGroup,
    barW - 0.08,
    0.018,
    0.016,
    barCenterX,
    CD_BAR_COUNTER_TOP_Y - 0.09,
    CD_BAR_MAX_Z - 0.01,
    brushedBrassMat,
    'cd_bar_front_brass_inlay',
    false,
    false
  );

  // Torre de Adega Climatizada em vidro e latão no lado direito do bar (x in [2.95, 3.71])
  const wineTowerW = 0.76;
  const wineTowerX = CD_BAR_MAX_X - wineTowerW * 0.5 - 0.04;
  addBox(
    barGroup,
    wineTowerW,
    CD_BAR_TALL_WINE_H - CD_BAR_COUNTER_TOP_Y,
    barD - 0.08,
    wineTowerX,
    CD_BAR_COUNTER_TOP_Y + (CD_BAR_TALL_WINE_H - CD_BAR_COUNTER_TOP_Y) * 0.5,
    barCenterZ - 0.03,
    matteBlackSteelMat,
    'cd_bar_wine_cooler_tower'
  );
  const wineGlassDoor = new THREE.Mesh(
    trackGeo(
      new THREE.BoxGeometry(
        wineTowerW - 0.06,
        CD_BAR_TALL_WINE_H - CD_BAR_COUNTER_TOP_Y - 0.08,
        0.016
      )
    ),
    balustradeGlassMat
  );
  wineGlassDoor.position.set(
    wineTowerX,
    CD_BAR_COUNTER_TOP_Y + (CD_BAR_TALL_WINE_H - CD_BAR_COUNTER_TOP_Y) * 0.5,
    CD_BAR_MAX_Z - 0.04
  );
  wineGlassDoor.renderOrder = 3;
  barGroup.add(wineGlassDoor);

  // =========================================================================
  // 6. OBSTACULO SOLIDO 3: LAREIRA ECOLOGICA LINEAR & TOTEM EM TRAVERTINO (LESTE +X)
  //    (0.55m x 1.80m = 0.99 m²)
  // =========================================================================
  const hearthGroup = new THREE.Group();
  hearthGroup.name = 'cd_architectural_hearth_media_totem_group';
  group.add(hearthGroup);

  const hearthW = CD_HEARTH_MAX_X - CD_HEARTH_MIN_X; // 0.55m
  const hearthD = CD_HEARTH_MAX_Z - CD_HEARTH_MIN_Z; // 1.80m
  const hearthCenterX = (CD_HEARTH_MIN_X + CD_HEARTH_MAX_X) * 0.5; // 3.475
  const hearthCenterZ = (CD_HEARTH_MIN_Z + CD_HEARTH_MAX_Z) * 0.5; // -0.20

  // Volume monolitico em travertino canelado + nicho linear de bioetanol em aco nero
  addBox(
    hearthGroup,
    hearthW,
    CD_HEARTH_HEIGHT,
    hearthD,
    hearthCenterX,
    CD_HEARTH_HEIGHT * 0.5,
    hearthCenterZ,
    travertineMat,
    'cd_hearth_travertine_monolith'
  );
  addBox(
    hearthGroup,
    0.12,
    0.34,
    hearthD - 0.28,
    CD_HEARTH_MIN_X + 0.05,
    0.64,
    hearthCenterZ,
    matteBlackSteelMat,
    'cd_hearth_firebox_recess'
  );
  addBox(
    hearthGroup,
    0.04,
    0.09,
    hearthD - 0.44,
    CD_HEARTH_MIN_X + 0.02,
    0.56,
    hearthCenterZ,
    hearthFlameEmissiveMat,
    'cd_hearth_bioethanol_linear_flame',
    false,
    false
  );

  // =========================================================================
  // 7. FAIXA DE CONTENCAO COM FITA CREPE RENTE AO PISO (ISOLAMENTO DE RESINA)
  // =========================================================================
  const containmentTapeGroup = new THREE.Group();
  containmentTapeGroup.name = 'cd_containment_masking_tape_group';
  containmentTapeGroup.visible = modeProfile.initialContainmentTapeVisible;
  group.add(containmentTapeGroup);

  for (let i = 0; i < COBERTURA_DUPLEX_CONTAINMENT_TAPE_SEGMENTS.length; i++) {
    const seg = COBERTURA_DUPLEX_CONTAINMENT_TAPE_SEGMENTS[i];
    const tapeMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(seg.widthM, seg.depthM)),
      crepeTapeMat
    );
    tapeMesh.name = seg.id;
    tapeMesh.rotation.x = -Math.PI * 0.5;
    tapeMesh.position.set(
      (seg.minX + seg.maxX) * 0.5,
      seg.y,
      (seg.minZ + seg.maxZ) * 0.5
    );
    tapeMesh.receiveShadow = true;
    tapeMesh.castShadow = false;
    tapeMesh.raycast = () => {};
    containmentTapeGroup.add(tapeMesh);
  }

  // =========================================================================
  // 8. ESQUADRIA PANORAMICA DO MIRANTE + CAIXA EXTERNA SELADA (PAREDE OESTE -X)
  //    Com 5 faces opacas selando o panorama skyline (ZERO vazamento de fundo).
  // =========================================================================
  const windowGroup = new THREE.Group();
  windowGroup.name = 'cd_panoramic_skyline_glazing_group';
  windowGroup.position.set(-CD_HALF_W, CD_WIN_SILL_Y, CD_WIN_CENTER_Z);
  group.add(windowGroup);

  addBox(
    windowGroup,
    CD_WALL_THICKNESS + 0.08,
    0.038,
    CD_WIN_WIDTH + 0.12,
    -CD_WALL_THICKNESS * 0.5,
    -0.016,
    0,
    neroMarbleMat,
    'cd_win_marble_sill'
  );

  const winFrameD = 0.086;
  const winBarT = 0.040;
  const frameCenterX = -CD_WALL_THICKNESS * 0.5;
  addBox(windowGroup, winFrameD, winBarT, CD_WIN_WIDTH, frameCenterX, winBarT * 0.5, 0, matteBlackSteelMat, 'cd_win_frame_bottom');
  addBox(windowGroup, winFrameD, winBarT, CD_WIN_WIDTH, frameCenterX, CD_WIN_HEIGHT - winBarT * 0.5, 0, matteBlackSteelMat, 'cd_win_frame_top');
  addBox(windowGroup, winFrameD, CD_WIN_HEIGHT, winBarT, frameCenterX, CD_WIN_HEIGHT * 0.5, -CD_WIN_WIDTH * 0.5 + winBarT * 0.5, matteBlackSteelMat, 'cd_win_frame_north');
  addBox(windowGroup, winFrameD, CD_WIN_HEIGHT, winBarT, frameCenterX, CD_WIN_HEIGHT * 0.5, CD_WIN_WIDTH * 0.5 - winBarT * 0.5, matteBlackSteelMat, 'cd_win_frame_south');

  const innerWinSpanW = CD_WIN_WIDTH - winBarT * 2;
  const sashW = innerWinSpanW * 0.5 + 0.036;
  const sashH = CD_WIN_HEIGHT - winBarT * 2 - 0.008;
  const sashBar = 0.032;

  const buildPenthouseSash = (name: string, withBrassPull: boolean): THREE.Group => {
    const sash = new THREE.Group();
    sash.name = name;
    addBox(sash, 0.026, sashBar, sashW, 0, -sashH * 0.5 + sashBar * 0.5, 0, matteBlackSteelMat, `${name}_bot`);
    addBox(sash, 0.026, sashBar, sashW, 0, sashH * 0.5 - sashBar * 0.5, 0, matteBlackSteelMat, `${name}_top`);
    addBox(sash, 0.026, sashH, sashBar, 0, 0, -sashW * 0.5 + sashBar * 0.5, matteBlackSteelMat, `${name}_n`);
    addBox(sash, 0.026, sashH, sashBar, 0, 0, sashW * 0.5 - sashBar * 0.5, matteBlackSteelMat, `${name}_s`);

    const glassMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(sashW - sashBar * 2, sashH - sashBar * 2)),
      windowGlassMat
    );
    glassMesh.name = `${name}_glass`;
    glassMesh.rotation.y = Math.PI * 0.5;
    glassMesh.renderOrder = 3;
    sash.add(glassMesh);

    if (withBrassPull) {
      addBox(sash, 0.020, 0.24, 0.020, 0.020, -0.15, sashW * 0.5 - sashBar * 0.5, brushedBrassMat, `${name}_brass_pull`, false, false);
    }
    return sash;
  };

  const fixedSashZ = -innerWinSpanW * 0.25 + 0.010;
  const fixedSash = buildPenthouseSash('cd_win_sash_fixed_north', false);
  fixedSash.position.set(frameCenterX - 0.018, CD_WIN_HEIGHT * 0.5, fixedSashZ);
  windowGroup.add(fixedSash);

  const closedSlidingSashZ = innerWinSpanW * 0.25 - 0.010;
  const openSlidingSashZ = fixedSashZ + 0.14;
  const slidingSashGroup = buildPenthouseSash('cd_win_sash_sliding_south', true);
  slidingSashGroup.position.set(frameCenterX + 0.018, CD_WIN_HEIGHT * 0.5, openSlidingSashZ);
  windowGroup.add(slidingSashGroup);

  // Caixa externa selada atras da esquadria panoramica (5 faces opacas => ZERO vazamento de fundo)
  const lightBoxW = CD_WIN_WIDTH + 0.56;
  const lightBoxH = CD_WIN_HEIGHT + 0.48;
  const lightBoxD = 0.42;
  const lightBoxBackX = -CD_WALL_THICKNESS - lightBoxD;

  const skyPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(lightBoxW, lightBoxH)),
    windowBackdropMat
  );
  skyPlane.name = 'cd_win_skyline_panorama_backdrop';
  skyPlane.rotation.y = Math.PI * 0.5;
  skyPlane.position.set(lightBoxBackX + 0.01, CD_WIN_HEIGHT * 0.5, 0);
  skyPlane.raycast = () => {};
  windowGroup.add(skyPlane);

  const lbBackSeal = addBox(windowGroup, 0.04, lightBoxH + 0.08, lightBoxW + 0.08, lightBoxBackX - 0.02, CD_WIN_HEIGHT * 0.5, 0, exteriorSealerMat, 'cd_win_lightbox_back_seal', false, false);
  const lbTopSeal = addBox(windowGroup, lightBoxD + 0.06, 0.04, lightBoxW + 0.08, -CD_WALL_THICKNESS - lightBoxD * 0.5, CD_WIN_HEIGHT * 0.5 + lightBoxH * 0.5, 0, exteriorSealerMat, 'cd_win_lightbox_top_seal', false, false);
  const lbBotSeal = addBox(windowGroup, lightBoxD + 0.06, 0.04, lightBoxW + 0.08, -CD_WALL_THICKNESS - lightBoxD * 0.5, CD_WIN_HEIGHT * 0.5 - lightBoxH * 0.5, 0, exteriorSealerMat, 'cd_win_lightbox_bot_seal', false, false);
  const lbNorthSeal = addBox(windowGroup, lightBoxD + 0.06, lightBoxH + 0.08, 0.04, -CD_WALL_THICKNESS - lightBoxD * 0.5, CD_WIN_HEIGHT * 0.5, -lightBoxW * 0.5, exteriorSealerMat, 'cd_win_lightbox_north_seal', false, false);
  const lbSouthSeal = addBox(windowGroup, lightBoxD + 0.06, lightBoxH + 0.08, 0.04, -CD_WALL_THICKNESS - lightBoxD * 0.5, CD_WIN_HEIGHT * 0.5, lightBoxW * 0.5, exteriorSealerMat, 'cd_win_lightbox_south_seal', false, false);
  lbBackSeal.raycast = () => {};
  lbTopSeal.raycast = () => {};
  lbBotSeal.raycast = () => {};
  lbNorthSeal.raycast = () => {};
  lbSouthSeal.raycast = () => {};


  // =========================================================================
  // 9. PORTA PIVOTANTE SOCIAL EM NOGUEIRA & LATAO (PAREDE LESTE +X) + VEDACAO
  // =========================================================================
  const doorGroup = new THREE.Group();
  doorGroup.name = 'cd_social_pivot_door_group';
  doorGroup.position.set(CD_HALF_W, 0, CD_DOOR_CENTER_Z);
  group.add(doorGroup);

  const sdFrameT = 0.046;
  addBox(doorGroup, CD_WALL_THICKNESS + 0.014, CD_DOOR_HEIGHT, sdFrameT, CD_WALL_THICKNESS * 0.5, CD_DOOR_HEIGHT * 0.5, -CD_DOOR_WIDTH * 0.5 + sdFrameT * 0.5, matteBlackSteelMat, 'cd_door_jamb_n');
  addBox(doorGroup, CD_WALL_THICKNESS + 0.014, CD_DOOR_HEIGHT, sdFrameT, CD_WALL_THICKNESS * 0.5, CD_DOOR_HEIGHT * 0.5, CD_DOOR_WIDTH * 0.5 - sdFrameT * 0.5, matteBlackSteelMat, 'cd_door_jamb_s');
  addBox(doorGroup, CD_WALL_THICKNESS + 0.014, sdFrameT, CD_DOOR_WIDTH, CD_WALL_THICKNESS * 0.5, CD_DOOR_HEIGHT - sdFrameT * 0.5, 0, matteBlackSteelMat, 'cd_door_jamb_top');

  const dLeafW = CD_DOOR_WIDTH - sdFrameT * 2;
  const dLeafH = CD_DOOR_HEIGHT - sdFrameT - 0.008;
  addBox(doorGroup, 0.052, dLeafH, dLeafW, 0.048, dLeafH * 0.5 + 0.006, 0, walnutWoodMat, 'cd_door_pivot_walnut_leaf');
  addBox(doorGroup, 0.024, 1.18, 0.024, -0.012, 1.16, -dLeafW * 0.34, brushedBrassMat, 'cd_door_brass_vertical_pull');

  const doorThreshold = addBox(
    doorGroup,
    0.16,
    0.005,
    CD_DOOR_WIDTH,
    0.02,
    0.0025,
    0,
    thresholdStoneMat,
    'cd_door_stone_threshold',
    false,
    true
  );
  doorThreshold.raycast = () => {};

  const doorBackSeal = addBox(
    doorGroup,
    0.04,
    CD_DOOR_HEIGHT + 0.20,
    CD_DOOR_WIDTH + 0.20,
    CD_WALL_THICKNESS + 0.02,
    (CD_DOOR_HEIGHT + 0.20) * 0.5 - 0.04,
    0,
    exteriorSealerMat,
    'cd_door_back_seal',
    false,
    false
  );
  doorBackSeal.raycast = () => {};

  // =========================================================================
  // 10. PARTICULAS PRE-ALOCADAS DE BRILHO SOLAR NA ESQUADRIA PANORAMICA (ZERO-GC)
  // =========================================================================
  const DUST_COUNT = 42;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustBaseY = new Float32Array(DUST_COUNT);
  const dustBaseZ = new Float32Array(DUST_COUNT);
  const dustProgress = new Float32Array(DUST_COUNT);
  const dustSpeed = new Float32Array(DUST_COUNT);
  const dustPhase = new Float32Array(DUST_COUNT);
  const dustRng = createSeededRng(723901);

  for (let i = 0; i < DUST_COUNT; i++) {
    const prog = dustRng();
    const by = CD_WIN_SILL_Y + 0.18 + dustRng() * (CD_WIN_HEIGHT - 0.36);
    const bz = CD_WIN_CENTER_Z - CD_WIN_WIDTH * 0.32 + dustRng() * (CD_WIN_WIDTH * 0.64);
    dustProgress[i] = prog;
    dustBaseY[i] = by;
    dustBaseZ[i] = bz;
    dustSpeed[i] = 0.030 + dustRng() * 0.045;
    dustPhase[i] = dustRng() * Math.PI * 2;

    const i3 = i * 3;
    dustPositions[i3] = -CD_HALF_W + 0.08 + prog * 1.55;
    dustPositions[i3 + 1] = by - prog * 0.18;
    dustPositions[i3 + 2] = bz;
  }

  const dustGeo = trackGeo(new THREE.BufferGeometry());
  const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'cd_window_sunbeam_dust_particles';
  dustPoints.frustumCulled = false;
  dustPoints.raycast = () => {};
  group.add(dustPoints);

  // =========================================================================
  // 11. ILUMINACAO ARQUITETONICA DE COBERTURA DUPLEX ALTO PADRAO (VITRINE 3D)
  // =========================================================================
  const chandelierLight = new THREE.PointLight(0xfff5e4, 1.75, 12.5, 1.42);
  chandelierLight.name = 'cd_chandelier_main_light';
  chandelierLight.position.set(-0.15, CD_ROOM_HEIGHT - 0.55, 0.25);
  group.add(chandelierLight);

  const barAccentLight = new THREE.PointLight(0xffe7ba, 1.15, 7.5, 1.55);
  barAccentLight.name = 'cd_gourmet_bar_accent_light';
  barAccentLight.position.set(barCenterX, 2.05, CD_BAR_MAX_Z + 0.25);
  group.add(barAccentLight);

  const hearthWarmLight = new THREE.PointLight(0xffb470, 1.05, 6.5, 1.65);
  hearthWarmLight.name = 'cd_hearth_warm_glow_light';
  hearthWarmLight.position.set(CD_HEARTH_MIN_X - 0.22, 0.72, hearthCenterZ);
  group.add(hearthWarmLight);

  const panoramicDaylight = new THREE.PointLight(0xe0f2fe, 1.38, 10.5, 1.45);
  panoramicDaylight.name = 'cd_panoramic_skyline_daylight';
  panoramicDaylight.position.set(-CD_HALF_W + 0.75, 1.85, CD_WIN_CENTER_Z);
  group.add(panoramicDaylight);

  // =========================================================================
  // 12. CONTROLE DO ADESIVO VINILICO 3D + RESINA CRISTAL PURA + UPDATE ZERO-GC
  // =========================================================================
  let windowOpenTarget = modeProfile.initialWindowOpen ? 1 : 0;
  let windowOpenProgress = windowOpenTarget;
  let animElapsed = 0;
  let dustVisibility = windowOpenProgress;
  let vinyl3DProgress = 0;
  let crystalEncapsulationProgress = 0;
  let disposed = false;

  slidingSashGroup.position.z =
    closedSlidingSashZ + (openSlidingSashZ - closedSlidingSashZ) * windowOpenProgress;

  const setVinyl3DStickerAppliedProgress = (
    progress01: number,
    presetId?: CoberturaDuplexVinyl3DPresetId
  ) => {
    if (presetId && vinylPresetTextures[presetId] && presetId !== currentVinylPreset) {
      currentVinylPreset = presetId;
      vinyl3DDecalMat.map = vinylPresetTextures[presetId];
      vinyl3DDecalMat.needsUpdate = true;
    }
    vinyl3DProgress = THREE.MathUtils.clamp(
      Number.isFinite(progress01) ? progress01 : 0,
      0,
      1
    );
    vinyl3DMesh.visible = vinyl3DProgress > 0.005;
    vinyl3DDecalMat.opacity = vinyl3DProgress;
    // A rugosidade do vinilico fica mais uniforme conforme é espatulado sem bolhas
    vinyl3DDecalMat.roughness = 0.36 - vinyl3DProgress * 0.12;
  };

  const setPureCrystalEncapsulationProgress = (progress01: number) => {
    crystalEncapsulationProgress = THREE.MathUtils.clamp(
      Number.isFinite(progress01) ? progress01 : 0,
      0,
      1
    );
    crystalEncapsulationMesh.visible = crystalEncapsulationProgress > 0.005;
    // #region Cobertura Duplex Crystal Progress (Desktop Transmission / Mobile Fallback)
    if (isMobile) {
      crystalEncapsulationMat.transparent = true;
      crystalEncapsulationMat.depthWrite = false;
      crystalEncapsulationMat.opacity = THREE.MathUtils.lerp(
        0.08,
        0.16,
        crystalEncapsulationProgress
      );
      crystalEncapsulationMat.transmission = 0;
      crystalEncapsulationMat.roughness = 0.04;
      crystalEncapsulationMat.clearcoat = 1.0;
      crystalEncapsulationMat.clearcoatRoughness = 0.03;
      crystalEncapsulationMat.envMapIntensity = 1.35;
    } else {
      // Preserva rigorosamente transparent: false, opacity: 1.0 e transmission em [0.94, 0.96]
      crystalEncapsulationMat.transparent = false;
      crystalEncapsulationMat.depthWrite = true;
      crystalEncapsulationMat.opacity = 1.0;
      crystalEncapsulationMat.transmission = THREE.MathUtils.lerp(
        crystalSpec.transmissionRange[0],
        crystalSpec.transmissionRange[1],
        crystalEncapsulationProgress
      );
      crystalEncapsulationMat.roughness = THREE.MathUtils.lerp(
        0.045,
        crystalSpec.roughness,
        crystalEncapsulationProgress
      );
      crystalEncapsulationMat.clearcoat = 1.0;
    }
    // #endregion
  };

  const setWindowOpen = (open: boolean) => {
    windowOpenTarget = open ? 1 : 0;
  };

  const setContainmentTapeVisible = (visible: boolean) => {
    containmentTapeGroup.visible = Boolean(visible);
  };

  const updateWindowAnimation = (dt: number, elapsed?: number, isWindowOpen?: boolean) => {
    if (disposed) return;
    syncDuplexVideoPlaybackOnFrame();
    if (typeof isWindowOpen === 'boolean') {
      windowOpenTarget = isWindowOpen ? 1 : 0;
    }

    const safeDt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
    animElapsed += safeDt;
    const waveTime = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : animElapsed;

    if (Math.abs(windowOpenProgress - windowOpenTarget) > 0.0005) {
      if (safeDt > 0) {
        windowOpenProgress = THREE.MathUtils.damp(
          windowOpenProgress,
          windowOpenTarget,
          7.2,
          safeDt
        );
      }
      if (Math.abs(windowOpenProgress - windowOpenTarget) <= 0.0005) {
        windowOpenProgress = windowOpenTarget;
      }
    } else {
      windowOpenProgress = windowOpenTarget;
    }

    slidingSashGroup.position.z =
      closedSlidingSashZ + (openSlidingSashZ - closedSlidingSashZ) * windowOpenProgress;
    panoramicDaylight.intensity = 1.02 + 0.42 * windowOpenProgress;

    // Poeira solar entra suavemente quando a esquadria panoramica esta aberta (Zero-GC)
    const targetDust = windowOpenProgress > 0.03 ? windowOpenProgress : 0;
    dustVisibility =
      safeDt > 0
        ? THREE.MathUtils.damp(dustVisibility, targetDust, 3.6, safeDt)
        : targetDust;

    dustPoints.visible = dustVisibility > 0.015;
    if (dustPoints.visible) {
      dustMat.opacity = 0.22 * dustVisibility;
      if (safeDt > 0) {
        for (let i = 0; i < DUST_COUNT; i++) {
          let prog = dustProgress[i] + dustSpeed[i] * safeDt * (0.45 + 0.55 * dustVisibility);
          if (prog >= 1) prog -= 1;
          dustProgress[i] = prog;

          const ph = dustPhase[i];
          const i3 = i * 3;
          dustPositions[i3] = -CD_HALF_W + 0.08 + prog * 1.55;
          dustPositions[i3 + 1] =
            dustBaseY[i] - prog * 0.18 + Math.sin(waveTime * 0.88 + ph) * 0.022;
          dustPositions[i3 + 2] =
            dustBaseZ[i] + Math.cos(waveTime * 0.76 + ph * 1.25) * 0.028;
        }
        dustPosAttr.needsUpdate = true;
      }
    }
  };

  const getModeProfile = (mode: CustomRoomMode): CoberturaDuplexModeProfile =>
    COBERTURA_DUPLEX_ROOM_CONFIG.modes[mode];

  const getObstacleBoxes = (): readonly THREE.Box3[] => obstacleBoxes;

  const getFloor3DSubStepSpec = (): CoberturaDuplexFloor3DSubStepSpec =>
    COBERTURA_DUPLEX_FLOOR_3D_SUBSTEP_SPEC;

  const getCrystalEncapsulationMaterial = (): THREE.MeshPhysicalMaterial =>
    crystalEncapsulationMat;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeDuplexVideoBackdrop();
    group.removeFromParent();
    group.clear();

    for (let i = 0; i < geometries.length; i++) {
      geometries[i].dispose();
    }
    geometries.length = 0;

    for (let i = 0; i < materials.length; i++) {
      materials[i].dispose();
    }
    materials.length = 0;

    // #region Cobertura Duplex Dispose - Zeramento de CanvasTexture Procedural
    for (let i = 0; i < textures.length; i++) {
      disposeProceduralCanvasTexture(textures[i]);
    }
    textures.length = 0;
    // #endregion
  };

  return {
    group,
    layout: COBERTURA_DUPLEX_ROOM_LAYOUT,
    config: COBERTURA_DUPLEX_ROOM_CONFIG,
    authoritativeBounds: COBERTURA_DUPLEX_AUTHORITATIVE_BOUNDS,
    solidObstacles: COBERTURA_DUPLEX_SOLID_OBSTACLES,
    floorAreaMetrics: COBERTURA_DUPLEX_FLOOR_AREA_METRICS,
    floor3DSubStepSpec: COBERTURA_DUPLEX_FLOOR_3D_SUBSTEP_SPEC,
    containmentTapeSegments: COBERTURA_DUPLEX_CONTAINMENT_TAPE_SEGMENTS,
    getModeProfile,
    getObstacleBoxes,
    getFloor3DSubStepSpec,
    getCrystalEncapsulationMaterial,
    setVinyl3DStickerAppliedProgress,
    setPureCrystalEncapsulationProgress,
    setContainmentTapeVisible,
    setWindowOpen,
    updateWindowAnimation,
    update: updateWindowAnimation,
    dispose,
  };
}

// #endregion

