import * as THREE from 'three';
import {
  CLOSED_ROOM_ARCHITECTURE_SPECS,
  computeRoomBaseboardSegments,
  type ClosedInteriorRoomId,
  type ClosedRoomArchitectureSpec,
  type DoorArchitectureSpec,
  type WallSide,
  type WindowArchitectureSpec,
} from '../utils/ceramicArchitectureSpec.ts';
import { createUsedKraftCardboardTextures } from './jobsiteLogistics3D.ts';

export const MAX_DOOR_OPEN_RAD = THREE.MathUtils.degToRad(85);
export const DOOR_SWING_DURATION_SEC = 0.6;

export interface ServiceRoomWalkZone {
  wall: WallSide;
  doorCenterAlong: number;
  doorHalfWidth: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  isOpen?: boolean;
}

export type WindowLeafId = 'left' | 'right';
export type TelescopicWindowLeafId = WindowLeafId;

export interface ClosedRoomArchitectureController {
  envId: ClosedInteriorRoomId;
  archGroup: THREE.Group;
  doorGroup: THREE.Group;
  windowGroup: THREE.Group;
  doorHitbox: THREE.Mesh;
  windowHitbox: THREE.Mesh;
  windowLeftHitbox: THREE.Mesh;
  windowRightHitbox: THREE.Mesh;
  leftHandleObject: THREE.Object3D;
  rightHandleObject: THREE.Object3D;
  doorHandleObject: THREE.Object3D;
  doorWorldPos: THREE.Vector3;
  windowWorldPos: THREE.Vector3;
  doorHandleWorldPos: THREE.Vector3;
  windowLeftHandleWorldPos: THREE.Vector3;
  windowRightHandleWorldPos: THREE.Vector3;
  doorStepWorldPos: THREE.Vector3;
  serviceDeliveryAnchorWorldPos: THREE.Vector3;
  serviceDeliveryInwardDir: { x: number; z: number };
  serviceRoomWalkZone: ServiceRoomWalkZone;
  isDoorOpen: boolean;
  isWindowOpen: boolean;
  isLeftLeafOpen: boolean;
  isRightLeafOpen: boolean;
  doorOpen01: number;
  windowOpen01: number;
  leftLeafOpen01: number;
  rightLeafOpen01: number;
  setDoorOpen: (open: boolean) => boolean;
  toggleDoor: () => boolean;
  setWindowOpen: (open: boolean) => boolean;
  toggleWindow: () => boolean;
  setWindowLeafOpen: (leaf: WindowLeafId, open: boolean) => boolean;
  getNearestWindowLeaf: (playerWorldPos?: THREE.Vector3 | null) => WindowLeafId;
  toggleWindowLeaf: (leaf: WindowLeafId) => boolean;
  toggleNearestWindowLeaf: (
    playerWorldPos?: THREE.Vector3 | null
  ) => { leaf: WindowLeafId; isOpen: boolean; anyOpen: boolean };
  update: (
    delta: number,
    elapsedTime: number,
    sunLight: THREE.DirectionalLight | null,
    isActiveRoom: boolean,
    isNightMode: boolean,
    isDustRiskStage?: boolean
  ) => void;
  dispose: () => void;
}

/**
 * Gera uma geometria de parede plana com recorte real para o vão da porta 3D,
 * preservando UVs normalizadas [0..1] compatíveis com texturas/bump maps de alvenaria.
 */
