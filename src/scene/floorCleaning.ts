import * as THREE from 'three';

export type ApplicationStepId = 'CLEANING' | 'MIXING' | 'APPLICATION' | 'COMPLETED';

export const DIRT_MASK_RESOLUTION = 512;
export const DEFAULT_VACUUM_NOZZLE_RADIUS_PX = 20; // Diâmetro padrão de 40px (raio 20px)
export const CORNER_EDGE_THRESHOLD_UV = 0.12; // Limite para detecção de cantos/bordas (< 0.12 ou > 0.88)
export const EXPANDED_CORNER_VACUUM_NOZZLE_RADIUS_PX = 45; // Raio ampliado de 20 para 45px nos cantos/paredes
export const CLEANING_COMPLETION_THRESHOLD_PERCENT = 95;
export const CLEANING_CHECK_THROTTLE_SEC = 0.5;

/**
 * Interface com os dados de adaptação do bocal de sucção nos cantos e bordas.
 */
export interface CornerCleaningAdaptation {
  uv: { x: number; y: number };
  radius: number;
  isNearCorner: boolean;
  multiplier: number;
  edgeProximity: { left: boolean; right: boolean; bottom: boolean; top: boolean };
}

/**
 * 1. CORREÇÃO DE ALCANCE ULTRA NAS QUINAS (PAREDE ADJACENTE):
 * Quando currentStep === 'CLEANING' e o clique estiver ativo, se a interseção UV atingir as margens
 * perimétricas (UV < 0.12 ou UV > 0.88), aplica uma força de atração vetorial que empurra
 * as coordenadas de limpeza (U, V) diretamente para o limite extremo correspondente (0.0 ou 1.0).
 * Isso faz com que o bocal "puxe" cirurgicamente a poeira colada no rodapé como se o ar estivesse sugando a quina,
 * permitindo que o jogador consiga atingir 100% de progresso nos cantos mesmo quando o personagem é bloqueado pela colisão física.
 */
export function computeCornerAdaptedCleaning(
  uv: { x: number; y: number },
  baseRadiusPx: number = DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
  cornerThreshold: number = CORNER_EDGE_THRESHOLD_UV,
  expandedRadiusPx: number = EXPANDED_CORNER_VACUUM_NOZZLE_RADIUS_PX
): CornerCleaningAdaptation {
  const isNearLeft = uv.x < cornerThreshold;
  const isNearRight = uv.x > 1 - cornerThreshold;
  const isNearBottom = uv.y < cornerThreshold;
  const isNearTop = uv.y > 1 - cornerThreshold;
  const isNearCorner = isNearLeft || isNearRight || isNearBottom || isNearTop;

  let projU = THREE.MathUtils.clamp(uv.x, 0, 1);
  let projV = THREE.MathUtils.clamp(uv.y, 0, 1);
  let multiplier = 1.0;

  // Força de atração vetorial que empurra U diretamente para o limite extremo (0.0 ou 1.0)
  if (isNearLeft) {
    projU = 0.0;
    multiplier = 2.5;
  } else if (isNearRight) {
    projU = 1.0;
    multiplier = 2.5;
  }

  // Força de atração vetorial que empurra V diretamente para o limite extremo (0.0 ou 1.0)
  if (isNearBottom) {
    projV = 0.0;
    multiplier = Math.max(multiplier, 2.5);
  } else if (isNearTop) {
    projV = 1.0;
    multiplier = Math.max(multiplier, 2.5);
  }

  // Raio ampliado de 20 para 45px nas imediações dos cantos ou paredes
  const radius = isNearCorner
    ? Math.max(baseRadiusPx, expandedRadiusPx)
    : baseRadiusPx;

  return {
    uv: { x: projU, y: projV },
    radius,
    isNearCorner,
    multiplier,
    edgeProximity: {
      left: isNearLeft,
      right: isNearRight,
      bottom: isNearBottom,
      top: isNearTop,
    },
  };
}

/**
 * Converte a coordenada UV (0 a 1) do Raycast para a posição exata em pixels no Canvas (0 a 512).
 * Como o CanvasTexture do Three.js tem flipY = true por padrão, o eixo V é invertido (1 - uv.y).
 */
export function uvToCanvasPixels(
  u: number,
  v: number,
  canvasWidth: number = DIRT_MASK_RESOLUTION,
  canvasHeight: number = DIRT_MASK_RESOLUTION,
  flipY: boolean = true
): { x: number; y: number } {
  const clampedU = THREE.MathUtils.clamp(u, 0, 1);
  const clampedV = THREE.MathUtils.clamp(v, 0, 1);
  const x = clampedU * canvasWidth;
  const y = (flipY ? 1 - clampedV : clampedV) * canvasHeight;
  return { x, y };
}

