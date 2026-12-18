import * as THREE from 'three';
import { paintRealisticEpoxyVortexCanvas } from './workstationProceduralTextures';
import { updateParabolicStreamGeometry } from '../workstation';

export function createParabolicStreamBufferGeometry(
  lengthSegs: number = 18,
  radialSegs: number = 14
): THREE.BufferGeometry {
  const cols = radialSegs + 1;
  const rows = lengthSegs + 1;
  const vertCount = rows * cols;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.userData.lengthSegs = lengthSegs;
  geo.userData.radialSegs = radialSegs;

  // Inicializa geometria vertical padrão válida
  updateParabolicStreamGeometry(
    geo,
    new THREE.Vector3(0, 0.4, 0),
    new THREE.Vector3(0, 0, 0),
    0.03,
    0.018,
    0.028,
    0
  );
  return geo;
}

export function createVortexBicolorSpiralTexture(): {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  paintRealisticEpoxyVortexCanvas(ctx, 256, 0, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { texture, canvas, ctx };
}

export function createMixingBucketGraduationTexture(isDarkBucket = false): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base em polipropileno: branco fosco para Recipiente 1 ou preto fosco (#16181d) de alto contraste para Recipiente 2
  ctx.fillStyle = isDarkBucket ? '#16181d' : '#ffffff';
  ctx.fillRect(0, 0, 512, 512);

  // Etiqueta técnica vertical + 2 losangos de perigo vermelhos na lateral esquerda
  ctx.fillStyle = isDarkBucket ? '#1c1f26' : 'rgba(241, 245, 249, 0.92)';
  ctx.fillRect(108, 128, 96, 252);
  ctx.strokeStyle = isDarkBucket ? '#475569' : '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 128, 96, 252);

  // Cabeçalho da etiqueta técnica
  ctx.fillStyle = isDarkBucket ? '#0f172a' : '#334155';
  ctx.fillRect(108, 128, 96, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isDarkBucket ? 'RECIPIENTE 2' : 'MIX GRADUADO', 156, 140);

  // Linhas técnicas simuladas
  ctx.fillStyle = isDarkBucket ? '#94a3b8' : '#475569';
  for (let ly = 162; ly <= 298; ly += 13) {
    ctx.fillRect(116, ly, 80, 3);
  }

  // 2 losangos de perigo vermelhos na base da etiqueta
  const drawBucketHazardDiamond = (cx: number, cy: number, size: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.strokeRect(-size, -size, size * 2, size * 2);
    ctx.restore();
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy + 4);
  };
  drawBucketHazardDiamond(136, 336, 13);
  drawBucketHazardDiamond(176, 336, 13);

  // Marcações de graduação: escuras no balde branco ou claras de alto contraste no balde preto
  const rulerX = 248;
  ctx.strokeStyle = isDarkBucket ? '#e2e8f0' : '#1a1a1a';
  ctx.fillStyle = isDarkBucket ? '#e2e8f0' : '#1a1a1a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(rulerX, 420);
  ctx.lineTo(rulerX, 100);
  ctx.stroke();

  const marks = [
    { y: 380, label: '10', isMajor: true },
    { y: 335, label: '', isMajor: false },
    { y: 290, label: '', isMajor: false },
    { y: 245, label: '20', isMajor: true },
    { y: 200, label: '', isMajor: false },
    { y: 155, label: '', isMajor: false },
    { y: 115, label: '30', isMajor: true },
  ];

  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (const m of marks) {
    ctx.beginPath();
    ctx.moveTo(rulerX, m.y);
    const tickLen = m.isMajor ? 32 : 18;
    ctx.lineTo(rulerX + tickLen, m.y);
    ctx.stroke();

    if (m.isMajor) {
      ctx.fillText(m.label, rulerX + tickLen + 8, m.y);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Gera textura procedural (CanvasTexture 512x512) de respingos, escorrimentos verticais e manchas
 * irregulares de porcelanato líquido branco leitoso brilhante (#f8fafc / #e2e8f0) distribuídas de forma aleatória
 * ao longo de toda a parede interna, borda superior e fundo do balde após o despejo / Double Potting.
 */
export function createProceduralBucketResidueCanvasTexture(
  seed: number = 1337
): THREE.CanvasTexture {
  let s = seed >>> 0;
  const rand = (): number => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  let canvas: HTMLCanvasElement;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 512, 512);

      // 1. Manchas irregulares e ondas espessas de porcelanato líquido branco (#f8fafc / #e2e8f0) na borda superior
      for (let rIdx = 0; rIdx < 16; rIdx++) {
        const rx = rand() * 512;
        const rw = 26 + rand() * 54;
        const rh = 16 + rand() * 44;
        ctx.fillStyle = rIdx % 2 === 0 ? 'rgba(248, 250, 252, 0.94)' : 'rgba(226, 232, 240, 0.90)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(rx, 14 + rand() * 22, rw * 0.5, rh * 0.5, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 2. 24 Escorrimentos verticais orgânicos brancos descendo da borda superior até diferentes alturas da parede
      for (let dIdx = 0; dIdx < 24; dIdx++) {
        const startX = (dIdx / 24) * 512 + (rand() - 0.5) * 18;
        const startY = 8 + rand() * 42;
        const dripLength = 90 + rand() * 370;
        const dripWidth = 5 + rand() * 16;
        const sway = (rand() - 0.5) * 26;
        const isPureWhite = dIdx % 2 === 0;
        const grad = ctx.createLinearGradient(startX, startY, startX + sway, startY + dripLength);
        grad.addColorStop(0, isPureWhite ? 'rgba(255, 255, 255, 0.96)' : 'rgba(248, 250, 252, 0.94)');
        grad.addColorStop(0.65, isPureWhite ? 'rgba(241, 245, 249, 0.88)' : 'rgba(226, 232, 240, 0.86)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.98)');

        // Contorno sutil de sombra de menisco para destacar os escorrimentos brancos no plástico translúcido
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
        ctx.lineWidth = dripWidth + 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(
          startX + sway * 0.4,
          startY + dripLength * 0.35,
          startX - sway * 0.3,
          startY + dripLength * 0.7,
          startX + sway * 0.5,
          startY + dripLength
        );
        ctx.stroke();

        ctx.strokeStyle = grad;
        ctx.lineWidth = dripWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(
          startX + sway * 0.4,
          startY + dripLength * 0.35,
          startX - sway * 0.3,
          startY + dripLength * 0.7,
          startX + sway * 0.5,
          startY + dripLength
        );
        ctx.stroke();

        // Gota acumulada na ponta inferior do escorrimento
        ctx.fillStyle = isPureWhite ? '#f8fafc' : '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(
          startX + sway * 0.5,
          startY + dripLength,
          dripWidth * 0.68,
          dripWidth * 0.95,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // 3. 44 Respingos e manchas brancas irregulares distribuídas aleatoriamente em toda a parede interna e fundo
      for (let sp = 0; sp < 44; sp++) {
        const sx = rand() * 512;
        const sy = 36 + rand() * 450;
        const rx = 4 + rand() * 24;
        const ry = 4 + rand() * 32;
        const rot = rand() * Math.PI;
        ctx.fillStyle =
          sp % 3 === 0
            ? 'rgba(255, 255, 255, 0.94)'
            : sp % 3 === 1
              ? 'rgba(248, 250, 252, 0.90)'
              : 'rgba(226, 232, 240, 0.85)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();

        // Micro-gotículas satélites ao redor do respingo
        const subDrops = 2 + Math.floor(rand() * 3);
        for (let sd = 0; sd < subDrops; sd++) {
          const ang = rand() * Math.PI * 2;
          const dist = rx + 3 + rand() * 14;
          ctx.beginPath();
          ctx.arc(
            sx + Math.cos(ang) * dist,
            sy + Math.sin(ang) * dist,
            1.8 + rand() * 3.8,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // 4. Acúmulo irregular residual branco na base/fundo do balde (y = 445..512)
      for (let b = 0; b < 18; b++) {
        const bx = (b / 18) * 512 + (rand() - 0.5) * 20;
        const bh = 28 + rand() * 44;
        ctx.fillStyle = b % 2 === 0 ? 'rgba(248, 250, 252, 0.95)' : 'rgba(226, 232, 240, 0.92)';
        ctx.beginPath();
        ctx.ellipse(bx, 502 - bh * 0.3, 28 + rand() * 22, bh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    canvas = { width: 512, height: 512 } as unknown as HTMLCanvasElement;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'procedural_bucket_residue_canvas_texture';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.userData = {
    isProceduralIrregularResidue: true,
    splatterCount: 44,
    dripCount: 24,
    rimStainCount: 16,
    colors: ['#f8fafc', '#e2e8f0'],
  };
  texture.needsUpdate = true;
  return texture;
}