export function createWallWithDoorOpeningGeometry(
  wallLength: number,
  wallHeight: number,
  holeCenterX: number,
  doorWidth: number,
  doorHeight: number
): THREE.ShapeGeometry {
  const halfLen = wallLength * 0.5;
  const halfH = wallHeight * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-halfLen, -halfH);
  shape.lineTo(halfLen, -halfH);
  shape.lineTo(halfLen, halfH);
  shape.lineTo(-halfLen, halfH);
  shape.closePath();

  const halfDoorW = doorWidth * 0.5;
  const hx0 = THREE.MathUtils.clamp(holeCenterX - halfDoorW, -halfLen + 0.1, halfLen - 0.1);
  const hx1 = THREE.MathUtils.clamp(holeCenterX + halfDoorW, -halfLen + 0.1, halfLen - 0.1);
  const hy0 = -halfH + 0.002;
  const hy1 = Math.min(halfH - 0.1, -halfH + doorHeight);

  if (hx1 > hx0 + 0.1 && hy1 > hy0 + 0.2) {
    const hole = new THREE.Path();
    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ShapeGeometry(shape, 1);
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvArr[i * 2] = (x + halfLen) / Math.max(0.01, wallLength);
    uvArr[i * 2 + 1] = (y + halfH) / Math.max(0.01, wallHeight);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gera uma geometria de parede plana com recorte real para o vão da janela ampla,
 * preservando UVs normalizadas [0..1] para texturas/bump maps da alvenaria.
 */
export function createWallWithWindowOpeningGeometry(
  wallLength: number,
  wallHeight: number,
  windowCenterX: number,
  windowCenterY: number,
  windowWidth: number,
  windowHeight: number
): THREE.ShapeGeometry {
  const halfLen = wallLength * 0.5;
  const halfH = wallHeight * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-halfLen, -halfH);
  shape.lineTo(halfLen, -halfH);
  shape.lineTo(halfLen, halfH);
  shape.lineTo(-halfLen, halfH);
  shape.closePath();

  // Recuo sutil de 4cm para a moldura em alumínio preto sobrepor a quina da alvenaria sem frestas
  const halfWinW = Math.max(0.2, windowWidth * 0.5 - 0.04);
  const halfWinH = Math.max(0.2, windowHeight * 0.5 - 0.04);
  const localWinY = windowCenterY - halfH;

  const hx0 = THREE.MathUtils.clamp(windowCenterX - halfWinW, -halfLen + 0.12, halfLen - 0.12);
  const hx1 = THREE.MathUtils.clamp(windowCenterX + halfWinW, -halfLen + 0.12, halfLen - 0.12);
  const hy0 = THREE.MathUtils.clamp(localWinY - halfWinH, -halfH + 0.12, halfH - 0.12);
  const hy1 = THREE.MathUtils.clamp(localWinY + halfWinH, -halfH + 0.12, halfH - 0.12);

  if (hx1 > hx0 + 0.2 && hy1 > hy0 + 0.2) {
    const hole = new THREE.Path();
    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ShapeGeometry(shape, 1);
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvArr[i * 2] = (x + halfLen) / Math.max(0.01, wallLength);
    uvArr[i * 2 + 1] = (y + halfH) / Math.max(0.01, wallHeight);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  geo.computeVertexNormals();
  return geo;
}

const WINDOW_VISTA_IMAGE_PATH = '/assets/vista_janela.webp';
const LIVING_WINDOW_VISTA_IMAGE_PATH = '/assets/vista_janela_bairro.jpg';
const WINDOW_VISTA_ASPECT = 3134 / 1344; // ~2.3318:1

const cachedWindowVistaTextures = new Map<string, THREE.Texture>();
const failedWindowVistaPaths = new Set<string>();

function configureWindowVistaTexture(texture: THREE.Texture): THREE.Texture {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

function getWindowVistaTexture(
  imagePath: string = WINDOW_VISTA_IMAGE_PATH,
  onReady?: (tex: THREE.Texture) => void,
  onError?: (failedTex: THREE.Texture) => void
): THREE.Texture | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const existing = cachedWindowVistaTextures.get(imagePath);
  if (existing) {
    if (existing.image) {
      onReady?.(existing);
    }
    return existing;
  }

  const loader = new THREE.TextureLoader();
  let texRef: THREE.Texture;
  texRef = loader.load(
    imagePath,
    (loaded) => {
      configureWindowVistaTexture(loaded);
      cachedWindowVistaTextures.set(imagePath, loaded);
      onReady?.(loaded);
    },
    undefined,
    () => {
      failedWindowVistaPaths.add(imagePath);
      cachedWindowVistaTextures.delete(imagePath);
      onError?.(texRef);
    }
  );
  configureWindowVistaTexture(texRef);
  cachedWindowVistaTextures.set(imagePath, texRef);
  return texRef;
}

/**
 * Vista externa 2D panorâmica real (`vista_janela.png`, ou `vista_janela_bairro.jpg` na `living_room`
 * com fallback silencioso) em semicilindro suave posicionado ~5.2m fora da janela.
 */
function createUrbanWindowExterior3D(
  spec: WindowArchitectureSpec,
  envId?: ClosedInteriorRoomId
): THREE.Group {
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = `urban_window_exterior_${spec.wall}`;

  // Semicilindro fechado de 180° (+40%+ cobertura lateral) ancorado logo atrás da parede externa
  // (z <= -0.08m), eliminando totalmente qualquer fresta branca mesmo com câmera muito girada de lado.
  const radius = Math.max(6.2, spec.width * 1.16);
  const centerZ = -0.08;
  const halfTheta = Math.PI * 0.5;
  const thetaLength = Math.PI;
  const thetaStart = Math.PI - halfTheta;

  // Preserva a proporção panorâmica da vista sem distorcer os prédios/casas
  const arcWidth = radius * thetaLength;
  const arcHeight = Math.max(spec.height + 3.0, arcWidth / WINDOW_VISTA_ASPECT);

  const vistaGeo = new THREE.CylinderGeometry(
    radius,
    radius,
    arcHeight,
    56,
    1,
    true,
    thetaStart,
    thetaLength
  );

  // Inverte U horizontalmente pois observamos a face côncava interna (THREE.BackSide) olhando para -Z
  const uvAttr = vistaGeo.getAttribute('uv');
  if (uvAttr) {
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setX(i, 1 - uvAttr.getX(i));
    }
    uvAttr.needsUpdate = true;
  }

  const dayColor = new THREE.Color(0xffffff);
  const nightColor = new THREE.Color(0x24344d);
  const fallbackTexture = (() => {
    const data = new Uint8Array([196, 224, 246, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  })();

  const vistaUniforms = {
    uMap: { value: fallbackTexture as THREE.Texture },
    uTint: { value: dayColor.clone() },
    uTime: { value: 0 },
    uWindowOpen: { value: 0 },
    uNightMix: { value: 0 },
    uAspect: { value: WINDOW_VISTA_ASPECT },
  };

  let exteriorDisposed = false;
  let fallbackDisposed = false;
  const disposePlaceholderTexture = () => {
    if (!fallbackDisposed) {
      fallbackDisposed = true;
      fallbackTexture.dispose();
    }
  };

  const applyResolvedVistaTexture = (resolvedTex: THREE.Texture) => {
    if (exteriorDisposed) return;
    vistaUniforms.uMap.value = resolvedTex;
    disposePlaceholderTexture();
  };

  const preferLivingVista =
    envId === 'living_room' && !failedWindowVistaPaths.has(LIVING_WINDOW_VISTA_IMAGE_PATH);

  if (preferLivingVista) {
    const primaryTex = getWindowVistaTexture(
      LIVING_WINDOW_VISTA_IMAGE_PATH,
      (loadedTex) => applyResolvedVistaTexture(loadedTex),
      (failedTex) => {
        failedTex.dispose();
        if (exteriorDisposed) return;
        const defaultTex = getWindowVistaTexture(WINDOW_VISTA_IMAGE_PATH, (loadedDefault) =>
          applyResolvedVistaTexture(loadedDefault)
        );
        if (defaultTex?.image) {
          applyResolvedVistaTexture(defaultTex);
        }
      }
    );
    if (primaryTex?.image) {
      applyResolvedVistaTexture(primaryTex);
    }
  } else {
    const defaultTex = getWindowVistaTexture(WINDOW_VISTA_IMAGE_PATH, (loadedDefault) =>
      applyResolvedVistaTexture(loadedDefault)
    );
    if (defaultTex) {
      vistaUniforms.uMap.value = defaultTex;
      if (defaultTex.image) {
        disposePlaceholderTexture();
      }
    }
  }

  const vistaMat = new THREE.ShaderMaterial({
    uniforms: vistaUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      uniform float uTime;
      uniform float uWindowOpen;
      uniform float uNightMix;
      uniform float uAspect;
      varying vec2 vUv;

      // Máscara seletiva estritamente para as copas verdes das árvores na imagem 2D existente
      // (prédios bege/cinza, telhados terracota e céu azul/nuvens retornam 0.0)
      float foliageMask(vec3 col, vec2 uv) {
        float gExcess = col.g - max(col.r * 0.94, col.b * 1.08);
        float greenDom = smoothstep(0.010, 0.045, gExcess);
        float notTooBright = 1.0 - smoothstep(0.55, 0.85, col.b);
        float lowerBand = 1.0 - smoothstep(0.42, 0.54, uv.y);
        return greenDom * notTooBright * lowerBand;
      }

      // Silhueta pequena e discreta de pássaro com bater suave de asas
      float birdSilhouette(vec2 uv, vec2 center, float size, float wingPhase, float dir) {
        vec2 p = uv - center;
        p.x *= uAspect;
        p.x *= dir;
        // Recorte rápido de bounding box
        if (abs(p.x) > size * 2.4 || abs(p.y) > size * 1.7) return 0.0;

        float ax = abs(p.x) / max(0.0001, size);
        float flap = sin(wingPhase);
        // Curva orgânica de asa em "M" suave (levanta e abaixa suavemente)
        float wingCurve = (0.32 * flap - 0.14) * pow(ax, 1.15) + 0.18 * sin(min(ax, 1.4) * 2.2);
        float spanMask = 1.0 - smoothstep(1.25, 1.55, ax);
        float thickness = mix(0.18, 0.055, clamp(ax / 1.45, 0.0, 1.0)) * size;
        float distWing = abs(p.y - wingCurve * size);
        float wing = (1.0 - smoothstep(thickness * 0.45, thickness, distWing)) * spanMask;

        // Pequeno corpo central alongado
        vec2 bp = p / vec2(size * 0.42, size * 0.17);
        float body = 1.0 - smoothstep(0.65, 1.05, length(bp));

        return clamp(max(wing, body), 0.0, 1.0);
      }

      // Trajetória periódica de um pequeno bando de 2 a 3 pássaros cruzando o céu
      float evaluateBirdPass(
        vec2 uv,
        float time,
        float cycleSec,
        float phaseOffset,
        float activeDuration,
        float dir,
        float baseY,
        int count
      ) {
        float tCycle = mod(time + phaseOffset, cycleSec);
        if (tCycle > activeDuration) return 0.0;

        float progress = tCycle / activeDuration;
        // Fade suave nas extremidades horizontais da janela
        float edgeFade = smoothstep(0.0, 0.10, progress) * (1.0 - smoothstep(0.90, 1.0, progress));
        float totalBird = 0.0;

        for (int i = 0; i < 3; i++) {
          if (i >= count) break;
          float fi = float(i);
          float staggerX = fi * 0.026;
          float staggerY = (i == 1 ? 0.017 : (i == 2 ? -0.014 : 0.0));
          float xPos = dir > 0.0
            ? mix(0.04, 0.96, progress) - staggerX
            : mix(0.96, 0.04, progress) + staggerX;
          float glideArc = sin(progress * 3.14159 + fi * 0.9) * 0.024
            + sin(time * 0.85 + fi * 2.1) * 0.005;
          float yPos = baseY + staggerY + glideArc;
          float birdSize = (0.0052 - fi * 0.0005);
          float wingPhase = time * (8.4 + fi * 0.65) + fi * 1.9;
          totalBird = max(totalBird, birdSilhouette(uv, vec2(xPos, yPos), birdSize, wingPhase, dir));
        }

        return totalBird * edgeFade;
      }

      void main() {
        vec3 baseCol = texture2D(uMap, vUv).rgb;

        // 1. Leve balançar orgânico apenas nas copas das árvores (dupla trava: origem E destino verdes)
        float mBase = foliageMask(baseCol, vUv);
        vec3 sceneCol = baseCol;
        if (mBase > 0.005) {
          float breeze = 1.0 + uWindowOpen * 0.30;
          float gust = 0.72 + 0.28 * sin(uTime * 0.45 + vUv.x * 3.4);
          float swayX = (
            sin(uTime * 1.55 + vUv.x * 24.0 + vUv.y * 14.0) * 0.62 +
            sin(uTime * 2.75 + vUv.x * 46.0 - vUv.y * 20.0) * 0.38
          ) * 0.0021 * breeze * gust;
          float swayY = (
            cos(uTime * 1.85 + vUv.x * 30.0 + vUv.y * 16.0) * 0.65 +
            sin(uTime * 3.15 - vUv.x * 38.0 + vUv.y * 24.0) * 0.35
          ) * 0.0011 * breeze * gust;

          vec2 swayUv = clamp(vUv + vec2(swayX, swayY) * mBase, vec2(0.001), vec2(0.999));
          vec3 swayCol = texture2D(uMap, swayUv).rgb;
          float mSway = foliageMask(swayCol, swayUv);
          float safeFoliageMix = mBase * smoothstep(0.10, 0.45, mSway);
          sceneCol = mix(baseCol, swayCol, safeFoliageMix);
        }

        // 2. Pássaros discretos cruzando o céu periodicamente (mascarados para passar atrás dos prédios)
        if (vUv.y > 0.56 && uNightMix < 0.92) {
          // Separa céu azul e nuvens brancas das fachadas creme/bege (onde R > B)
          float skyColorMask = smoothstep(0.22, 0.38, baseCol.b) *
            smoothstep(-0.025, 0.025, baseCol.b - baseCol.r * 0.94);
          float topSkyGuarantee = smoothstep(0.89, 0.93, vUv.y);
          float skyMask = clamp(max(skyColorMask, topSkyGuarantee), 0.0, 1.0) *
            smoothstep(0.56, 0.62, vUv.y);

          if (skyMask > 0.02) {
            float passA = evaluateBirdPass(vUv, uTime, 16.5, 2.0, 9.2, 1.0, 0.77, 2);
            float passB = evaluateBirdPass(vUv, uTime, 23.0, 11.5, 10.4, -1.0, 0.69, 3);
            float birdAlpha = max(passA, passB) * skyMask * (1.0 - uNightMix * 0.85) * 0.62;
            vec3 birdCol = vec3(0.055, 0.070, 0.095);
            sceneCol = mix(sceneCol, birdCol, birdAlpha);
          }
        }

        gl_FragColor = vec4(sceneCol * uTint, 1.0);
        #include <colorspace_fragment>
      }
    `,
    toneMapped: false,
    side: THREE.BackSide,
    fog: false,
  });

  const vistaBackdrop = new THREE.Mesh(vistaGeo, vistaMat);
  vistaBackdrop.name = 'urban_exterior_vista_backdrop';

  // Alinha o horizonte da foto naturalmente com a linha de visão do Paulão (~1.70m–1.95m no mundo)
  // dentro do espaço local da janela (onde y = 0 corresponde a spec.centerY)
  const targetHorizonWorldY = 1.92;
  const localCenterY = targetHorizonWorldY - spec.centerY;
  vistaBackdrop.position.set(0, localCenterY, centerZ);
  exteriorGroup.add(vistaBackdrop);

  let lastNightApplied: boolean | null = null;
  exteriorGroup.userData.setNightMode = (isNight: boolean) => {
    if (lastNightApplied === isNight) return;
    lastNightApplied = isNight;
    vistaUniforms.uTint.value.copy(isNight ? nightColor : dayColor);
    vistaUniforms.uNightMix.value = isNight ? 1.0 : 0.0;
  };

  exteriorGroup.userData.updateExterior = (
    elapsedTime: number,
    windowOpen01: number,
    isNight: boolean
  ) => {
    vistaUniforms.uTime.value = elapsedTime;
    vistaUniforms.uWindowOpen.value = THREE.MathUtils.clamp(windowOpen01, 0, 1);
    vistaUniforms.uNightMix.value = isNight ? 1.0 : 0.0;
  };

  exteriorGroup.userData.dispose = () => {
    exteriorDisposed = true;
    disposePlaceholderTexture();
    vistaGeo.dispose();
    vistaMat.dispose();
  };

  return exteriorGroup;
}

function createWindowLightPoolTexture(paneCols: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);

  // Recorte suave trapezoidal de luz natural entrando pela janela no piso
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, 'rgba(244, 250, 255, 0.0)');
  grad.addColorStop(0.09, 'rgba(248, 252, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(244, 250, 255, 0.56)');
  grad.addColorStop(0.82, 'rgba(238, 246, 255, 0.18)');
  grad.addColorStop(1.0, 'rgba(238, 246, 255, 0.0)');

  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(64, 18);
  ctx.lineTo(448, 18);
  ctx.lineTo(492, 488);
  ctx.lineTo(20, 488);
  ctx.closePath();
  ctx.fill();

  // Sombra suave das travessas verticais da esquadria de alumínio preto dentro do recorte de luz
  if (paneCols > 1) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    for (let c = 1; c < paneCols; c++) {
      const t = c / paneCols;
      const topX = 64 + (448 - 64) * t;
      const botX = 20 + (492 - 20) * t;
      ctx.beginPath();
      ctx.moveTo(topX - 6, 18);
      ctx.lineTo(topX + 6, 18);
      ctx.lineTo(botX + 10, 488);
      ctx.lineTo(botX - 10, 488);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDoorFloorBeamTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, 'rgba(255, 248, 228, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 246, 222, 0.62)');
  grad.addColorStop(0.75, 'rgba(255, 244, 218, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 244, 218, 0.0)');

  ctx.save();
  ctx.filter = 'blur(10px)';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.lineTo(192, 6);
  ctx.lineTo(244, 502);
  ctx.lineTo(12, 502);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftDustMoteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255, 252, 240, 1.0)');
  g.addColorStop(0.42, 'rgba(255, 248, 228, 0.55)');
  g.addColorStop(1.0, 'rgba(255, 248, 228, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function getWallPlacement(
  wall: WallSide,
  alongCoord: number,
  y: number,
  insetFromWall: number,
  roomW: number,
  roomD: number
): { pos: THREE.Vector3; rotY: number } {
  if (wall === 'back') {
    return {
      pos: new THREE.Vector3(alongCoord, y, -roomD * 0.5 + insetFromWall),
      rotY: 0,
    };
  }
  if (wall === 'right') {
    return {
      pos: new THREE.Vector3(roomW * 0.5 - insetFromWall, y, alongCoord),
      rotY: -Math.PI / 2,
    };
  }
  return {
    pos: new THREE.Vector3(-roomW * 0.5 + insetFromWall, y, alongCoord),
    rotY: Math.PI / 2,
  };
}

/**
 * Janela 3D ampla em esquadria de alumínio preto fosco com batente recuado, peitoril,
 * travessas metálicas e folha de correr deslizante no trilho.
 */
export function createWideDaylightWindow3D(
  spec: WindowArchitectureSpec,
  roomW: number,
  roomD: number,
  envId?: ClosedInteriorRoomId
): THREE.Group {
  const group = new THREE.Group();
  group.name = `wide_daylight_window_${spec.wall}`;

  const { width, height, paneCols, paneRows } = spec;
  const frameDepth = 0.14;
  const outerBorder = 0.075;
  const mullionThick = 0.042;

  const blackAluminumMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.36,
    metalness: 0.72,
  });

  const innerCasingMat = new THREE.MeshStandardMaterial({
    color: 0xebe6dd,
    roughness: 0.72,
    metalness: 0.02,
  });

  const sillStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c7,
    roughness: 0.34,
    metalness: 0.04,
  });

  const daylightGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8f4ff,
    emissive: new THREE.Color(0xdceeff),
    emissiveIntensity: 0.08,
    transparent: true,
    opacity: 0.14,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 0.9,
    ior: 1.5,
    depthWrite: false,
  });

  // 1. Batente/moldura de acabamento em alvenaria pintada recuada (dá profundidade real na parede)
  const revealTop = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.16, 0.06, frameDepth + 0.03),
    innerCasingMat
  );
  revealTop.position.set(0, height * 0.5 + 0.03, frameDepth * 0.45);
  revealTop.castShadow = true;
  revealTop.receiveShadow = true;

  const revealLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, height + 0.06, frameDepth + 0.03),
    innerCasingMat
  );
  revealLeft.position.set(-width * 0.5 - 0.05, 0, frameDepth * 0.45);
  revealLeft.castShadow = true;
  revealLeft.receiveShadow = true;

  const revealRight = revealLeft.clone();
  revealRight.position.x = width * 0.5 + 0.05;

  // Peitoril (pedra clara projetada na base da janela)
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.24, 0.055, frameDepth + 0.09),
    sillStoneMat
  );
  sill.position.set(0, -height * 0.5 - 0.028, frameDepth * 0.55);
  sill.castShadow = true;
  sill.receiveShadow = true;
  group.add(revealTop, revealLeft, revealRight, sill);

  // 2. Vista externa 3D urbana (céu com gradiente suave, prédios vizinhos ou bairro residencial na living_room)
  const urbanExterior = createUrbanWindowExterior3D(spec, envId);
  group.add(urbanExterior);

  // 2B. Vidro superior fixo apenas na bandeira superior (quando paneRows === 2), deixando o vão inferior para as 3 folhas telescópicas
  const innerW = width - outerBorder * 2;
  const innerH = height - outerBorder * 2;
  const transomFrac = paneRows === 2 ? 0.72 : 1.0;

  if (paneRows === 2) {
    const upperBandH = innerH * (1 - transomFrac);
    const upperBandCenterY = -innerH * 0.5 + innerH * transomFrac + upperBandH * 0.5;
    const upperGlassMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(innerW - 0.01, Math.max(0.1, upperBandH - 0.01)),
      daylightGlassMat
    );
    upperGlassMesh.name = 'daylight_window_glass';
    upperGlassMesh.position.set(0, upperBandCenterY, frameDepth * 0.36);
    group.add(upperGlassMesh);
  }

  // 3. Quadro externo em alumínio preto anodizado/fosco
  const topFrame = new THREE.Mesh(
    new THREE.BoxGeometry(width, outerBorder, frameDepth),
    blackAluminumMat
  );
  topFrame.position.set(0, height * 0.5 - outerBorder * 0.5, frameDepth * 0.48);

  const botFrame = new THREE.Mesh(
    new THREE.BoxGeometry(width, outerBorder, frameDepth),
    blackAluminumMat
  );
  botFrame.position.set(0, -height * 0.5 + outerBorder * 0.5, frameDepth * 0.48);

  const leftFrame = new THREE.Mesh(
    new THREE.BoxGeometry(outerBorder, height, frameDepth),
    blackAluminumMat
  );
  leftFrame.position.set(-width * 0.5 + outerBorder * 0.5, 0, frameDepth * 0.48);

  const rightFrame = new THREE.Mesh(
    new THREE.BoxGeometry(outerBorder, height, frameDepth),
    blackAluminumMat
  );
  rightFrame.position.set(width * 0.5 - outerBorder * 0.5, 0, frameDepth * 0.48);

  topFrame.castShadow = botFrame.castShadow = leftFrame.castShadow = rightFrame.castShadow = true;
  group.add(topFrame, botFrame, leftFrame, rightFrame);

  // 4. Travessa horizontal da bandeira superior e divisória central alinhada às 2 folhas móveis
  const leafCount = 2;
  const bayW = innerW / leafCount;

  if (paneRows === 2) {
    const transomY = -innerH * 0.5 + innerH * transomFrac;
    const transom = new THREE.Mesh(
      new THREE.BoxGeometry(innerW + 0.02, mullionThick * 0.88, frameDepth * 0.72),
      blackAluminumMat
    );
    transom.position.set(0, transomY, frameDepth * 0.42);
    transom.castShadow = true;
    group.add(transom);

    const upperBandH = innerH * (1 - transomFrac);
    const upperBandCenterY = transomY + upperBandH * 0.5;
    for (let c = 1; c < leafCount; c++) {
      const x = -innerW * 0.5 + (innerW * c) / leafCount;
      const upperMullion = new THREE.Mesh(
        new THREE.BoxGeometry(mullionThick * 0.85, upperBandH, frameDepth * 0.58),
        blackAluminumMat
      );
      upperMullion.position.set(x, upperBandCenterY, frameDepth * 0.38);
      upperMullion.castShadow = true;
      group.add(upperMullion);
    }
  }

  // 5. Sistema de 2 Folhas Móveis Independentes sobre 2 Trilhos Paralelos:
  //    - Folha Esquerda (`window_leaf_left`): móvel no trilho traseiro, maçaneta própria à esquerda
  //    - Folha Direita (`window_leaf_right`): móvel no trilho dianteiro, maçaneta própria à direita
  const movableH = innerH * transomFrac - 0.012;
  const movableCenterY = -innerH * 0.5 + movableH * 0.5 + 0.006;
  const railZOffsets = [frameDepth * 0.38, frameDepth * 0.68];

  const railTrackMat = new THREE.MeshStandardMaterial({
    color: 0x333b48,
    roughness: 0.34,
    metalness: 0.78,
  });

  const topTrackY = -innerH * 0.5 + innerH * transomFrac - 0.007;
  for (let rIdx = 0; rIdx < railZOffsets.length; rIdx++) {
    const rz = railZOffsets[rIdx];
    const trackBottom = new THREE.Mesh(
      new THREE.BoxGeometry(innerW, 0.012, 0.016),
      railTrackMat
    );
    trackBottom.position.set(0, -innerH * 0.5 + 0.006, rz);
    group.add(trackBottom);

    const trackTop = new THREE.Mesh(
      new THREE.BoxGeometry(innerW, 0.012, 0.016),
      railTrackMat
    );
    trackTop.position.set(0, topTrackY, rz);
    group.add(trackTop);
  }

  const sashGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.05,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95,
    envMapIntensity: 1.65,
    side: THREE.DoubleSide,
  });

  const handleMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd4d8e2,
    roughness: 0.22,
    metalness: 0.88,
  });

  const sashW = bayW + 0.024;
  const sashThick = 0.022;
  const sashBar = 0.034;

  const createDualSlidingLeaf3D = (
    leafName: string,
    handleSide: 'left' | 'right',
    hitboxName: string
  ): {
    leafGroup: THREE.Group;
    handleNode: THREE.Group;
    leafHitbox: THREE.Mesh;
  } => {
    const leafGroup = new THREE.Group();
    leafGroup.name = leafName;

    const leafGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(
        Math.max(0.2, sashW - sashBar * 1.8),
        Math.max(0.2, movableH - sashBar * 1.8)
      ),
      sashGlassMat
    );
    leafGlass.position.z = 0.001;

    const sashTop = new THREE.Mesh(
      new THREE.BoxGeometry(sashW, sashBar, sashThick),
      blackAluminumMat
    );
    sashTop.position.y = movableH * 0.5 - sashBar * 0.5;

    const sashBot = new THREE.Mesh(
      new THREE.BoxGeometry(sashW, sashBar, sashThick),
      blackAluminumMat
    );
    sashBot.position.y = -movableH * 0.5 + sashBar * 0.5;

    const sashLeft = new THREE.Mesh(
      new THREE.BoxGeometry(sashBar, movableH, sashThick),
      blackAluminumMat
    );
    sashLeft.position.x = -sashW * 0.5 + sashBar * 0.5;

    const sashRight = new THREE.Mesh(
      new THREE.BoxGeometry(sashBar, movableH, sashThick),
      blackAluminumMat
    );
    sashRight.position.x = sashW * 0.5 - sashBar * 0.5;

    sashTop.castShadow = sashBot.castShadow = sashLeft.castShadow = sashRight.castShadow = true;
    leafGroup.add(leafGlass, sashTop, sashBot, sashLeft, sashRight);

    // Maçaneta / puxador estruturado em nó dedicado para mira e futuro IK de mão
    const handleNode = new THREE.Group();
    handleNode.name = `${leafName}_latch_handle`;
    const baseEscutcheon = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.145, 0.012),
      handleMetalMat
    );
    baseEscutcheon.position.set(0, 0, sashThick * 0.5 + 0.006);
    const pullBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.12, 0.022),
      handleMetalMat
    );
    pullBar.position.set(0, 0, sashThick * 0.5 + 0.022);
    handleNode.add(baseEscutcheon, pullBar);

    const handleLocalX =
      handleSide === 'left'
        ? -sashW * 0.5 + sashBar * 0.55
        : sashW * 0.5 - sashBar * 0.55;
    handleNode.position.set(handleLocalX, -movableH * 0.08, 0);
    leafGroup.add(handleNode);

    // Hitbox dedicada que acompanha o movimento da folha e da sua maçaneta no trilho
    const leafHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(sashW + 0.02, movableH + 0.06, 0.18),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    leafHitbox.name = hitboxName;
    leafHitbox.position.set(0, 0, 0.02);
    leafGroup.add(leafHitbox);

    return { leafGroup, handleNode, leafHitbox };
  };

  // Batentes físicos do marco interno de alumínio (garante zero clipping na parede/esquadria)
  const minLeafCenterX = -innerW * 0.5 + sashW * 0.5;
  const maxLeafCenterX = innerW * 0.5 - sashW * 0.5;
  const xLeftClosed = minLeafCenterX;
  const xLeftOpen = maxLeafCenterX;
  const xRightClosed = maxLeafCenterX;
  const xRightOpen = minLeafCenterX;

  const leftBuilt = createDualSlidingLeaf3D(
    'window_leaf_left',
    'left',
    'arch_window_left_hitbox'
  );
  const leftSlidingLeaf = leftBuilt.leafGroup;
  leftSlidingLeaf.position.set(xLeftClosed, movableCenterY, railZOffsets[0]);
  group.add(leftSlidingLeaf);

  const rightBuilt = createDualSlidingLeaf3D(
    'window_leaf_right',
    'right',
    'arch_window_right_hitbox'
  );
  const rightSlidingLeaf = rightBuilt.leafGroup;
  rightSlidingLeaf.position.set(xRightClosed, movableCenterY, railZOffsets[1]);
  group.add(rightSlidingLeaf);

  // Hitbox global de fallback (desativada do raycast quando hitboxes por folha estão em uso, mantida como referência de bounding box)
  const windowHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.12, height + 0.12, 0.28),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  windowHitbox.name = 'arch_window_hitbox';
  windowHitbox.position.set(0, 0, frameDepth * 0.5);
  group.add(windowHitbox);

  const placement = getWallPlacement(spec.wall, spec.alongCoord, spec.centerY, 0.014, roomW, roomD);
  group.position.copy(placement.pos);
  group.rotation.y = placement.rotY;

  group.userData.leftSlidingLeaf = leftSlidingLeaf;
  group.userData.rightSlidingLeaf = rightSlidingLeaf;
  group.userData.leftHandleNode = leftBuilt.handleNode;
  group.userData.rightHandleNode = rightBuilt.handleNode;
  group.userData.leftWindowHitbox = leftBuilt.leafHitbox;
  group.userData.rightWindowHitbox = rightBuilt.leafHitbox;
  group.userData.minLeafCenterX = minLeafCenterX;
  group.userData.maxLeafCenterX = maxLeafCenterX;
  group.userData.leftSashClosedX = xLeftClosed;
  group.userData.leftSashOpenX = xLeftOpen;
  group.userData.rightSashClosedX = xRightClosed;
  group.userData.rightSashOpenX = xRightOpen;
  group.userData.daylightGlassMat = daylightGlassMat;
  group.userData.sashGlassMat = sashGlassMat;
  group.userData.windowHitbox = windowHitbox;
  group.userData.urbanExteriorSetNightMode = urbanExterior.userData.setNightMode;
  group.userData.urbanExteriorUpdate = urbanExterior.userData.updateExterior;
  group.userData.urbanExteriorDispose = urbanExterior.userData.dispose;
  return group;
}

/**
 * Recorte suave de luz natural projetado no piso coerentemente em frente à janela.
 */
export function createWindowFloorLightPool3D(
  spec: WindowArchitectureSpec,
  roomW: number,
  roomD: number
): THREE.Mesh {
  const tex = createWindowLightPoolTexture(spec.paneCols);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xf6faff,
    map: tex ?? undefined,
    transparent: true,
    opacity: spec.lightPoolOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.lightPoolWidth, spec.lightPoolDepth),
    mat
  );
  mesh.name = `window_floor_light_pool_${spec.wall}`;
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;

  const halfDepthOffset = spec.lightPoolDepth * 0.5 + 0.18;
  if (spec.wall === 'back') {
    mesh.position.set(spec.alongCoord, 0.0045, -roomD * 0.5 + halfDepthOffset);
    mesh.rotation.z = 0;
  } else if (spec.wall === 'right') {
    mesh.position.set(roomW * 0.5 - halfDepthOffset, 0.0045, spec.alongCoord);
    mesh.rotation.z = -Math.PI / 2;
  } else {
    mesh.position.set(-roomW * 0.5 + halfDepthOffset, 0.0045, spec.alongCoord);
    mesh.rotation.z = Math.PI / 2;
  }
  return mesh;
}

/**
 * Porta 3D arquitetônica interativa com pivô na dobradiça (0°..85°),
 * corredor/varanda externa iluminada atrás do vão e feixe de luz dinâmico com sombra.
 */
export function createArchitecturalDoor3D(
  spec: DoorArchitectureSpec,
  roomW: number,
  roomD: number
): THREE.Group {
  const group = new THREE.Group();
  group.name = `architectural_door_${spec.wall}`;

  const { width, height, hingeSide } = spec;
  const casingWidth = 0.072;
  const frameDepth = 0.085;
  const leafDepth = 0.044;

  const casingMat = new THREE.MeshStandardMaterial({
    color: 0xeee9e0,
    roughness: 0.44,
    metalness: 0.03,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.46,
    metalness: 0.03,
  });

  const grooveMat = new THREE.MeshStandardMaterial({
    color: 0xb9b0a2,
    roughness: 0.72,
    metalness: 0.02,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.88,
  });

  // 1. Guarnição / Batente (esquerda, direita, topo e soleira)
  const leftCasing = new THREE.Mesh(
    new THREE.BoxGeometry(casingWidth, height + casingWidth, frameDepth),
    casingMat
  );
  leftCasing.position.set(-width * 0.5 - casingWidth * 0.5, (height + casingWidth) * 0.5, frameDepth * 0.5);
  leftCasing.castShadow = true;
  leftCasing.receiveShadow = true;

  const rightCasing = new THREE.Mesh(
    new THREE.BoxGeometry(casingWidth, height + casingWidth, frameDepth),
    casingMat
  );
  rightCasing.position.set(width * 0.5 + casingWidth * 0.5, (height + casingWidth) * 0.5, frameDepth * 0.5);
  rightCasing.castShadow = true;
  rightCasing.receiveShadow = true;

  const topCasing = new THREE.Mesh(
    new THREE.BoxGeometry(width + casingWidth * 2, casingWidth, frameDepth),
    casingMat
  );
  topCasing.position.set(0, height + casingWidth * 0.5, frameDepth * 0.5);
  topCasing.castShadow = true;
  topCasing.receiveShadow = true;

  // 1B. Soleira de Granito Polido no vão da porta + Barreira Grossa de Fita Crepe de Contenção
  let graniteTex: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 256;
    gCanvas.height = 128;
    const gCtx = gCanvas.getContext('2d');
    if (gCtx) {
      gCtx.fillStyle = '#5e6369';
      gCtx.fillRect(0, 0, 256, 128);
      let gs = 41239;
      const gRand = () => {
        gs = (gs * 1664525 + 1013904223) >>> 0;
        return gs / 4294967296;
      };
      for (let i = 0; i < 2200; i++) {
        const x = gRand() * 256;
        const y = gRand() * 128;
        const sz = 1 + gRand() * 2.6;
        const pick = gRand();
        gCtx.fillStyle =
          pick < 0.32
            ? 'rgba(22, 25, 29, 0.72)'
            : pick < 0.66
              ? 'rgba(182, 188, 194, 0.56)'
              : 'rgba(128, 134, 140, 0.52)';
        gCtx.fillRect(x, y, sz, sz);
      }
      graniteTex = new THREE.CanvasTexture(gCanvas);
      graniteTex.colorSpace = THREE.SRGBColorSpace;
      graniteTex.wrapS = THREE.RepeatWrapping;
      graniteTex.wrapT = THREE.RepeatWrapping;
      graniteTex.repeat.set(3, 1);
    }
  }

  const graniteMat = new THREE.MeshStandardMaterial({
    color: graniteTex ? 0xffffff : 0x5e6369,
    map: graniteTex ?? undefined,
    roughness: 0.24,
    metalness: 0.08,
  });
  const thresholdSill = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, 0.018, 0.18),
    graniteMat
  );
  thresholdSill.name = 'door_granite_threshold_sill';
  thresholdSill.position.set(0, 0.009, -0.01);
  thresholdSill.castShadow = false;
  thresholdSill.receiveShadow = true;

  // Faixa grossa de fita crepe colada na borda interna da soleira (barreira de contenção p/ porcelanato líquido)
  const containmentGroup = new THREE.Group();
  containmentGroup.name = 'door_epoxy_containment_tape_dam';
  const containmentTapeMat = new THREE.MeshStandardMaterial({
    color: 0xdfd2b0,
    roughness: 0.80,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const containmentTapeEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xd4c59e,
    roughness: 0.84,
    metalness: 0.02,
  });

  const damWidth = width + 0.24;
  // Base larga ancorada no piso junto à soleira de granito
  const damBaseStrip = new THREE.Mesh(
    new THREE.BoxGeometry(damWidth, 0.0032, 0.082),
    containmentTapeMat
  );
  damBaseStrip.position.set(0, 0.0018, 0.102);
  damBaseStrip.receiveShadow = true;

  // Cordão espesso em camadas dobradas de fita crepe impedindo o autonivelante de escorrer
  const damRidge = new THREE.Mesh(
    new THREE.BoxGeometry(damWidth - 0.04, 0.014, 0.032),
    containmentTapeEdgeMat
  );
  damRidge.position.set(0, 0.009, 0.086);
  damRidge.castShadow = true;
  damRidge.receiveShadow = true;

  // Remates laterais da fita crepe subindo levemente nas guarnições do batente
  for (const sx of [-1, 1]) {
    const jambSeal = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.065, 0.014),
      containmentTapeMat
    );
    jambSeal.position.set(sx * (width * 0.5 + 0.055), 0.034, 0.084);
    jambSeal.receiveShadow = true;
    containmentGroup.add(jambSeal);
  }
  containmentGroup.add(damBaseStrip, damRidge);

  group.add(leftCasing, rightCasing, topCasing, thresholdSill, containmentGroup);

  // 2. Área de Serviço Brasileira Compacta e Realista atrás da porta (sem fundo branco vazio)
  const serviceW = 3.40;
  const serviceD = 3.20;
  const serviceH = 2.74;
  const utilityWallSign: 1 | -1 = hingeSide === 'left' ? 1 : -1;

  const serviceAreaGroup = new THREE.Group();
  serviceAreaGroup.name = 'door_service_area_room';

  // Textura cerâmica clara 30x30cm do piso da Área de Serviço (diferente da cerâmica bege da sala)
  let serviceFloorTex: THREE.CanvasTexture | null = null;
  let serviceWallTileTex: THREE.CanvasTexture | null = null;
  let serviceSignTex: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const fCanvas = document.createElement('canvas');
    fCanvas.width = 512;
    fCanvas.height = 512;
    const fCtx = fCanvas.getContext('2d');
    if (fCtx) {
      fCtx.fillStyle = '#dde2e7';
      fCtx.fillRect(0, 0, 512, 512);
      const tiles = 4;
      const step = 512 / tiles;
      for (let tx = 0; tx < tiles; tx++) {
        for (let ty = 0; ty < tiles; ty++) {
          const tone = 217 + ((tx * 7 + ty * 13) % 9);
          fCtx.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 8})`;
          fCtx.fillRect(tx * step + 3, ty * step + 3, step - 6, step - 6);
        }
      }
      fCtx.strokeStyle = '#aeb6bf';
      fCtx.lineWidth = 4;
      for (let i = 0; i <= tiles; i++) {
        const p = i * step;
        fCtx.beginPath();
        fCtx.moveTo(p, 0);
        fCtx.lineTo(p, 512);
        fCtx.stroke();
        fCtx.beginPath();
        fCtx.moveTo(0, p);
        fCtx.lineTo(512, p);
        fCtx.stroke();
      }
      serviceFloorTex = new THREE.CanvasTexture(fCanvas);
      serviceFloorTex.colorSpace = THREE.SRGBColorSpace;
      serviceFloorTex.wrapS = THREE.RepeatWrapping;
      serviceFloorTex.wrapT = THREE.RepeatWrapping;
      serviceFloorTex.repeat.set(3.2, 3.0);
      serviceFloorTex.anisotropy = 8;
    }

    // Revestimento de azulejo branco/gelo até meia altura (1.58m) + reboco claro até o teto
    const wCanvas = document.createElement('canvas');
    wCanvas.width = 512;
    wCanvas.height = 512;
    const wCtx = wCanvas.getContext('2d');
    if (wCtx) {
      // Metade superior: pintura fosca branco-gelo
      wCtx.fillStyle = '#eef1f4';
      wCtx.fillRect(0, 0, 512, 224);
      // Listelo discreto na altura de 1.58m
      wCtx.fillStyle = '#c8d1da';
      wCtx.fillRect(0, 224, 512, 10);
      // Metade inferior: azulejos cerâmicos horizontais claros
      wCtx.fillStyle = '#f6f8fa';
      wCtx.fillRect(0, 234, 512, 278);
      wCtx.strokeStyle = '#cfd7df';
      wCtx.lineWidth = 2.5;
      for (let y = 234; y <= 512; y += 34) {
        wCtx.beginPath();
        wCtx.moveTo(0, y);
        wCtx.lineTo(512, y);
        wCtx.stroke();
      }
      for (let x = 0; x <= 512; x += 64) {
        wCtx.beginPath();
        wCtx.moveTo(x, 234);
        wCtx.lineTo(x, 512);
        wCtx.stroke();
      }
      serviceWallTileTex = new THREE.CanvasTexture(wCanvas);
      serviceWallTileTex.colorSpace = THREE.SRGBColorSpace;
      serviceWallTileTex.wrapS = THREE.RepeatWrapping;
      serviceWallTileTex.wrapT = THREE.ClampToEdgeWrapping;
      serviceWallTileTex.repeat.set(2.4, 1);
      serviceWallTileTex.anisotropy = 8;
    }

    // Placa de identificação da Entrada de Serviço / Recebimento
    const sCanvas = document.createElement('canvas');
    sCanvas.width = 512;
    sCanvas.height = 128;
    const sCtx = sCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#1e293b';
      sCtx.fillRect(0, 0, 512, 128);
      sCtx.strokeStyle = '#cbd5e1';
      sCtx.lineWidth = 6;
      sCtx.strokeRect(8, 8, 496, 112);
      sCtx.fillStyle = '#f8fafc';
      sCtx.font = 'bold 34px sans-serif';
      sCtx.textAlign = 'center';
      sCtx.fillText('ENTRADA DE SERVIÇO', 256, 58);
      sCtx.fillStyle = '#fbbf24';
      sCtx.font = 'bold 24px sans-serif';
      sCtx.fillText('RECEBIMENTO DE ENCOMENDAS', 256, 98);
      serviceSignTex = new THREE.CanvasTexture(sCanvas);
      serviceSignTex.colorSpace = THREE.SRGBColorSpace;
      serviceSignTex.anisotropy = 4;
    }
  }

  const serviceFloorMat = new THREE.MeshStandardMaterial({
    color: serviceFloorTex ? 0xffffff : 0xdde2e7,
    map: serviceFloorTex ?? undefined,
    roughness: 0.42,
    metalness: 0.03,
  });
  const serviceWallMat = new THREE.MeshStandardMaterial({
    color: serviceWallTileTex ? 0xffffff : 0xf1f5f9,
    map: serviceWallTileTex ?? undefined,
    roughness: 0.34,
    metalness: 0.03,
  });
  const serviceCeilingMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ed,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Piso, teto e 3 paredes principais da Área de Serviço
  const srvFloor = new THREE.Mesh(new THREE.PlaneGeometry(serviceW, serviceD), serviceFloorMat);
  srvFloor.name = 'service_area_ceramic_floor';
  srvFloor.rotation.x = -Math.PI / 2;
  srvFloor.position.set(0, 0.002, -serviceD * 0.5);
  srvFloor.receiveShadow = true;

  const srvCeiling = new THREE.Mesh(new THREE.PlaneGeometry(serviceW, serviceD), serviceCeilingMat);
  srvCeiling.name = 'service_room_ceiling';
  srvCeiling.rotation.x = Math.PI / 2;
  srvCeiling.position.set(0, serviceH, -serviceD * 0.5);

  const srvBackWall = new THREE.Mesh(new THREE.PlaneGeometry(serviceW, serviceH), serviceWallMat);
  srvBackWall.position.set(0, serviceH * 0.5, -serviceD);
  srvBackWall.receiveShadow = true;

  const srvLeftWall = new THREE.Mesh(new THREE.PlaneGeometry(serviceD, serviceH), serviceWallMat);
  srvLeftWall.rotation.y = Math.PI / 2;
  srvLeftWall.position.set(-serviceW * 0.5, serviceH * 0.5, -serviceD * 0.5);
  srvLeftWall.receiveShadow = true;

  const srvRightWall = new THREE.Mesh(new THREE.PlaneGeometry(serviceD, serviceH), serviceWallMat);
  srvRightWall.rotation.y = -Math.PI / 2;
  srvRightWall.position.set(serviceW * 0.5, serviceH * 0.5, -serviceD * 0.5);
  srvRightWall.receiveShadow = true;

  // Parede frontal de retorno (em volta do vão da porta para quem olha de dentro da Área de Serviço)
  const frontReturnGeo = createWallWithDoorOpeningGeometry(serviceW, serviceH, 0, width, height);
  const srvFrontReturnWall = new THREE.Mesh(frontReturnGeo, serviceWallMat);
  srvFrontReturnWall.rotation.y = Math.PI;
  srvFrontReturnWall.position.set(0, serviceH * 0.5, -0.015);
  srvFrontReturnWall.receiveShadow = true;

  serviceAreaGroup.add(
    srvFloor,
    srvCeiling,
    srvBackWall,
    srvLeftWall,
    srvRightWall,
    srvFrontReturnWall
  );

  // Tanque de Lavar Brasileiro (louça branca esmaltada + esfregador + torneira cromada + sifão + ralo + tomada)
  const tanqueGroup = new THREE.Group();
  tanqueGroup.name = 'service_area_laundry_tanque';
  const tanqueWallX = utilityWallSign * (serviceW * 0.5 - 0.02);
  tanqueGroup.position.set(tanqueWallX, 0, -1.28);
  tanqueGroup.rotation.y = utilityWallSign > 0 ? -Math.PI / 2 : Math.PI / 2;

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const pvcWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe9eef2,
    roughness: 0.45,
    metalness: 0.02,
  });

  // Bacia externa + cavidade do tanque montada a ~0.88m do piso
  const rimY = 0.88;
  const basinW = 0.56;
  const basinD = 0.50;
  const basinH = 0.28;
  const wallT = 0.045;

  const basinBottom = new THREE.Mesh(
    new THREE.BoxGeometry(basinW, 0.04, basinD),
    porcelainMat
  );
  basinBottom.position.set(0, rimY - basinH + 0.02, basinD * 0.5);
  basinBottom.castShadow = true;
  basinBottom.receiveShadow = true;

  const basinBack = new THREE.Mesh(
    new THREE.BoxGeometry(basinW, basinH + 0.04, wallT),
    porcelainMat
  );
  basinBack.position.set(0, rimY - basinH * 0.5 + 0.02, wallT * 0.5);
  basinBack.castShadow = true;

  const basinFront = new THREE.Mesh(
    new THREE.BoxGeometry(basinW, basinH, wallT),
    porcelainMat
  );
  basinFront.position.set(0, rimY - basinH * 0.5, basinD - wallT * 0.5);
  basinFront.castShadow = true;

  const basinSideL = new THREE.Mesh(
    new THREE.BoxGeometry(wallT, basinH, basinD),
    porcelainMat
  );
  basinSideL.position.set(-basinW * 0.5 + wallT * 0.5, rimY - basinH * 0.5, basinD * 0.5);
  basinSideL.castShadow = true;

  const basinSideR = basinSideL.clone();
  basinSideR.position.x = basinW * 0.5 - wallT * 0.5;

  // Esfregador inclinado com ranhuras dentro do tanque
  const washboard = new THREE.Mesh(
    new THREE.BoxGeometry(basinW - wallT * 2.2, 0.022, 0.24),
    porcelainMat
  );
  washboard.position.set(0, rimY - 0.11, basinD * 0.65);
  washboard.rotation.x = 0.48;
  tanqueGroup.add(basinBottom, basinBack, basinFront, basinSideL, basinSideR, washboard);

  for (let ri = 0; ri < 5; ri++) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(basinW - wallT * 2.6, 0.008, 0.012),
      pvcWhiteMat
    );
    rib.position.set(0, rimY - 0.065 - ri * 0.02, basinD * 0.57 + ri * 0.036);
    tanqueGroup.add(rib);
  }

  // Ralo metálico interno + sifão sanfonado branco + suportes metálicos
  const drainPlug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16),
    stainlessMat
  );
  drainPlug.position.set(0, rimY - basinH + 0.044, basinD * 0.34);

  const siphonDrop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.26, 12),
    pvcWhiteMat
  );
  siphonDrop.position.set(0, rimY - basinH - 0.12, basinD * 0.34);
  const siphonTrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, basinD * 0.36, 12),
    pvcWhiteMat
  );
  siphonTrap.rotation.x = Math.PI / 2;
  siphonTrap.position.set(0, rimY - basinH - 0.24, basinD * 0.17);

  for (const bx of [-0.19, 0.19]) {
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.036, basinD * 0.72),
      stainlessMat
    );
    bracket.position.set(bx, rimY - basinH - 0.02, basinD * 0.36);
    tanqueGroup.add(bracket);
  }

  // Torneira metálica cromada na parede acima do tanque
  const faucetRosette = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.014, 16),
    stainlessMat
  );
  faucetRosette.rotation.x = Math.PI / 2;
  faucetRosette.position.set(0, rimY + 0.22, 0.008);

  const faucetBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.014, 0.17, 14),
    stainlessMat
  );
  faucetBody.rotation.x = Math.PI / 2;
  faucetBody.position.set(0, rimY + 0.22, 0.095);

  const faucetNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.011, 0.055, 12),
    stainlessMat
  );
  faucetNozzle.position.set(0, rimY + 0.195, 0.175);

  const faucetCrossA = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.014, 0.014),
    stainlessMat
  );
  faucetCrossA.position.set(0, rimY + 0.265, 0.078);
  const faucetCrossB = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.014, 0.058),
    stainlessMat
  );
  faucetCrossB.position.set(0, rimY + 0.265, 0.078);

  // Ponto de tomada elétrica brasileira (espelho branco 4x2 com 2 tomadas) ao lado do tanque
  const outletGroup = new THREE.Group();
  outletGroup.name = 'service_area_wall_outlet';
  outletGroup.position.set(-0.46 * utilityWallSign, 1.24, 0.006);
  const outletPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.078, 0.122, 0.010),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.02 })
  );
  const socketRecessMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const sockTop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.004), socketRecessMat);
  sockTop.position.set(0, 0.024, 0.005);
  const sockBot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.004), socketRecessMat);
  sockBot.position.set(0, -0.024, 0.005);
  outletGroup.add(outletPlate, sockTop, sockBot);

  // Ralo grelha inox no piso próximo ao tanque
  const floorDrain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.004, 20),
    stainlessMat
  );
  floorDrain.position.set(0.28, 0.005, basinD + 0.18);

  tanqueGroup.add(
    drainPlug,
    siphonDrop,
    siphonTrap,
    faucetRosette,
    faucetBody,
    faucetNozzle,
    faucetCrossA,
    faucetCrossB,
    outletGroup,
    floorDrain
  );
  serviceAreaGroup.add(tanqueGroup);

  // Segunda porta fechada no fundo da Área de Serviço: Entrada de Serviço / Recebimento
  const deliveryCenterX = -utilityWallSign * 0.28;
  const serviceDoorGroup = new THREE.Group();
  serviceDoorGroup.name = 'service_area_receiving_entrance_door';
  serviceDoorGroup.position.set(deliveryCenterX, 0, -serviceD + 0.025);

  const srvDoorW = 0.90;
  const srvDoorH = 2.12;
  const srvDoorFrameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.44,
    metalness: 0.45,
  });
  const srvDoorLeafMat = new THREE.MeshStandardMaterial({
    color: 0xdbe1e8,
    roughness: 0.48,
    metalness: 0.08,
  });

  const srvDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(srvDoorW + 0.12, srvDoorH + 0.06, 0.05),
    srvDoorFrameMat
  );
  srvDoorFrame.position.set(0, (srvDoorH + 0.06) * 0.5, 0);

  const srvDoorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(srvDoorW, srvDoorH, 0.036),
    srvDoorLeafMat
  );
  srvDoorLeaf.position.set(0, srvDoorH * 0.5, 0.022);
  srvDoorLeaf.castShadow = true;
  srvDoorLeaf.receiveShadow = true;

  const srvDoorHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.022, 0.045),
    stainlessMat
  );
  srvDoorHandle.position.set(srvDoorW * 0.38, 1.02, 0.056);

  const srvDoorPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.115),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: serviceSignTex ?? undefined,
    })
  );
  srvDoorPlaque.position.set(0, 1.66, 0.042);

  serviceDoorGroup.add(srvDoorFrame, srvDoorLeaf, srvDoorHandle, srvDoorPlaque);
  serviceAreaGroup.add(serviceDoorGroup);

  // Espaço livre de descarga logo à frente da porta de serviço protegido com papelão kraft no chão
  const receivingMatTex = createUsedKraftCardboardTextures();
  const receivingPadMat = new THREE.MeshStandardMaterial({
    color: receivingMatTex ? 0xffffff : 0xad8457,
    map: receivingMatTex?.colorMap ?? undefined,
    bumpMap: receivingMatTex?.bumpMap ?? undefined,
    bumpScale: 0.0055,
    roughnessMap: receivingMatTex?.roughnessMap ?? undefined,
    roughness: receivingMatTex ? 1.0 : 0.86,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const receivingPad = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.004, 1.04),
    receivingPadMat
  );
  receivingPad.name = 'service_area_delivery_cardboard_mat';
  receivingPad.position.set(deliveryCenterX, 0.005, -serviceD + 0.88);
  receivingPad.rotation.y = 0.03;
  receivingPad.receiveShadow = true;
  serviceAreaGroup.add(receivingPad);

  // Plafon de teto + iluminação interna levemente mais quente (~3200K)
  const plafonFixture = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.17, 0.048, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfff4df,
      emissive: new THREE.Color(0xffe4b5),
      emissiveIntensity: 0.95,
      roughness: 0.30,
    })
  );
  plafonFixture.name = 'service_area_warm_plafon';
  plafonFixture.position.set(0, serviceH - 0.024, -serviceD * 0.48);

  const serviceWarmLight = new THREE.PointLight(0xffe6bf, 1.55, 7.8, 1.45);
  serviceWarmLight.name = 'service_area_warm_ceiling_light';
  serviceWarmLight.position.set(0, serviceH - 0.14, -serviceD * 0.48);
  serviceAreaGroup.add(plafonFixture, serviceWarmLight);

  group.add(serviceAreaGroup);

  // 3. Porta de correr moderna rente à parede com trilho superior aparente, roldanas e puxadores embutidos
  const handleSign = hingeSide === 'left' ? 1 : -1;
  const slideDir = hingeSide === 'left' ? -1 : 1;
  const slideTravel = Math.max(0.72, width - 0.08);
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.84,
  });

  // Trilho superior aparente cobrindo o vão + curso lateral da folha
  const railWidth = width + slideTravel + 0.14;
  const railCenterX = slideDir * (slideTravel * 0.5);
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(railWidth, 0.044, 0.036), railMat);
  railBar.name = 'door_sliding_rail';
  railBar.position.set(railCenterX, height + 0.068, 0.022);
  railBar.castShadow = true;
  group.add(railBar);

  for (const bx of [
    railCenterX - railWidth * 0.42,
    0,
    railCenterX + railWidth * 0.42,
  ]) {
    const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 12), stainlessMat);
    bracket.rotation.x = Math.PI / 2;
    bracket.position.set(bx, height + 0.068, 0.008);
    group.add(bracket);
  }

  const doorSlidingLeaf = new THREE.Group();
  doorSlidingLeaf.name = 'door_sliding_leaf';
  doorSlidingLeaf.position.set(0, 0, 0.028);

  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.02, height - 0.008, leafDepth),
    leafMat
  );
  leaf.position.set(0, height * 0.5 + 0.004, leafDepth * 0.5);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  doorSlidingLeaf.add(leaf);

  // Roldanas e hastes de sustentação no topo da folha
  for (const rx of [-width * 0.34, width * 0.34]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.010), railMat);
    strap.position.set(rx, height + 0.016, leafDepth + 0.006);
    strap.castShadow = true;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 16), stainlessMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(rx, height + 0.072, 0.012);
    doorSlidingLeaf.add(strap, wheel);
  }

  // Frisos horizontais sutis de porta de correr contemporânea
  for (const fracY of [0.24, 0.44, 0.64, 0.82]) {
    const groove = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.12, 0.012, 0.008),
      grooveMat
    );
    groove.position.set(0, height * fracY, leafDepth + 0.002);
    doorSlidingLeaf.add(groove);
  }

  // Puxadores embutidos verticais em aço escovado (frente e verso)
  const pullX = handleSign * (width * 0.5 - 0.095);
  const pullY = 1.04;
  for (const sideSign of [1, -1] as const) {
    const zBase = sideSign > 0 ? leafDepth : 0;
    const recessPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.195, 0.008),
      stainlessMat
    );
    recessPlate.position.set(pullX, pullY, zBase + sideSign * 0.004);
    const recessSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.145, 0.004),
      railMat
    );
    recessSlot.position.set(pullX, pullY, zBase + sideSign * 0.008);
    doorSlidingLeaf.add(recessPlate, recessSlot);
  }

  const doorHandleNode = new THREE.Group();
  doorHandleNode.name = 'door_sliding_latch_handle';
  doorHandleNode.position.set(pullX, pullY, leafDepth + 0.008);
  doorSlidingLeaf.add(doorHandleNode);

  group.add(doorSlidingLeaf);

  // Hitbox estacionária cobrindo o vão da porta (sempre acessível para abrir/fechar)
  const doorHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.28, height + 0.16, 0.34),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  doorHitbox.name = 'arch_door_hitbox';
  doorHitbox.position.set(0, height * 0.5, leafDepth * 0.5);
  group.add(doorHitbox);

  // 5. Luz Spot dinâmica + feixe luminoso no piso vinculados à abertura da porta de correr
  const doorSpotLight = new THREE.SpotLight(0xfff0d4, 0, 12.0, Math.PI * 0.24, 0.58, 1.35);
  doorSpotLight.name = 'door_dynamic_spotlight';
  doorSpotLight.position.set(0, height * 0.92, -1.35);
  doorSpotLight.target.position.set(0, 0, 2.75);
  doorSpotLight.castShadow = false;
  doorSpotLight.shadow.mapSize.set(512, 512);
  doorSpotLight.shadow.camera.near = 0.35;
  doorSpotLight.shadow.camera.far = 11.5;
  doorSpotLight.shadow.bias = -0.0005;
  doorSpotLight.shadow.normalBias = 0.02;
  group.add(doorSpotLight, doorSpotLight.target);

  const beamTex = createDoorFloorBeamTexture();
  const doorFloorBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff5df,
    map: beamTex ?? undefined,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const doorFloorBeamMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.48, 3.65),
    doorFloorBeamMat
  );
  doorFloorBeamMesh.name = 'door_floor_light_beam';
  doorFloorBeamMesh.rotation.x = -Math.PI / 2;
  doorFloorBeamMesh.position.set(0, 0.0055, 1.85);
  doorFloorBeamMesh.visible = false;
  doorFloorBeamMesh.renderOrder = 2;
  group.add(doorFloorBeamMesh);

  const placement = getWallPlacement(spec.wall, spec.alongCoord, 0, 0.012, roomW, roomD);
  group.position.copy(placement.pos);
  group.rotation.y = placement.rotY;

  group.userData.doorSlidingLeaf = doorSlidingLeaf;
  group.userData.slideDir = slideDir;
  group.userData.slideTravel = slideTravel;
  group.userData.doorSpotLight = doorSpotLight;
  group.userData.serviceWarmLight = serviceWarmLight;
  group.userData.doorFloorBeamMesh = doorFloorBeamMesh;
  group.userData.doorFloorBeamMat = doorFloorBeamMat;
  group.userData.doorHitbox = doorHitbox;
  group.userData.doorHandleNode = doorHandleNode;
  group.userData.serviceDimensions = {
    serviceW,
    serviceD,
    deliveryCenterX,
    utilityWallSign,
  };
  return group;
}