/**
 * Inicializa o Canvas HTML interno (512x512) preenchido com cor cinza/escura de poeira
 * e retorna o contexto 2D e a THREE.CanvasTexture configurada.
 */
export function createDirtMaskCanvasTexture(
  size: number = DIRT_MASK_RESOLUTION,
  dustColor: string = '#4a4e54'
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
} {
  const canvas =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : ({ width: size, height: size, getContext: () => null } as unknown as HTMLCanvasElement);

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext ? canvas.getContext('2d', { willReadFrequently: true }) : null;

  if (ctx) {
    resetDirtMaskCanvas(ctx, size, dustColor);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  return { canvas, ctx, texture };
}

let sharedDirtMaskInstance: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
} | null = null;

/**
 * Retorna a instância única (Singleton) da `CanvasTexture` da máscara de sujeira,
 * garantindo que o Modo Diálogo (3ªP) e o Modo Aplicação (1ªP) utilizem rigorosamente
 * a MESMA textura e preservem o progresso real da limpeza em tempo real.
 */
export function getSharedDirtMaskCanvasTexture(
  size: number = DIRT_MASK_RESOLUTION,
  dustColor: string = '#4a4e54'
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
} {
  if (!sharedDirtMaskInstance) {
    sharedDirtMaskInstance = createDirtMaskCanvasTexture(size, dustColor);
  }
  return sharedDirtMaskInstance;
}

let cachedRealisticDustCanvas: HTMLCanvasElement | null = null;

export function invalidateDustCanvasCache(): void {
  cachedRealisticDustCanvas = null;
}

/**
 * 2. TEXTURA DE POEIRA HIPER-REALISTA (MÁSCARA ORGÂNICA):
 * Gera um Canvas 2D interno com textura orgânica de poeira e pó de gesso/obra real:
 * - Gradiente radial esfumaçado de base calcária e cimento
 * - Ranhuras e estrias de pó varrido / marcas de calçado (ctx.stroke)
 * - Faixas de poeira acumulada nos cantos e rodapés (maior densidade nas bordas)
 * - Micropartículas e agregados de poeira fina (pontilhismo orgânico)
 */
