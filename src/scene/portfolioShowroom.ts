import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { PorcelainFinish, PortfolioViewMode, WallFinish } from '../types.ts';
import {
  applyUvTransformToTexture,
  computeResinGlossPhysicalParams,
  type ShowroomCustomSurfaceTarget,
  type ShowroomCustomTextureSettings,
  type ShowroomLightingPreset,
  type ShowroomRoomPresetId,
} from '../utils/showroomCustomUpload.ts';
import {
  PORTFOLIO_PHOTO_PRESETS,
  getPortfolioPhotoPresetById,
} from './portfolioPhotoPresets.ts';
import { PortfolioHybridPhoto2D } from './portfolioHybridPhoto2D.ts';
import {
  generateMarbleTexture,
  generateOldTileNormalTexture,
  generateOldTileRoughnessTexture,
  generateOldTileTexture,
  generateWoodSlatsTexture,
} from './textures.ts';

export interface PortfolioShowroomController {
  group: THREE.Group;
  setViewMode: (mode: PortfolioViewMode) => void;
  getViewMode: () => PortfolioViewMode;
  setPhotoPreset: (presetId: string) => void;
  getPhotoPresetId: () => string;
  setFinish: (
    finish: PorcelainFinish,
    marbleTextures: Record<string, THREE.CanvasTexture>
  ) => void;
  setWall: (
    wall: WallFinish,
    wallTextures: Record<string, THREE.CanvasTexture>
  ) => void;
  setSplitRatio: (ratio: number) => void;
  setNightMode: (isNight: boolean) => void;
  getNightMode: () => boolean;
  setLightingPreset: (preset: ShowroomLightingPreset) => void;
  getLightingPreset: () => ShowroomLightingPreset;
  setRoomPreset: (preset: ShowroomRoomPresetId) => void;
  getRoomPreset: () => ShowroomRoomPresetId;
  setResinGlossLevel: (gloss01: number) => void;
  getResinGlossLevel: () => number;
  setCustomSurfaceTexture: (
    target: ShowroomCustomSurfaceTarget,
    settings: ShowroomCustomTextureSettings
  ) => void;
  update: (delta: number, elapsedTime: number) => void;
  dispose: () => void;
}

// Normal levemente angulada para o corte "50/50 Antes & Depois" (piso cerâmico antigo à esquerda, epóxi à direita)
const SHOWROOM_SPLIT_NORMAL = new THREE.Vector3(1.0, 0.0, 0.14).normalize();
const SPLIT_NORMAL_LEN = Math.hypot(1.0, 0.14);

function createGraniteCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#363b42';
    ctx.fillRect(0, 0, 512, 512);
    // Grãos minerais sutis de granito São Gabriel / cinza escuro polido
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 0.6 + rand() * 2.1;
      const shade = rand();
      ctx.fillStyle =
        shade > 0.82
          ? 'rgba(185, 194, 206, 0.24)'
          : shade > 0.45
          ? 'rgba(26, 30, 36, 0.34)'
          : 'rgba(110, 118, 128, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLinenCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dfd8cc';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(160, 148, 132, 0.14)' : 'rgba(255, 252, 245, 0.14)';
      ctx.fillRect(0, y, 256, 1.5);
    }
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(148, 136, 120, 0.12)' : 'rgba(255, 250, 242, 0.1)';
      ctx.fillRect(x, 0, 1.5, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowBackdropTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
    if (isNight) {
      skyGrad.addColorStop(0, '#070d1a');
      skyGrad.addColorStop(0.55, '#111d36');
      skyGrad.addColorStop(0.84, '#1d2d4e');
      skyGrad.addColorStop(1, '#0e1729');
    } else {
      skyGrad.addColorStop(0, '#72b8f5');
      skyGrad.addColorStop(0.45, '#b6ddfb');
      skyGrad.addColorStop(0.76, '#ebf5ff');
      skyGrad.addColorStop(1, '#fff6e6');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 1024, 512);

    if (!isNight) {
      // Halo solar luminoso e nuvens suaves
      const sunGrad = ctx.createRadialGradient(760, 115, 16, 760, 115, 240);
      sunGrad.addColorStop(0, 'rgba(255, 253, 242, 0.96)');
      sunGrad.addColorStop(0.32, 'rgba(255, 248, 224, 0.55)');
      sunGrad.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(460, 0, 564, 380);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      const clouds = [
        [180, 120, 110, 26],
        [420, 95, 130, 28],
        [630, 155, 95, 22],
      ];
      for (const [cx, cy, rx, ry] of clouds) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Estrelas sutis no céu noturno
      let s = 913;
      const rand = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 90; i++) {
        const sx = rand() * 1024;
        const sy = rand() * 240;
        const sr = 0.6 + rand() * 1.3;
        ctx.fillStyle = `rgba(226, 238, 255, ${0.25 + rand() * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Horizonte arquitetônico moderno ao fundo (silhueta sutil e elegante)
    const buildings = [
      { x: 20, w: 92, h: 175 },
      { x: 124, w: 74, h: 215 },
      { x: 212, w: 110, h: 155 },
      { x: 340, w: 86, h: 235 },
      { x: 448, w: 120, h: 165 },
      { x: 586, w: 78, h: 205 },
      { x: 682, w: 118, h: 145 },
      { x: 816, w: 94, h: 225 },
      { x: 924, w: 90, h: 170 },
    ];
    for (let idx = 0; idx < buildings.length; idx++) {
      const b = buildings[idx];
      const topY = 512 - b.h;
      ctx.fillStyle = isNight
        ? idx % 2 === 0
          ? '#0c1526'
          : '#111d33'
        : idx % 2 === 0
        ? '#c7d8e8'
        : '#d5e2ee';
      ctx.fillRect(b.x, topY, b.w, b.h);

      // Janelas acesas à noite ou reflexos leves de dia
      const cols = Math.floor((b.w - 14) / 14);
      const rows = Math.floor((b.h - 24) / 16);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hash = (idx * 73 + r * 31 + c * 17) % 11;
          if (isNight) {
            if (hash < 4) {
              ctx.fillStyle =
                hash === 0 ? 'rgba(255, 224, 155, 0.78)' : 'rgba(255, 238, 198, 0.42)';
              ctx.fillRect(b.x + 8 + c * 14, topY + 12 + r * 16, 8, 9);
            }
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
            ctx.fillRect(b.x + 8 + c * 14, topY + 12 + r * 16, 8, 9);
          }
        }
      }
    }

    // Faixa de copa de árvores no térreo distante
    ctx.fillStyle = isNight ? '#0a1618' : '#7ea882';
    for (let x = 0; x < 1024; x += 48) {
      ctx.beginPath();
      ctx.arc(x + 20, 495, 36 + (x % 3) * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAbstractArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f3eee6';
    ctx.fillRect(0, 0, 512, 384);

    // Composição geométrica orgânica contemporânea neutra (areia, linho, freijó, grafite)
    ctx.fillStyle = '#d9cfc1';
    ctx.beginPath();
    ctx.arc(175, 210, 125, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b4875d';
    ctx.beginPath();
    ctx.roundRect(245, 76, 158, 224, 79);
    ctx.fill();

    ctx.strokeStyle = '#333942';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(265, 195, 92, 0.35, Math.PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(86, 286);
    ctx.lineTo(426, 122);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gera um mapa de ambiente PMREM arquitetônico procedural dedicado ao Showroom
 * (janela lateral clara + spots de LED no teto + sanca) para reflexos ultra-nítidos
 * no clearcoat do porcelanato líquido em modo Dia e modo Noite.
 */
function buildShowroomEnvMap(
  renderer: THREE.WebGLRenderer,
  isNight: boolean
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(isNight ? 0x0b1220 : 0xeaf2fb);

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(16, 7.5, 14),
    new THREE.MeshBasicMaterial({
      color: isNight ? 0x161f30 : 0xf4f0e8,
      side: THREE.BackSide,
    })
  );
  envScene.add(shell);

  // Painel luminoso da janela panorâmica na parede direita (+X)
  const windowLightPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.4),
    new THREE.MeshBasicMaterial({
      color: isNight ? 0x213a66 : 0xffffff,
    })
  );
  windowLightPanel.position.set(7.85, 0.3, -0.2);
  windowLightPanel.rotation.y = -Math.PI / 2;
  envScene.add(windowLightPanel);

  // Sanca linear luminosa no teto
  const coveMat = new THREE.MeshBasicMaterial({
    color: isNight ? 0xffe4b8 : 0xfffaf0,
  });
  const coveFront = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 0.32), coveMat);
  coveFront.position.set(0, 3.65, 3.2);
  coveFront.rotation.x = Math.PI / 2;
  const coveBack = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 0.32), coveMat);
  coveBack.position.set(0, 3.65, -3.2);
  coveBack.rotation.x = Math.PI / 2;
  envScene.add(coveFront, coveBack);

  // Grade de spots de LED embutidos no teto (reflexos pontuais nítidos no epóxi via InstancedMesh)
  const spotMat = new THREE.MeshBasicMaterial({
    color: isNight ? 0xfff1d6 : 0xffffff,
  });
  const spotXs = [-4.2, -1.4, 1.4, 4.2];
  const spotZs = [-2.2, 1.8];
  const envSpotGeo = new THREE.CircleGeometry(isNight ? 0.44 : 0.34, 18);
  const envSpotInstanced = new THREE.InstancedMesh(
    envSpotGeo,
    spotMat,
    spotXs.length * spotZs.length
  );
  const envSpotDummy = new THREE.Object3D();
  let envSpotIdx = 0;
  for (const sx of spotXs) {
    for (const sz of spotZs) {
      envSpotDummy.position.set(sx, 3.68, sz);
      envSpotDummy.rotation.set(Math.PI / 2, 0, 0);
      envSpotDummy.scale.set(1, 1, 1);
      envSpotDummy.updateMatrix();
      envSpotInstanced.setMatrixAt(envSpotIdx++, envSpotDummy.matrix);
    }
  }
  envSpotInstanced.instanceMatrix.needsUpdate = true;
  envSpotInstanced.computeBoundingSphere();
  envScene.add(envSpotInstanced);

  // Pendentes quentes sobre a península da cozinha americana
  const pendantMat = new THREE.MeshBasicMaterial({
    color: isNight ? 0xffd28a : 0xfff0d4,
  });
  for (let i = 0; i < 3; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), pendantMat);
    orb.position.set(-4.3 + i * 1.1, 2.2, -2.2);
    envScene.add(orb);
  }

  const rt = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
  return rt.texture;
}

export function createPortfolioShowroom(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl = false,
  camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 100)
): PortfolioShowroomController {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'portfolio_modern_showroom';
  rootGroup.visible = false;

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Dimensões amplas da Sala Ampliada + Cozinha Americana (~45 m²)
  const ROOM_W = 10.6;
  const ROOM_H = 3.15;
  const ROOM_D = 8.4;
  const HALF_W = ROOM_W * 0.5; // 5.3
  const HALF_D = ROOM_D * 0.5; // 4.2
  const BACK_Z = -HALF_D;
  const FRONT_Z = HALF_D;

  // Planos de corte mundiais para "50/50 Antes & Depois" no piso
  let currentCutOffset = -6.2; // Inicia em 100% Showroom (ratio = 0)
  const rightEpoxyPlane = new THREE.Plane(SHOWROOM_SPLIT_NORMAL.clone(), -currentCutOffset);
  const leftBeforePlane = new THREE.Plane(SHOWROOM_SPLIT_NORMAL.clone().negate(), currentCutOffset);

  const syncClipOffset = (offset: number) => {
    currentCutOffset = offset;
    rightEpoxyPlane.constant = -offset;
    leftBeforePlane.constant = offset;
  };

  // Mapas de ambiente PMREM Dia e Noite
  const dayEnvMap = trackTex(buildShowroomEnvMap(renderer, false));
  const nightEnvMap = trackTex(buildShowroomEnvMap(renderer, true));
  let isNightActive = false;

  // Texturas procedurais principais
  const defaultMarbleTex = trackTex(
    generateMarbleTexture('#ffffff', 'rgba(148, 163, 184, 0.28)', 'rgba(212, 175, 55, 0.34)')
  );
  defaultMarbleTex.wrapS = THREE.RepeatWrapping;
  defaultMarbleTex.wrapT = THREE.RepeatWrapping;
  defaultMarbleTex.repeat.set(1.5, 1.25);
  defaultMarbleTex.anisotropy = maxAniso;

  const oldTileTex = trackTex(generateOldTileTexture());
  oldTileTex.wrapS = THREE.RepeatWrapping;
  oldTileTex.wrapT = THREE.RepeatWrapping;
  oldTileTex.repeat.set(3.2, 2.6);
  oldTileTex.anisotropy = maxAniso;

  const oldTileNormalTex = trackTex(generateOldTileNormalTexture());
  oldTileNormalTex.wrapS = THREE.RepeatWrapping;
  oldTileNormalTex.wrapT = THREE.RepeatWrapping;
  oldTileNormalTex.repeat.set(3.2, 2.6);

  const oldTileRoughTex = trackTex(generateOldTileRoughnessTexture());
  oldTileRoughTex.wrapS = THREE.RepeatWrapping;
  oldTileRoughTex.wrapT = THREE.RepeatWrapping;
  oldTileRoughTex.repeat.set(3.2, 2.6);

  const woodSlatsFallbackTex = trackTex(generateWoodSlatsTexture());
  woodSlatsFallbackTex.wrapS = THREE.RepeatWrapping;
  woodSlatsFallbackTex.wrapT = THREE.RepeatWrapping;
  woodSlatsFallbackTex.repeat.set(2.4, 1.1);
  woodSlatsFallbackTex.anisotropy = maxAniso;

  const graniteTex = trackTex(createGraniteCanvasTexture());
  graniteTex.anisotropy = maxAniso;
  const linenTex = trackTex(createLinenCanvasTexture());
  linenTex.anisotropy = maxAniso;
  const dayWindowTex = trackTex(createWindowBackdropTexture(false));
  const nightWindowTex = trackTex(createWindowBackdropTexture(true));
  const abstractArtTex = trackTex(createAbstractArtTexture());

  // =========================================================================
  // 1. ILUMINAÇÃO ARQUITETÔNICA (DIA SOLAR + NOITE LED)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0xe3d8c9, 1.18);
  hemiLight.position.set(0, ROOM_H + 1, 0);
  rootGroup.add(hemiLight);

  const sunDirLight = new THREE.DirectionalLight(0xfff7e6, 2.95);
  sunDirLight.position.set(7.8, 4.6, 2.4);
  sunDirLight.target.position.set(-0.6, 0.0, -0.4);
  sunDirLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunDirLight.shadow.mapSize.width = 2048;
    sunDirLight.shadow.mapSize.height = 2048;
    sunDirLight.shadow.camera.near = 0.5;
    sunDirLight.shadow.camera.far = 22;
    sunDirLight.shadow.camera.left = -6.8;
    sunDirLight.shadow.camera.right = 6.8;
    sunDirLight.shadow.camera.top = 6.0;
    sunDirLight.shadow.camera.bottom = -6.0;
    sunDirLight.shadow.bias = -0.0004;
    sunDirLight.shadow.normalBias = 0.022;
  }
  rootGroup.add(sunDirLight, sunDirLight.target);

  // Luz de preenchimento suave do lado oposto (evita sombras duras demais)
  const fillLight = new THREE.DirectionalLight(0xdcebff, 0.72);
  fillLight.position.set(-5.2, 2.8, 3.6);
  fillLight.target.position.set(0.5, 0.4, -1.0);
  rootGroup.add(fillLight, fillLight.target);

  // Painel de área luminoso da janela panorâmica (pula em software WebGL conforme diretriz)
  let windowAreaLight: THREE.RectAreaLight | null = null;
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    windowAreaLight = new THREE.RectAreaLight(0xfff9ee, 6.2, 4.6, 2.25);
    windowAreaLight.position.set(HALF_W - 0.08, 1.52, -0.25);
    windowAreaLight.lookAt(-1.2, 0.45, -0.25);
    rootGroup.add(windowAreaLight);
  }

  // Spots de LED no teto + pendentes sobre a cozinha americana
  const ceilingLedLightCenter = new THREE.PointLight(0xfff0d4, 1.35, 13, 1.6);
  ceilingLedLightCenter.position.set(0.6, ROOM_H - 0.25, 0.2);
  rootGroup.add(ceilingLedLightCenter);

  const kitchenPendantLight = new THREE.PointLight(0xffdfb0, 1.25, 9.5, 1.7);
  kitchenPendantLight.position.set(-2.9, 2.05, -2.0);
  rootGroup.add(kitchenPendantLight);

  const livingAccentLight = new THREE.PointLight(0xffe9c7, 0.95, 10.5, 1.7);
  livingAccentLight.position.set(-2.4, ROOM_H - 0.28, 1.35);
  rootGroup.add(livingAccentLight);

  // =========================================================================
  // 2. ARQUITETURA LIMPA: PAREDES, PAINEL RIPADO 3D, CORTINA ONDULADA E SANCA LED
  // =========================================================================
  const mainWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f1ec,
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      ior: 1.52,
      envMap: dayEnvMap,
      envMapIntensity: 0.55,
    })
  );

  // Parede 3D de Destaque (Fundo) com acabamento físico encapsulado (clearcoat espelhado)
  const accentWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f1ec,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.015,
      reflectivity: 0.95,
      ior: 1.56,
      envMap: dayEnvMap,
      envMapIntensity: 1.45,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfaf9f6,
      roughness: 0.85,
      metalness: 0.0,
      envMap: dayEnvMap,
      envMapIntensity: 0.22,
    })
  );

  const baseboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f4f0,
      roughness: 0.38,
      metalness: 0.04,
      envMap: dayEnvMap,
      envMapIntensity: 0.45,
    })
  );

  // Parede de Fundo / Parede 3D de Destaque (z = BACK_Z)
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)),
    accentWallMat
  );
  backWall.position.set(0, ROOM_H * 0.5, BACK_Z);
  backWall.receiveShadow = true;
  rootGroup.add(backWall);

  // Parede Esquerda (x = -HALF_W)
  const leftWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)),
    mainWallMat
  );
  leftWall.position.set(-HALF_W, ROOM_H * 0.5, 0);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  rootGroup.add(leftWall);

  // Parede Frontal traseira à câmera (fecha o reflexo do Reflector para não aparecer vazio)
  const frontWall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)),
    mainWallMat
  );
  frontWall.position.set(0, ROOM_H * 0.5, FRONT_Z);
  frontWall.rotation.y = Math.PI;
  rootGroup.add(frontWall);

  // Parede Direita com vão amplo para Janela Panorâmica (z de -2.65 a +2.15, y de 0.35 a 2.72)
  const WIN_Z_MIN = -2.65;
  const WIN_Z_MAX = 2.15;
  const WIN_Y_MIN = 0.35;
  const WIN_Y_MAX = 2.72;
  const WIN_W = WIN_Z_MAX - WIN_Z_MIN; // 4.80m
  const WIN_H = WIN_Y_MAX - WIN_Y_MIN; // 2.37m
  const WIN_CENTER_Z = (WIN_Z_MIN + WIN_Z_MAX) * 0.5;
  const WIN_CENTER_Y = (WIN_Y_MIN + WIN_Y_MAX) * 0.5;

  const addRightWallSegment = (w: number, h: number, y: number, z: number) => {
    const seg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mainWallMat);
    seg.position.set(HALF_W, y, z);
    seg.rotation.y = -Math.PI / 2;
    seg.receiveShadow = true;
    rootGroup.add(seg);
  };
  // Coluna esquerda da janela (fundo)
  addRightWallSegment(WIN_Z_MIN - BACK_Z, ROOM_H, ROOM_H * 0.5, (BACK_Z + WIN_Z_MIN) * 0.5);
  // Coluna direita da janela (frente)
  addRightWallSegment(FRONT_Z - WIN_Z_MAX, ROOM_H, ROOM_H * 0.5, (WIN_Z_MAX + FRONT_Z) * 0.5);
  // Peitoril inferior
  addRightWallSegment(WIN_W, WIN_Y_MIN, WIN_Y_MIN * 0.5, WIN_CENTER_Z);
  // Verga superior
  addRightWallSegment(
    WIN_W,
    ROOM_H - WIN_Y_MAX,
    WIN_Y_MAX + (ROOM_H - WIN_Y_MAX) * 0.5,
    WIN_CENTER_Z
  );

  // Esquadria Arquitetônica de Alumínio Escuro + Vidro + Vista Externa
  const windowGroup = new THREE.Group();
  windowGroup.name = 'showroom_panoramic_window';
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26292e,
      roughness: 0.34,
      metalness: 0.72,
      envMap: dayEnvMap,
      envMapIntensity: 0.9,
    })
  );
  const frameDepth = 0.14;
  const frameThick = 0.055;
  const topFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameDepth, frameThick, WIN_W + 0.08)),
    frameMat
  );
  topFrame.position.set(HALF_W + 0.02, WIN_Y_MAX, WIN_CENTER_Z);
  const bottomSill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.05, WIN_W + 0.14)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe8e4dc,
        roughness: 0.25,
        metalness: 0.05,
        envMap: dayEnvMap,
      })
    )
  );
  bottomSill.position.set(HALF_W - 0.02, WIN_Y_MIN, WIN_CENTER_Z);
  const leftPost = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameDepth, WIN_H + 0.04, frameThick)),
    frameMat
  );
  leftPost.position.set(HALF_W + 0.02, WIN_CENTER_Y, WIN_Z_MIN);
  const rightPost = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameDepth, WIN_H + 0.04, frameThick)),
    frameMat
  );
  rightPost.position.set(HALF_W + 0.02, WIN_CENTER_Y, WIN_Z_MAX);
  windowGroup.add(topFrame, bottomSill, leftPost, rightPost);

  // 2 montantes verticais slim dividindo a janela em 3 grandes folhas de vidro
  for (const frac of [1 / 3, 2 / 3]) {
    const mullion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, WIN_H, 0.036)),
      frameMat
    );
    mullion.position.set(HALF_W + 0.03, WIN_CENTER_Y, WIN_Z_MIN + WIN_W * frac);
    windowGroup.add(mullion);
  }

  // Vista externa da janela (alternada entre Dia ensolarado e Noite urbana)
  const windowBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: dayWindowTex,
      color: 0xffffff,
    })
  );
  const windowBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(WIN_W + 2.2, WIN_H + 1.4)),
    windowBackdropMat
  );
  windowBackdrop.position.set(HALF_W + 0.95, WIN_CENTER_Y + 0.05, WIN_CENTER_Z);
  windowBackdrop.rotation.y = -Math.PI / 2;
  windowGroup.add(windowBackdrop);

  // Cortina de linho translúcido com pregas onduladas reais + trilho arquitetônico
  const curtainRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.032, 0.024, WIN_W + 0.16)),
    frameMat
  );
  curtainRail.position.set(HALF_W - 0.155, ROOM_H - 0.155, WIN_CENTER_Z);
  windowGroup.add(curtainRail);

  const createPleatedCurtainGeo = (width: number, height: number, pleats: number, amp: number) => {
    const geo = new THREE.PlaneGeometry(width, height, 60, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + width * 0.5) / width; // 0..1 ao longo da largura
      const v = (height * 0.5 - pos.getY(i)) / height; // 0 topo -> 1 barra inferior
      const pleatWave = Math.sin(u * Math.PI * 2 * pleats);
      const flare = 0.72 + 0.28 * v; // pregas abrem suavemente em direção ao piso
      const depthWave = pleatWave * amp * flare + Math.sin(u * Math.PI) * 0.015 * v;
      pos.setZ(i, depthWave);
      // Leve recolhimento orgânico na cintura
      pos.setX(i, pos.getX(i) * (1 - 0.04 * Math.sin(v * Math.PI)));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const curtainMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7f3eb,
      map: linenTex,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.58,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(0xffffff),
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: true,
    })
  );

  const curtainHeight = ROOM_H - 0.175; // barra superior sob a sanca -> 1.5 cm acima do piso
  const curtainPanelGeo = createPleatedCurtainGeo(0.92, curtainHeight, 6.5, 0.052);
  for (const cz of [WIN_Z_MIN + 0.36, WIN_Z_MAX - 0.36]) {
    const panel = new THREE.Mesh(curtainPanelGeo, curtainMat);
    panel.position.set(HALF_W - 0.155, 0.015 + curtainHeight * 0.5, cz);
    panel.rotation.y = -Math.PI / 2;
    panel.castShadow = true;
    panel.receiveShadow = true;
    windowGroup.add(panel);
  }
  rootGroup.add(windowGroup);

  // Rodapés limpos ao redor das paredes
  const addBaseboard = (w: number, d: number, x: number, z: number) => {
    const bb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.11, d)), baseboardMat);
    bb.position.set(x, 0.055, z);
    bb.receiveShadow = true;
    rootGroup.add(bb);
  };
  addBaseboard(ROOM_W, 0.025, 0, BACK_Z + 0.012);
  addBaseboard(0.025, ROOM_D, -HALF_W + 0.012, 0);
  addBaseboard(0.025, ROOM_D, HALF_W - 0.012, 0);

  // Teto com Sanca Rebaixada e Grade de Spots de LED Embutidos
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'showroom_ceiling_architecture';
  const mainCeiling = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    ceilingMat
  );
  mainCeiling.position.set(0, ROOM_H, 0);
  mainCeiling.rotation.x = Math.PI / 2;
  ceilingGroup.add(mainCeiling);

  // Moldura de gesso perimetral formando a sanca iluminada
  const trayDropH = 0.14;
  const trayBorderW = 0.95;
  const addTrayBand = (w: number, d: number, x: number, z: number) => {
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, trayDropH, d)), ceilingMat);
    band.position.set(x, ROOM_H - trayDropH * 0.5, z);
    ceilingGroup.add(band);
  };
  addTrayBand(ROOM_W, trayBorderW, 0, BACK_Z + trayBorderW * 0.5);
  addTrayBand(ROOM_W, trayBorderW, 0, FRONT_Z - trayBorderW * 0.5);
  addTrayBand(trayBorderW, ROOM_D - trayBorderW * 2, -HALF_W + trayBorderW * 0.5, 0);
  addTrayBand(trayBorderW, ROOM_D - trayBorderW * 2, HALF_W - trayBorderW * 0.5, 0);

  // Fitas de LED da sanca (brilham intensamente à noite e refletem no epóxi!)
  const coveLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3dc,
      emissive: new THREE.Color(0xffdfa6),
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  const innerW = ROOM_W - trayBorderW * 2;
  const innerD = ROOM_D - trayBorderW * 2;
  const addCoveStrip = (w: number, d: number, x: number, z: number) => {
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.032, d)), coveLedMat);
    strip.position.set(x, ROOM_H - trayDropH + 0.04, z);
    ceilingGroup.add(strip);
  };
  addCoveStrip(innerW, 0.035, 0, BACK_Z + trayBorderW);
  addCoveStrip(innerW, 0.035, 0, FRONT_Z - trayBorderW);
  addCoveStrip(0.035, innerD, -HALF_W + trayBorderW, 0);
  addCoveStrip(0.035, innerD, HALF_W - trayBorderW, 0);

  // Fita de LED quente embutida no rodapé invertido (paredes de fundo e esquerda — reflexo linear no piso)
  const backBaseLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(ROOM_W - 0.12, 0.014, 0.016)),
    coveLedMat
  );
  backBaseLed.position.set(0, 0.112, BACK_Z + 0.018);
  const leftBaseLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.016, 0.014, ROOM_D - 0.12)),
    coveLedMat
  );
  leftBaseLed.position.set(-HALF_W + 0.018, 0.112, 0);
  rootGroup.add(backBaseLed, leftBaseLed);

  // Painel ripado de madeira freijó/nogueira em relevo real (InstancedMesh) atrás da zona da sala
  const slatWoodCanvas = document.createElement('canvas');
  slatWoodCanvas.width = 256;
  slatWoodCanvas.height = 512;
  const slatCtx = slatWoodCanvas.getContext('2d');
  if (slatCtx) {
    slatCtx.fillStyle = '#9e6b3f';
    slatCtx.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 2) {
      const wave = Math.sin(x * 0.18) * 10 + Math.cos(x * 0.43) * 6;
      slatCtx.fillStyle =
        x % 6 === 0
          ? 'rgba(62, 36, 18, 0.24)'
          : x % 4 === 0
          ? 'rgba(218, 174, 128, 0.14)'
          : 'rgba(110, 68, 34, 0.16)';
      slatCtx.fillRect(x, 0, 2, 512);
      if (x % 16 === 0) {
        slatCtx.strokeStyle = 'rgba(72, 42, 20, 0.22)';
        slatCtx.lineWidth = 1.4;
        slatCtx.beginPath();
        slatCtx.moveTo(x, 0);
        slatCtx.bezierCurveTo(x + wave, 170, x - wave, 340, x + 2, 512);
        slatCtx.stroke();
      }
    }
  }
  const slatWoodTex = trackTex(new THREE.CanvasTexture(slatWoodCanvas));
  slatWoodTex.colorSpace = THREE.SRGBColorSpace;
  slatWoodTex.wrapS = THREE.RepeatWrapping;
  slatWoodTex.wrapT = THREE.RepeatWrapping;
  slatWoodTex.anisotropy = maxAniso;

  const slatPanelBackingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16171b,
      roughness: 0.84,
      metalness: 0.06,
    })
  );
  const slatPanelWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb47f4e,
      map: slatWoodTex,
      roughness: 0.42,
      metalness: 0.04,
      envMap: dayEnvMap,
      envMapIntensity: 0.56,
    })
  );

  const SLAT_PANEL_CENTER_X = 1.95;
  const SLAT_PANEL_W = 2.58;
  const SLAT_PANEL_H = ROOM_H - trayDropH - 0.12;
  const SLAT_PANEL_CENTER_Y = 0.12 + SLAT_PANEL_H * 0.5;

  const slatBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(SLAT_PANEL_W, SLAT_PANEL_H, 0.01)),
    slatPanelBackingMat
  );
  slatBacking.position.set(SLAT_PANEL_CENTER_X, SLAT_PANEL_CENTER_Y, BACK_Z + 0.006);
  slatBacking.receiveShadow = true;
  rootGroup.add(slatBacking);

  const SLAT_COUNT = 42;
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.032, SLAT_PANEL_H - 0.02, 0.022));
  const slatInstanced = new THREE.InstancedMesh(slatGeo, slatPanelWoodMat, SLAT_COUNT);
  slatInstanced.castShadow = true;
  slatInstanced.receiveShadow = true;
  const slatDummy = new THREE.Object3D();
  const slatColor = new THREE.Color();
  const slatSpacing = (SLAT_PANEL_W - 0.08) / (SLAT_COUNT - 1);
  for (let i = 0; i < SLAT_COUNT; i++) {
    const sx = SLAT_PANEL_CENTER_X - (SLAT_PANEL_W - 0.08) * 0.5 + i * slatSpacing;
    slatDummy.position.set(sx, SLAT_PANEL_CENTER_Y, BACK_Z + 0.022);
    slatDummy.rotation.set(0, 0, 0);
    slatDummy.scale.set(1, 1, 1);
    slatDummy.updateMatrix();
    slatInstanced.setMatrixAt(i, slatDummy.matrix);
    const toneShift = 0.92 + ((i * 37) % 11) * 0.016;
    slatColor.setRGB(toneShift, toneShift * 0.98, toneShift * 0.95);
    slatInstanced.setColorAt(i, slatColor);
  }
  slatInstanced.instanceMatrix.needsUpdate = true;
  if (slatInstanced.instanceColor) slatInstanced.instanceColor.needsUpdate = true;
  slatInstanced.computeBoundingSphere();
  rootGroup.add(slatInstanced);

  // Perfis laterais slim e fitas LED quentes embutidas na sanca superior e rodapé do painel ripado
  for (const side of [-1, 1]) {
    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, SLAT_PANEL_H, 0.036)),
      slatPanelBackingMat
    );
    trim.position.set(
      SLAT_PANEL_CENTER_X + side * (SLAT_PANEL_W * 0.5 + 0.01),
      SLAT_PANEL_CENTER_Y,
      BACK_Z + 0.019
    );
    rootGroup.add(trim);
  }
  const slatTopLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(SLAT_PANEL_W - 0.04, 0.022, 0.026)),
    coveLedMat
  );
  slatTopLed.position.set(SLAT_PANEL_CENTER_X, ROOM_H - trayDropH - 0.012, BACK_Z + 0.024);
  const slatBottomLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(SLAT_PANEL_W - 0.04, 0.016, 0.024)),
    coveLedMat
  );
  slatBottomLed.position.set(SLAT_PANEL_CENTER_X, 0.125, BACK_Z + 0.024);
  rootGroup.add(slatTopLed, slatBottomLed);

  // 8 Spots de LED arquitetônicos embutidos (aro alumínio + miolo + difusor emissivo)
  const ledBezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8dce2,
      roughness: 0.26,
      metalness: 0.82,
      envMap: dayEnvMap,
    })
  );
  const ledDiffuserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 1.65,
      roughness: 0.12,
    })
  );
  const ledSpotPositions: Array<[number, number]> = [
    [-3.4, -2.0],
    [-1.1, -2.0],
    [1.3, -2.0],
    [3.5, -2.0],
    [-3.4, 1.35],
    [-1.1, 1.35],
    [1.3, 1.35],
    [3.5, 1.35],
  ];
  const spotBezelGeo = trackGeo(new THREE.CylinderGeometry(0.118, 0.124, 0.014, 24));
  const spotBaffleGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.008, 10, 24));
  const spotDiffuserGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 24));
  const spotBaffleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22262c,
      roughness: 0.55,
      metalness: 0.35,
    })
  );

  const spotCount = ledSpotPositions.length;
  const spotBezelInstanced = new THREE.InstancedMesh(spotBezelGeo, ledBezelMat, spotCount);
  const spotBaffleInstanced = new THREE.InstancedMesh(spotBaffleGeo, spotBaffleMat, spotCount);
  const spotDiffuserInstanced = new THREE.InstancedMesh(spotDiffuserGeo, ledDiffuserMat, spotCount);
  const spotDummy = new THREE.Object3D();

  for (let i = 0; i < spotCount; i++) {
    const [sx, sz] = ledSpotPositions[i];
    spotDummy.position.set(sx, ROOM_H - 0.008, sz);
    spotDummy.rotation.set(0, 0, 0);
    spotDummy.scale.set(1, 1, 1);
    spotDummy.updateMatrix();
    spotBezelInstanced.setMatrixAt(i, spotDummy.matrix);

    spotDummy.position.set(sx, ROOM_H - 0.013, sz);
    spotDummy.rotation.set(Math.PI / 2, 0, 0);
    spotDummy.updateMatrix();
    spotBaffleInstanced.setMatrixAt(i, spotDummy.matrix);

    spotDummy.position.set(sx, ROOM_H - 0.011, sz);
    spotDummy.rotation.set(0, 0, 0);
    spotDummy.updateMatrix();
    spotDiffuserInstanced.setMatrixAt(i, spotDummy.matrix);
  }
  spotBezelInstanced.instanceMatrix.needsUpdate = true;
  spotBaffleInstanced.instanceMatrix.needsUpdate = true;
  spotDiffuserInstanced.instanceMatrix.needsUpdate = true;
  spotBezelInstanced.computeBoundingSphere();
  spotBaffleInstanced.computeBoundingSphere();
  spotDiffuserInstanced.computeBoundingSphere();
  ceilingGroup.add(spotBezelInstanced, spotBaffleInstanced, spotDiffuserInstanced);
  rootGroup.add(ceilingGroup);

  // =========================================================================
  // 3. COZINHA AMERICANA INTEGRADA (ILHA CALACATTA, BANQUETAS LATÃO, PENDENTES)
  // =========================================================================
  const kitchenGroup = new THREE.Group();
  kitchenGroup.name = 'showroom_american_kitchen';

  const freijoWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa97648,
      roughness: 0.46,
      metalness: 0.04,
      envMap: dayEnvMap,
      envMapIntensity: 0.5,
    })
  );
  const cabinetMdfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e1d8,
      roughness: 0.62,
      metalness: 0.02,
      envMap: dayEnvMap,
      envMapIntensity: 0.38,
    })
  );
  const cabinetGrooveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xafa79b,
      roughness: 0.78,
      metalness: 0.0,
    })
  );
  const graniteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b4048,
      map: graniteTex,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      envMap: dayEnvMap,
      envMapIntensity: 1.55,
    })
  );
  const brushedMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc5b8a5,
      roughness: 0.24,
      metalness: 0.88,
      envMap: dayEnvMap,
      envMapIntensity: 1.2,
    })
  );
  const matteBlackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x20242a,
      roughness: 0.45,
      metalness: 0.55,
      envMap: dayEnvMap,
    })
  );

  // Textura procedural realista de Mármore Calacatta (veios suaves orgânicos cinza-taupe e filamentos dourados)
  const calacattaCanvas = document.createElement('canvas');
  calacattaCanvas.width = 1024;
  calacattaCanvas.height = 1024;
  const calCtx = calacattaCanvas.getContext('2d');
  if (calCtx) {
    const bgGrad = calCtx.createLinearGradient(0, 0, 1024, 1024);
    bgGrad.addColorStop(0, '#fbfaf7');
    bgGrad.addColorStop(0.5, '#f4f1ea');
    bgGrad.addColorStop(1, '#faf8f3');
    calCtx.fillStyle = bgGrad;
    calCtx.fillRect(0, 0, 1024, 1024);

    let cSeed = 8841;
    const cRand = () => {
      cSeed = (cSeed * 1664525 + 1013904223) >>> 0;
      return cSeed / 4294967296;
    };

    // Nuvens minerais translúcidas suaves
    for (let i = 0; i < 24; i++) {
      const cx = cRand() * 1024;
      const cy = cRand() * 1024;
      const cr = 130 + cRand() * 240;
      const cloud = calCtx.createRadialGradient(cx, cy, 10, cx, cy, cr);
      cloud.addColorStop(0, 'rgba(214, 208, 198, 0.16)');
      cloud.addColorStop(0.55, 'rgba(226, 221, 212, 0.08)');
      cloud.addColorStop(1, 'rgba(216, 211, 202, 0)');
      calCtx.fillStyle = cloud;
      calCtx.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
    }

    // Veios orgânicos suaves com curvas quadráticas + aura mineral
    const drawVein = (
      startX: number,
      startY: number,
      angle: number,
      steps: number,
      width: number,
      color: string,
      haloColor?: string
    ) => {
      const pts: Array<[number, number]> = [[startX, startY]];
      let vx = startX;
      let vy = startY;
      let curAngle = angle;
      for (let s = 0; s < steps; s++) {
        curAngle += (cRand() - 0.48) * 0.36;
        const stepLen = 20 + cRand() * 24;
        vx += Math.cos(curAngle) * stepLen;
        vy += Math.sin(curAngle) * stepLen;
        pts.push([vx, vy]);
      }

      const traceCurve = () => {
        calCtx.beginPath();
        calCtx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
          const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
          calCtx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
        }
        const last = pts[pts.length - 1];
        calCtx.lineTo(last[0], last[1]);
      };

      calCtx.lineCap = 'round';
      calCtx.lineJoin = 'round';
      if (haloColor) {
        calCtx.strokeStyle = haloColor;
        calCtx.lineWidth = width * 3.4;
        traceCurve();
        calCtx.stroke();
      }
      calCtx.strokeStyle = color;
      calCtx.lineWidth = width;
      traceCurve();
      calCtx.stroke();
    };

    for (let v = 0; v < 12; v++) {
      const sx = cRand() * 1024;
      const sy = cRand() * 1024;
      const baseAng = 0.42 + (cRand() - 0.5) * 0.42;
      drawVein(
        sx,
        sy,
        baseAng,
        24,
        1.9 + cRand() * 3.0,
        'rgba(132, 128, 122, 0.24)',
        'rgba(190, 184, 174, 0.09)'
      );
      drawVein(
        sx + 10,
        sy - 6,
        baseAng + 0.14,
        18,
        0.85 + cRand() * 1.25,
        'rgba(184, 155, 106, 0.18)'
      );
    }
    for (let f = 0; f < 20; f++) {
      drawVein(
        cRand() * 1024,
        cRand() * 1024,
        0.38 + (cRand() - 0.5) * 0.85,
        14,
        0.65 + cRand() * 0.85,
        'rgba(152, 147, 140, 0.14)'
      );
    }
  }
  const calacattaTex = trackTex(new THREE.CanvasTexture(calacattaCanvas));
  calacattaTex.colorSpace = THREE.SRGBColorSpace;
  calacattaTex.wrapS = THREE.RepeatWrapping;
  calacattaTex.wrapT = THREE.RepeatWrapping;
  calacattaTex.repeat.set(1.3, 0.9);
  calacattaTex.anisotropy = maxAniso;

  const calacattaMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: calacattaTex,
      roughness: 0.09,
      metalness: 0.02,
      clearcoat: 0.94,
      clearcoatRoughness: 0.035,
      reflectivity: 0.92,
      ior: 1.54,
      envMap: dayEnvMap,
      envMapIntensity: 1.42,
    })
  );

  const brushedBrassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6b267,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.78,
      envMap: dayEnvMap,
      envMapIntensity: 1.38,
    })
  );

  const darkBoucleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x262426,
      map: linenTex,
      roughness: 0.68,
      metalness: 0.02,
      sheen: 0.52,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0x5e5852),
    })
  );

  const createChamferedSlabGeo = (w: number, h: number, d: number, bevel = 0.008) => {
    const hw = w * 0.5 - bevel;
    const hd = d * 0.5 - bevel;
    const r = Math.min(0.014, hw * 0.2, hd * 0.2);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.005, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 6,
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    return trackGeo(geo);
  };

  // 3A. Ilha / Península de Mármore Calacatta + Soco Recuado com Fita de LED Quente Sutil
  const penX = -3.65;
  const penZ = -2.15;
  const penW = 3.12;
  const penD = 0.84;
  const penH = 0.92;

  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(penW - 0.22, 0.1, penD - 0.22)),
    matteBlackMat
  );
  plinth.position.set(penX - 0.02, 0.05, penZ - 0.045);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  kitchenGroup.add(plinth);

  // Friso metálico discreto + fita de LED quente sutil embutida no recuo inferior (soco)
  const islandToeLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe9c4,
      emissive: new THREE.Color(0xffcf88),
      emissiveIntensity: 0.62,
      roughness: 0.24,
    })
  );
  const islandToeChannel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(penW - 0.18, 0.008, penD - 0.18)),
    brushedBrassMat
  );
  islandToeChannel.position.set(penX - 0.02, 0.104, penZ - 0.04);
  const islandToeLedFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(penW - 0.24, 0.012, 0.016)),
    islandToeLedMat
  );
  islandToeLedFront.position.set(penX - 0.02, 0.098, penZ + penD * 0.5 - 0.135);
  const islandToeLedSide = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.016, 0.012, penD - 0.24)),
    islandToeLedMat
  );
  islandToeLedSide.position.set(penX + penW * 0.5 - 0.135, 0.098, penZ - 0.04);
  kitchenGroup.add(islandToeChannel, islandToeLedFront, islandToeLedSide);

  const cabBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(penW - 0.08, penH - 0.16, penD - 0.14)),
    cabinetMdfMat
  );
  cabBody.position.set(penX, 0.105 + (penH - 0.16) * 0.5, penZ - 0.035);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  kitchenGroup.add(cabBody);

  // Negativo arquitetônico sob o tampo de mármore
  const counterShadowReveal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(penW - 0.07, 0.008, penD - 0.1)),
    matteBlackMat
  );
  counterShadowReveal.position.set(penX - 0.01, penH - 0.06, penZ - 0.02);
  kitchenGroup.add(counterShadowReveal);

  // Portas chanfradas + puxadores finos em latão dourado escovado (geometrias compartilhadas)
  const doorPanelGeo = createChamferedSlabGeo(penW * 0.232, penH - 0.18, 0.022, 0.005);
  const islandDoorSeamGeo = trackGeo(new THREE.BoxGeometry(0.008, penH - 0.19, 0.014));
  const islandHandleGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.01, 0.022));
  for (let i = 0; i < 4; i++) {
    const doorX = penX - penW * 0.365 + i * (penW * 0.24);
    const door = new THREE.Mesh(doorPanelGeo, cabinetMdfMat);
    door.position.set(doorX, 0.105 + (penH - 0.16) * 0.5, penZ + penD * 0.5 - 0.095);
    door.castShadow = true;
    door.receiveShadow = true;
    kitchenGroup.add(door);

    if (i > 0) {
      const seam = new THREE.Mesh(islandDoorSeamGeo, cabinetGrooveMat);
      seam.position.set(doorX - penW * 0.12, 0.48, penZ + penD * 0.5 - 0.092);
      kitchenGroup.add(seam);
    }
    const handle = new THREE.Mesh(islandHandleGeo, brushedBrassMat);
    handle.position.set(doorX, 0.81, penZ + penD * 0.5 - 0.076);
    kitchenGroup.add(handle);
  }

  // Tampo superior chanfrado em Mármore Calacatta + cascata lateral direita até o piso (y = 0)
  const counterTop = new THREE.Mesh(
    createChamferedSlabGeo(penW, 0.056, penD, 0.008),
    calacattaMat
  );
  counterTop.position.set(penX, penH - 0.028, penZ);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  kitchenGroup.add(counterTop);

  const waterfallSide = new THREE.Mesh(
    createChamferedSlabGeo(0.056, penH, penD, 0.006),
    calacattaMat
  );
  waterfallSide.position.set(penX + penW * 0.5 - 0.028, penH * 0.5, penZ);
  waterfallSide.castShadow = true;
  waterfallSide.receiveShadow = true;
  kitchenGroup.add(waterfallSide);

  // Cooktop Vitrocerâmico de Indução com Bocas Compartilhadas (InstancedMesh) na ala esquerda da ilha
  const cooktopGroup = new THREE.Group();
  cooktopGroup.name = 'showroom_vitroceramic_cooktop';
  cooktopGroup.position.set(penX - 0.64, penH + 0.001, penZ - 0.03);

  const cooktopGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e1116,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.018,
      reflectivity: 0.96,
      ior: 1.52,
      envMap: dayEnvMap,
      envMapIntensity: 1.55,
    })
  );
  const cooktopZoneMarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6de,
      roughness: 0.35,
      metalness: 0.2,
      emissive: new THREE.Color(0x525a66),
      emissiveIntensity: 0.25,
    })
  );
  const cooktopLedDotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      emissive: new THREE.Color(0xff421f),
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );

  const cooktopFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.72, 0.006, 0.48)),
    matteBlackMat
  );
  cooktopFrame.position.y = 0.003;
  const cooktopGlass = new THREE.Mesh(
    createChamferedSlabGeo(0.696, 0.009, 0.456, 0.0025),
    cooktopGlassMat
  );
  cooktopGlass.position.y = 0.0055;
  cooktopGlass.receiveShadow = true;
  cooktopGroup.add(cooktopFrame, cooktopGlass);

  // 4 bocas com geometrias compartilhadas via InstancedMesh (anéis externos + cruzetas internas)
  const burnerOuterRingGeo = trackGeo(new THREE.RingGeometry(0.068, 0.074, 32));
  burnerOuterRingGeo.rotateX(-Math.PI / 2);
  const burnerInnerRingGeo = trackGeo(new THREE.RingGeometry(0.022, 0.026, 24));
  burnerInnerRingGeo.rotateX(-Math.PI / 2);

  const burnerSpecs: Array<[number, number, number]> = [
    [-0.175, -0.09, 0.94],
    [-0.175, 0.095, 1.18],
    [0.175, -0.09, 1.15],
    [0.175, 0.095, 0.92],
  ];
  const burnerOuterInstanced = new THREE.InstancedMesh(
    burnerOuterRingGeo,
    cooktopZoneMarkMat,
    burnerSpecs.length
  );
  const burnerInnerInstanced = new THREE.InstancedMesh(
    burnerInnerRingGeo,
    cooktopZoneMarkMat,
    burnerSpecs.length
  );
  const burnerDummy = new THREE.Object3D();
  for (let i = 0; i < burnerSpecs.length; i++) {
    const [bx, bz, bScale] = burnerSpecs[i];
    burnerDummy.position.set(bx, 0.0106, bz);
    burnerDummy.rotation.set(0, 0, 0);
    burnerDummy.scale.set(bScale, 1, bScale);
    burnerDummy.updateMatrix();
    burnerOuterInstanced.setMatrixAt(i, burnerDummy.matrix);
    burnerInnerInstanced.setMatrixAt(i, burnerDummy.matrix);
  }
  burnerOuterInstanced.instanceMatrix.needsUpdate = true;
  burnerInnerInstanced.instanceMatrix.needsUpdate = true;
  burnerOuterInstanced.computeBoundingSphere();
  burnerInnerInstanced.computeBoundingSphere();

  // Controles touch discretos na borda frontal do cooktop (InstancedMesh compartilhado)
  const touchDotGeo = trackGeo(new THREE.CircleGeometry(0.0055, 14));
  touchDotGeo.rotateX(-Math.PI / 2);
  const touchDotInstanced = new THREE.InstancedMesh(touchDotGeo, cooktopLedDotMat, 5);
  for (let i = 0; i < 5; i++) {
    burnerDummy.position.set(-0.08 + i * 0.04, 0.0108, 0.185);
    burnerDummy.rotation.set(0, 0, 0);
    burnerDummy.scale.set(1, 1, 1);
    burnerDummy.updateMatrix();
    touchDotInstanced.setMatrixAt(i, burnerDummy.matrix);
  }
  touchDotInstanced.instanceMatrix.needsUpdate = true;
  touchDotInstanced.computeBoundingSphere();
  cooktopGroup.add(burnerOuterInstanced, burnerInnerInstanced, touchDotInstanced);
  kitchenGroup.add(cooktopGroup);

  // Adereços discretos na extremidade direita da ilha (sem poluir o centro visual)
  const islandTray = new THREE.Mesh(
    createChamferedSlabGeo(0.34, 0.014, 0.22, 0.004),
    freijoWoodMat
  );
  islandTray.position.set(penX + 0.82, penH + 0.007, penZ + 0.04);
  islandTray.castShadow = true;
  islandTray.receiveShadow = true;

  const cruetProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.031, 0.075),
    new THREE.Vector2(0.012, 0.135),
    new THREE.Vector2(0.014, 0.165),
  ];
  const oliveCruet = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(cruetProfile, 20)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2f3b30,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 0.85,
        envMap: dayEnvMap,
      })
    )
  );
  oliveCruet.position.set(penX + 0.74, penH + 0.014, penZ + 0.02);
  oliveCruet.castShadow = true;

  const islandBowlProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.068, 0.035),
    new THREE.Vector2(0.062, 0.048),
    new THREE.Vector2(0.054, 0.046),
    new THREE.Vector2(0.04, 0.012),
    new THREE.Vector2(0.0, 0.012),
  ];
  const islandCeramicBowl = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(islandBowlProfile, 24)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xede7dc, roughness: 0.65, metalness: 0.02 }))
  );
  islandCeramicBowl.position.set(penX + 0.89, penH + 0.014, penZ + 0.05);
  islandCeramicBowl.castShadow = true;
  kitchenGroup.add(islandTray, oliveCruet, islandCeramicBowl);

  // 3 Banquetas altas sofisticadas (assento curvo estofado escuro + estrutura fina em latão dourado escovado)
  const linenMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfd8cc,
      map: linenTex,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.52,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0xf8f4ec),
    })
  );

  // Geometria ergonômica compartilhada do assento curvo e encosto curvo das banquetas
  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.185, 0.015);
  saddleShape.quadraticCurveTo(0, -0.028, 0.185, 0.015);
  saddleShape.quadraticCurveTo(0.205, 0.042, 0.175, 0.058);
  saddleShape.quadraticCurveTo(0, 0.02, -0.175, 0.058);
  saddleShape.quadraticCurveTo(-0.205, 0.042, -0.185, 0.015);
  const stoolSeatGeo = trackGeo(
    new THREE.ExtrudeGeometry(saddleShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 10,
    })
  );
  stoolSeatGeo.center();

  const stoolBackShape = new THREE.Shape();
  stoolBackShape.moveTo(-0.175, 0.06);
  stoolBackShape.quadraticCurveTo(0, 0.135, 0.175, 0.06);
  stoolBackShape.quadraticCurveTo(0.195, 0.085, 0.17, 0.105);
  stoolBackShape.quadraticCurveTo(0, 0.18, -0.17, 0.105);
  stoolBackShape.quadraticCurveTo(-0.195, 0.085, -0.175, 0.06);
  const stoolBackGeo = trackGeo(
    new THREE.ExtrudeGeometry(stoolBackShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 12,
    })
  );
  stoolBackGeo.rotateX(Math.PI / 2);
  stoolBackGeo.center();

  const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.008, 0.64, 12));
  const stoolFootCapGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.012, 0.012, 12));
  const stoolSpineGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 10));
  const stoolFootrestFrontGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.31, 10));
  const stoolFootrestBackGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.31, 10));
  const stoolSideBarGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.295, 10));

  for (const bx of [-4.42, -3.65, -2.88]) {
    const stool = new THREE.Group();
    stool.position.set(bx, 0, penZ + 0.55);
    const seatH = 0.64;

    const legCoords: Array<[number, number, number, number]> = [
      [-0.145, -0.14, 0.06, -0.05],
      [0.145, -0.14, -0.06, -0.05],
      [-0.15, 0.145, 0.06, 0.05],
      [0.15, 0.145, -0.06, 0.05],
    ];
    for (const [lx, lz, rz, rx] of legCoords) {
      const leg = new THREE.Mesh(stoolLegGeo, brushedBrassMat);
      leg.position.set(lx, seatH * 0.5, lz);
      leg.rotation.set(rx, 0, rz);
      leg.castShadow = true;
      const cap = new THREE.Mesh(stoolFootCapGeo, brushedBrassMat);
      cap.position.set(lx * 1.12, 0.006, lz * 1.12);
      stool.add(leg, cap);
    }

    // Aro estrutural + apoio de pés em latão dourado escovado
    const frontFootrest = new THREE.Mesh(stoolFootrestFrontGeo, brushedBrassMat);
    frontFootrest.rotation.z = Math.PI / 2;
    frontFootrest.position.set(0, 0.23, -0.145);
    const backFootrest = new THREE.Mesh(stoolFootrestBackGeo, brushedBrassMat);
    backFootrest.rotation.z = Math.PI / 2;
    backFootrest.position.set(0, 0.23, 0.15);
    for (const sx of [-0.155, 0.155]) {
      const sideBar = new THREE.Mesh(stoolSideBarGeo, brushedBrassMat);
      sideBar.rotation.x = Math.PI / 2;
      sideBar.position.set(sx, 0.23, 0.002);
      stool.add(sideBar);
    }

    // Assento curvo e encosto curvo estofados escuros + hastes traseiras em latão
    const seat = new THREE.Mesh(stoolSeatGeo, darkBoucleMat);
    seat.position.set(0, seatH + 0.025, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;

    const lowBack = new THREE.Mesh(stoolBackGeo, darkBoucleMat);
    lowBack.position.set(0, seatH + 0.17, 0.13);
    lowBack.castShadow = true;

    for (const spX of [-0.09, 0.09]) {
      const spine = new THREE.Mesh(stoolSpineGeo, brushedBrassMat);
      spine.position.set(spX, seatH + 0.09, 0.165);
      spine.rotation.x = 0.1;
      stool.add(spine);
    }
    stool.add(frontFootrest, backFootrest, seat, lowBack);
    kitchenGroup.add(stool);
  }

  // 3B. Bancada de Fundo da Cozinha (Calacatta + Frontão) + Cuba Esculpida + Torneira Gourmet
  const backCounterW = 3.55;
  const backCounterD = 0.62;
  const backCounterX = -3.45;
  const backCounterZ = BACK_Z + backCounterD * 0.5 + 0.02;

  const backCab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(backCounterW, 0.86, backCounterD - 0.04)),
    cabinetMdfMat
  );
  backCab.position.set(backCounterX, 0.43, backCounterZ);
  backCab.castShadow = true;
  backCab.receiveShadow = true;
  const backTop = new THREE.Mesh(
    createChamferedSlabGeo(backCounterW + 0.04, 0.052, backCounterD, 0.007),
    calacattaMat
  );
  backTop.position.set(backCounterX, 0.886, backCounterZ);
  backTop.castShadow = true;
  backTop.receiveShadow = true;
  const backsplash = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(backCounterW + 0.02, 0.46, 0.022)),
    calacattaMat
  );
  backsplash.position.set(backCounterX, 1.14, BACK_Z + 0.022);
  backsplash.receiveShadow = true;
  kitchenGroup.add(backCab, backTop, backsplash);

  // Cuba inox minimalista com borda chanfrada, fundo rebaixado e ralo + Torneira gourmet curva em arco
  const sinkX = backCounterX + 0.25;
  const sinkRim = new THREE.Mesh(
    createChamferedSlabGeo(0.6, 0.008, 0.42, 0.002),
    brushedMetalMat
  );
  sinkRim.position.set(sinkX, 0.914, backCounterZ + 0.02);
  const sinkInnerBasin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.011, 0.36)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4048,
        roughness: 0.34,
        metalness: 0.84,
        envMap: dayEnvMap,
      })
    )
  );
  sinkInnerBasin.position.set(sinkX, 0.916, backCounterZ + 0.02);
  const sinkDrain = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 20)),
    brushedMetalMat
  );
  sinkDrain.position.set(sinkX, 0.9225, backCounterZ + 0.02);

  // Torneira gourmet em arco alto com base, misturador monocomando lateral e ducha retrátil
  const faucetGroup = new THREE.Group();
  faucetGroup.position.set(sinkX, 0.914, backCounterZ - 0.21);
  const faucetBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.014, 20)),
    brushedBrassMat
  );
  faucetBase.position.y = 0.007;
  const faucetColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.018, 0.125, 18)),
    brushedBrassMat
  );
  faucetColumn.position.y = 0.072;
  const faucetLeverNeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.036, 12)),
    brushedBrassMat
  );
  faucetLeverNeck.rotation.z = Math.PI / 2;
  faucetLeverNeck.position.set(0.026, 0.076, 0);
  const faucetLeverBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0055, 0.0045, 0.072, 12)),
    brushedBrassMat
  );
  faucetLeverBar.rotation.x = 0.25;
  faucetLeverBar.position.set(0.044, 0.102, 0.008);

  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.125, 0),
    new THREE.Vector3(0, 0.265, 0.008),
    new THREE.Vector3(0, 0.355, 0.095),
    new THREE.Vector3(0, 0.335, 0.185),
    new THREE.Vector3(0, 0.265, 0.212),
  ]);
  const faucetSpout = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(faucetCurve, 32, 0.0105, 14, false)),
    brushedBrassMat
  );
  faucetSpout.castShadow = true;

  const faucetNozzleCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0125, 0.0125, 0.018, 16)),
    matteBlackMat
  );
  faucetNozzleCollar.position.set(0, 0.258, 0.212);
  const faucetNozzleHead = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.0165, 0.052, 18)),
    brushedBrassMat
  );
  faucetNozzleHead.position.set(0, 0.228, 0.212);
  faucetGroup.add(
    faucetBase,
    faucetColumn,
    faucetLeverNeck,
    faucetLeverBar,
    faucetSpout,
    faucetNozzleCollar,
    faucetNozzleHead
  );

  // Adereços discretos da bancada de fundo (dispenser de sabão + tábua apoiada ao fundo)
  const soapDispenser = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.12, 18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x32363c, roughness: 0.42, metalness: 0.1 }))
  );
  soapDispenser.position.set(sinkX + 0.38, 0.972, backCounterZ - 0.15);
  const soapPump = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.005, 0.006, 0.034, 10)),
    brushedBrassMat
  );
  soapPump.position.set(sinkX + 0.38, 1.045, backCounterZ - 0.15);

  const cuttingBoard = new THREE.Mesh(
    createChamferedSlabGeo(0.28, 0.016, 0.36, 0.004),
    freijoWoodMat
  );
  cuttingBoard.position.set(backCounterX - 0.98, 1.08, BACK_Z + 0.09);
  cuttingBoard.rotation.x = 1.38;
  cuttingBoard.castShadow = true;

  kitchenGroup.add(sinkRim, sinkInnerBasin, sinkDrain, faucetGroup, soapDispenser, soapPump, cuttingBoard);

  // Prateleira superior flutuante iluminada em Freijó + objetos decorativos minimalistas
  const upperShelf = new THREE.Mesh(
    createChamferedSlabGeo(2.68, 0.044, 0.27, 0.005),
    freijoWoodMat
  );
  upperShelf.position.set(backCounterX + 0.1, 1.72, BACK_Z + 0.155);
  upperShelf.castShadow = true;
  const shelfLedStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.56, 0.012, 0.018)),
    coveLedMat
  );
  shelfLedStrip.position.set(backCounterX + 0.1, 1.694, BACK_Z + 0.11);

  const shelfVaseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.65, metalness: 0.02 })
  );
  const amphoraProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.082, 0.09),
    new THREE.Vector2(0.072, 0.17),
    new THREE.Vector2(0.038, 0.22),
    new THREE.Vector2(0.046, 0.245),
    new THREE.Vector2(0.036, 0.245),
  ];
  const vase1 = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(amphoraProfile, 24)),
    shelfVaseMat
  );
  vase1.position.set(backCounterX - 0.72, 1.742, BACK_Z + 0.16);
  vase1.castShadow = true;

  const pitcherProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.06, 0.07),
    new THREE.Vector2(0.042, 0.145),
    new THREE.Vector2(0.048, 0.165),
  ];
  const vase2 = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(pitcherProfile, 22)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3f444b, roughness: 0.48, metalness: 0.06 }))
  );
  vase2.position.set(backCounterX - 0.52, 1.742, BACK_Z + 0.17);
  vase2.castShadow = true;

  const bowlStack1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.082, 0.056, 0.042, 22)),
    shelfVaseMat
  );
  bowlStack1.position.set(backCounterX + 0.48, 1.763, BACK_Z + 0.16);
  const bowlStack2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.048, 0.036, 22)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xc9b59c, roughness: 0.58 }))
  );
  bowlStack2.position.set(backCounterX + 0.48, 1.802, BACK_Z + 0.16);

  const miniFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.3, 0.018)),
    freijoWoodMat
  );
  miniFrame.position.set(backCounterX + 0.88, 1.89, BACK_Z + 0.09);
  miniFrame.rotation.x = -0.1;
  const miniArt = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.2, 0.26)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.78 }))
  );
  miniArt.position.set(backCounterX + 0.88, 1.89, BACK_Z + 0.101);
  miniArt.rotation.x = -0.1;

  kitchenGroup.add(upperShelf, shelfLedStrip, vase1, vase2, bowlStack1, bowlStack2, miniFrame, miniArt);

  // 3C. 2 Luminárias Pendentes Cilíndricas Douradas com Luz Quente Suspensas sobre a Ilha (geometrias compartilhadas)
  const pendantGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3dc,
      emissive: new THREE.Color(0xffd28a),
      emissiveIntensity: 1.5,
      roughness: 0.18,
    })
  );
  const pendantCanopyGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.018, 20));
  const pendantCordGeo = trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 1.04, 8));
  const pendantCollarGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.03, 0.04, 18));
  const pendantBodyGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.28, 24));
  const pendantDiffuserGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.05, 0.032, 24));
  for (let i = 0; i < 2; i++) {
    const px = penX - 0.66 + i * 1.32;
    const canopy = new THREE.Mesh(pendantCanopyGeo, brushedBrassMat);
    canopy.position.set(px, ROOM_H - 0.009, penZ);
    const cord = new THREE.Mesh(pendantCordGeo, matteBlackMat);
    cord.position.set(px, ROOM_H - 0.53, penZ);
    const collar = new THREE.Mesh(pendantCollarGeo, brushedBrassMat);
    collar.position.set(px, ROOM_H - 1.05, penZ);
    const body = new THREE.Mesh(pendantBodyGeo, brushedBrassMat);
    body.position.set(px, ROOM_H - 1.21, penZ);
    body.castShadow = true;
    const diffuser = new THREE.Mesh(pendantDiffuserGeo, pendantGlowMat);
    diffuser.position.set(px, ROOM_H - 1.36, penZ);
    kitchenGroup.add(canopy, cord, collar, body, diffuser);
  }
  rootGroup.add(kitchenGroup);

  // =========================================================================
  // 4. MÓVEIS 3D DA SALA DE ESTAR (PADRÃO APARTAMENTO DECORADO DE LUXO)
  // =========================================================================
  const decorGroup = new THREE.Group();
  decorGroup.name = 'showroom_perimeter_decor';

  // Textura procedural de linho / bouclé com trama refinada para o sofá modular
  const sofaLinenCanvas = document.createElement('canvas');
  sofaLinenCanvas.width = 512;
  sofaLinenCanvas.height = 512;
  const slCtx = sofaLinenCanvas.getContext('2d');
  if (slCtx) {
    slCtx.fillStyle = '#e4ddd1';
    slCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      slCtx.fillStyle = y % 6 === 0 ? 'rgba(154, 142, 126, 0.16)' : 'rgba(255, 252, 246, 0.16)';
      slCtx.fillRect(0, y, 512, 1.5);
    }
    for (let x = 0; x < 512; x += 3) {
      slCtx.fillStyle = x % 6 === 0 ? 'rgba(146, 134, 118, 0.14)' : 'rgba(255, 250, 242, 0.12)';
      slCtx.fillRect(x, 0, 1.5, 512);
    }
    let sSeed = 3191;
    const sRand = () => {
      sSeed = (sSeed * 1664525 + 1013904223) >>> 0;
      return sSeed / 4294967296;
    };
    for (let i = 0; i < 3600; i++) {
      slCtx.fillStyle =
        sRand() > 0.5 ? 'rgba(255, 252, 248, 0.18)' : 'rgba(162, 148, 130, 0.14)';
      slCtx.fillRect(sRand() * 512, sRand() * 512, 2 + sRand() * 3, 1.5);
    }
  }
  const sofaLinenTex = trackTex(new THREE.CanvasTexture(sofaLinenCanvas));
  sofaLinenTex.colorSpace = THREE.SRGBColorSpace;
  sofaLinenTex.wrapS = THREE.RepeatWrapping;
  sofaLinenTex.wrapT = THREE.RepeatWrapping;
  sofaLinenTex.repeat.set(3.2, 3.2);
  sofaLinenTex.anisotropy = maxAniso;

  const sofaLinenMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6dfd3,
      map: sofaLinenTex,
      bumpMap: sofaLinenTex,
      bumpScale: 0.004,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.56,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(0xfaf6ee),
    })
  );

  const createSoftBevelGeo = (w: number, h: number, d: number, radius: number, bevel: number) => {
    const hw = Math.max(0.02, w * 0.5 - bevel);
    const hd = Math.max(0.02, d * 0.5 - bevel);
    const r = Math.min(radius, hw * 0.45, hd * 0.45);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 8,
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    return trackGeo(geo);
  };

  // 4A. Sofá Modular Contemporâneo com cantos chanfrados, almofadas abauladas naturais e manta drapeada
  const createPlushCushionGeo = (
    w: number,
    h: number,
    d: number,
    radius: number,
    bevel: number,
    crown = 0.022
  ) => {
    const hw = Math.max(0.02, w * 0.5 - bevel);
    const hd = Math.max(0.02, d * 0.5 - bevel);
    const r = Math.min(radius, hw * 0.45, hd * 0.45);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, h - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 6,
      curveSegments: 10,
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();

    const pos = geo.attributes.position;
    const halfH = h * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      if (vy > 0) {
        const nx = THREE.MathUtils.clamp(vx / (w * 0.5), -1, 1);
        const nz = THREE.MathUtils.clamp(vz / (d * 0.5), -1, 1);
        const ny = THREE.MathUtils.clamp(vy / halfH, 0, 1);
        const dome = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);
        pos.setY(i, vy + crown * dome * ny);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const createPinchedPillowGeo = (w: number, h: number, d: number) => {
    const geo = new THREE.BoxGeometry(w, h, d, 12, 12, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const nx = THREE.MathUtils.clamp(vx / (w * 0.5), -1, 1);
      const ny = THREE.MathUtils.clamp(vy / (h * 0.5), -1, 1);
      const nz = vz / (d * 0.5);
      const edgeTaper = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5);
      const cornerRound = 1 - 0.1 * (nx * nx * ny * ny);
      pos.setX(i, vx * cornerRound);
      pos.setY(i, vy * cornerRound);
      pos.setZ(i, vz * (0.28 + 0.92 * edgeTaper) + Math.sign(nz) * 0.012 * edgeTaper);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-4.44, 0, 1.15);
  sofaGroup.rotation.y = Math.PI / 2; // Virado para o centro da sala (+X)

  // Pés cônicos em madeira Freijó + ponteiras em latão apoiados exatamente em y = 0
  const sofaFootFerruleGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.013, 0.025, 14));
  const sofaWoodLegGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.016, 0.095, 14));
  for (const [lx, lz] of [
    [-1.12, -0.36],
    [0, -0.36],
    [1.12, -0.36],
    [-1.12, 0.36],
    [0, 0.36],
    [1.12, 0.36],
  ]) {
    const ferrule = new THREE.Mesh(sofaFootFerruleGeo, brushedBrassMat);
    ferrule.position.set(lx, 0.0125, lz);
    const leg = new THREE.Mesh(sofaWoodLegGeo, freijoWoodMat);
    leg.position.set(lx, 0.0725, lz);
    leg.castShadow = true;
    sofaGroup.add(ferrule, leg);
  }

  // Plataforma em madeira Freijó chanfrada
  const sofaPlinth = new THREE.Mesh(
    createChamferedSlabGeo(2.48, 0.065, 0.92, 0.008),
    freijoWoodMat
  );
  sofaPlinth.position.set(0, 0.1525, 0);
  sofaPlinth.castShadow = true;
  sofaPlinth.receiveShadow = true;
  sofaGroup.add(sofaPlinth);

  // Estrutura envolvente de encosto e braços largos com cantos suaves chanfrados
  const sofaBackFrame = new THREE.Mesh(
    createSoftBevelGeo(2.5, 0.52, 0.16, 0.042, 0.02),
    sofaLinenMat
  );
  sofaBackFrame.position.set(0, 0.44, -0.37);
  sofaBackFrame.castShadow = true;
  sofaBackFrame.receiveShadow = true;
  sofaGroup.add(sofaBackFrame);

  const sofaArmGeo = createSoftBevelGeo(0.21, 0.44, 0.91, 0.055, 0.022);
  for (const ax of [-1.14, 1.14]) {
    const arm = new THREE.Mesh(sofaArmGeo, sofaLinenMat);
    arm.position.set(ax, 0.4, 0.005);
    arm.castShadow = true;
    arm.receiveShadow = true;
    sofaGroup.add(arm);
  }

  // 3 módulos de assento abaulados + 3 almofadas de encosto reclinadas chanfradas
  const seatModuleGeo = createPlushCushionGeo(0.68, 0.175, 0.78, 0.055, 0.026, 0.022);
  const backCushionGeo = createPlushCushionGeo(0.66, 0.41, 0.19, 0.055, 0.026, 0.018);
  for (let i = 0; i < 3; i++) {
    const cx = (i - 1) * 0.69;
    const seatCushion = new THREE.Mesh(seatModuleGeo, sofaLinenMat);
    seatCushion.position.set(cx, 0.275, 0.055);
    seatCushion.castShadow = true;
    seatCushion.receiveShadow = true;

    const backCushion = new THREE.Mesh(backCushionGeo, sofaLinenMat);
    backCushion.position.set(cx, 0.525, -0.22);
    backCushion.rotation.x = -0.17;
    backCushion.castShadow = true;
    backCushion.receiveShadow = true;
    sofaGroup.add(seatCushion, backCushion);
  }

  // Almofadas soltas com volume natural (areia, terracota e linho neutro) + manta drapeada na borda
  const sandPillowMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd5c2a8,
      map: sofaLinenTex,
      roughness: 0.84,
      sheen: 0.48,
      sheenColor: new THREE.Color(0xf5ece0),
    })
  );
  const terracottaPillowMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb6674b,
      map: sofaLinenTex,
      roughness: 0.84,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xdca089),
    })
  );
  const throwPillowGeo = createPinchedPillowGeo(0.38, 0.36, 0.12);
  const lumbarPillowGeo = createPinchedPillowGeo(0.46, 0.26, 0.11);
  const pillowConfigs: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    mat: THREE.Material;
    geo?: THREE.BufferGeometry;
  }> = [
    { pos: [-0.88, 0.49, -0.07], rot: [-0.24, 0.36, 0.14], mat: sandPillowMat },
    { pos: [-0.67, 0.47, -0.01], rot: [-0.28, 0.18, -0.1], mat: terracottaPillowMat },
    { pos: [0.88, 0.49, -0.07], rot: [-0.24, -0.36, -0.14], mat: sandPillowMat },
    { pos: [0.68, 0.47, -0.01], rot: [-0.27, -0.16, 0.12], mat: terracottaPillowMat },
    { pos: [-0.02, 0.45, -0.08], rot: [-0.26, 0.04, 0.02], mat: sandPillowMat, geo: lumbarPillowGeo },
  ];
  for (const cfg of pillowConfigs) {
    const pillow = new THREE.Mesh(cfg.geo ?? throwPillowGeo, cfg.mat);
    pillow.position.set(...cfg.pos);
    pillow.rotation.set(...cfg.rot);
    pillow.castShadow = true;
    sofaGroup.add(pillow);
  }

  // Manta drapeada suavemente sobre o assento direito e descendo pela borda frontal
  const blanketProfile = new THREE.Shape();
  blanketProfile.moveTo(-0.22, 0.0);
  blanketProfile.lineTo(0.18, 0.0);
  blanketProfile.quadraticCurveTo(0.24, 0.0, 0.25, -0.055);
  blanketProfile.lineTo(0.255, -0.16);
  blanketProfile.lineTo(0.232, -0.16);
  blanketProfile.lineTo(0.225, -0.055);
  blanketProfile.quadraticCurveTo(0.215, -0.022, 0.17, -0.022);
  blanketProfile.lineTo(-0.22, -0.022);
  blanketProfile.closePath();
  const drapedBlanketGeo = trackGeo(
    new THREE.ExtrudeGeometry(blanketProfile, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 10,
    })
  );
  drapedBlanketGeo.rotateY(Math.PI / 2);
  drapedBlanketGeo.center();
  const throwBlanket = new THREE.Mesh(drapedBlanketGeo, sandPillowMat);
  throwBlanket.position.set(0.68, 0.305, 0.23);
  throwBlanket.rotation.y = 0.07;
  throwBlanket.castShadow = true;
  sofaGroup.add(throwBlanket);
  decorGroup.add(sofaGroup);

  // 4B. Mesa de Centro Orgânica Dupla (Proporções Elegantes: Mármore Calacatta + Vidro Fumê / Latão)
  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-3.0, 0, 1.15);

  const tableMainH = 0.34;
  // Mesa principal orgânica em Mármore Calacatta chanfrado + sub-aro de travamento
  const organicShape = new THREE.Shape();
  organicShape.moveTo(-0.34, -0.22);
  organicShape.bezierCurveTo(-0.14, -0.34, 0.24, -0.32, 0.38, -0.12);
  organicShape.bezierCurveTo(0.49, 0.06, 0.44, 0.3, 0.22, 0.36);
  organicShape.bezierCurveTo(-0.04, 0.42, -0.34, 0.3, -0.42, 0.1);
  organicShape.bezierCurveTo(-0.48, -0.05, -0.44, -0.16, -0.34, -0.22);
  const organicTableGeo = trackGeo(
    new THREE.ExtrudeGeometry(organicShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.011,
      bevelSegments: 5,
      curveSegments: 22,
    })
  );
  organicTableGeo.rotateX(-Math.PI / 2);
  organicTableGeo.center();

  const mainTableTop = new THREE.Mesh(organicTableGeo, calacattaMat);
  mainTableTop.position.set(0, tableMainH, 0.06);
  mainTableTop.scale.set(1.08, 1, 1.24);
  mainTableTop.castShadow = true;
  mainTableTop.receiveShadow = true;
  coffeeTable.add(mainTableTop);

  // Sub-base embutida + 3 pés torneados em Freijó com ponteiras de latão tocando y = 0
  const mainTableApron = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.018, 24)),
    matteBlackMat
  );
  mainTableApron.position.set(0, tableMainH - 0.022, 0.06);
  coffeeTable.add(mainTableApron);

  const mainLegGeo = trackGeo(new THREE.CylinderGeometry(0.019, 0.014, tableMainH - 0.036, 14));
  const mainFootPadGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.015, 0.02, 14));
  for (const [lx, lz] of [
    [-0.22, -0.14],
    [0.24, -0.02],
    [-0.06, 0.32],
  ]) {
    const leg = new THREE.Mesh(mainLegGeo, freijoWoodMat);
    leg.position.set(lx, (tableMainH - 0.016) * 0.5 + 0.01, lz);
    leg.castShadow = true;
    const pad = new THREE.Mesh(mainFootPadGeo, brushedBrassMat);
    pad.position.set(lx, 0.01, lz);
    coffeeTable.add(leg, pad);
  }

  // Mesa auxiliar baixa aninhada em vidro fumê + aro e travessa em latão dourado escovado
  const auxX = 0.4;
  const auxZ = -0.36;
  const auxH = 0.255;
  const smokedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c2128,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 0.95,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      envMap: dayEnvMap,
      envMapIntensity: 1.6,
    })
  );
  const auxRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.325, 0.011, 14, 40)),
    brushedBrassMat
  );
  auxRim.rotation.x = Math.PI / 2;
  auxRim.position.set(auxX, auxH, auxZ);
  auxRim.castShadow = true;
  const auxLowerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.265, 0.0055, 10, 36)),
    brushedBrassMat
  );
  auxLowerRing.rotation.x = Math.PI / 2;
  auxLowerRing.position.set(auxX, 0.065, auxZ);
  const auxGlassTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.012, 36)),
    smokedGlassMat
  );
  auxGlassTop.position.set(auxX, auxH, auxZ);
  auxGlassTop.renderOrder = 2;
  coffeeTable.add(auxRim, auxLowerRing, auxGlassTop);

  const auxLegGeo = trackGeo(new THREE.CylinderGeometry(0.0085, 0.007, auxH, 12));
  for (let a = 0; a < 3; a++) {
    const ang = a * ((Math.PI * 2) / 3) + 0.4;
    const leg = new THREE.Mesh(auxLegGeo, brushedBrassMat);
    leg.position.set(auxX + Math.cos(ang) * 0.275, auxH * 0.5, auxZ + Math.sin(ang) * 0.275);
    leg.castShadow = true;
    coffeeTable.add(leg);
  }

  // Livros com miolo realista + escultura minimalista + bowl cerâmico torneado sobre o conjunto
  const bookPageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.85 }));
  const book1Cover = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.022, 0.31)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6ded1, roughness: 0.72 }))
  );
  book1Cover.position.set(-0.1, tableMainH + 0.03, 0.14);
  book1Cover.rotation.y = 0.24;
  book1Cover.castShadow = true;
  const book1Pages = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.228, 0.016, 0.296)),
    bookPageMat
  );
  book1Pages.position.set(-0.098, tableMainH + 0.03, 0.14);
  book1Pages.rotation.y = 0.24;

  const book2Cover = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 0.018, 0.26)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.68 }))
  );
  book2Cover.position.set(-0.09, tableMainH + 0.05, 0.13);
  book2Cover.rotation.y = 0.38;
  book2Cover.castShadow = true;

  const sculptureBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.054, 0.06, 0.02, 22)),
    shelfVaseMat
  );
  sculptureBase.position.set(0.16, tableMainH + 0.029, -0.02);
  const sculptureKnot = new THREE.Mesh(
    trackGeo(new THREE.TorusKnotGeometry(0.042, 0.012, 48, 12, 2, 3)),
    brushedBrassMat
  );
  sculptureKnot.position.set(0.16, tableMainH + 0.086, -0.02);
  sculptureKnot.castShadow = true;

  const auxBowlProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.092, 0.044),
    new THREE.Vector2(0.084, 0.052),
    new THREE.Vector2(0.072, 0.046),
    new THREE.Vector2(0.048, 0.014),
    new THREE.Vector2(0.0, 0.014),
  ];
  const bowl = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(auxBowlProfile, 26)),
    shelfVaseMat
  );
  bowl.position.set(auxX - 0.02, auxH + 0.006, auxZ + 0.02);
  bowl.castShadow = true;
  coffeeTable.add(book1Cover, book1Pages, book2Cover, sculptureBase, sculptureKnot, bowl);
  decorGroup.add(coffeeTable);

  // 4C. Rack / Aparador Flutuante com Frente Ripada, Tampo Mármore, Iluminação Indireta Suave e Adereços
  const credenzaGroup = new THREE.Group();
  credenzaGroup.position.set(1.95, 0, BACK_Z + 0.24);

  const credW = 2.38;
  const credH = 0.39;
  const credD = 0.38;
  const credCenterY = 0.22 + credH * 0.5; // Flutuante: base em y = 0.22m

  const credenzaBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(credW, credH, credD - 0.02)),
    slatPanelBackingMat
  );
  credenzaBody.position.set(0, credCenterY, -0.008);
  credenzaBody.castShadow = true;
  credenzaBody.receiveShadow = true;

  // Moldura inferior e laterais em Freijó + frente ripada em relevo real via InstancedMesh
  const credBottomTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(credW, 0.018, credD)),
    freijoWoodMat
  );
  credBottomTrim.position.set(0, 0.229, 0);
  credenzaGroup.add(credBottomTrim);

  const credCheekGeo = trackGeo(new THREE.BoxGeometry(0.024, credH, credD));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(credCheekGeo, freijoWoodMat);
    cheek.position.set(side * (credW * 0.5 - 0.012), credCenterY, 0);
    credenzaGroup.add(cheek);
  }

  const CRED_SLAT_COUNT = 38;
  const credSlatGeo = trackGeo(new THREE.BoxGeometry(0.032, credH - 0.036, 0.018));
  const credSlatInstanced = new THREE.InstancedMesh(credSlatGeo, freijoWoodMat, CRED_SLAT_COUNT);
  credSlatInstanced.castShadow = true;
  credSlatInstanced.receiveShadow = true;
  const credSlatDummy = new THREE.Object3D();
  const credSlatColor = new THREE.Color();
  const credSlatSpan = credW - 0.1;
  const credSlatStep = credSlatSpan / (CRED_SLAT_COUNT - 1);
  for (let i = 0; i < CRED_SLAT_COUNT; i++) {
    credSlatDummy.position.set(-credSlatSpan * 0.5 + i * credSlatStep, credCenterY + 0.004, credD * 0.5 - 0.004);
    credSlatDummy.rotation.set(0, 0, 0);
    credSlatDummy.scale.set(1, 1, 1);
    credSlatDummy.updateMatrix();
    credSlatInstanced.setMatrixAt(i, credSlatDummy.matrix);
    const toneShift = 0.93 + ((i * 29) % 9) * 0.016;
    credSlatColor.setRGB(toneShift, toneShift * 0.98, toneShift * 0.96);
    credSlatInstanced.setColorAt(i, credSlatColor);
  }
  credSlatInstanced.instanceMatrix.needsUpdate = true;
  if (credSlatInstanced.instanceColor) credSlatInstanced.instanceColor.needsUpdate = true;
  credSlatInstanced.computeBoundingSphere();
  credenzaGroup.add(credSlatInstanced);

  // Tampo em Mármore Calacatta claro chanfrado + negativo sutil
  const credReveal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(credW - 0.02, 0.008, credD - 0.01)),
    matteBlackMat
  );
  credReveal.position.set(0, 0.22 + credH + 0.004, 0);
  const credenzaTop = new THREE.Mesh(
    createChamferedSlabGeo(credW + 0.04, 0.028, credD + 0.025, 0.006),
    calacattaMat
  );
  credenzaTop.position.set(0, 0.22 + credH + 0.02, 0.004);
  credenzaTop.castShadow = true;
  credenzaTop.receiveShadow = true;

  // 4 Puxadores finos dourados ao longo das portas
  const credPullGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.009, 0.024));
  for (let i = 0; i < 4; i++) {
    const hx = -credW * 0.36 + i * (credW * 0.24);
    const pull = new THREE.Mesh(credPullGeo, brushedBrassMat);
    pull.position.set(hx, 0.22 + credH - 0.022, credD * 0.5 + 0.006);
    credenzaGroup.add(pull);
  }

  // Iluminação indireta suave: fita de LED sob o aparador flutuante + filete traseiro voltado ao painel ripado
  const credenzaUnderLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(credW - 0.14, 0.012, 0.022)),
    coveLedMat
  );
  credenzaUnderLed.position.set(0, 0.214, 0.03);
  const credenzaRearLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(credW - 0.16, 0.01, 0.016)),
    coveLedMat
  );
  credenzaRearLed.position.set(0, 0.22 + credH + 0.032, -credD * 0.5 + 0.01);
  const credenzaIndirectLight = new THREE.PointLight(0xffdfad, 0.45, 2.8, 2);
  credenzaIndirectLight.position.set(0, 0.16, 0.14);

  // Objetos decorativos curados sobre o aparador (enquadrando o quadro acima sem poluir o centro)
  const credTopY = 0.22 + credH + 0.034;
  const credVaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.094, 0.11),
    new THREE.Vector2(0.076, 0.22),
    new THREE.Vector2(0.042, 0.27),
    new THREE.Vector2(0.048, 0.295),
  ];
  const credVase = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(credVaseProfile, 26)),
    shelfVaseMat
  );
  credVase.position.set(0.84, credTopY, 0.02);
  credVase.castShadow = true;

  const candleHolder1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.135, 16)),
    brushedBrassMat
  );
  candleHolder1.position.set(0.64, credTopY + 0.0675, -0.02);
  const candle1Wax = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.055, 12)),
    shelfVaseMat
  );
  candle1Wax.position.set(0.64, credTopY + 0.162, -0.02);

  const candleHolder2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.022, 0.095, 16)),
    brushedBrassMat
  );
  candleHolder2.position.set(0.57, credTopY + 0.0475, 0.04);
  const candle2Wax = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.045, 12)),
    shelfVaseMat
  );
  candle2Wax.position.set(0.57, credTopY + 0.117, 0.04);

  // Ala esquerda do aparador: 2 livros de arte empilhados + esfera mineral sobre anel de latão
  const credBook1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.022, 0.21)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.74 }))
  );
  credBook1.position.set(-0.76, credTopY + 0.011, 0.02);
  credBook1.rotation.y = 0.05;
  credBook1.castShadow = true;
  const credBook2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.018, 0.18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.7 }))
  );
  credBook2.position.set(-0.76, credTopY + 0.031, 0.02);
  credBook2.rotation.y = -0.04;
  credBook2.castShadow = true;

  const credOrbRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.024, 0.004, 10, 20)),
    brushedBrassMat
  );
  credOrbRing.rotation.x = Math.PI / 2;
  credOrbRing.position.set(-0.74, credTopY + 0.044, 0.02);
  const credStoneOrb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.042, 24, 18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd2c5b2, roughness: 0.52, metalness: 0.04 }))
  );
  credStoneOrb.position.set(-0.74, credTopY + 0.082, 0.02);
  credStoneOrb.castShadow = true;

  credenzaGroup.add(
    credenzaBody,
    credReveal,
    credenzaTop,
    credenzaUnderLed,
    credenzaRearLed,
    credenzaIndirectLight,
    credVase,
    candleHolder1,
    candle1Wax,
    candleHolder2,
    candle2Wax,
    credBook1,
    credBook2,
    credOrbRing,
    credStoneOrb
  );
  decorGroup.add(credenzaGroup);

  // Quadro Minimalista Moderno de Grande Formato em alta resolução sobre o painel ripado
  const modernArtCanvas = document.createElement('canvas');
  modernArtCanvas.width = 1024;
  modernArtCanvas.height = 768;
  const artCtx = modernArtCanvas.getContext('2d');
  if (artCtx) {
    artCtx.fillStyle = '#f4efe6';
    artCtx.fillRect(0, 0, 1024, 768);

    // Textura sutil de linho / gesso artístico
    let aSeed = 5147;
    const aRand = () => {
      aSeed = (aSeed * 1664525 + 1013904223) >>> 0;
      return aSeed / 4294967296;
    };
    for (let i = 0; i < 4200; i++) {
      artCtx.fillStyle =
        aRand() > 0.5 ? 'rgba(218, 206, 190, 0.18)' : 'rgba(255, 252, 246, 0.2)';
      artCtx.fillRect(aRand() * 1024, aRand() * 768, 3, 2);
    }

    // Composição orgânica contemporânea (areia, terracota suave, grafite e filete dourado)
    artCtx.fillStyle = '#dfd3c3';
    artCtx.beginPath();
    artCtx.arc(345, 420, 235, 0, Math.PI * 2);
    artCtx.fill();

    artCtx.fillStyle = '#bc7b5b';
    artCtx.beginPath();
    artCtx.roundRect(495, 138, 320, 468, 160);
    artCtx.fill();

    artCtx.fillStyle = 'rgba(244, 239, 230, 0.72)';
    artCtx.beginPath();
    artCtx.arc(540, 440, 145, 0, Math.PI * 2);
    artCtx.fill();

    artCtx.strokeStyle = '#2b3038';
    artCtx.lineWidth = 6.5;
    artCtx.lineCap = 'round';
    artCtx.beginPath();
    artCtx.arc(520, 390, 196, 0.28, Math.PI * 1.42);
    artCtx.stroke();

    artCtx.strokeStyle = '#c8a354';
    artCtx.lineWidth = 3.5;
    artCtx.beginPath();
    artCtx.moveTo(180, 585);
    artCtx.bezierCurveTo(380, 490, 620, 310, 845, 215);
    artCtx.stroke();
  }
  const modernArtTex = trackTex(new THREE.CanvasTexture(modernArtCanvas));
  modernArtTex.colorSpace = THREE.SRGBColorSpace;
  modernArtTex.anisotropy = maxAniso;

  const artFrame = new THREE.Group();
  artFrame.position.set(1.95, 1.78, BACK_Z + 0.054);
  const frameOuterW = 1.74;
  const frameOuterH = 1.18;
  const barThick = 0.022;
  const barDepth = 0.036;

  const topBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameOuterW, barThick, barDepth)),
    brushedBrassMat
  );
  topBar.position.y = frameOuterH * 0.5 - barThick * 0.5;
  const bottomBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameOuterW, barThick, barDepth)),
    brushedBrassMat
  );
  bottomBar.position.y = -frameOuterH * 0.5 + barThick * 0.5;
  const leftBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(barThick, frameOuterH - barThick * 2, barDepth)),
    brushedBrassMat
  );
  leftBar.position.x = -frameOuterW * 0.5 + barThick * 0.5;
  const rightBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(barThick, frameOuterH - barThick * 2, barDepth)),
    brushedBrassMat
  );
  rightBar.position.x = frameOuterW * 0.5 - barThick * 0.5;
  const passePartout = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(frameOuterW - barThick * 2, frameOuterH - barThick * 2, 0.016)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.85 }))
  );
  passePartout.position.z = -0.002;
  passePartout.castShadow = true;
  artFrame.add(topBar, bottomBar, leftBar, rightBar, passePartout);

  const artCanvas = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.52, 0.98)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: modernArtTex,
        roughness: 0.78,
        metalness: 0.0,
      })
    )
  );
  artCanvas.position.set(1.95, 1.78, BACK_Z + 0.064);
  decorGroup.add(artFrame, artCanvas);

  // 4D. Vaso Orgânico Torneado (LatheGeometry) em Cerâmica Fosca + Oliveira Arquitetônica
  const plantGroup = new THREE.Group();
  plantGroup.position.set(4.35, 0, -3.45);

  const planterProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.21, 0.08),
    new THREE.Vector2(0.265, 0.22),
    new THREE.Vector2(0.255, 0.34),
    new THREE.Vector2(0.2, 0.44),
    new THREE.Vector2(0.172, 0.5),
    new THREE.Vector2(0.184, 0.525),
    new THREE.Vector2(0.165, 0.528),
    new THREE.Vector2(0.156, 0.49),
  ];
  const planter = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(planterProfile, 32)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe9e2d6,
        roughness: 0.84,
        metalness: 0.02,
        envMap: dayEnvMap,
        envMapIntensity: 0.32,
      })
    )
  );
  planter.castShadow = true;
  planter.receiveShadow = true;

  const soil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 22)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x382d25, roughness: 0.96 }))
  );
  soil.position.y = 0.485;
  plantGroup.add(planter, soil);

  // Tronco principal e ramificações orgânicas suaves em TubeGeometry
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b5a49, roughness: 0.9 }));
  const addBranchTube = (pts: THREE.Vector3[], rStart: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 16, rStart, 8, false));
    const mesh = new THREE.Mesh(tubeGeo, trunkMat);
    mesh.castShadow = true;
    plantGroup.add(mesh);
  };

  addBranchTube(
    [
      new THREE.Vector3(0, 0.48, 0),
      new THREE.Vector3(-0.02, 0.82, 0.02),
      new THREE.Vector3(0.03, 1.18, -0.02),
      new THREE.Vector3(0.01, 1.52, 0.01),
    ],
    0.026
  );
  addBranchTube(
    [
      new THREE.Vector3(0.01, 1.06, -0.01),
      new THREE.Vector3(-0.14, 1.24, 0.1),
      new THREE.Vector3(-0.27, 1.44, 0.16),
    ],
    0.014
  );
  addBranchTube(
    [
      new THREE.Vector3(0.02, 1.18, -0.01),
      new THREE.Vector3(0.16, 1.36, -0.09),
      new THREE.Vector3(0.28, 1.54, -0.14),
    ],
    0.013
  );
  addBranchTube(
    [
      new THREE.Vector3(0.01, 1.32, 0.0),
      new THREE.Vector3(0.12, 1.52, 0.16),
      new THREE.Vector3(0.21, 1.7, 0.24),
    ],
    0.011
  );
  addBranchTube(
    [
      new THREE.Vector3(0.01, 1.38, 0.0),
      new THREE.Vector3(-0.14, 1.58, -0.14),
      new THREE.Vector3(-0.22, 1.74, -0.18),
    ],
    0.011
  );

  // Folhagem natural de oliveira em clusters variados via InstancedMesh único
  const oliveLeafShape = new THREE.Shape();
  oliveLeafShape.moveTo(0, 0);
  oliveLeafShape.quadraticCurveTo(0.022, 0.035, 0.014, 0.075);
  oliveLeafShape.quadraticCurveTo(0, 0.105, 0, 0.115);
  oliveLeafShape.quadraticCurveTo(0, 0.105, -0.014, 0.075);
  oliveLeafShape.quadraticCurveTo(-0.022, 0.035, 0, 0);
  const oliveLeafGeo = trackGeo(new THREE.ShapeGeometry(oliveLeafShape, 6));
  const oliveLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const canopyCenters: Array<[number, number, number, number]> = [
    [0.01, 1.62, 0.01, 0.22],
    [-0.25, 1.46, 0.15, 0.19],
    [0.27, 1.56, -0.13, 0.2],
    [0.19, 1.7, 0.22, 0.18],
    [-0.2, 1.74, -0.17, 0.18],
    [0.02, 1.84, 0.02, 0.17],
  ];
  const LEAVES_PER_CLUSTER = 36;
  const TOTAL_LEAVES = canopyCenters.length * LEAVES_PER_CLUSTER;
  const oliveLeavesMesh = new THREE.InstancedMesh(oliveLeafGeo, oliveLeafMat, TOTAL_LEAVES);
  oliveLeavesMesh.castShadow = true;

  const leafDummy = new THREE.Object3D();
  const leafColor = new THREE.Color();
  const olivePalette = [0x5b6c45, 0x6f8058, 0x4c5c3a, 0x7e8f66, 0x8d9b77];
  let lSeed = 7331;
  const lRand = () => {
    lSeed = (lSeed * 1664525 + 1013904223) >>> 0;
    return lSeed / 4294967296;
  };

  let leafIdx = 0;
  for (const [cx, cy, cz, rad] of canopyCenters) {
    for (let k = 0; k < LEAVES_PER_CLUSTER; k++) {
      const theta = lRand() * Math.PI * 2;
      const phi = Math.acos(2 * lRand() - 1);
      const dist = rad * (0.35 + 0.65 * Math.pow(lRand(), 0.6));
      leafDummy.position.set(
        cx + Math.sin(phi) * Math.cos(theta) * dist,
        cy + Math.cos(phi) * dist * 0.78,
        cz + Math.sin(phi) * Math.sin(theta) * dist
      );
      leafDummy.rotation.set(
        (lRand() - 0.5) * 1.4,
        lRand() * Math.PI * 2,
        (lRand() - 0.5) * 1.1
      );
      const s = 0.82 + lRand() * 0.44;
      leafDummy.scale.set(s, s, s);
      leafDummy.updateMatrix();
      oliveLeavesMesh.setMatrixAt(leafIdx, leafDummy.matrix);
      leafColor.setHex(olivePalette[leafIdx % olivePalette.length]);
      oliveLeavesMesh.setColorAt(leafIdx, leafColor);
      leafIdx++;
    }
  }
  oliveLeavesMesh.instanceMatrix.needsUpdate = true;
  if (oliveLeavesMesh.instanceColor) oliveLeavesMesh.instanceColor.needsUpdate = true;
  oliveLeavesMesh.computeBoundingSphere();
  plantGroup.add(oliveLeavesMesh);

  decorGroup.add(plantGroup);
  rootGroup.add(decorGroup);

  // =========================================================================
  // 4B. PRESETS DE AMBIENTE DE VITRINE (COZINHA, BANHEIRO/SUÍTE E GARAGEM STUDIO)
  // =========================================================================
  // 1) Complemento Cozinha Moderna: Mesa Gourmet Minimalista na lateral direita
  const kitchenDiningGroup = new THREE.Group();
  kitchenDiningGroup.name = 'showroom_kitchen_dining_preset';
  kitchenDiningGroup.visible = false;
  const diningTableTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 0.048, 1.05)),
    graniteMat
  );
  diningTableTop.position.set(1.85, 0.76, 0.65);
  diningTableTop.castShadow = true;
  diningTableTop.receiveShadow = true;
  kitchenDiningGroup.add(diningTableTop);
  for (const [lx, lz] of [
    [0.95, 0.25],
    [2.75, 0.25],
    [0.95, 1.05],
    [2.75, 1.05],
  ]) {
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.016, 0.74, 12)),
      matteBlackMat
    );
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    kitchenDiningGroup.add(leg);
  }
  const centerpieceBowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.11, 0.07, 20)),
    shelfVaseMat
  );
  centerpieceBowl.position.set(1.85, 0.815, 0.65);
  kitchenDiningGroup.add(centerpieceBowl);
  rootGroup.add(kitchenDiningGroup);

  // 2) Preset Banheiro / Suíte Master (Bancada Suspensa Dupla + Espelho LED + Banheira Freestanding + Box Vidro)
  const bathroomGroup = new THREE.Group();
  bathroomGroup.name = 'showroom_bathroom_suite_preset';
  bathroomGroup.visible = false;

  const porcelainWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.06,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMap: dayEnvMap,
      envMapIntensity: 1.4,
    })
  );
  const showerGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.26,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      reflectivity: 0.95,
      envMap: dayEnvMap,
      depthWrite: false,
    })
  );

  // Bancada suspensa dupla à esquerda (x = -4.65, z = -0.8) para deixar a parede de fundo 3D livre!
  const vanityGroup = new THREE.Group();
  vanityGroup.position.set(-4.72, 0, -0.75);
  vanityGroup.rotation.y = Math.PI / 2;
  const vanityCabinet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 0.38, 0.56)),
    freijoWoodMat
  );
  vanityCabinet.position.set(0, 0.64, 0);
  vanityCabinet.castShadow = true;
  const vanitySlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.46, 0.06, 0.6)),
    porcelainWhiteMat
  );
  vanitySlab.position.set(0, 0.86, 0);
  vanitySlab.castShadow = true;
  vanityGroup.add(vanityCabinet, vanitySlab);

  for (const sx of [-0.62, 0.62]) {
    const vesselBowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.21, 0.16, 0.13, 24)),
      porcelainWhiteMat
    );
    vesselBowl.position.set(sx, 0.95, 0.04);
    const tapStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.24, 12)),
      brushedMetalMat
    );
    tapStem.position.set(sx, 1.01, -0.18);
    const tapSpout = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.022, 0.022, 0.16)),
      brushedMetalMat
    );
    tapSpout.position.set(sx, 1.12, -0.11);
    vanityGroup.add(vesselBowl, tapStem, tapSpout);
  }

  // Espelho retroiluminado LED acima da bancada
  const mirrorBackGlow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.26, 1.16)),
    coveLedMat
  );
  mirrorBackGlow.position.set(0, 1.68, -0.27);
  const mirrorSurface = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.16, 1.06, 0.025)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.02,
        metalness: 0.95,
        clearcoat: 1.0,
        envMap: dayEnvMap,
        envMapIntensity: 1.8,
      })
    )
  );
  mirrorSurface.position.set(0, 1.68, -0.25);
  vanityGroup.add(mirrorBackGlow, mirrorSurface);
  bathroomGroup.add(vanityGroup);

  // Banheira Freestanding Escultural no canto esquerdo frontal (x = -3.65, z = 1.65)
  const tubGroup = new THREE.Group();
  tubGroup.position.set(-3.65, 0, 1.55);
  tubGroup.rotation.y = 0.28;
  const tubOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.52, 0.44, 0.58, 32)),
    porcelainWhiteMat
  );
  tubOuter.position.set(0, 0.29, 0);
  tubOuter.scale.set(1.65, 1, 0.88);
  tubOuter.castShadow = true;
  tubOuter.receiveShadow = true;
  const tubFloorStand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.82, 12)),
    brushedMetalMat
  );
  tubFloorStand.position.set(-0.92, 0.41, -0.18);
  tubGroup.add(tubOuter, tubFloorStand);
  bathroomGroup.add(tubGroup);

  // Box Walk-In em Vidro Temperado + Chuveiro de Teto Rain Shower no fundo direito
  const showerPartition = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.024, 2.35, 1.85)),
    showerGlassMat
  );
  showerPartition.position.set(2.35, 1.175, BACK_Z + 0.95);
  const showerFrameBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 2.36, 0.036)),
    brushedMetalMat
  );
  showerFrameBar.position.set(2.35, 1.18, BACK_Z + 1.87);
  const rainShowerHead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.022, 0.42)),
    brushedMetalMat
  );
  rainShowerHead.position.set(3.55, ROOM_H - 0.18, BACK_Z + 0.85);
  const linearDrain = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 0.008, 0.075)),
    brushedMetalMat
  );
  linearDrain.position.set(3.55, 0.004, BACK_Z + 0.32);
  bathroomGroup.add(showerPartition, showerFrameBar, rainShowerHead, linearDrain);
  rootGroup.add(bathroomGroup);

  // 3) Preset Garagem Studio Automotivo (Armários Técnicos + Bancada Inox + Rack de Rodas + Luminárias Lineares)
  const garageGroup = new THREE.Group();
  garageGroup.name = 'showroom_garage_studio_preset';
  garageGroup.visible = false;

  const garageCabinetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.62,
      envMap: dayEnvMap,
    })
  );
  const redAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.28,
      metalness: 0.45,
      envMap: dayEnvMap,
    })
  );
  const tireRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.82,
      metalness: 0.08,
    })
  );

  // Armários modulares de garagem studio encostados na parede esquerda (deixando piso e parede 3D de fundo 100% livres!)
  const garageWallUnit = new THREE.Group();
  garageWallUnit.position.set(-4.85, 0, -0.4);
  garageWallUnit.rotation.y = Math.PI / 2;

  for (const lockerX of [-1.85, 1.85]) {
    const tallLocker = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 2.05, 0.58)),
      garageCabinetMat
    );
    tallLocker.position.set(lockerX, 1.025, 0);
    tallLocker.castShadow = true;
    const redStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.86, 0.045, 0.59)),
      redAccentMat
    );
    redStripe.position.set(lockerX, 1.15, 0);
    garageWallUnit.add(tallLocker, redStripe);
  }

  const centerBenchCab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.75, 0.88, 0.56)),
    garageCabinetMat
  );
  centerBenchCab.position.set(0, 0.44, 0);
  centerBenchCab.castShadow = true;
  const stainlessBenchTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.82, 0.045, 0.6)),
    brushedMetalMat
  );
  stainlessBenchTop.position.set(0, 0.902, 0);
  const redToolChest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.38, 0.38)),
    redAccentMat
  );
  redToolChest.position.set(-0.65, 1.11, -0.04);
  garageWallUnit.add(centerBenchCab, stainlessBenchTop, redToolChest);
  garageGroup.add(garageWallUnit);

  // Expositores de rodas esportivas no canto direito/fundo
  for (let w = 0; w < 2; w++) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(3.85 + w * 0.58, 0.36, BACK_Z + 0.48);
    const tire = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.095, 16, 28)),
      tireRubberMat
    );
    const rim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 18)),
      brushedMetalMat
    );
    rim.rotation.x = Math.PI / 2;
    wheelGroup.add(tire, rim);
    garageGroup.add(wheelGroup);
  }
  rootGroup.add(garageGroup);

  // =========================================================================
  // 5. PISO HEROI DO SHOWROOM: 50/50 ANTES (CERÂMICA ANTIGA) & DEPOIS (EPÓXI ESPELHADO)
  // =========================================================================
  // Lado "Antes" (Piso Cerâmico Antigo Fosco)
  const beforeFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oldTileTex,
      normalMap: oldTileNormalTex,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: oldTileRoughTex,
      roughness: 0.86,
      metalness: 0.04,
      envMap: dayEnvMap,
      envMapIntensity: 0.3,
      clippingPlanes: [leftBeforePlane],
      clipShadows: true,
    })
  );
  const beforeFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    beforeFloorMat
  );
  beforeFloor.rotation.x = -Math.PI / 2;
  beforeFloor.position.set(0, 0.0006, 0);
  beforeFloor.receiveShadow = true;
  rootGroup.add(beforeFloor);

  // Lado "Depois" — Camada de Espelho Real (Reflector em GPU) + Resina Epóxi Clearcoat PBR
  const floorReflector = new Reflector(trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), {
    clipBias: 0.0025,
    textureWidth: isSoftwareGl ? 256 : 1024,
    textureHeight: isSoftwareGl ? 256 : 1024,
    color: 0xdbe3ee,
  });
  floorReflector.rotation.x = -Math.PI / 2;
  floorReflector.position.set(0, 0.0002, 0);
  floorReflector.visible = !isSoftwareGl;
  if (floorReflector.material) {
    (floorReflector.material as THREE.Material).clippingPlanes = [rightEpoxyPlane];
  }
  rootGroup.add(floorReflector);

  const epoxyFloorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: defaultMarbleTex,
      transparent: !isSoftwareGl,
      opacity: isSoftwareGl ? 1.0 : 0.76,
      depthWrite: isSoftwareGl,
      roughness: 0.024,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.014,
      reflectivity: 1.0,
      ior: 1.56,
      envMap: dayEnvMap,
      envMapIntensity: 2.35,
      clippingPlanes: [rightEpoxyPlane],
      clipShadows: true,
    })
  );
  const epoxyFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)),
    epoxyFloorMat
  );
  epoxyFloor.rotation.x = -Math.PI / 2;
  epoxyFloor.position.set(0, 0.0022, 0);
  epoxyFloor.receiveShadow = true;
  rootGroup.add(epoxyFloor);

  // Reflexo solar suave sobre o piso vindo da janela panorâmica (ativo no modo Dia)
  const sunStreakCanvas = document.createElement('canvas');
  sunStreakCanvas.width = 512;
  sunStreakCanvas.height = 512;
  const sCtx = sunStreakCanvas.getContext('2d');
  if (sCtx) {
    sCtx.clearRect(0, 0, 512, 512);
    const grad = sCtx.createLinearGradient(512, 240, 30, 320);
    grad.addColorStop(0, 'rgba(255, 251, 240, 0.42)');
    grad.addColorStop(0.45, 'rgba(255, 248, 228, 0.16)');
    grad.addColorStop(1, 'rgba(255, 248, 228, 0.0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 512, 512);
  }
  const sunStreakTex = trackTex(new THREE.CanvasTexture(sunStreakCanvas));
  sunStreakTex.colorSpace = THREE.SRGBColorSpace;
  const floorSunStreakMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunStreakTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      clippingPlanes: [rightEpoxyPlane],
    })
  );
  const floorSunStreak = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.2, 5.4)),
    floorSunStreakMat
  );
  floorSunStreak.rotation.x = -Math.PI / 2;
  floorSunStreak.position.set(1.45, 0.0032, -0.15);
  rootGroup.add(floorSunStreak);

  // Linha divisória luminosa limpa da transição "50/50 Antes & Depois" no piso
  const seamGroup = new THREE.Group();
  seamGroup.name = 'showroom_split_seam';
  seamGroup.visible = false;
  const seamCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    })
  );
  const seamGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x00a2ff,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  let floorSeamLine: THREE.Group | null = null;

  const exactCutX = (z: number, offset: number) => offset * SPLIT_NORMAL_LEN - 0.14 * z;

  const rebuildFloorSeam = (offset: number) => {
    if (floorSeamLine) {
      seamGroup.remove(floorSeamLine);
      floorSeamLine.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    }
    const p1 = new THREE.Vector3(
      THREE.MathUtils.clamp(exactCutX(FRONT_Z, offset), -HALF_W, HALF_W),
      0.0055,
      FRONT_Z
    );
    const p2 = new THREE.Vector3(
      THREE.MathUtils.clamp(exactCutX(BACK_Z, offset), -HALF_W, HALF_W),
      0.0055,
      BACK_Z
    );
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const seg = new THREE.Group();
    seg.position.copy(mid);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, len, 10), seamCoreMat);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len, 10), seamGlowMat);
    seg.add(glow, core);
    floorSeamLine = seg;
    seamGroup.add(seg);
  };
  rootGroup.add(seamGroup);

  // =========================================================================
  // 6. SINCRONIZAÇÃO DE ILUMINAÇÃO (3 MODOS), CÔMODOS, BRILHO & UPLOAD 3D
  // =========================================================================
  let currentLightingPreset: ShowroomLightingPreset = 'daylight';
  let currentRoomPreset: ShowroomRoomPresetId = 'living_room';
  let currentResinGlossLevel = 0.96;

  // Armazena o acabamento de catálogo mais recente para restaurar caso o upload 3D seja desativado
  let lastCatalogFloorMap: THREE.Texture | null = defaultMarbleTex;
  let lastCatalogFloorColor = 0xffffff;
  let lastCatalogWallMap: THREE.Texture | null = null;
  let lastCatalogWallColor = 0xf4f1ec;

  // Cache das texturas carregadas via DataURL (Upload Piso 3D e Parede 3D)
  let customFloorTexture: THREE.Texture | null = null;
  let customFloorDataUrl: string | null = null;
  let isCustomFloorActive = false;

  let customWallTexture: THREE.Texture | null = null;
  let customWallDataUrl: string | null = null;
  let isCustomWallActive = false;

  const applyGlossToPhysicalMaterials = () => {
    const params = computeResinGlossPhysicalParams(currentResinGlossLevel);

    epoxyFloorMat.clearcoat = params.clearcoat;
    epoxyFloorMat.clearcoatRoughness = params.clearcoatRoughness;
    epoxyFloorMat.roughness = params.roughness;
    epoxyFloorMat.reflectivity = params.reflectivity;
    epoxyFloorMat.envMapIntensity =
      (currentLightingPreset === 'warm_spots' ? 2.45 : 2.25) * (0.45 + currentResinGlossLevel * 0.55);
    if (!isSoftwareGl) {
      // Quanto mais acetinado, mais opaca fica a camada PBR sobre o espelho Reflector
      const baseOp = isCustomFloorActive ? 0.80 : 0.74;
      epoxyFloorMat.opacity = THREE.MathUtils.lerp(0.97, baseOp, currentResinGlossLevel);
      floorReflector.visible = currentResinGlossLevel > 0.08;
    }
    epoxyFloorMat.needsUpdate = true;

    // Parede 3D de Destaque recebe o mesmo controle de brilho da resina encapsulada
    accentWallMat.clearcoat = params.clearcoat;
    accentWallMat.clearcoatRoughness = params.clearcoatRoughness;
    accentWallMat.roughness = isCustomWallActive
      ? params.roughness
      : Math.max(params.roughness, 0.04);
    accentWallMat.reflectivity = params.reflectivity;
    accentWallMat.envMapIntensity = params.envMapIntensity;
    accentWallMat.needsUpdate = true;
  };

  const setLightingPreset = (preset: ShowroomLightingPreset) => {
    currentLightingPreset = preset;
    isNightActive = preset === 'warm_spots';
    const activeEnv = preset === 'warm_spots' ? nightEnvMap : dayEnvMap;

    epoxyFloorMat.envMap = activeEnv;
    beforeFloorMat.envMap = activeEnv;
    beforeFloorMat.envMapIntensity = preset === 'warm_spots' ? 0.22 : 0.34;
    mainWallMat.envMap = activeEnv;
    mainWallMat.envMapIntensity = preset === 'warm_spots' ? 0.34 : 0.52;
    accentWallMat.envMap = activeEnv;
    ceilingMat.envMap = activeEnv;
    graniteMat.envMap = activeEnv;
    graniteMat.envMapIntensity = preset === 'warm_spots' ? 1.85 : 1.55;
    brushedMetalMat.envMap = activeEnv;
    freijoWoodMat.envMap = activeEnv;

    windowBackdropMat.map = preset === 'warm_spots' ? nightWindowTex : dayWindowTex;
    windowBackdropMat.needsUpdate = true;

    if (preset === 'warm_spots') {
      // Spots Quentes (3000K): exterior noturno + spots âmbar quentes destacando o reflexo pontual no epóxi
      hemiLight.color.setHex(0x4b6396);
      hemiLight.groundColor.setHex(0x2a221c);
      hemiLight.intensity = 0.38;

      sunDirLight.color.setHex(0xffd699);
      sunDirLight.intensity = 0.35;

      fillLight.color.setHex(0x526996);
      fillLight.intensity = 0.24;

      if (windowAreaLight) {
        windowAreaLight.color.setHex(0x2e4a80);
        windowAreaLight.intensity = 0.75;
      }

      ceilingLedLightCenter.color.setHex(0xffe4b5);
      ceilingLedLightCenter.intensity = 5.5;
      kitchenPendantLight.color.setHex(0xffcf87);
      kitchenPendantLight.intensity = 4.8;
      livingAccentLight.color.setHex(0xffdfa6);
      livingAccentLight.intensity = 4.0;

      ledDiffuserMat.emissive.setHex(0xffe8bf);
      ledDiffuserMat.emissiveIntensity = 3.5;
      coveLedMat.emissive.setHex(0xffd896);
      coveLedMat.emissiveIntensity = 2.45;
      pendantGlowMat.emissive.setHex(0xffcc7a);
      pendantGlowMat.emissiveIntensity = 3.3;

      floorSunStreakMat.opacity = 0.0;
    } else if (preset === 'cool_light') {
      // Luz Fria (6000K): iluminação técnica branco-fria de estúdio/comercial
      hemiLight.color.setHex(0xe0f2fe);
      hemiLight.groundColor.setHex(0xcbd5e1);
      hemiLight.intensity = 1.32;

      sunDirLight.color.setHex(0xf0f9ff);
      sunDirLight.intensity = 2.65;

      fillLight.color.setHex(0xbae6fd);
      fillLight.intensity = 1.05;

      if (windowAreaLight) {
        windowAreaLight.color.setHex(0xe0f2fe);
        windowAreaLight.intensity = 5.8;
      }

      ceilingLedLightCenter.color.setHex(0xe0f2fe);
      ceilingLedLightCenter.intensity = 3.2;
      kitchenPendantLight.color.setHex(0xf0f9ff);
      kitchenPendantLight.intensity = 2.6;
      livingAccentLight.color.setHex(0xe0f2fe);
      livingAccentLight.intensity = 2.5;

      ledDiffuserMat.emissive.setHex(0xe0f2fe);
      ledDiffuserMat.emissiveIntensity = 2.8;
      coveLedMat.emissive.setHex(0xbae6fd);
      coveLedMat.emissiveIntensity = 1.95;
      pendantGlowMat.emissive.setHex(0xe0f2fe);
      pendantGlowMat.emissiveIntensity = 2.4;

      floorSunStreakMat.opacity = 0.22;
    } else {
      // Luz do Dia (5500K): luz solar natural forte entrando pela janela panorâmica
      hemiLight.color.setHex(0xf2f8ff);
      hemiLight.groundColor.setHex(0xe3d8c9);
      hemiLight.intensity = 1.24;

      sunDirLight.color.setHex(0xfff7e6);
      sunDirLight.intensity = 3.05;

      fillLight.color.setHex(0xdcebff);
      fillLight.intensity = 0.78;

      if (windowAreaLight) {
        windowAreaLight.color.setHex(0xfff9ee);
        windowAreaLight.intensity = 6.4;
      }

      ceilingLedLightCenter.color.setHex(0xfff0d4);
      ceilingLedLightCenter.intensity = 1.45;
      kitchenPendantLight.color.setHex(0xffdfb0);
      kitchenPendantLight.intensity = 1.3;
      livingAccentLight.color.setHex(0xffe9c7);
      livingAccentLight.intensity = 1.05;

      ledDiffuserMat.emissive.setHex(0xfff1d6);
      ledDiffuserMat.emissiveIntensity = 1.65;
      coveLedMat.emissive.setHex(0xffdfa6);
      coveLedMat.emissiveIntensity = 0.95;
      pendantGlowMat.emissive.setHex(0xffd28a);
      pendantGlowMat.emissiveIntensity = 1.45;

      floorSunStreakMat.opacity = 0.34;
    }

    applyGlossToPhysicalMaterials();
  };

  const applyLightingMode = (isNight: boolean) => {
    setLightingPreset(isNight ? 'warm_spots' : 'daylight');
  };
  setLightingPreset('daylight');

  const setRoomPreset = (preset: ShowroomRoomPresetId) => {
    currentRoomPreset = preset;
    if (preset === 'living_room') {
      kitchenGroup.visible = true;
      decorGroup.visible = true;
      sofaGroup.visible = true;
      coffeeTable.visible = true;
      credenzaGroup.visible = !isCustomWallActive;
      artFrame.visible = !isCustomWallActive;
      artCanvas.visible = !isCustomWallActive;
      kitchenDiningGroup.visible = false;
      bathroomGroup.visible = false;
      garageGroup.visible = false;
    } else if (preset === 'kitchen') {
      kitchenGroup.visible = true;
      decorGroup.visible = true;
      sofaGroup.visible = false;
      coffeeTable.visible = false;
      credenzaGroup.visible = false;
      artFrame.visible = !isCustomWallActive;
      artCanvas.visible = !isCustomWallActive;
      kitchenDiningGroup.visible = true;
      bathroomGroup.visible = false;
      garageGroup.visible = false;
    } else if (preset === 'bathroom') {
      kitchenGroup.visible = false;
      decorGroup.visible = false;
      kitchenDiningGroup.visible = false;
      bathroomGroup.visible = true;
      garageGroup.visible = false;
    } else if (preset === 'garage') {
      kitchenGroup.visible = false;
      decorGroup.visible = false;
      kitchenDiningGroup.visible = false;
      bathroomGroup.visible = false;
      garageGroup.visible = true;
    }
  };

  const setResinGlossLevel = (gloss01: number) => {
    currentResinGlossLevel = THREE.MathUtils.clamp(gloss01, 0, 1);
    applyGlossToPhysicalMaterials();
  };

  const setFinish = (
    finish: PorcelainFinish,
    marbleTextures: Record<string, THREE.CanvasTexture>
  ) => {
    const tex =
      marbleTextures[finish.id] ?? (finish.type === 'solid' ? null : defaultMarbleTex);
    if (tex) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
    }
    lastCatalogFloorMap = tex;
    lastCatalogFloorColor = finish.color;

    if (!isCustomFloorActive) {
      epoxyFloorMat.color.set(finish.color);
      epoxyFloorMat.map = tex;
      epoxyFloorMat.metalness = finish.metalness;
      epoxyFloorMat.ior = finish.ior;
      applyGlossToPhysicalMaterials();
    }
  };

  const setWall = (
    wall: WallFinish,
    wallTextures: Record<string, THREE.CanvasTexture>
  ) => {
    let targetMap: THREE.Texture | null = null;
    let targetColor = 0xffffff;
    let baseRough = 0.42;
    let baseMetal = 0.04;

    if (wall.type === 'wood-slats') {
      const toneKey =
        wall.id === 'wood-slats-imbuia'
          ? 'woodSlatsImbuia'
          : wall.id === 'wood-slats-marupa'
          ? 'woodSlatsMarupa'
          : 'woodSlatsFreijo';
      targetMap = wallTextures[toneKey] || woodSlatsFallbackTex;
      baseRough = 0.36;
      baseMetal = 0.04;
    } else if (wall.type === 'wallpaper-3d') {
      const wpKey =
        wall.id === 'wallpaper-3d-waves'
          ? 'wallpaper3dWaves'
          : wall.id === 'wallpaper-3d-modern'
          ? 'wallpaper3dModern'
          : 'wallpaper3dGeo';
      targetMap = wallTextures[wpKey] || null;
      baseRough = 0.28;
      baseMetal = 0.06;
    } else if (wall.type === 'architectural-concrete') {
      targetMap = wallTextures.architecturalConcrete || wallTextures.cement || null;
      baseRough = 0.45;
      baseMetal = 0.03;
    } else if (wall.type === 'cement') {
      targetMap = wallTextures.cement || null;
      baseRough = 0.48;
      baseMetal = 0.02;
    } else if (wall.type === 'calacatta' || wall.type === 'onix') {
      targetMap = wallTextures[wall.type] || null;
      baseRough = 0.05;
      baseMetal = 0.08;
    } else {
      targetColor = wall.color;
      targetMap = null;
      baseRough = 0.34;
      baseMetal = 0.03;
    }

    mainWallMat.color.setHex(targetColor);
    mainWallMat.map = targetMap;
    mainWallMat.roughness = baseRough;
    mainWallMat.metalness = baseMetal;
    mainWallMat.needsUpdate = true;

    lastCatalogWallMap = targetMap;
    lastCatalogWallColor = targetColor;

    if (!isCustomWallActive) {
      accentWallMat.color.setHex(targetColor);
      accentWallMat.map = targetMap;
      accentWallMat.metalness = baseMetal;
      applyGlossToPhysicalMaterials();
    }
  };

  const setCustomSurfaceTexture = (
    target: ShowroomCustomSurfaceTarget,
    settings: ShowroomCustomTextureSettings
  ) => {
    currentResinGlossLevel = THREE.MathUtils.clamp(settings.glossLevel, 0, 1);

    if (target === 'floor') {
      if (!settings.enabled || !settings.dataUrl) {
        isCustomFloorActive = false;
        epoxyFloorMat.color.setHex(lastCatalogFloorColor);
        epoxyFloorMat.map = lastCatalogFloorMap;
        applyGlossToPhysicalMaterials();
        return;
      }

      isCustomFloorActive = true;
      if (customFloorTexture && customFloorDataUrl === settings.dataUrl) {
        applyUvTransformToTexture(customFloorTexture, settings, 1, 1);
        epoxyFloorMat.color.setHex(0xffffff);
        epoxyFloorMat.map = customFloorTexture;
        applyGlossToPhysicalMaterials();
        return;
      }

      customFloorDataUrl = settings.dataUrl;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (customFloorDataUrl !== settings.dataUrl) return;
        const tex = trackTex(new THREE.Texture(img));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        applyUvTransformToTexture(tex, settings, 1, 1);
        customFloorTexture = tex;
        if (isCustomFloorActive) {
          epoxyFloorMat.color.setHex(0xffffff);
          epoxyFloorMat.map = tex;
          applyGlossToPhysicalMaterials();
        }
      };
      img.src = settings.dataUrl;
    } else {
      if (!settings.enabled || !settings.dataUrl) {
        isCustomWallActive = false;
        accentWallMat.color.setHex(lastCatalogWallColor);
        accentWallMat.map = lastCatalogWallMap;
        setRoomPreset(currentRoomPreset);
        applyGlossToPhysicalMaterials();
        return;
      }

      isCustomWallActive = true;
      setRoomPreset(currentRoomPreset);

      if (customWallTexture && customWallDataUrl === settings.dataUrl) {
        applyUvTransformToTexture(customWallTexture, settings, 1, 1);
        accentWallMat.color.setHex(0xffffff);
        accentWallMat.map = customWallTexture;
        applyGlossToPhysicalMaterials();
        return;
      }

      customWallDataUrl = settings.dataUrl;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (customWallDataUrl !== settings.dataUrl) return;
        const tex = trackTex(new THREE.Texture(img));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        applyUvTransformToTexture(tex, settings, 1, 1);
        customWallTexture = tex;
        if (isCustomWallActive) {
          accentWallMat.color.setHex(0xffffff);
          accentWallMat.map = tex;
          applyGlossToPhysicalMaterials();
        }
      };
      img.src = settings.dataUrl;
    }
  };

  // =========================================================================
  // 7. MOTOR HÍBRIDO FOTO REALISTA (PortfolioHybridPhoto2D) vs MAQUETE 3D
  // =========================================================================
  const model3dChildren = [...rootGroup.children];
  const model3dGroup = new THREE.Group();
  model3dGroup.name = 'portfolio_model3d_maquete_group';
  for (const child of model3dChildren) {
    model3dGroup.add(child);
  }
  rootGroup.add(model3dGroup);

  const hybridPhoto2D = new PortfolioHybridPhoto2D(renderer, camera, epoxyFloorMat);
  rootGroup.add(hybridPhoto2D.group);

  let currentViewMode: PortfolioViewMode = 'model3d';
  let currentPhotoPresetId: string =
    PORTFOLIO_PHOTO_PRESETS[0]?.id ?? 'sala-estar-moderna';
  let currentSplitRatio = 0;

  const setPhotoPreset = (presetId: string) => {
    const preset = getPortfolioPhotoPresetById(presetId);
    currentPhotoPresetId = preset.id;
    void hybridPhoto2D.loadPreset(preset);
  };

  const setViewMode = (mode: PortfolioViewMode) => {
    currentViewMode = mode;
    if (mode === 'photo2d') {
      model3dGroup.visible = false;
      hybridPhoto2D.setVisible(true);
      const preset = getPortfolioPhotoPresetById(currentPhotoPresetId);
      void hybridPhoto2D.loadPreset(preset);
      hybridPhoto2D.setSplitRatio(currentSplitRatio);
      hybridPhoto2D.syncFrustumPlanes();
    } else {
      hybridPhoto2D.setVisible(false);
      model3dGroup.visible = true;
      setSplitRatio(currentSplitRatio);
    }
  };

  const setSplitRatio = (ratio: number) => {
    // ratio 0 = 100% Showroom Epóxi, ratio 0.5 = 50/50 Antes & Depois, ratio 1 = 100% Piso Cerâmico Antigo
    const clamped = THREE.MathUtils.clamp(ratio, 0, 1);
    currentSplitRatio = clamped;
    hybridPhoto2D.setSplitRatio(clamped);

    const offset = THREE.MathUtils.lerp(-6.2, 6.2, clamped);
    syncClipOffset(offset);
    if (clamped <= 0.02 || clamped >= 0.98) {
      seamGroup.visible = false;
    } else {
      seamGroup.visible = true;
      rebuildFloorSeam(offset);
    }
  };

  // Inicializa com currentViewMode = 'model3d' como padrão (Maquete 3D direta)
  setViewMode('model3d');

  const handleWindowResize = () => {
    if (currentViewMode === 'photo2d' && hybridPhoto2D.group.visible) {
      hybridPhoto2D.syncFrustumPlanes();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', handleWindowResize);
  }

  const update = (_delta: number, _elapsedTime: number) => {
    if (currentViewMode === 'photo2d' && hybridPhoto2D.group.visible) {
      hybridPhoto2D.syncFrustumPlanes();
    }
  };

  const dispose = () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', handleWindowResize);
    }
    hybridPhoto2D.dispose();
    floorReflector.dispose();
    if (floorSeamLine) {
      floorSeamLine.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    }
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    group: rootGroup,
    setViewMode,
    getViewMode: () => currentViewMode,
    setPhotoPreset,
    getPhotoPresetId: () => currentPhotoPresetId,
    setFinish,
    setWall,
    setSplitRatio,
    setNightMode: applyLightingMode,
    getNightMode: () => isNightActive,
    setLightingPreset,
    getLightingPreset: () => currentLightingPreset,
    setRoomPreset,
    getRoomPreset: () => currentRoomPreset,
    setResinGlossLevel,
    getResinGlossLevel: () => currentResinGlossLevel,
    setCustomSurfaceTexture,
    update,
    dispose,
  };
}