/**
 * Rodapés discretos de obra no perímetro das paredes (recortando automaticamente o vão da porta).
 */
export function createRoomBaseboards3D(spec: ClosedRoomArchitectureSpec): THREE.Group {
  const group = new THREE.Group();
  group.name = `room_baseboards_${spec.envId}`;

  const segments = computeRoomBaseboardSegments(spec);
  const h = 0.09; // Altura arquitetônica ~8–10 cm (9 cm)
  const depth = 0.020;
  const halfW = spec.roomWidth * 0.5;
  const halfD = spec.roomDepth * 0.5;

  // Acabamento limpo na cor madeira/bege original residencial (0xbda891)
  const baseMat = new THREE.MeshStandardMaterial({
    color: spec.envId === 'school' ? 0x475569 : 0xbda891,
    roughness: 0.65,
    metalness: 0.04,
  });

  const tapePlacements: Array<{
    len: number;
    pos: THREE.Vector3;
    rotY: number;
  }> = [];

  for (const seg of segments) {
    const len = seg.end - seg.start;
    if (len <= 0.04) continue;
    const mid = (seg.start + seg.end) * 0.5;

    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, h, depth), baseMat);
    strip.castShadow = false;
    strip.receiveShadow = true;

    const segGroup = new THREE.Group();
    strip.position.set(0, h * 0.5, depth * 0.5);
    segGroup.add(strip);

    if (seg.wall === 'back') {
      segGroup.position.set(mid, 0, -halfD + 0.004);
      segGroup.rotation.y = 0;
    } else if (seg.wall === 'right') {
      segGroup.position.set(halfW - 0.004, 0, mid);
      segGroup.rotation.y = -Math.PI / 2;
    } else {
      segGroup.position.set(-halfW + 0.004, 0, mid);
      segGroup.rotation.y = Math.PI / 2;
    }
    group.add(segGroup);

    if (spec.envId === 'living_room') {
      const localOffset = new THREE.Vector3(0, h - 0.004, depth + 0.004)
        .applyAxisAngle(THREE.Object3D.DEFAULT_UP, segGroup.rotation.y)
        .add(segGroup.position);
      tapePlacements.push({
        len: Math.max(0.02, len - 0.006),
        pos: localOffset,
        rotY: segGroup.rotation.y,
      });
    }
  }

  // Fita crepe azul fosca contornando a borda superior do rodapé na living_room (1 draw call via InstancedMesh)
  if (spec.envId === 'living_room' && tapePlacements.length > 0) {
    const tapeHeight = 0.022;
    const tapeThick = 0.0024;
    const tapeGeo = new THREE.BoxGeometry(1, tapeHeight, tapeThick);
    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0x3574b5,
      roughness: 0.85,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const tapeInstanced = new THREE.InstancedMesh(tapeGeo, tapeMat, tapePlacements.length);
    tapeInstanced.name = 'baseboard_painters_tape_living_room';
    tapeInstanced.castShadow = false;
    tapeInstanced.receiveShadow = true;
    tapeInstanced.frustumCulled = false;
    tapeInstanced.raycast = () => {};

    const dummy = new THREE.Object3D();
    tapePlacements.forEach((item, idx) => {
      dummy.position.copy(item.pos);
      dummy.rotation.set(0, item.rotY, 0);
      dummy.scale.set(item.len, 1, 1);
      dummy.updateMatrix();
      tapeInstanced.setMatrixAt(idx, dummy.matrix);
    });
    tapeInstanced.instanceMatrix.needsUpdate = true;
    tapeInstanced.computeBoundingSphere();
    group.add(tapeInstanced);
  }

  // Restaura os rodapés visíveis em toda a volta das paredes internas nos modos de Trabalho
  group.visible = true;

  return group;
}

function createLivingRoomSolarBeamTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, 'rgba(255, 232, 168, 0.0)');
  grad.addColorStop(0.08, 'rgba(255, 234, 174, 0.78)');
  grad.addColorStop(0.45, 'rgba(255, 226, 154, 0.46)');
  grad.addColorStop(0.84, 'rgba(255, 218, 138, 0.14)');
  grad.addColorStop(1.0, 'rgba(255, 218, 138, 0.0)');

  ctx.save();
  ctx.filter = 'blur(12px)';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(40, 12);
  ctx.lineTo(216, 12);
  ctx.lineTo(246, 496);
  ctx.lineTo(10, 496);
  ctx.closePath();
  ctx.fill();

  // Faixa sutil da travessa central da esquadria para reforçar o recorte solar no piso espelhado
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fillRect(123, 12, 10, 484);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLivingRoomSolarFloorBeam3D(
  spec: WindowArchitectureSpec,
  roomW: number,
  roomD: number
): THREE.Mesh {
  const beamTex = createLivingRoomSolarBeamTexture();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe49e,
    map: beamTex ?? undefined,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const beamW = spec.width * 0.94;
  const beamD = 7.4;
  const beamMesh = new THREE.Mesh(new THREE.PlaneGeometry(beamW, beamD), beamMat);
  beamMesh.name = 'window_solar_floor_beam_living_room';
  beamMesh.rotation.x = -Math.PI / 2;
  beamMesh.renderOrder = 2;
  beamMesh.raycast = () => {};

  // Alinha o feixe solar na direção janela -> centro da sala (-X leve seguindo daylightPos -> daylightTarget)
  if (spec.wall === 'back') {
    beamMesh.position.set(spec.alongCoord - 0.65, 0.005, -roomD * 0.5 + beamD * 0.5 + 0.14);
    beamMesh.rotation.z = 0.18;
  } else if (spec.wall === 'right') {
    beamMesh.position.set(roomW * 0.5 - beamD * 0.5 - 0.14, 0.005, spec.alongCoord);
    beamMesh.rotation.z = -Math.PI / 2;
  } else {
    beamMesh.position.set(-roomW * 0.5 + beamD * 0.5 + 0.14, 0.005, spec.alongCoord);
    beamMesh.rotation.z = Math.PI / 2;
  }

  return beamMesh;
}

