import * as THREE from 'three';
import { RESIN_PBR_CONSTANTS } from '../../utils/liquidResinPbr';

export interface SharedPearlescentResinTextures {
  puddleSwirlMap: THREE.CanvasTexture;
  puddleSwirlBumpMap: THREE.CanvasTexture;
  streamRibbonMap: THREE.CanvasTexture;
}

export interface ResinFinishTintState {
  finishMode: 'crystal' | 'dye' | 'solid' | 'metallic';
  pigmentPct: number;
  overSaturated: boolean;
  finishColor: THREE.Color;
  emissiveColor: THREE.Color;
}

const DEFAULT_RESIN_FINISH_COLOR = new THREE.Color(0xf4f5f7);
const DEFAULT_RESIN_EMISSIVE_COLOR = new THREE.Color(0xeef0f4);

let cachedPearlescentResinTextures: SharedPearlescentResinTextures | null = null;
let cachedSharedResinSwirlTexture: THREE.CanvasTexture | null = null;

export function disposeSharedPearlescentResinTextures(
  disposeTexture?: (tex: THREE.Texture | null | undefined) => void
): void {
  if (!cachedPearlescentResinTextures) return;
  const dispose = disposeTexture ?? ((tex: THREE.Texture | null | undefined) => tex?.dispose?.());
  dispose(cachedPearlescentResinTextures.puddleSwirlMap);
  dispose(cachedPearlescentResinTextures.puddleSwirlBumpMap);
  dispose(cachedPearlescentResinTextures.streamRibbonMap);
  cachedPearlescentResinTextures = null;
}

export function getSharedPearlescentResinTextures(): SharedPearlescentResinTextures | null {
  if (cachedPearlescentResinTextures) return cachedPearlescentResinTextures;
  if (typeof document === 'undefined') return null;

  // 1. Textura branca porcelanato brilhante com ondas fluidas sutis (alta luminosidade neutra sem tons azul/roxo/amarelo)
  const swirlCanvas = document.createElement('canvas');
  swirlCanvas.width = 512;
  swirlCanvas.height = 512;
  const sCtx = swirlCanvas.getContext('2d');
  if (sCtx) {
    const img = sCtx.createImageData(512, 512);
    const data = img.data;
    const cx = 256;
    const cy = 256;
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const dx = (x - cx) / 256;
        const dy = (y - cy) / 256;
        const r = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const swirlPhase =
          r * 22.0 +
          Math.sin(angle * 3.0 + r * 7.5) * 1.65 +
          Math.cos(angle * 5.0 - r * 5.2) * 0.95 +
          angle * 2.0;
        const ribbonA = Math.sin(swirlPhase) * 0.5 + 0.5;
        const ribbonB = Math.sin(swirlPhase * 2.15 + 1.1) * 0.5 + 0.5;
        const silkyHighlight = Math.pow(ribbonA, 2.2) * 0.65 + Math.pow(ribbonB, 3.0) * 0.35;
        const baseLum = 216 + silkyHighlight * 39 - Math.sin(r * 16.0 - angle * 2.0) * 10;
        const neutralCh = Math.max(204, Math.min(255, Math.round(baseLum)));
        const idx = (y * 512 + x) * 4;
        data[idx] = neutralCh;
        data[idx + 1] = neutralCh;
        data[idx + 2] = neutralCh;
        data[idx + 3] = 255;
      }
    }
    sCtx.putImageData(img, 0, 0);
  }
  const puddleSwirlMap = new THREE.CanvasTexture(swirlCanvas);
  puddleSwirlMap.colorSpace = THREE.SRGBColorSpace;
  puddleSwirlMap.wrapS = THREE.ClampToEdgeWrapping;
  puddleSwirlMap.wrapT = THREE.ClampToEdgeWrapping;
  puddleSwirlMap.needsUpdate = true;

  // 2. Mapa de relevo (bumpMap) concêntrico com ondas viscosas espessas para realce especular 3D
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d');
  if (bCtx) {
    const img = bCtx.createImageData(512, 512);
    const data = img.data;
    const cx = 256;
    const cy = 256;
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const dx = (x - cx) / 256;
        const dy = (y - cy) / 256;
        const r = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const wave =
          Math.sin(r * 24.0 + Math.sin(angle * 3.0 + r * 6.0) * 1.25) * 0.52 +
          Math.cos(r * 42.0 - angle * 2.0) * 0.28 +
          Math.sin(r * 11.0 + angle) * 0.20;
        const v = Math.max(0, Math.min(255, Math.round(128 + wave * 118)));
        const idx = (y * 512 + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
    bCtx.putImageData(img, 0, 0);
  }
  const puddleSwirlBumpMap = new THREE.CanvasTexture(bumpCanvas);
  puddleSwirlBumpMap.wrapS = THREE.ClampToEdgeWrapping;
  puddleSwirlBumpMap.wrapT = THREE.ClampToEdgeWrapping;
  puddleSwirlBumpMap.needsUpdate = true;

  // 3. Textura vertical estriada perolada/iridescente para a coluna espessa de despejo (balde->balde e balde->piso)
  const streamCanvas = document.createElement('canvas');
  streamCanvas.width = 256;
  streamCanvas.height = 512;
  const stCtx = streamCanvas.getContext('2d');
  if (stCtx) {
    const img = stCtx.createImageData(256, 512);
    const data = img.data;
    for (let y = 0; y < 512; y++) {
      const v = (y / 512) * Math.PI * 2;
      for (let x = 0; x < 256; x++) {
        const u = (x / 256) * Math.PI * 2;
        const streak =
          Math.sin(u * 5.0 + Math.sin(v * 2.0) * 0.65) * 0.45 +
          Math.cos(u * 9.0 - Math.cos(v * 3.0) * 0.45) * 0.35 +
          Math.sin(u * 14.0 + v * 2.0) * 0.20;
        const fold = streak * 0.5 + 0.5;
        const lum = 216 + Math.pow(fold, 1.8) * 39;
        const neutralStreamCh = Math.max(210, Math.min(255, Math.round(lum)));
        const idx = (y * 256 + x) * 4;
        data[idx] = neutralStreamCh;
        data[idx + 1] = neutralStreamCh;
        data[idx + 2] = neutralStreamCh;
        data[idx + 3] = 255;
      }
    }
    stCtx.putImageData(img, 0, 0);
  }
  const streamRibbonMap = new THREE.CanvasTexture(streamCanvas);
  streamRibbonMap.colorSpace = THREE.SRGBColorSpace;
  streamRibbonMap.wrapS = THREE.RepeatWrapping;
  streamRibbonMap.wrapT = THREE.RepeatWrapping;
  streamRibbonMap.repeat.set(1, 2.2);
  streamRibbonMap.needsUpdate = true;

  cachedPearlescentResinTextures = {
    puddleSwirlMap,
    puddleSwirlBumpMap,
    streamRibbonMap,
  };
  return cachedPearlescentResinTextures;
}