export function createHyperRealisticDustCanvas(
  size: number = DIRT_MASK_RESOLUTION,
  dustColor: string = '#4a4e54'
): HTMLCanvasElement {
  if (typeof document === 'undefined') {
    return { width: size, height: size } as unknown as HTMLCanvasElement;
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);

  // 1. Base suave difusa e assimétrica de poeira de obra
  const baseGrad = ctx.createRadialGradient(
    size * 0.44,
    size * 0.53,
    size * 0.04,
    size * 0.50,
    size * 0.50,
    size * 0.70
  );
  baseGrad.addColorStop(0, 'rgba(124, 131, 141, 0.16)');
  baseGrad.addColorStop(0.5, 'rgba(82, 88, 96, 0.22)');
  baseGrad.addColorStop(1, 'rgba(64, 68, 74, 0.28)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Função pseudo-aleatória determinística para garantir consistência estética entre frames
  const pseudoRand = (seed: number) => {
    const x = Math.sin(seed * 997.13 + 17.51) * 10000;
    return x - Math.floor(x);
  };

  // 2. TEXTURA DE POEIRA DE OBRA IMPREVISÍVEL (REMOVER SIMETRIA - TÉCNICA CLATTERING/SPLATTING):
  // Substitui os gradientes lineares fixos por múltiplos círculos imprevisíveis com gradientes radiais
  // suaves, com maior densidade perto das quinas e rodapés, mas com falhas orgânicas e clareiras no meio.
  const totalPerimeterSplats = 84;
  for (let i = 0; i < totalPerimeterSplats; i++) {
    const side = i % 4; // 0: topo, 1: direita, 2: baixo, 3: esquerda
    const along = pseudoRand(i * 4.3 + 1.7); // posição 0..1 ao longo da parede
    // Distância da parede com variação irregular (0 a ~95px, com falhas e aglomerações naturais)
    const depth = Math.pow(pseudoRand(i * 6.7 + 3.1), 1.5) * (size * 0.19);

    let cx = 0;
    let cy = 0;
    if (side === 0) {
      cx = along * size;
      cy = depth;
    } else if (side === 1) {
      cx = size - depth;
      cy = along * size;
    } else if (side === 2) {
      cx = along * size;
      cy = size - depth;
    } else {
      cx = depth;
      cy = along * size;
    }

    // Bias adicional assimétrico concentrado nas quinas
    if (i % 3 === 0) {
      const cornerTargetX = pseudoRand(i * 11.3) > 0.5 ? size : 0;
      const cornerTargetY = pseudoRand(i * 13.9) > 0.5 ? size : 0;
      cx = THREE.MathUtils.lerp(cx, cornerTargetX, 0.50 + pseudoRand(i * 17.1) * 0.40);
      cy = THREE.MathUtils.lerp(cy, cornerTargetY, 0.50 + pseudoRand(i * 19.3) * 0.40);
    }

    const radius = 24 + pseudoRand(i * 23.7) * 62; // 24px a 86px de raio difuso
    const opacity = 0.10 + pseudoRand(i * 29.3) * 0.35; // 0.10 a 0.45 de opacidade

    const radGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    radGrad.addColorStop(0, `rgba(74, 78, 84, ${opacity.toFixed(2)})`);
    radGrad.addColorStop(0.5, `rgba(88, 93, 102, ${(opacity * 0.45).toFixed(2)})`);
    radGrad.addColorStop(1, 'rgba(74, 78, 84, 0)');

    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. MANCHAS DE GESSO / PÓ DE CIMENTO LIXADO ESBRANQUIÇADO (rgba(220, 220, 220, opacidade)):
  // Opacidades muito baixas e variadas entre 0.05 e 0.35 mescladas com o cinza para pó de cimento lixado
  const totalGessoSpots = 72;
  for (let g = 0; g < totalGessoSpots; g++) {
    const gx = pseudoRand(g * 31.7 + 7.3) * size;
    const gy = pseudoRand(g * 43.1 + 13.7) * size;
    const gRadius = 18 + pseudoRand(g * 29.5) * 68; // 18px a 86px
    const gOpacity = Number((0.05 + pseudoRand(g * 37.9) * 0.30).toFixed(2)); // estritamente 0.05 a 0.35

    const gessoGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gRadius);
    gessoGrad.addColorStop(0, `rgba(220, 220, 220, ${gOpacity})`);
    gessoGrad.addColorStop(0.50, `rgba(210, 214, 222, ${(gOpacity * 0.45).toFixed(2)})`);
    gessoGrad.addColorStop(1, 'rgba(220, 220, 220, 0)');

    ctx.fillStyle = gessoGrad;
    ctx.beginPath();
    ctx.arc(gx, gy, gRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Ranhuras e estrias realistas de poeira e marcas sutis de raspagem/vassoura (micro-ranhuras)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 65; i++) {
    const startX = (i * 37.1) % size;
    const startY = (i * 61.3) % size;
    const length = 24 + (i % 6) * 16;
    const angle = (i % 7) * 0.35 + 0.2;
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;

    const streakOpacity = (0.05 + (i % 5) * 0.025).toFixed(2);
    ctx.strokeStyle =
      i % 2 === 0
        ? `rgba(220, 220, 220, ${streakOpacity})`
        : `rgba(96, 102, 110, ${streakOpacity})`;
    ctx.lineWidth = 1.0 + (i % 4) * 0.7;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(
      (startX + endX) * 0.5 + Math.sin(i) * 5,
      (startY + endY) * 0.5 + Math.cos(i) * 5,
      endX,
      endY
    );
    ctx.stroke();
  }
  ctx.restore();

  // 5. Microgrânulos e pontos de poeira de brita/reboco (particulado fino esbranquiçado e mineral)
  for (let p = 0; p < 260; p++) {
    const gx = (p * 83.17) % size;
    const gy = (p * 157.43 + (p % 9) * 11) % size;
    const gRadius = 0.8 + (p % 3) * 0.6;
    const isGesso = p % 3 === 0;
    ctx.fillStyle = isGesso
      ? 'rgba(220, 220, 220, 0.26)'
      : p % 2 === 0
      ? 'rgba(160, 166, 175, 0.22)'
      : 'rgba(55, 58, 64, 0.20)';
    ctx.beginPath();
    ctx.arc(gx, gy, gRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

/**
 * Inicializa o Canvas da máscara de sujeira com poeira orgânica procedural (Dirt/Noise Texture).
 * Aplica `ctx.filter = "blur(4px)"` antes de desenhar a sujeira e utiliza um loop matemático
 * no contexto 2D para desenhar pequenas manchas circulares com opacidades variadas entre 0.2 e 0.6.
 * Em seguida, compõe a textura orgânica realista com `ctx.drawImage`.
 */
export function resetDirtMaskCanvas(
  ctx: CanvasRenderingContext2D,
  size: number = DIRT_MASK_RESOLUTION,
  dustColor: string = '#4a4e54'
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.clearRect(0, 0, size, size);

  // Aplica filtro suave antes de desenhar a sujeira para textura orgânica de poeira
  ctx.filter = 'blur(4px)';

  // Véu de poeira base translúcido (opacidade 0.24) cobrindo a superfície antes das manchas
  ctx.fillStyle = 'rgba(74, 78, 84, 0.24)';
  ctx.fillRect(0, 0, size, size);

  // Loop matemático procedural para gerar manchas circulares com opacidades variadas (0.2 a 0.6)
  const totalSpots = 420;
  for (let i = 0; i < totalSpots; i++) {
    const px = (((i * 137.508 + (i % 7) * 19.3) % size) + size) % size;
    const py = (((i * 293.1415 + Math.sin(i * 1.7) * 41.0) % size) + size) % size;
    const radius = 6 + ((i * 23) % 26);
    const opacity = Number((0.2 + ((i * 37) % 41) / 100).toFixed(2)); // 0.20 .. 0.60
    const shadeDelta = (i % 5) * 6 - 10;
    const r = Math.min(255, Math.max(0, 74 + shadeDelta));
    const g = Math.min(255, Math.max(0, 78 + shadeDelta));
    const b = Math.min(255, Math.max(0, 84 + shadeDelta));

    ctx.fillStyle =
      i % 13 === 0 && dustColor.startsWith('#')
        ? `rgba(82, 79, 73, ${opacity})`
        : `rgba(${r}, ${g}, ${b}, ${opacity})`;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. TEXTURA DE POEIRA HIPER-REALISTA (MÁSCARA ORGÂNICA):
  // Desenha a imagem/canvas de textura realista via ctx.drawImage sobre o Canvas da máscara
  if (typeof (ctx as any).drawImage === 'function') {
    try {
      if (!cachedRealisticDustCanvas || cachedRealisticDustCanvas.width !== size) {
        cachedRealisticDustCanvas = createHyperRealisticDustCanvas(size, dustColor);
      }
      ctx.drawImage(cachedRealisticDustCanvas, 0, 0, size, size);
    } catch {
      // Ignora silenciosamente em mocks de teste sem suporte nativo a CanvasImageSource
    }
  }

  ctx.filter = 'none';
  ctx.restore();
}

/**
 * Desenha o círculo de sucção do bocal do aspirador na coordenada UV usando
 * `globalCompositeOperation = 'destination-out'` para remover a poeira e revelar o piso limpo.
 * Se houver uma coordenada anterior contínua, desenha também o traço (capsule) entre os pontos
 * para evitar falhas quando o mouse se move rapidamente a 60fps.
 * 
 * Inclui correção de canto inacessível (adaptCorners = true): projeta as coordenadas em direção à parede
 * mais próxima e expande o raio de 20 para 45px quando uv < 0.08 ou uv > 0.92.
 */
export function eraseDirtAtUV(
  ctx: CanvasRenderingContext2D,
  texture: THREE.CanvasTexture,
  uv: { x: number; y: number },
  nozzleRadiusPx: number = DEFAULT_VACUUM_NOZZLE_RADIUS_PX,
  prevPixelPos: { x: number; y: number } | null = null,
  adaptCorners: boolean = true
): { x: number; y: number } {
  const adaptation = adaptCorners
    ? computeCornerAdaptedCleaning(uv, nozzleRadiusPx)
    : { uv, radius: nozzleRadiusPx };

  const effectiveUV = adaptation.uv;
  const effectiveRadius = adaptation.radius;

  const width = ctx.canvas?.width || DIRT_MASK_RESOLUTION;
  const height = ctx.canvas?.height || DIRT_MASK_RESOLUTION;
  const { x, y } = uvToCanvasPixels(effectiveUV.x, effectiveUV.y, width, height, texture.flipY);

  ctx.save();
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0, 0, 0, 1)';
  ctx.strokeStyle = 'rgba(0, 0, 0, 1)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (prevPixelPos) {
    const dist = Math.hypot(x - prevPixelPos.x, y - prevPixelPos.y);
    if (dist > 0.5 && dist < width * 0.45) {
      ctx.lineWidth = effectiveRadius * 2;
      ctx.beginPath();
      ctx.moveTo(prevPixelPos.x, prevPixelPos.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.arc(x, y, effectiveRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  texture.needsUpdate = true;
  return { x, y };
}

/**
 * Calcula a porcentagem de área limpa (0 a 100%) a partir de um buffer RGBA (`getImageData().data`)
 * utilizando amostragem em grade (Grid Sample) para manter 60fps cravados sem gargalo de CPU.
 * Como a máscara orgânica usa opacidades entre 0.2 (alpha ~51) e 0.6 (alpha ~153),
 * pixels cujo canal Alpha (`data[idx + 3]`) foi zerado (< 20) pelo `destination-out`
 * são contabilizados como limpos.
 */
export function calculateCleanedPercentageFromRGBA(
  rgbaData: Uint8ClampedArray | number[],
  width: number = DIRT_MASK_RESOLUTION,
  height: number = DIRT_MASK_RESOLUTION,
  gridSteps: number = 32
): number {
  if (!rgbaData || rgbaData.length < width * height * 4) return 0;

  const stepsX = Math.max(1, Math.min(gridSteps, width));
  const stepsY = Math.max(1, Math.min(gridSteps, height));

  let cleanedSamples = 0;
  let totalSamples = 0;

  for (let gy = 0; gy < stepsY; gy++) {
    const py = Math.min(height - 1, Math.floor(((gy + 0.5) / stepsY) * height));
    for (let gx = 0; gx < stepsX; gx++) {
      const px = Math.min(width - 1, Math.floor(((gx + 0.5) / stepsX) * width));
      const alphaIndex = (py * width + px) * 4 + 3;
      const alpha = rgbaData[alphaIndex];
      totalSamples++;
      if (alpha < 20) {
        cleanedSamples++;
      }
    }
  }

  if (totalSamples === 0) return 0;
  return Number(((cleanedSamples / totalSamples) * 100).toFixed(2));
}

/**
 * Lê o `ImageData` do contexto 2D e retorna a porcentagem de área limpa (0 a 100%).
 */
export function sampleCanvasCleanedPercentage(
  ctx: CanvasRenderingContext2D,
  gridSteps: number = 32
): number {
  const width = ctx.canvas?.width || DIRT_MASK_RESOLUTION;
  const height = ctx.canvas?.height || DIRT_MASK_RESOLUTION;
  const imageData = ctx.getImageData(0, 0, width, height);
  return calculateCleanedPercentageFromRGBA(imageData.data, width, height, gridSteps);
}

/**
 * Verifica se a porcentagem limpa atingiu a meta (> 95%) e retorna o próximo estado da máquina ('MIXING').
 */
export function evaluateCleaningCompletion(
  cleanedPercentage: number,
  currentStep: ApplicationStepId,
  threshold: number = CLEANING_COMPLETION_THRESHOLD_PERCENT
): { isComplete: boolean; nextStep: ApplicationStepId } {
  if (currentStep === 'CLEANING' && cleanedPercentage > threshold) {
    return { isComplete: true, nextStep: 'MIXING' };
  }
  return { isComplete: false, nextStep: currentStep };
}

/**
 * Interpolação suave (Lerp) da posição do bocal do aspirador em 1ª Pessoa atrás do cursor do mouse.
 */
export function lerpVacuumNozzlePosition(
  current: { x: number; y: number },
  target: { x: number; y: number },
  lerpFactor: number = 0.18
): { x: number; y: number } {
  const t = THREE.MathUtils.clamp(lerpFactor, 0.01, 1);
  return {
    x: THREE.MathUtils.lerp(current.x, target.x, t),
    y: THREE.MathUtils.lerp(current.y, target.y, t),
  };
}

/**
 * HERANÇA DE POSIÇÃO (1ªP):
 * No momento exato em que a tecla 'A' é pressionada para ativar a 1ªP, captura as coordenadas
 * X e Z atuais do Paulão (`paulaoRef.current.position`) e define-as como a posição inicial
 * da câmera de primeira pessoa para que o usuário comece a aspirar exatamente do ponto onde o Paulão estava pisando.
 */
export function computeFirstPersonCameraFromPaulao(
  paulaoPosition: { x: number; y?: number; z: number },
  isWorkbench = false
): {
  cameraPos: { x: number; y: number; z: number };
  lookAtTarget: { x: number; y: number; z: number };
} {
  const px = Number.isFinite(paulaoPosition.x) ? paulaoPosition.x : 0;
  const pz = Number.isFinite(paulaoPosition.z) ? paulaoPosition.z : 0;
  const eyeY = isWorkbench ? 1.18 : 1.45;
  const floorY = isWorkbench ? 0.04 : 0.02;
  const lookAheadOffsetZ = isWorkbench ? 0.85 : 1.15;

  return {
    cameraPos: {
      x: px,
      y: eyeY,
      z: pz,
    },
    lookAtTarget: {
      x: px,
      y: floorY,
      z: pz - lookAheadOffsetZ,
    },
  };
}