function createLivingRoomOutletsAndSwitches3D(
  roomW: number,
  roomD: number
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'living_room_electrical_fixtures';

  const specs: Array<{
    wall: WallSide;
    alongCoord: number;
    y: number;
    kind: 'switch' | 'outlet';
  }> = [
    // Interruptor a ~1.10m ao lado da porta de correr na parede direita (lado da maçaneta, livre do batente)
    { wall: 'right', alongCoord: -1.45, y: 1.10, kind: 'switch' },
    // Tomadas a ~0.35m nas paredes livres sem conflito com janela, cozinha ou painel de TV
    { wall: 'back', alongCoord: -6.80, y: 0.35, kind: 'outlet' },
    { wall: 'back', alongCoord: -2.20, y: 0.35, kind: 'outlet' },
    { wall: 'right', alongCoord: 3.20, y: 0.35, kind: 'outlet' },
  ];

  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.36,
    metalness: 0.03,
  });
  const darkDetailMat = new THREE.MeshStandardMaterial({
    color: 0x242b35,
    roughness: 0.55,
    metalness: 0.12,
  });

  const plateGeo = new THREE.BoxGeometry(0.084, 0.126, 0.011);
  const platesMesh = new THREE.InstancedMesh(plateGeo, plateMat, specs.length);
  platesMesh.name = 'living_room_wall_plates';
  platesMesh.castShadow = false;
  platesMesh.receiveShadow = true;
  platesMesh.frustumCulled = false;
  platesMesh.raycast = () => {};

  const boxDetailTransforms: THREE.Matrix4[] = [];
  const socketTransforms: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const upAxis = THREE.Object3D.DEFAULT_UP;

  specs.forEach((item, idx) => {
    const placement = getWallPlacement(item.wall, item.alongCoord, item.y, 0.0055, roomW, roomD);
    dummy.position.copy(placement.pos);
    dummy.rotation.set(0, placement.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    platesMesh.setMatrixAt(idx, dummy.matrix);

    const pushBoxDetail = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number) => {
      const worldPos = new THREE.Vector3(lx, ly, lz)
        .applyAxisAngle(upAxis, placement.rotY)
        .add(placement.pos);
      dummy.position.copy(worldPos);
      dummy.rotation.set(0, placement.rotY, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      boxDetailTransforms.push(dummy.matrix.clone());
    };

    if (item.kind === 'switch') {
      // Tecla central + sulcos escuros discretos de interruptor duplo
      pushBoxDetail(0, 0, 0.007, 0.044, 0.056, 0.005);
      pushBoxDetail(0, 0.014, 0.010, 0.036, 0.003, 0.002);
      pushBoxDetail(0, -0.014, 0.010, 0.036, 0.003, 0.002);
    } else {
      for (const sy of [-0.025, 0.025]) {
        const socketWorld = new THREE.Vector3(0, sy, 0.007)
          .applyAxisAngle(upAxis, placement.rotY)
          .add(placement.pos);
        dummy.position.copy(socketWorld);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.rotateZ(-placement.rotY);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        socketTransforms.push(dummy.matrix.clone());

        // Fenda horizontal escura dos pinos NBR dentro do poço
        pushBoxDetail(0, sy, 0.0095, 0.018, 0.004, 0.002);
      }
    }
  });

  platesMesh.instanceMatrix.needsUpdate = true;
  platesMesh.computeBoundingSphere();
  group.add(platesMesh);

  if (boxDetailTransforms.length > 0) {
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const boxDetailsMesh = new THREE.InstancedMesh(
      unitBoxGeo,
      darkDetailMat,
      boxDetailTransforms.length
    );
    boxDetailsMesh.name = 'living_room_switch_rocker_details';
    boxDetailsMesh.castShadow = false;
    boxDetailsMesh.receiveShadow = false;
    boxDetailsMesh.frustumCulled = false;
    boxDetailsMesh.raycast = () => {};
    boxDetailTransforms.forEach((m, i) => boxDetailsMesh.setMatrixAt(i, m));
    boxDetailsMesh.instanceMatrix.needsUpdate = true;
    boxDetailsMesh.computeBoundingSphere();
    group.add(boxDetailsMesh);
  }

  if (socketTransforms.length > 0) {
    const socketGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.004, 8);
    const socketsMesh = new THREE.InstancedMesh(
      socketGeo,
      darkDetailMat,
      socketTransforms.length
    );
    socketsMesh.name = 'living_room_outlet_sockets';
    socketsMesh.castShadow = false;
    socketsMesh.receiveShadow = false;
    socketsMesh.frustumCulled = false;
    socketsMesh.raycast = () => {};
    socketTransforms.forEach((m, i) => socketsMesh.setMatrixAt(i, m));
    socketsMesh.instanceMatrix.needsUpdate = true;
    socketsMesh.computeBoundingSphere();
    group.add(socketsMesh);
  }

  return group;
}