export function applyPearlescentResinTintToMaterial(
  mat: THREE.MeshPhysicalMaterial,
  mode: 'bucket' | 'stream' | 'puddle',
  state?: ResinFinishTintState
): void {
  const finishMode = state?.finishMode ?? 'solid';
  const pigmentPct = state?.pigmentPct ?? 0;
  const overSaturated = state?.overSaturated ?? false;
  const finishColor = state?.finishColor ?? DEFAULT_RESIN_FINISH_COLOR;
  const emissiveColor = state?.emissiveColor ?? DEFAULT_RESIN_EMISSIVE_COLOR;

  const textures = getSharedPearlescentResinTextures();
  const tint = finishColor.clone();
  const hsl = { h: 0, s: 0, l: 0 };
  tint.getHSL(hsl);
  const prevTransparent = mat.transparent;
  const prevHasMap = Boolean(mat.map);
  const prevHasBump = Boolean(mat.bumpMap);
  const prevHasTransmission = mat.transmission > 0;
  if (finishMode === 'crystal') {
    if (mode === 'bucket') {
      mat.color.setHex(0xffffff);
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.transmission = 0.88;
      mat.thickness = 0.08;
      mat.ior = 1.52;
      mat.attenuationColor.setHex(0xf4ecd8);
      mat.attenuationDistance = 0.24;
      mat.roughness = 0.025;
      mat.metalness = 0.0;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.015;
      mat.iridescence = 0.0;
      mat.reflectivity = 1.0;
      mat.envMapIntensity = RESIN_PBR_CONSTANTS.envMapIntensity;
      mat.map = null;
      mat.bumpMap = null;
    } else {
      mat.color.setHex(0xe8f6ff);
      mat.emissive.setHex(0xbae6fd);
      mat.emissiveIntensity = mode === 'stream' ? 0.08 : 0.04;
      mat.transparent = true;
      mat.opacity = mode === 'stream' ? 0.62 : 0.54;
      mat.transmission = mode === 'stream' ? 0.25 : 0.38;
      mat.roughness = 0.03;
      mat.metalness = 0.0;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.02;
      mat.iridescence = 0.08;
      mat.reflectivity = 1.0;
      mat.ior = RESIN_PBR_CONSTANTS.ior;
      mat.envMapIntensity = RESIN_PBR_CONSTANTS.envMapIntensity;
      mat.map = null;
      mat.bumpMap = null;
    }
    if (
      mat.transparent !== prevTransparent ||
      Boolean(mat.map) !== prevHasMap ||
      Boolean(mat.bumpMap) !== prevHasBump ||
      (mat.transmission > 0) !== prevHasTransmission
    ) {
      mat.needsUpdate = true;
    }
    return;
  }
  if (finishMode === 'dye') {
    const dyeRatio = THREE.MathUtils.clamp(pigmentPct / 5.0, 0.08, 1.0);
    if (mode === 'stream') {
      mat.color.copy(tint);
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.transmission = THREE.MathUtils.lerp(0.72, 0.38, dyeRatio);
      mat.thickness = 0.03;
      mat.ior = 1.50;
      mat.attenuationColor.copy(tint);
      mat.attenuationDistance = 0.08;
      mat.roughness = 0.03;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.015;
      mat.metalness = 0.0;
      mat.iridescence = 0.0;
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
      mat.reflectivity = 1.0;
      mat.envMapIntensity = RESIN_PBR_CONSTANTS.envMapIntensity;
      mat.map = null;
      mat.bumpMap = null;
    } else {
      mat.color.setHex(0xffffff).lerp(tint, 0.22 + dyeRatio * 0.35);
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.transmission = THREE.MathUtils.lerp(0.84, 0.46, dyeRatio);
      mat.thickness = mode === 'bucket' ? 0.12 : 0.045;
      mat.ior = 1.50;
      mat.attenuationColor.copy(tint);
      mat.attenuationDistance = THREE.MathUtils.lerp(0.28, 0.055, dyeRatio);
      mat.roughness = overSaturated ? 0.16 : 0.028;
      mat.clearcoat = overSaturated ? 0.45 : 1.0;
      mat.clearcoatRoughness = overSaturated ? 0.22 : 0.015;
      mat.metalness = 0.0;
      mat.iridescence = 0.0;
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;
      mat.reflectivity = 1.0;
      mat.envMapIntensity = RESIN_PBR_CONSTANTS.envMapIntensity;
      mat.map = null;
      mat.bumpMap = null;
    }
    if (
      mat.transparent !== prevTransparent ||
      Boolean(mat.map) !== prevHasMap ||
      Boolean(mat.bumpMap) !== prevHasBump ||
      (mat.transmission > 0) !== prevHasTransmission
    ) {
      mat.needsUpdate = true;
    }
    return;
  }
  const isDarkPigment = hsl.l < 0.14;
  if (isDarkPigment) {
    tint.setHSL(hsl.h, Math.min(0.25, hsl.s), 0.09);
  } else if (hsl.l > 0.93) {
    tint.setHSL(hsl.h, Math.min(0.06, hsl.s), 0.97);
  }
  const isMetallicMode = finishMode === 'metallic';
  const isNeutralPorcelain = hsl.s < 0.18 && !isMetallicMode;
  mat.color.copy(tint);
  if (finishMode === 'solid' && pigmentPct < 1.5) {
    mat.color.lerp(new THREE.Color(0xf4ecd8), 0.25);
  }
  if (overSaturated) {
    mat.color.lerp(new THREE.Color(0xe2e8f0), 0.14);
  }
  mat.emissive.copy(isDarkPigment ? tint : isNeutralPorcelain ? tint : emissiveColor);
  mat.emissiveIntensity = isDarkPigment
    ? 0.015
    : isMetallicMode
      ? mode === 'stream'
        ? 0.12
        : 0.09
      : isNeutralPorcelain
        ? mode === 'stream'
          ? 0.04
          : 0.025
        : mode === 'stream'
          ? 0.07
          : mode === 'puddle'
            ? 0.045
            : 0.07;
  // Corpo denso cobridor com brilho vitrificado ("efeito vidro molhado") calibrado fisicamente
  mat.transparent = false;
  mat.opacity = 1.0;
  mat.transmission = 0.0;
  mat.roughness = overSaturated
    ? 0.22
    : isMetallicMode
      ? 0.065
      : finishMode === 'solid' && pigmentPct >= 2.0
        ? 0.035
        : mode === 'stream'
          ? 0.045
          : RESIN_PBR_CONSTANTS.roughness;
  mat.metalness = isMetallicMode ? 0.18 : 0.0;
  mat.clearcoat = overSaturated ? 0.38 : 1.0;
  mat.clearcoatRoughness = overSaturated
    ? 0.28
    : finishMode === 'solid' && pigmentPct >= 2.0
      ? 0.018
      : RESIN_PBR_CONSTANTS.clearcoatRoughness;
  mat.iridescence = isMetallicMode ? (overSaturated ? 0.15 : 0.42) : 0.0;
  mat.reflectivity = 1.0;
  mat.ior = 1.50;
  mat.envMapIntensity = isDarkPigment
    ? 1.05
    : isMetallicMode
      ? RESIN_PBR_CONSTANTS.envMapIntensity * 1.25
      : isNeutralPorcelain
        ? RESIN_PBR_CONSTANTS.envMapIntensity * 0.9
        : RESIN_PBR_CONSTANTS.envMapIntensity * 0.72;
  if (textures) {
    if (mode === 'stream') {
      mat.map = isMetallicMode ? textures.streamRibbonMap : null;
      mat.bumpMap = null;
    } else {
      mat.map = isMetallicMode || hsl.l > 0.9 ? textures.puddleSwirlMap : null;
      mat.bumpMap = textures.puddleSwirlBumpMap;
      mat.bumpScale = mode === 'puddle' ? 0.0045 : 0.008;
    }
  }
  if (
    mat.transparent !== prevTransparent ||
    Boolean(mat.map) !== prevHasMap ||
    Boolean(mat.bumpMap) !== prevHasBump ||
    (mat.transmission > 0) !== prevHasTransmission
  ) {
    mat.needsUpdate = true;
  }
}

export function getSharedResinSwirlTexture(): THREE.CanvasTexture {
  if (cachedSharedResinSwirlTexture) return cachedSharedResinSwirlTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size * 0.5;
    const maxR = half - 2;
    const smoothstep = (edge0: number, edge1: number, x: number): number => {
      const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / maxR;
        const dy = (y - half) / maxR;
        const r = Math.hypot(dx, dy);
        const idx = (y * size + x) * 4;
        if (r >= 1) {
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          data[idx + 3] = 0;
          continue;
        }
        const angle = Math.atan2(dy, dx);
        const spiralPrimary =
          angle * 4 - r * 11.5 + Math.sin(r * 8.0 + angle * 2.0) * 0.45;
        const wavePrimary = Math.pow(0.5 + 0.5 * Math.sin(spiralPrimary), 2.1);
        const spiralFine =
          angle * 3 - r * 16.5 + Math.cos(r * 6.5 - angle) * 0.35;
        const waveFine = Math.pow(0.5 + 0.5 * Math.sin(spiralFine), 2.8) * 0.55;
        const centerFade = smoothstep(0.03, 0.14, r);
        const outerFade = 1 - smoothstep(0.68, 1.0, r);
        const radialEnvelope = centerFade * outerFade;
        const intensity = Math.min(1, wavePrimary * 0.85 + waveFine) * radialEnvelope;
        const tone = Math.round(238 + 17 * wavePrimary);
        data[idx] = tone;
        data[idx + 1] = tone;
        data[idx + 2] = tone;
        data[idx + 3] = Math.round(THREE.MathUtils.clamp(intensity, 0, 1) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSharedResinSwirlTexture = tex;
  return tex;
}

export function paintRealisticEpoxyVortexCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  blend01: number,
  turbulence01: number,
  bubbleLevel01: number,
  swirlFactor01: number = 0,
  shaftNormX: number = 0,
  shaftNormZ: number = 0,
  spinAngleRad: number = 0
): void {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.5;

  // Centro dinâmico do redemoinho acompanhando a posição real (x, z) da hélice no balde
  // Nota: CanvasTexture usa flipY = true, então +Z mapeia para -Y no canvas
  const vcx = cx + THREE.MathUtils.clamp(shaftNormX, -0.62, 0.62) * maxR;
  const vcy = cy - THREE.MathUtils.clamp(shaftNormZ, -0.62, 0.62) * maxR;
  const swirl = THREE.MathUtils.clamp(swirlFactor01, 0, 1);
  const unblended = Math.pow(Math.max(0, 1 - THREE.MathUtils.clamp(blend01, 0, 1)), 0.85);

  ctx.clearRect(0, 0, size, size);

  // Base líquida epóxi natural: acabamento branco porcelanato brilhante uniforme sem veios ou manchas alaranjadas
  const baseGrad = ctx.createRadialGradient(
    THREE.MathUtils.lerp(cx, vcx, swirl),
    THREE.MathUtils.lerp(cy, vcy, swirl),
    maxR * 0.04,
    cx,
    cy,
    maxR
  );
  if (swirl <= 0.005) {
    baseGrad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    baseGrad.addColorStop(0.55, 'rgba(252, 253, 254, 1.0)');
    baseGrad.addColorStop(0.88, 'rgba(246, 247, 249, 1.0)');
    baseGrad.addColorStop(1.0, 'rgba(238, 240, 243, 1.0)');
  } else {
    baseGrad.addColorStop(0.0, 'rgba(226, 228, 232, 1.0)');
    baseGrad.addColorStop(0.38, 'rgba(242, 244, 247, 1.0)');
    baseGrad.addColorStop(0.76, 'rgba(250, 251, 253, 1.0)');
    baseGrad.addColorStop(1.0, 'rgba(255, 255, 255, 1.0)');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // 1) Contraste translúcido/leitoso natural de epóxi não homogeneizado (Componente A + Catalisador B)
  // Sem qualquer mancha ou veio alaranjado: ondas leitosas e translúcidas suaves que se fundem
  // progressivamente em uma superfície 100% lisa, homogênea e uniforme ao atingir a mistura completa
  if (unblended > 0.02) {
    const streakArms = 8;
    const spiralSpanR = maxR * 1.32;
    const activePhase = spinAngleRad * 0.92 + 0.45;
    for (let arm = 0; arm < streakArms; arm++) {
      const armOffset = (arm * Math.PI * 2) / streakArms - activePhase;
      ctx.beginPath();
      for (let step = 0; step <= 72; step++) {
        const t = step / 72;
        const r = t * spiralSpanR;
        const turns = 1.9 + swirl * 2.1 + turbulence01 * 1.4;
        const angle = armOffset + t * Math.PI * turns;
        const x = THREE.MathUtils.lerp(cx, vcx, 0.35 + swirl * 0.65) + Math.cos(angle) * r;
        const y = THREE.MathUtils.lerp(cy, vcy, 0.35 + swirl * 0.65) + Math.sin(angle) * r;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineCap = 'round';
      if (arm % 3 === 0) {
        // Veio translúcido/vítreo leitoso suave (catalisador translúcido antes da dispersão total)
        const clearAlpha = unblended * (0.42 + swirl * 0.18);
        ctx.strokeStyle = `rgba(215, 222, 230, ${clearAlpha.toFixed(3)})`;
        ctx.lineWidth = (3.0 + unblended * 8.0) * (size / 256);
      } else if (arm % 3 === 1) {
        // Veio leitoso suave com refração neutra
        const milkyAlpha = unblended * (0.52 + swirl * 0.16);
        ctx.strokeStyle = `rgba(240, 243, 247, ${milkyAlpha.toFixed(3)})`;
        ctx.lineWidth = (3.5 + unblended * 9.5) * (size / 256);
      } else {
        // Faixa branca densa de resina epóxi virgem
        const pureWhiteAlpha = unblended * (0.65 + swirl * 0.20);
        ctx.strokeStyle = `rgba(255, 255, 255, ${pureWhiteAlpha.toFixed(3)})`;
        ctx.lineWidth = (4.0 + unblended * 10.0) * (size / 256);
      }
      ctx.stroke();
    }
  }

  // 2) Redemoinho dinâmico e cristas de cisalhamento enquanto a haste gira
  if (swirl > 0.005) {
    const armCount = 8;
    const spiralSpanR = maxR * 1.38;
    for (let arm = 0; arm < armCount; arm++) {
      const armOffset = (arm * Math.PI * 2) / armCount - spinAngleRad;
      const armType = arm % 3;
      ctx.beginPath();
      for (let step = 0; step <= 80; step++) {
        const t = step / 80;
        const r = t * spiralSpanR;
        const swirlTurns = 3.4 + turbulence01 * 2.1;
        const angle = armOffset + t * Math.PI * swirlTurns;
        const x = vcx + Math.cos(angle) * r;
        const y = vcy + Math.sin(angle) * r;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      if (armType === 0) {
        const brightAlpha = (0.48 + unblended * 0.25) * swirl;
        ctx.strokeStyle = `rgba(255, 255, 255, ${brightAlpha.toFixed(3)})`;
        ctx.lineWidth = (4.2 + unblended * 4.5) * (size / 256);
      } else if (armType === 1) {
        const midAlpha = (0.28 + unblended * 0.22) * swirl;
        ctx.strokeStyle = `rgba(232, 236, 241, ${midAlpha.toFixed(3)})`;
        ctx.lineWidth = (4.0 + unblended * 4.6) * (size / 256);
      } else {
        const creaseAlpha = (0.24 + unblended * 0.22) * swirl;
        ctx.strokeStyle = `rgba(196, 202, 210, ${creaseAlpha.toFixed(3)})`;
        ctx.lineWidth = (3.8 + unblended * 4.0) * (size / 256);
      }
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Reflexos especulares líquidos girando ao redor da hélice
    for (let s = 0; s < 4; s++) {
      const aStart = s * 1.57 + 0.25 - spinAngleRad * 0.85;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.82 * swirl).toFixed(3)})`;
      ctx.lineWidth = 3.2 * (size / 256);
      ctx.beginPath();
      ctx.arc(vcx, vcy, maxR * (0.28 + s * 0.16), aStart, aStart + 0.85);
      ctx.stroke();
    }

    // Olho côncavo do vórtice acompanhando a hélice
    const centerGrad = ctx.createRadialGradient(vcx, vcy, 2, vcx, vcy, maxR * 0.34);
    centerGrad.addColorStop(0, `rgba(176, 182, 192, ${(0.72 * swirl).toFixed(3)})`);
    centerGrad.addColorStop(0.55, `rgba(222, 226, 232, ${(0.38 * swirl).toFixed(3)})`);
    centerGrad.addColorStop(1, 'rgba(244, 245, 247, 0)');
    ctx.fillStyle = centerGrad;
    ctx.beginPath();
    ctx.arc(vcx, vcy, maxR * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3) Bolhas e espuma branca visíveis em tempo real quando ultrapassa 550 RPM (ou enquanto houver aeração)
  if (bubbleLevel01 > 0.03) {
    // Anéis sutis de espuma branca gerados por cavitação acima de 550 RPM
    if (turbulence01 > 0.02 || bubbleLevel01 > 0.25) {
      const foamRings = 3;
      for (let f = 0; f < foamRings; f++) {
        const fAng = f * 2.09 - spinAngleRad * 0.7;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.36 + bubbleLevel01 * 0.44).toFixed(3)})`;
        ctx.lineWidth = (4.5 + bubbleLevel01 * 7.5) * (size / 256);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(vcx, vcy, maxR * (0.24 + f * 0.21), fAng, fAng + 1.15 + bubbleLevel01 * 0.65);
        ctx.stroke();
      }
    }

    const count = Math.round(22 + bubbleLevel01 * 88);
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2 - spinAngleRad * 0.45;
      const dist = maxR * (0.10 + rand() * 0.78);
      const bx = vcx + Math.cos(ang) * dist;
      const by = vcy + Math.sin(ang) * dist;
      const br = (2.0 + rand() * 5.0 * (0.65 + bubbleLevel01 * 0.65)) * (size / 256);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + bubbleLevel01 * 0.42).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(198, 208, 220, ${(0.62 + bubbleLevel01 * 0.34).toFixed(3)})`;
      ctx.lineWidth = 1.05 * (size / 256);
      ctx.stroke();
    }
  }
}