function createSculptedPlasticDrapingGeometry(
  width: number,
  height: number,
  depth: number,
  taperTopX: number,
  stepDownFrontY: number
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 4, 4, 4);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const normY = (y + height * 0.5) / Math.max(0.01, height); // 0 bottom .. 1 top
    // Suave acinturamento no meio da lona e folga leve na barra junto ao piso
    const cinch = 1.0 - Math.sin(normY * Math.PI) * 0.045 + (1.0 - normY) * 0.03;
    const ripple = Math.sin(x * 13.5 + y * 5.5) * 0.012 + Math.cos(z * 11.0 - y * 4.2) * 0.010;
    let ny = y;
    if (stepDownFrontY > 0 && z > 0 && normY > 0.55) {
      // Acompanha o degrau entre encosto e assento de poltrona sob a lona
      ny -= stepDownFrontY * THREE.MathUtils.clamp(z / (depth * 0.5), 0, 1);
    }
    const nx = x * cinch * (1.0 - taperTopX * normY) + ripple * 0.5;
    const nz = z * cinch + ripple;
    pos.setXYZ(i, nx, ny, nz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createLivingRoomCoveredCornerProps3D(
  roomW: number
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'living_room_covered_corner_props';

  const halfW = roomW * 0.5; // 10.0
  // Canto morto na ala esquerda do Hall (Z ∈ [7.78, 9.24]), 100% fora da área útil do piso (Z ≤ 7.50),
  // livre da porta do banheiro (Z = 10.35), porta do quarto (X = -5.65, Z = 12.92) e estação de trabalho (X = 4.2, Z = 10.45).
  const cornerWallX = -halfW + 0.04;

  // 1. Poltrona encostada e protegida com lona plástica translúcida leve (sem transmission pesada)
  const armchairMat = new THREE.MeshStandardMaterial({
    color: 0x5c554c,
    roughness: 0.90,
    metalness: 0.02,
  });
  const plasticTarpMat = new THREE.MeshStandardMaterial({
    color: 0xebf3fa,
    roughness: 0.28,
    metalness: 0.04,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const armchairUnitGeo = new THREE.BoxGeometry(1, 1, 1);
  const armchairParts = new THREE.InstancedMesh(armchairUnitGeo, armchairMat, 4);
  armchairParts.name = 'covered_armchair_inner_silhouette';
  armchairParts.castShadow = false;
  armchairParts.receiveShadow = true;
  armchairParts.frustumCulled = false;

  const armchairGroup = new THREE.Group();
  armchairGroup.name = 'covered_armchair_prop';
  armchairGroup.position.set(cornerWallX + 0.48, 0, 8.24);
  armchairGroup.rotation.y = Math.PI / 2 - 0.10;

  const dummy = new THREE.Object3D();
  const partSpecs: Array<[number, number, number, number, number, number]> = [
    [0, 0.21, 0.04, 0.76, 0.42, 0.72],      // assento / base
    [0, 0.62, -0.25, 0.76, 0.44, 0.18],     // encosto
    [-0.32, 0.46, 0.03, 0.12, 0.22, 0.68],  // braço esquerdo
    [0.32, 0.46, 0.03, 0.12, 0.22, 0.68],   // braço direito
  ];
  partSpecs.forEach(([px, py, pz, sx, sy, sz], i) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    armchairParts.setMatrixAt(i, dummy.matrix);
  });
  armchairParts.instanceMatrix.needsUpdate = true;
  armchairParts.computeBoundingSphere();

  const armchairTarpGeo = createSculptedPlasticDrapingGeometry(0.84, 0.87, 0.80, 0.06, 0.20);
  const armchairTarp = new THREE.Mesh(armchairTarpGeo, plasticTarpMat);
  armchairTarp.name = 'covered_armchair_plastic_tarp';
  armchairTarp.position.set(0, 0.44, 0.02);
  armchairTarp.receiveShadow = true;
  armchairTarp.renderOrder = 3;

  armchairGroup.add(armchairParts, armchairTarp);
  group.add(armchairGroup);

  // 2. Pilha compacta de 2 caixas de papelão de mudança com manta plástica protetora
  const cardboardTex = createUsedKraftCardboardTextures();
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: cardboardTex ? 0xffffff : 0xb38a5e,
    map: cardboardTex?.colorMap ?? undefined,
    bumpMap: cardboardTex?.bumpMap ?? undefined,
    bumpScale: 0.005,
    roughnessMap: cardboardTex?.roughnessMap ?? undefined,
    roughness: cardboardTex ? 0.96 : 0.88,
    metalness: 0.02,
  });

  const boxesGroup = new THREE.Group();
  boxesGroup.name = 'covered_moving_boxes_prop';
  boxesGroup.position.set(cornerWallX + 0.34, 0, 9.02);

  const boxesInstanced = new THREE.InstancedMesh(armchairUnitGeo, cardboardMat, 2);
  boxesInstanced.name = 'covered_moving_boxes_stack';
  boxesInstanced.castShadow = false;
  boxesInstanced.receiveShadow = true;
  boxesInstanced.frustumCulled = false;

  dummy.position.set(0, 0.19, 0);
  dummy.rotation.set(0, 0.05, 0);
  dummy.scale.set(0.52, 0.38, 0.42);
  dummy.updateMatrix();
  boxesInstanced.setMatrixAt(0, dummy.matrix);

  dummy.position.set(-0.02, 0.54, 0.01);
  dummy.rotation.set(0, -0.14, 0);
  dummy.scale.set(0.42, 0.32, 0.36);
  dummy.updateMatrix();
  boxesInstanced.setMatrixAt(1, dummy.matrix);
  boxesInstanced.instanceMatrix.needsUpdate = true;
  boxesInstanced.computeBoundingSphere();

  const boxesCoverGeo = createSculptedPlasticDrapingGeometry(0.58, 0.36, 0.48, 0.04, 0);
  const boxesCover = new THREE.Mesh(boxesCoverGeo, plasticTarpMat);
  boxesCover.name = 'covered_moving_boxes_plastic_sheet';
  boxesCover.position.set(-0.01, 0.53, 0.01);
  boxesCover.rotation.y = -0.06;
  boxesCover.receiveShadow = true;
  boxesCover.renderOrder = 3;

  boxesGroup.add(boxesInstanced, boxesCover);
  group.add(boxesGroup);

  group.traverse((obj) => {
    obj.raycast = () => {};
  });

  return group;
}

/**
 * Monta e adiciona a arquitetura interativa completa de um cômodo interno fechado:
 * parede esquerda opcional (com recorte real se abrigar a porta), janela de correr em alumínio preto,
 * projeção de claridade + partículas de brisa/poeira quando aberta, porta 3D com abertura na dobradiça
 * e feixe de luz dinâmico + soleira externa, e rodapés.
 */
export function populateClosedRoomArchitecture(
  parentGroup: THREE.Group,
  envId: ClosedInteriorRoomId
): THREE.Group {
  const spec = CLOSED_ROOM_ARCHITECTURE_SPECS[envId];
  const archGroup = new THREE.Group();
  archGroup.name = `closed_room_architecture_${envId}`;

  if (spec.ensureLeftWall) {
    const leftWallMat = new THREE.MeshPhysicalMaterial({
      color: spec.leftWallColorHex,
      roughness: spec.leftWallRoughness,
      metalness: 0.02,
      clearcoat: 0.05,
      side: THREE.FrontSide,
    });
    const leftWallGeo =
      spec.door.wall === 'left'
        ? createWallWithDoorOpeningGeometry(
            spec.roomDepth,
            spec.roomHeight,
            -spec.door.alongCoord,
            spec.door.width,
            spec.door.height
          )
        : spec.window.wall === 'left'
          ? createWallWithWindowOpeningGeometry(
              spec.roomDepth,
              spec.roomHeight,
              -spec.window.alongCoord,
              spec.window.centerY,
              spec.window.width,
              spec.window.height
            )
          : new THREE.PlaneGeometry(spec.roomDepth, spec.roomHeight);

    const leftWall = new THREE.Mesh(leftWallGeo, leftWallMat);
    leftWall.name = `architectural_left_wall_${envId}`;
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-spec.roomWidth * 0.5, spec.roomHeight * 0.5, 0);
    leftWall.receiveShadow = true;
    archGroup.add(leftWall);
  }

  const wideWindow = createWideDaylightWindow3D(
    spec.window,
    spec.roomWidth,
    spec.roomDepth,
    envId
  );
  const floorLightPool = createWindowFloorLightPool3D(spec.window, spec.roomWidth, spec.roomDepth);
  const door = createArchitecturalDoor3D(spec.door, spec.roomWidth, spec.roomDepth);
  const baseboards = createRoomBaseboards3D(spec);

  const livingSolarFloorBeam =
    envId === 'living_room'
      ? createLivingRoomSolarFloorBeam3D(spec.window, spec.roomWidth, spec.roomDepth)
      : null;
  const livingElectricalFixtures =
    envId === 'living_room'
      ? createLivingRoomOutletsAndSwitches3D(spec.roomWidth, spec.roomDepth)
      : null;
  const livingCoveredCornerProps =
    envId === 'living_room' ? createLivingRoomCoveredCornerProps3D(spec.roomWidth) : null;

  const baseFillIntensity = 0.85;
  const windowFillLight = new THREE.PointLight(
    0xeef6ff,
    baseFillIntensity,
    Math.max(spec.roomWidth, spec.roomDepth) * 0.9,
    1.45
  );
  const fillPlacement = getWallPlacement(
    spec.window.wall,
    spec.window.alongCoord,
    spec.window.centerY,
    0.85,
    spec.roomWidth,
    spec.roomDepth
  );
  windowFillLight.position.copy(fillPlacement.pos);

  // Partículas discretas de poeira/brisa suspensas exclusivamente no(s) vão(s) aberto(s) da janela
  const DUST_COUNT = 72;
  const dustLocalCoords = new Float32Array(DUST_COUNT * 3); // (alongFrac01, y, inwardDist)
  const dustPhases = new Float32Array(DUST_COUNT);
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i++) {
    const tFrac01 = ((i * 37) % 100) / 100;
    const tY = 0.42 + ((i * 53) % 100) / 100 * Math.max(1.0, spec.window.centerY + spec.window.height * 0.25 - 0.42);
    const tIn = 0.30 + ((i * 71) % 100) / 100 * 3.2;
    dustLocalCoords[i * 3] = tFrac01;
    dustLocalCoords[i * 3 + 1] = tY;
    dustLocalCoords[i * 3 + 2] = tIn;
    dustPhases[i] = (i * 0.618) % (Math.PI * 2);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xfff8e6,
    map: createSoftDustMoteTexture() ?? undefined,
    size: 0.042,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = `window_breeze_dust_${envId}`;
  dustPoints.visible = false;
  dustPoints.frustumCulled = false;

  archGroup.add(wideWindow, floorLightPool, door, baseboards, windowFillLight, dustPoints);
  if (livingSolarFloorBeam) archGroup.add(livingSolarFloorBeam);
  if (livingElectricalFixtures) archGroup.add(livingElectricalFixtures);
  if (livingCoveredCornerProps) archGroup.add(livingCoveredCornerProps);
  parentGroup.add(archGroup);

  // Coordenadas mundiais exatas da porta, soleira, zona de recebimento e área caminhável da Área de Serviço
  const doorPlacement = getWallPlacement(spec.door.wall, spec.door.alongCoord, 0, 0.012, spec.roomWidth, spec.roomDepth);
  const doorWorldPos = doorPlacement.pos.clone();
  const srvDims = (door.userData.serviceDimensions as {
    serviceW: number;
    serviceD: number;
    deliveryCenterX: number;
    utilityWallSign: 1 | -1;
  }) ?? {
    serviceW: 3.4,
    serviceD: 3.2,
    deliveryCenterX: -0.28,
    utilityWallSign: 1 as const,
  };

  const toDoorWorld = (lx: number, ly: number, lz: number): THREE.Vector3 =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(THREE.Object3D.DEFAULT_UP, doorPlacement.rotY)
      .add(doorWorldPos);

  const doorStepWorldPos = toDoorWorld(0, 0, -0.56);
  const serviceDeliveryAnchorWorldPos = toDoorWorld(
    srvDims.deliveryCenterX,
    0,
    -srvDims.serviceD + 0.72
  );
  const inwardVec = new THREE.Vector3(0, 0, 1).applyAxisAngle(
    THREE.Object3D.DEFAULT_UP,
    doorPlacement.rotY
  );
  const serviceDeliveryInwardDir = { x: inwardVec.x, z: inwardVec.z };

  // Limites caminháveis mundiais da Área de Serviço (descontando a profundidade do tanque na parede lateral)
  const localMinX = srvDims.utilityWallSign < 0 ? -srvDims.serviceW * 0.5 + 0.56 : -srvDims.serviceW * 0.5;
  const localMaxX = srvDims.utilityWallSign > 0 ? srvDims.serviceW * 0.5 - 0.56 : srvDims.serviceW * 0.5;
  const cornerA = toDoorWorld(localMinX, 0, -0.02);
  const cornerB = toDoorWorld(localMaxX, 0, -srvDims.serviceD + 0.04);
  const serviceRoomWalkZone: ServiceRoomWalkZone = {
    wall: spec.door.wall,
    doorCenterAlong: spec.door.alongCoord,
    doorHalfWidth: spec.door.width * 0.5,
    minX: Math.min(cornerA.x, cornerB.x),
    maxX: Math.max(cornerA.x, cornerB.x),
    minZ: Math.min(cornerA.z, cornerB.z),
    maxZ: Math.max(cornerA.z, cornerB.z),
  };

  const winPlacement = getWallPlacement(spec.window.wall, spec.window.alongCoord, 0, 0.014, spec.roomWidth, spec.roomDepth);
  const windowWorldPos = winPlacement.pos.clone();

  const doorSlidingLeaf = door.userData.doorSlidingLeaf as THREE.Group;
  const slideDir = Number(door.userData.slideDir ?? 1);
  const slideTravel = Number(door.userData.slideTravel ?? Math.max(0.72, spec.door.width - 0.08));
  const doorSpotLight = door.userData.doorSpotLight as THREE.SpotLight;
  const serviceWarmLight = door.userData.serviceWarmLight as THREE.PointLight | undefined;
  const doorFloorBeamMesh = door.userData.doorFloorBeamMesh as THREE.Mesh;
  const doorFloorBeamMat = door.userData.doorFloorBeamMat as THREE.MeshBasicMaterial;
  const doorHitbox = door.userData.doorHitbox as THREE.Mesh;
  const doorHandleNode = door.userData.doorHandleNode as THREE.Object3D;

  const leftSlidingLeaf = wideWindow.userData.leftSlidingLeaf as THREE.Group;
  const rightSlidingLeaf = wideWindow.userData.rightSlidingLeaf as THREE.Group;
  const leftHandleNode = wideWindow.userData.leftHandleNode as THREE.Object3D;
  const rightHandleNode = wideWindow.userData.rightHandleNode as THREE.Object3D;
  const leftWindowHitbox = wideWindow.userData.leftWindowHitbox as THREE.Mesh;
  const rightWindowHitbox = wideWindow.userData.rightWindowHitbox as THREE.Mesh;
  const minLeafCenterX = Number(wideWindow.userData.minLeafCenterX ?? -1.0);
  const maxLeafCenterX = Number(wideWindow.userData.maxLeafCenterX ?? 1.0);
  const leftSashClosedX = Number(wideWindow.userData.leftSashClosedX ?? minLeafCenterX);
  const leftSashOpenX = Number(wideWindow.userData.leftSashOpenX ?? maxLeafCenterX);
  const rightSashClosedX = Number(wideWindow.userData.rightSashClosedX ?? maxLeafCenterX);
  const rightSashOpenX = Number(wideWindow.userData.rightSashOpenX ?? minLeafCenterX);
  const daylightGlassMat = wideWindow.userData.daylightGlassMat as THREE.MeshPhysicalMaterial;
  const urbanExteriorSetNightMode = wideWindow.userData.urbanExteriorSetNightMode as
    | ((isNight: boolean) => void)
    | undefined;
  const urbanExteriorUpdate = wideWindow.userData.urbanExteriorUpdate as
    | ((elapsedTime: number, windowOpen01: number, isNight: boolean) => void)
    | undefined;
  const urbanExteriorDispose = wideWindow.userData.urbanExteriorDispose as (() => void) | undefined;
  const windowHitbox = wideWindow.userData.windowHitbox as THREE.Mesh;
  const floorPoolMat = floorLightPool.material as THREE.MeshBasicMaterial;
  const livingSolarFloorBeamMat = livingSolarFloorBeam
    ? (livingSolarFloorBeam.material as THREE.MeshBasicMaterial)
    : null;

  // Posições mundiais vivas dos puxadores da porta e das folhas esquerda/direita da janela
  const baySpanM = (spec.window.width * 0.94) / 2;
  const doorHandleWorldPos = new THREE.Vector3();
  const windowLeftHandleWorldPos = new THREE.Vector3();
  const windowRightHandleWorldPos = new THREE.Vector3();
  door.updateMatrixWorld(true);
  doorHandleNode.getWorldPosition(doorHandleWorldPos);
  wideWindow.updateMatrixWorld(true);
  leftHandleNode.getWorldPosition(windowLeftHandleWorldPos);
  rightHandleNode.getWorldPosition(windowRightHandleWorldPos);

  let doorLinearT = 0;
  let leftWinLinearT = 0;
  let rightWinLinearT = 0;
  const WINDOW_SLIDE_DURATION_SEC = 0.60;

  const updateDustMotes = (
    elapsedTime: number,
    leftOpen01: number,
    rightOpen01: number
  ) => {
    const maxOpen01 = Math.max(leftOpen01, rightOpen01);
    if (maxOpen01 <= 0.02) {
      dustPoints.visible = false;
      dustMat.opacity = 0;
      return;
    }
    dustPoints.visible = true;
    dustMat.opacity = THREE.MathUtils.clamp(maxOpen01 * 0.44, 0, 0.48);

    const posAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    const bothOpen = leftOpen01 > 0.02 && rightOpen01 > 0.02;
    const onlyLeftOpen = leftOpen01 > 0.02 && !bothOpen;

    for (let i = 0; i < DUST_COUNT; i++) {
      const frac01 = dustLocalCoords[i * 3];
      const baseY = dustLocalCoords[i * 3 + 1];
      const baseIn = dustLocalCoords[i * 3 + 2];
      const phase = dustPhases[i];

      // Emite partículas a partir do vão descoberto (esquerdo [-baySpan..0] ou direito [0..+baySpan])
      const useLeftBay = bothOpen ? i % 2 === 0 : onlyLeftOpen;
      const bayOpen01 = useLeftBay ? leftOpen01 : rightOpen01;
      const bayEdge = useLeftBay ? 0 : baySpanM;
      const activeBayWidth = Math.max(0.05, baySpanM * 0.92 * bayOpen01);

      const driftIn = ((baseIn + elapsedTime * (0.24 + (i % 5) * 0.04)) % 3.6) + 0.25;
      const swayAlong =
        bayEdge -
        frac01 * activeBayWidth +
        Math.sin(elapsedTime * 0.85 + phase) * 0.07 * bayOpen01;
      const swayY = baseY + Math.cos(elapsedTime * 0.68 + phase * 1.3) * 0.09;

      if (spec.window.wall === 'back') {
        posAttr.setXYZ(i, spec.window.alongCoord + swayAlong, swayY, -spec.roomDepth * 0.5 + driftIn);
      } else if (spec.window.wall === 'right') {
        posAttr.setXYZ(i, spec.roomWidth * 0.5 - driftIn, swayY, spec.window.alongCoord + swayAlong);
      } else {
        posAttr.setXYZ(i, -spec.roomWidth * 0.5 + driftIn, swayY, spec.window.alongCoord + swayAlong);
      }
    }
    posAttr.needsUpdate = true;
  };

  const easeInOutCubic = (t: number): number =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const controller: ClosedRoomArchitectureController = {
    envId,
    archGroup,
    doorGroup: door,
    windowGroup: wideWindow,
    doorHitbox,
    windowHitbox,
    windowLeftHitbox: leftWindowHitbox,
    windowRightHitbox: rightWindowHitbox,
    leftHandleObject: leftHandleNode,
    rightHandleObject: rightHandleNode,
    doorHandleObject: doorHandleNode,
    doorWorldPos,
    windowWorldPos,
    doorHandleWorldPos,
    windowLeftHandleWorldPos,
    windowRightHandleWorldPos,
    doorStepWorldPos,
    serviceDeliveryAnchorWorldPos,
    serviceDeliveryInwardDir,
    serviceRoomWalkZone,
    isDoorOpen: false,
    isWindowOpen: false,
    isLeftLeafOpen: false,
    isRightLeafOpen: false,
    doorOpen01: 0,
    windowOpen01: 0,
    leftLeafOpen01: 0,
    rightLeafOpen01: 0,
    setDoorOpen(open: boolean) {
      controller.isDoorOpen = open;
      return controller.isDoorOpen;
    },
    toggleDoor() {
      controller.isDoorOpen = !controller.isDoorOpen;
      return controller.isDoorOpen;
    },
    setWindowOpen(open: boolean) {
      controller.isLeftLeafOpen = open;
      controller.isRightLeafOpen = false;
      controller.isWindowOpen = open;
      syncWindowVisualsImmediate();
      return controller.isWindowOpen;
    },
    toggleWindow() {
      const next = !controller.isWindowOpen;
      if (next) {
        controller.isLeftLeafOpen = true;
        controller.isRightLeafOpen = false;
      } else {
        controller.isLeftLeafOpen = false;
        controller.isRightLeafOpen = false;
      }
      controller.isWindowOpen = controller.isLeftLeafOpen || controller.isRightLeafOpen;
      return controller.isWindowOpen;
    },
    setWindowLeafOpen(leaf: WindowLeafId, open: boolean) {
      if (leaf === 'left') {
        controller.isLeftLeafOpen = open;
      } else {
        controller.isRightLeafOpen = open;
      }
      controller.isWindowOpen = controller.isLeftLeafOpen || controller.isRightLeafOpen;
      return leaf === 'left' ? controller.isLeftLeafOpen : controller.isRightLeafOpen;
    },
    getNearestWindowLeaf(playerWorldPos?: THREE.Vector3 | null): WindowLeafId {
      if (!playerWorldPos) return 'left';
      const dLeft = Math.hypot(
        playerWorldPos.x - controller.windowLeftHandleWorldPos.x,
        playerWorldPos.z - controller.windowLeftHandleWorldPos.z
      );
      const dRight = Math.hypot(
        playerWorldPos.x - controller.windowRightHandleWorldPos.x,
        playerWorldPos.z - controller.windowRightHandleWorldPos.z
      );
      return dRight < dLeft ? 'right' : 'left';
    },
    toggleWindowLeaf(leaf: WindowLeafId) {
      if (leaf === 'left') {
        controller.isLeftLeafOpen = !controller.isLeftLeafOpen;
      } else {
        controller.isRightLeafOpen = !controller.isRightLeafOpen;
      }
      controller.isWindowOpen = controller.isLeftLeafOpen || controller.isRightLeafOpen;
      return leaf === 'left' ? controller.isLeftLeafOpen : controller.isRightLeafOpen;
    },
    toggleNearestWindowLeaf(playerWorldPos?: THREE.Vector3 | null) {
      const leaf = controller.getNearestWindowLeaf(playerWorldPos);
      const isOpen = controller.toggleWindowLeaf(leaf);
      return {
        leaf,
        isOpen,
        anyOpen: controller.isWindowOpen,
      };
    },
    update(delta, elapsedTime, sunLight, isActiveRoom, isNightMode, isDustRiskStage = false) {
      const targetLeftWin = controller.isLeftLeafOpen ? 1 : 0;
      const targetRightWin = controller.isRightLeafOpen ? 1 : 0;
      const safeDelta = Math.min(Math.max(delta, 0.001), 0.1);

      // Animação natural de ~0.6s com ease-out cúbico no pivô exato da dobradiça / trilho da porta
      if (controller.isDoorOpen) {
        doorLinearT = Math.min(1, doorLinearT + safeDelta / DOOR_SWING_DURATION_SEC);
        controller.doorOpen01 = 1 - Math.pow(1 - doorLinearT, 3);
      } else {
        doorLinearT = Math.max(0, doorLinearT - safeDelta / DOOR_SWING_DURATION_SEC);
        controller.doorOpen01 = Math.pow(doorLinearT, 3);
      }

      // Animação independente (~0.6s) para a folha ESQUERDA e para a folha DIREITA
      const winStep = safeDelta / WINDOW_SLIDE_DURATION_SEC;
      if (Math.abs(leftWinLinearT - targetLeftWin) > 1e-4) {
        leftWinLinearT =
          leftWinLinearT < targetLeftWin
            ? Math.min(targetLeftWin, leftWinLinearT + winStep)
            : Math.max(targetLeftWin, leftWinLinearT - winStep);
      } else {
        leftWinLinearT = targetLeftWin;
      }
      if (Math.abs(rightWinLinearT - targetRightWin) > 1e-4) {
        rightWinLinearT =
          rightWinLinearT < targetRightWin
            ? Math.min(targetRightWin, rightWinLinearT + winStep)
            : Math.max(targetRightWin, rightWinLinearT - winStep);
      } else {
        rightWinLinearT = targetRightWin;
      }

      controller.leftLeafOpen01 = easeInOutCubic(leftWinLinearT);
      controller.rightLeafOpen01 = easeInOutCubic(rightWinLinearT);
      controller.windowOpen01 = Math.max(
        controller.leftLeafOpen01,
        controller.rightLeafOpen01
      );

      // 1. Deslizamento lateral suave da porta de correr rente à parede + luz da Área de Serviço
      const d01 = controller.doorOpen01;
      doorSlidingLeaf.position.x = slideDir * slideTravel * d01;
      door.updateMatrixWorld(true);
      doorHandleNode.getWorldPosition(controller.doorHandleWorldPos);
      const doorLightFactor = isActiveRoom ? d01 : 0;
      const nightScale = isNightMode ? 0.35 : 1.0;
      doorSpotLight.intensity = doorLightFactor * 5.2 * nightScale;
      doorSpotLight.castShadow = isActiveRoom && d01 > 0.03;
      if (serviceWarmLight) {
        serviceWarmLight.intensity = isActiveRoom ? (isNightMode ? 1.25 : 1.55) : 0;
      }
      if (d01 > 0.02) {
        doorFloorBeamMesh.visible = true;
        doorFloorBeamMat.opacity = d01 * (isNightMode ? 0.12 : 0.30);
        doorFloorBeamMesh.scale.x = 0.78 + d01 * 0.28;
      } else {
        doorFloorBeamMesh.visible = false;
        doorFloorBeamMat.opacity = 0;
      }

      // 2. Deslizamento independente da folha ESQUERDA (Trilho 1) e da folha DIREITA (Trilho 2) dentro dos batentes físicos
      const left01 = controller.leftLeafOpen01;
      const right01 = controller.rightLeafOpen01;
      const w01 = Math.max(left01, right01);
      leftSlidingLeaf.position.x = THREE.MathUtils.clamp(
        THREE.MathUtils.lerp(leftSashClosedX, leftSashOpenX, left01),
        minLeafCenterX,
        maxLeafCenterX
      );
      rightSlidingLeaf.position.x = THREE.MathUtils.clamp(
        THREE.MathUtils.lerp(rightSashClosedX, rightSashOpenX, right01),
        minLeafCenterX,
        maxLeafCenterX
      );

      wideWindow.updateMatrixWorld(true);
      leftHandleNode.getWorldPosition(controller.windowLeftHandleWorldPos);
      rightHandleNode.getWorldPosition(controller.windowRightHandleWorldPos);

      daylightGlassMat.emissiveIntensity = isNightMode ? 0.02 : 0.08 + w01 * 0.04;
      daylightGlassMat.opacity = isNightMode ? 0.20 : 0.14;
      urbanExteriorSetNightMode?.(isNightMode);
      if (isActiveRoom) {
        urbanExteriorUpdate?.(elapsedTime, w01, isNightMode);
      }
      windowFillLight.intensity = isNightMode
        ? 0.25 + w01 * 0.12
        : baseFillIntensity * (1.0 + w01 * 0.55);
      floorPoolMat.opacity = isNightMode
        ? spec.window.lightPoolOpacity * 0.22
        : spec.window.lightPoolOpacity * (1.0 + w01 * 0.72);
      if (livingSolarFloorBeam && livingSolarFloorBeamMat) {
        livingSolarFloorBeam.visible = !isNightMode;
        livingSolarFloorBeamMat.opacity = isNightMode ? 0 : 0.15 * (1.0 + w01 * 0.45);
      }

      if (isActiveRoom && sunLight && !isNightMode) {
        sunLight.intensity = spec.daylightIntensity * (1.0 + w01 * 0.22);
      }

      if (isActiveRoom) {
        const nightDustFactor = isNightMode ? 0.3 : 1.0;
        const dustStageMult = isDustRiskStage ? 1.25 : 1.0;
        updateDustMotes(
          elapsedTime,
          Math.min(1, left01 * nightDustFactor * dustStageMult),
          Math.min(1, right01 * nightDustFactor * dustStageMult)
        );
      } else {
        dustPoints.visible = false;
      }
    },
    dispose() {
      urbanExteriorDispose?.();
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      const disposedTexs = new Set<THREE.Texture>();
      const isCachedVista = (tex: THREE.Texture) => {
        for (const cached of cachedWindowVistaTextures.values()) {
          if (cached === tex) return true;
        }
        return false;
      };
      const disposeMatTextures = (mat: THREE.Material) => {
        const anyMat = mat as unknown as Record<string, unknown>;
        for (const key of [
          'map',
          'alphaMap',
          'aoMap',
          'bumpMap',
          'emissiveMap',
          'envMap',
          'lightMap',
          'metalnessMap',
          'normalMap',
          'roughnessMap',
        ]) {
          const tex = anyMat[key];
          if (tex && tex instanceof THREE.Texture && !disposedTexs.has(tex) && !isCachedVista(tex)) {
            disposedTexs.add(tex);
            tex.dispose();
          }
        }
      };
      archGroup.traverse((obj) => {
        const renderObj = obj as unknown as {
          geometry?: THREE.BufferGeometry;
          material?: THREE.Material | THREE.Material[];
        };
        if (renderObj.geometry && !disposedGeos.has(renderObj.geometry)) {
          disposedGeos.add(renderObj.geometry);
          renderObj.geometry.dispose();
        }
        if (renderObj.material) {
          const mats = Array.isArray(renderObj.material)
            ? renderObj.material
            : [renderObj.material];
          for (const m of mats) {
            if (m && !disposedMats.has(m)) {
              disposedMats.add(m);
              disposeMatTextures(m);
              m.dispose();
            }
          }
        }
      });
    },
  };

  function syncWindowVisualsImmediate(): void {
    leftWinLinearT = controller.isLeftLeafOpen ? 1 : 0;
    rightWinLinearT = controller.isRightLeafOpen ? 1 : 0;
    controller.leftLeafOpen01 = easeInOutCubic(leftWinLinearT);
    controller.rightLeafOpen01 = easeInOutCubic(rightWinLinearT);
    controller.windowOpen01 = Math.max(
      controller.leftLeafOpen01,
      controller.rightLeafOpen01
    );
    leftSlidingLeaf.position.x = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(leftSashClosedX, leftSashOpenX, controller.leftLeafOpen01),
      minLeafCenterX,
      maxLeafCenterX
    );
    rightSlidingLeaf.position.x = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(rightSashClosedX, rightSashOpenX, controller.rightLeafOpen01),
      minLeafCenterX,
      maxLeafCenterX
    );
    wideWindow.updateMatrixWorld(true);
    leftHandleNode.getWorldPosition(controller.windowLeftHandleWorldPos);
    rightHandleNode.getWorldPosition(controller.windowRightHandleWorldPos);
    const w01 = controller.windowOpen01;
    daylightGlassMat.emissiveIntensity = 0.08 + w01 * 0.04;
    windowFillLight.intensity = baseFillIntensity * (1.0 + w01 * 0.55);
    floorPoolMat.opacity = spec.window.lightPoolOpacity * (1.0 + w01 * 0.72);
    if (livingSolarFloorBeam && livingSolarFloorBeamMat) {
      livingSolarFloorBeam.visible = true;
      livingSolarFloorBeamMat.opacity = 0.15 * (1.0 + w01 * 0.45);
    }
    updateDustMotes(0, controller.leftLeafOpen01, controller.rightLeafOpen01);
  }

  // Frame 0: sincronia exata entre leftSlidingLeaf/rightSlidingLeaf, leftWinLinearT/rightWinLinearT e windowOpen01
  const initialWindowRatio = THREE.MathUtils.clamp(controller.windowOpen01, 0, 1);
  if (initialWindowRatio > 0 && !controller.isLeftLeafOpen && !controller.isRightLeafOpen) {
    controller.isLeftLeafOpen = true;
  }
  controller.isWindowOpen =
    controller.isLeftLeafOpen || controller.isRightLeafOpen || initialWindowRatio > 0;
  syncWindowVisualsImmediate();

  archGroup.userData.archController = controller;
  archGroup.userData.dispose = controller.dispose;
  return archGroup;
}
