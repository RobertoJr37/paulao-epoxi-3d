import * as THREE from 'three';
import {
  CERAMIC_CANVAS_SIZE,
  CERAMIC_GROUT_RGB,
  CERAMIC_MATTE_FEATURE_ROUGHNESS,
  CERAMIC_REPEAT,
  CERAMIC_TILE_PX,
  generateRealisticCeramicLayout,
} from '../utils/ceramicArchitectureSpec.ts';

function createSeededTileRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawToroidal(
  size: number,
  x: number,
  y: number,
  radius: number,
  drawFn: (tx: number, ty: number) => void
) {
  const oxs = [0];
  const oys = [0];
  if (x - radius < 0) oxs.push(size);
  if (x + radius > size) oxs.push(-size);
  if (y - radius < 0) oys.push(size);
  if (y + radius > size) oys.push(-size);
  for (const ox of oxs) {
    for (const oy of oys) {
      drawFn(x + ox, y + oy);
    }
  }
}


function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

let cachedAgedTileHeightCanvas: HTMLCanvasElement | null = null;

export function generateOldTileTexture(): THREE.CanvasTexture {
  const size = CERAMIC_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createSeededTileRng(41827);
  const layout = generateRealisticCeramicLayout();

  // 1. Base de rejunte cimentício encardido heterogêneo (sem aspecto sintético liso)
  const encardidoGroutR = Math.max(88, CERAMIC_GROUT_RGB.r - 50);
  const encardidoGroutG = Math.max(82, CERAMIC_GROUT_RGB.g - 50);
  const encardidoGroutB = Math.max(73, CERAMIC_GROUT_RGB.b - 50);
  ctx.fillStyle = `rgb(${encardidoGroutR}, ${encardidoGroutG}, ${encardidoGroutB})`;
  ctx.fillRect(0, 0, size, size);

  // Variação orgânica de encardido ao longo do rejunte (wrap toroidal)
  for (let m = 0; m < 44; m++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const gr = 16 + rand() * 34;
    const dark = rand() < 0.62;
    drawToroidal(size, gx, gy, gr + 2, (tx, ty) => {
      const grad = ctx.createRadialGradient(tx, ty, 2, tx, ty, gr);
      grad.addColorStop(
        0,
        dark
          ? `rgba(56, 50, 44, ${(0.18 + rand() * 0.14).toFixed(3)})`
          : `rgba(146, 138, 126, ${(0.12 + rand() * 0.1).toFixed(3)})`
      );
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tx, ty, gr, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Granulação arenosa mineral do rejunte cimentício (wrap toroidal)
  for (let g = 0; g < 2200; g++) {
    const shade = (rand() - 0.5) * 32;
    const gr = clampByte(encardidoGroutR + shade);
    const gg = clampByte(encardidoGroutG + shade * 0.96);
    const gb = clampByte(encardidoGroutB + shade * 0.88);
    const gx = rand() * size;
    const gy = rand() * size;
    const gw = 1.1 + rand() * 1.4;
    ctx.fillStyle = `rgba(${gr}, ${gg}, ${gb}, 0.56)`;
    drawToroidal(size, gx, gy, gw + 1, (tx, ty) => {
      ctx.fillRect(tx, ty, gw, gw);
    });
  }

  // Cruzamentos do rejunte sutilmente mais escuros por acúmulo de sujeira e umidade
  for (const tile of layout.tiles) {
    const cx = tile.px;
    const cy = tile.py;
    const crossR = 9.5 + rand() * 4.5;
    const crossAlpha = 0.24 + rand() * 0.14;
    drawToroidal(size, cx, cy, crossR + 2, (tx, ty) => {
      const cg = ctx.createRadialGradient(tx, ty, 0.8, tx, ty, crossR);
      cg.addColorStop(0.0, `rgba(40, 35, 30, ${crossAlpha.toFixed(3)})`);
      cg.addColorStop(0.55, `rgba(58, 51, 44, ${(crossAlpha * 0.45).toFixed(3)})`);
      cg.addColorStop(1.0, 'rgba(58, 51, 44, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(tx, ty, crossR, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 2. Placas cerâmicas antigas com variação tonal determinística (±4% lum/temperatura), nuvem mineral e micro-desgaste central
  const tileInset = 1.35; // canal de rejunte bem marcado (~2.7px-4px contínuo)
  const tileDrawSpan = CERAMIC_TILE_PX - tileInset * 2;

  for (const tile of layout.tiles) {
    const px = tile.px + tileInset;
    const py = tile.py + tileInset;

    // Variação determinística ±4% luminosidade e leve deslocamento de temperatura peça a peça
    // Calibrado em bege cerâmico envelhecido (luma linear ~0.45) para preservar contraste nítido das marcas circulares e pó da lixadeira
    const lumFactor = 0.905 + (rand() - 0.5) * 0.072;
    const tempShift = (rand() - 0.5) * 8.0;
    const baseR = clampByte(tile.r * lumFactor + tempShift);
    const baseG = clampByte(tile.g * lumFactor + tempShift * 0.32);
    const baseB = clampByte(tile.b * lumFactor - tempShift * 0.85);

    const tileGrad = ctx.createLinearGradient(
      px + tile.gradOffsetX,
      py,
      px + tileDrawSpan,
      py + tileDrawSpan
    );
    tileGrad.addColorStop(0.0, `rgb(${clampByte(baseR + 3)}, ${clampByte(baseG + 3)}, ${clampByte(baseB + 2)})`);
    tileGrad.addColorStop(0.52, `rgb(${baseR}, ${baseG}, ${baseB})`);
    tileGrad.addColorStop(1.0, `rgb(${clampByte(baseR - 7)}, ${clampByte(baseG - 7)}, ${clampByte(baseB - 8)})`);
    ctx.fillStyle = tileGrad;
    ctx.fillRect(px, py, tileDrawSpan, tileDrawSpan);

    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, tileDrawSpan, tileDrawSpan);
    ctx.clip();

    // Leve nuvem mineral interna do esmalte cerâmico (2-3 véus elípticos suaves por peça)
    const cloudCount = 2 + (rand() > 0.45 ? 1 : 0);
    for (let cl = 0; cl < cloudCount; cl++) {
      const cx = px + tileDrawSpan * (0.2 + rand() * 0.6);
      const cy = py + tileDrawSpan * (0.2 + rand() * 0.6);
      const crx = tileDrawSpan * (0.26 + rand() * 0.28);
      const cry = crx * (0.52 + rand() * 0.45);
      const crot = rand() * Math.PI;
      const lighter = cl % 2 === 0;
      const alpha = 0.038 + rand() * 0.036;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(crot);
      ctx.scale(1, cry / Math.max(1, crx));
      const cGrad = ctx.createRadialGradient(0, 0, crx * 0.08, 0, 0, crx);
      cGrad.addColorStop(
        0.0,
        lighter
          ? `rgba(${clampByte(baseR + 18)}, ${clampByte(baseG + 16)}, ${clampByte(baseB + 12)}, ${alpha.toFixed(3)})`
          : `rgba(${clampByte(baseR - 22)}, ${clampByte(baseG - 22)}, ${clampByte(baseB - 20)}, ${alpha.toFixed(3)})`
      );
      cGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(0, 0, crx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sutil variação mineral linear típica de esmalte cerâmico residencial
    for (let v = 0; v < 3; v++) {
      const y0 = py + rand() * tileDrawSpan;
      const y1 = y0 + (rand() - 0.5) * 24;
      ctx.strokeStyle =
        v % 2 === 0 ? 'rgba(176, 164, 146, 0.055)' : 'rgba(248, 243, 234, 0.048)';
      ctx.lineWidth = 5 + rand() * 13;
      ctx.beginPath();
      ctx.moveTo(px - 4, y0);
      ctx.quadraticCurveTo(
        px + tileDrawSpan * 0.5,
        (y0 + y1) * 0.5 + (rand() - 0.5) * 12,
        px + tileDrawSpan + 4,
        y1
      );
      ctx.stroke();
    }

    // Micro-desgaste central de tráfego sutil (sem mancha circular pesada que compita com a marca orbital da lixadeira)
    const wearCx = px + tileDrawSpan * (0.44 + rand() * 0.12);
    const wearCy = py + tileDrawSpan * (0.44 + rand() * 0.12);
    const wearR = tileDrawSpan * (0.32 + rand() * 0.08);
    const wearGrad = ctx.createRadialGradient(wearCx, wearCy, wearR * 0.12, wearCx, wearCy, wearR);
    wearGrad.addColorStop(0.0, `rgba(${clampByte(baseR - 8)}, ${clampByte(baseG - 9)}, ${clampByte(baseB - 8)}, 0.048)`);
    wearGrad.addColorStop(0.65, `rgba(${clampByte(baseR - 5)}, ${clampByte(baseG - 6)}, ${clampByte(baseB - 5)}, 0.022)`);
    wearGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = wearGrad;
    ctx.beginPath();
    ctx.arc(wearCx, wearCy, wearR, 0, Math.PI * 2);
    ctx.fill();

    // Microtextura mineral fina no esmalte
    for (let m = 0; m < 140; m++) {
      const mx = px + rand() * tileDrawSpan;
      const my = py + rand() * tileDrawSpan;
      const mw = 1.0 + rand() * 2.1;
      const mh = 1.0 + rand() * 2.1;
      const pick = rand();
      if (pick < 0.44) {
        ctx.fillStyle = `rgba(164, 152, 134, ${(0.045 + rand() * 0.04).toFixed(3)})`;
      } else if (pick < 0.78) {
        ctx.fillStyle = `rgba(246, 241, 231, ${(0.038 + rand() * 0.038).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(138, 128, 114, ${(0.04 + rand() * 0.032).toFixed(3)})`;
      }
      ctx.fillRect(mx, my, mw, mh);
    }

    // Sombreamento encardido natural rente ao canal do rejunte
    const edgeBand = 8.0;
    const edgeStrength = Math.min(0.25, tile.edgeDustStrength + 0.08);
    const edgeCol = `rgba(104, 94, 82, ${edgeStrength.toFixed(3)})`;
    const edgeZero = 'rgba(104, 94, 82, 0.0)';

    const topG = ctx.createLinearGradient(px, py, px, py + edgeBand);
    topG.addColorStop(0, edgeCol);
    topG.addColorStop(1, edgeZero);
    ctx.fillStyle = topG;
    ctx.fillRect(px, py, tileDrawSpan, edgeBand);

    const botG = ctx.createLinearGradient(px, py + tileDrawSpan, px, py + tileDrawSpan - edgeBand);
    botG.addColorStop(0, edgeCol);
    botG.addColorStop(1, edgeZero);
    ctx.fillStyle = botG;
    ctx.fillRect(px, py + tileDrawSpan - edgeBand, tileDrawSpan, edgeBand);

    const leftG = ctx.createLinearGradient(px, py, px + edgeBand, py);
    leftG.addColorStop(0, edgeCol);
    leftG.addColorStop(1, edgeZero);
    ctx.fillStyle = leftG;
    ctx.fillRect(px, py, edgeBand, tileDrawSpan);

    const rightG = ctx.createLinearGradient(px + tileDrawSpan, py, px + tileDrawSpan - edgeBand, py);
    rightG.addColorStop(0, edgeCol);
    rightG.addColorStop(1, edgeZero);
    ctx.fillStyle = rightG;
    ctx.fillRect(px + tileDrawSpan - edgeBand, py, edgeBand, tileDrawSpan);

    // Micro-riscos finos de uso residencial
    for (const sc of tile.microScratches) {
      ctx.strokeStyle = sc.light ? 'rgba(248, 244, 236, 0.11)' : 'rgba(122, 112, 99, 0.11)';
      ctx.lineWidth = Math.min(1.0, sc.width);
      ctx.beginPath();
      ctx.moveTo(sc.x1, sc.y1);
      ctx.lineTo(sc.x2, sc.y2);
      ctx.stroke();
    }

    ctx.restore();

    // Chanfro suave nas bordas da lajota encontrando o rejunte rebaixado
    ctx.fillStyle = 'rgba(250, 246, 238, 0.25)';
    ctx.fillRect(px, py, tileDrawSpan, 1.15);
    ctx.fillRect(px, py, 1.15, tileDrawSpan);

    ctx.fillStyle = 'rgba(92, 82, 71, 0.38)';
    ctx.fillRect(px, py + tileDrawSpan - 1.25, tileDrawSpan, 1.25);
    ctx.fillRect(px + tileDrawSpan - 1.25, py, 1.25, tileDrawSpan);
  }

  // 3. Pátina difusa suave de uso doméstico (100% toroidal)
  for (const veil of layout.dustVeils) {
    drawToroidal(size, veil.x, veil.y, Math.max(veil.rx, veil.ry) + 12, (tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(veil.rot);
      ctx.scale(1, veil.ry / Math.max(1, veil.rx));
      const grad = ctx.createRadialGradient(0, 0, veil.rx * 0.1, 0, 0, veil.rx);
      const subtleAlpha = veil.alpha * 0.52;
      grad.addColorStop(0.0, `rgba(174, 164, 148, ${subtleAlpha.toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(184, 174, 158, ${(subtleAlpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1.0, 'rgba(184, 174, 158, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, veil.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // 3B. Véu ultra-discreto de cera velha (tom quente suave, sem manchas esbranquiçadas que mascarem o pó da lixadeira)
  for (const patch of layout.dryPlasterPatches) {
    drawToroidal(size, patch.x, patch.y, 140, (tx, ty) => {
      const rCol = Math.round(186 + patch.warmTint * 10);
      const gCol = Math.round(178 + patch.warmTint * 8);
      const bCol = Math.round(166 + patch.warmTint * 4);
      const softAlpha = patch.alpha * 0.11;
      for (const lobe of patch.lobes) {
        ctx.save();
        ctx.translate(tx + lobe.dx, ty + lobe.dy);
        ctx.rotate(lobe.rot);
        ctx.scale(1, lobe.ry / Math.max(1, lobe.rx));
        const grad = ctx.createRadialGradient(0, 0, lobe.rx * 0.08, 0, 0, lobe.rx);
        grad.addColorStop(0.0, `rgba(${rCol}, ${gCol}, ${bCol}, ${softAlpha.toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${rCol}, ${gCol}, ${bCol}, ${(softAlpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1.0, `rgba(${rCol}, ${gCol}, ${bCol}, 0.0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, lobe.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  // Micro-grão global sutil (toroidal)
  for (let p = 0; p < 1600; p++) {
    const px = rand() * size;
    const py = rand() * size;
    ctx.fillStyle =
      p % 2 === 0 ? 'rgba(142, 132, 120, 0.036)' : 'rgba(226, 220, 210, 0.026)';
    drawToroidal(size, px, py, 2, (tx, ty) => {
      ctx.fillRect(tx, ty, 1.2, 1.2);
    });
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(CERAMIC_REPEAT, CERAMIC_REPEAT);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateCeramicGroutPuttyTexture(
  progress01: number = 1,
  excessFilm01: number = 0
): THREE.CanvasTexture {
  const size = CERAMIC_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const p01 = Math.max(0, Math.min(1, progress01));
  const film01 = Math.max(0, Math.min(1, excessFilm01));
  const rand = createSeededTileRng(71827);
  const layout = generateRealisticCeramicLayout();
  const tileInset = 1.35;
  const tileDrawSpan = CERAMIC_TILE_PX - tileInset * 2;

  if (p01 > 0) {
    let sinSeed = 4192.37;
    const sinRand = (): number => {
      sinSeed += 1.0;
      const v = Math.sin(sinSeed * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    };

    ctx.save();
    ctx.globalAlpha = p01;

    // Massa epóxi cinza-bege fosca (#c8c4bc) nivelando os frisos do rejunte
    ctx.fillStyle = '#c8c4bc';
    ctx.fillRect(0, 0, size, size);

    // Variação tonal suave (#b9b4aa / #d2cec6) ao longo da massa (toroidal)
    for (let m = 0; m < 40; m++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const gr = 14 + rand() * 28;
      const darker = rand() < 0.58;
      drawToroidal(size, gx, gy, gr + 2, (tx, ty) => {
        const grad = ctx.createRadialGradient(tx, ty, 1, tx, ty, gr);
        grad.addColorStop(
          0,
          darker ? 'rgba(185, 180, 170, 0.42)' : 'rgba(212, 208, 200, 0.28)'
        );
        grad.addColorStop(1, 'rgba(185, 180, 170, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tx, ty, gr, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Granulação mineral fina da massa epóxi (#b9b4aa e variações)
    for (let g = 0; g < 1800; g++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const gw = 1.0 + rand() * 1.3;
      ctx.fillStyle =
        g % 3 === 0 ? 'rgba(185, 180, 170, 0.55)' : 'rgba(208, 204, 196, 0.38)';
      drawToroidal(size, gx, gy, gw + 1, (tx, ty) => {
        ctx.fillRect(tx, ty, gw, gw);
      });
    }

    ctx.restore();

    // Variação tonal orgânica e variação de espessura ao longo dos frisos horizontais e verticais
    ctx.save();
    for (let i = 0; i < layout.tiles.length; i++) {
      const tile = layout.tiles[i];

      // Friso horizontal superior da placa
      let hx = 0;
      while (hx < CERAMIC_TILE_PX) {
        const segLen = 5 + sinRand() * 11;
        const stepLen = Math.min(segLen, CERAMIC_TILE_PX - hx);
        if (sinRand() < 0.52) {
          const lighter = sinRand() < 0.48;
          const thick = 1.5 + sinRand() * 1.6;
          const yOff = (sinRand() - 0.5) * 0.9;
          ctx.fillStyle = lighter ? '#9ca3ab' : '#727982';
          ctx.globalAlpha = (lighter ? 0.30 : 0.35) * p01;
          drawToroidal(size, tile.px + hx, tile.py + yOff, stepLen + 3, (tx, ty) => {
            ctx.fillRect(tx, ty - thick * 0.5, stepLen, thick);
          });
        }
        hx += segLen;
      }

      // Friso vertical esquerdo da placa
      let vy = 0;
      while (vy < CERAMIC_TILE_PX) {
        const segLen = 5 + sinRand() * 11;
        const stepLen = Math.min(segLen, CERAMIC_TILE_PX - vy);
        if (sinRand() < 0.52) {
          const lighter = sinRand() < 0.48;
          const thick = 1.5 + sinRand() * 1.6;
          const xOff = (sinRand() - 0.5) * 0.9;
          ctx.fillStyle = lighter ? '#9ca3ab' : '#727982';
          ctx.globalAlpha = (lighter ? 0.30 : 0.35) * p01;
          drawToroidal(size, tile.px + xOff, tile.py + vy, stepLen + 3, (tx, ty) => {
            ctx.fillRect(tx - thick * 0.5, ty, thick, stepLen);
          });
        }
        vy += segLen;
      }
    }
    ctx.restore();

    // Micro-falhas / reentrâncias (~12%-18% do trajeto dos frisos) simulando massa mais rasa
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000000';
    for (let i = 0; i < layout.tiles.length; i++) {
      const tile = layout.tiles[i];

      let hx = 0;
      while (hx < CERAMIC_TILE_PX) {
        const chunk = 4 + sinRand() * 6;
        if (sinRand() < 0.15) {
          const flawLen = Math.min(2.5 + sinRand() * 5.5, CERAMIC_TILE_PX - hx);
          const flawH = 0.9 + sinRand() * 1.3;
          const yOff = (sinRand() - 0.5) * 1.2;
          ctx.globalAlpha = (0.35 + sinRand() * 0.30) * p01;
          drawToroidal(size, tile.px + hx, tile.py + yOff, flawLen + 3, (tx, ty) => {
            ctx.fillRect(tx, ty - flawH * 0.5, flawLen, flawH);
          });
        }
        hx += chunk;
      }

      let vy = 0;
      while (vy < CERAMIC_TILE_PX) {
        const chunk = 4 + sinRand() * 6;
        if (sinRand() < 0.15) {
          const flawLen = Math.min(2.5 + sinRand() * 5.5, CERAMIC_TILE_PX - vy);
          const flawW = 0.9 + sinRand() * 1.3;
          const xOff = (sinRand() - 0.5) * 1.2;
          ctx.globalAlpha = (0.35 + sinRand() * 0.30) * p01;
          drawToroidal(size, tile.px + xOff, tile.py + vy, flawLen + 3, (tx, ty) => {
            ctx.fillRect(tx - flawW * 0.5, ty, flawW, flawLen);
          });
        }
        vy += chunk;
      }
    }
    ctx.restore();

    // Mantém todas as placas cerâmicas 100% limpas (alpha 0) para estucamento exclusivo nos frisos
    for (let i = 0; i < layout.tiles.length; i++) {
      const tile = layout.tiles[i];
      ctx.clearRect(tile.px + tileInset, tile.py + tileInset, tileDrawSpan, tileDrawSpan);
    }

    // Leves borrões/arrastes diagonais (~45°) nas quinas e bordas dos rejuntes (passada da desempenadeira)
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < layout.tiles.length; i++) {
      const tile = layout.tiles[i];
      const cornerDragCount = 1 + Math.floor(sinRand() * 3);
      for (let d = 0; d < cornerDragCount; d++) {
        const cx = tile.px + (sinRand() - 0.5) * 4.5;
        const cy = tile.py + (sinRand() - 0.5) * 4.5;
        const len = 4.5 + sinRand() * 5.5;
        const angle = (Math.PI * 0.25) + (sinRand() - 0.5) * 0.18;
        const dx = Math.cos(angle) * len * 0.5;
        const dy = -Math.sin(angle) * len * 0.5;
        ctx.strokeStyle = sinRand() < 0.5 ? '#9ca3ab' : '#8d949c';
        ctx.globalAlpha = (0.14 + sinRand() * 0.08) * p01;
        ctx.lineWidth = 0.65 + sinRand() * 0.65;
        drawToroidal(size, cx, cy, len + 2, (tx, ty) => {
          ctx.beginPath();
          ctx.moveTo(tx - dx, ty - dy);
          ctx.lineTo(tx + dx, ty + dy);
          ctx.stroke();
        });
      }
    }
    ctx.restore();
  }

  // Película translúcida sutil a 45 graus (alpha <= 0.14 * excessFilm01) apenas se excessFilm01 > 0
  if (film01 > 0) {
    const hazeAlpha = 0.065 * film01;
    const streakAlpha = 0.065 * film01;
    const step = 10;

    for (let i = 0; i < layout.tiles.length; i++) {
      const tile = layout.tiles[i];
      const px = tile.px + tileInset;
      const py = tile.py + tileInset;

      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, tileDrawSpan, tileDrawSpan);
      ctx.clip();

      const grad = ctx.createLinearGradient(px, py + tileDrawSpan, px + tileDrawSpan, py);
      grad.addColorStop(0.0, `rgba(185, 180, 170, ${(hazeAlpha * 0.45).toFixed(4)})`);
      grad.addColorStop(0.35, `rgba(200, 196, 188, ${hazeAlpha.toFixed(4)})`);
      grad.addColorStop(0.7, `rgba(185, 180, 170, ${(hazeAlpha * 0.55).toFixed(4)})`);
      grad.addColorStop(1.0, `rgba(200, 196, 188, ${(hazeAlpha * 0.85).toFixed(4)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, tileDrawSpan, tileDrawSpan);

      // Riscos sutis de raspagem rente da desempenadeira a 45° em único path (sem sobreposição de alpha)
      ctx.strokeStyle = `rgba(200, 196, 188, ${streakAlpha.toFixed(4)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let d = -tileDrawSpan; d <= tileDrawSpan * 2; d += step) {
        const offset = (rand() - 0.5) * 3.0;
        const startX = px + d + offset;
        const startY = py + tileDrawSpan;
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + tileDrawSpan, py);
      }
      ctx.stroke();

      ctx.restore();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(CERAMIC_REPEAT, CERAMIC_REPEAT);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateCeramicTelegraphBumpTexture(): THREE.CanvasTexture {
  const size = CERAMIC_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const layout = generateRealisticCeramicLayout();
  const tileInset = 1.35;
  const tileDrawSpan = CERAMIC_TILE_PX - tileInset * 2;

  // Frisos das juntas em cinza escuro suave (#555555)
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, size, size);

  // Placas cerâmicas em branco puro (#ffffff) com suavização de borda de 1-2px
  for (let i = 0; i < layout.tiles.length; i++) {
    const tile = layout.tiles[i];
    const px = tile.px + tileInset;
    const py = tile.py + tileInset;

    ctx.fillStyle = '#777777';
    ctx.fillRect(px - 0.25, py - 0.25, tileDrawSpan + 0.5, tileDrawSpan + 0.5);

    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(px + 0.25, py + 0.25, tileDrawSpan - 0.5, tileDrawSpan - 0.5);

    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(px + 0.75, py + 0.75, tileDrawSpan - 1.5, tileDrawSpan - 1.5);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 1.25, py + 1.25, tileDrawSpan - 2.5, tileDrawSpan - 2.5);
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(CERAMIC_REPEAT, CERAMIC_REPEAT);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateOldTileRoughnessTexture(): THREE.CanvasTexture {
  const size = CERAMIC_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createSeededTileRng(91237);
  const layout = generateRealisticCeramicLayout();

  // Rejunte poroso totalmente fosco (~0.96 -> 245) para máximo contraste PBR com o esmalte
  const groutRoughBase = Math.max(0.96, CERAMIC_MATTE_FEATURE_ROUGHNESS);
  const matteVal = clampByte(groutRoughBase * 255);
  ctx.fillStyle = `rgb(${matteVal}, ${matteVal}, ${matteVal})`;
  ctx.fillRect(0, 0, size, size);

  // Micro-variação porosa no rejunte (~0.94–0.99, toroidal)
  for (let g = 0; g < 900; g++) {
    const gv = clampByte(matteVal + (rand() - 0.45) * 14);
    const gx = rand() * size;
    const gy = rand() * size;
    ctx.fillStyle = `rgba(${gv}, ${gv}, ${gv}, 0.55)`;
    drawToroidal(size, gx, gy, 2, (tx, ty) => {
      ctx.fillRect(tx, ty, 1.6, 1.6);
    });
  }

  const tileInset = 1.35;
  const tileDrawSpan = CERAMIC_TILE_PX - tileInset * 2;
  for (const tile of layout.tiles) {
    const px = tile.px + tileInset;
    const py = tile.py + tileInset;

    // Esmalte cerâmico acetinado-brilhante (~0.21–0.29 -> 54–74) para máximo contraste PBR quando a lixadeira orbital fosqueia para 0.98
    const enamelRoughness = Math.min(
      0.29,
      Math.max(0.21, 0.245 + (tile.intactRoughness - 0.5) * 0.24 + (rand() - 0.5) * 0.032)
    );
    const rv = clampByte(enamelRoughness * 255);

    // Transição suave na borda chanfrada (encardido mais fosco próximo ao rejunte)
    ctx.fillStyle = 'rgb(154, 154, 154)';
    ctx.fillRect(px, py, tileDrawSpan, tileDrawSpan);

    ctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    ctx.fillRect(px + 1.3, py + 1.3, tileDrawSpan - 2.6, tileDrawSpan - 2.6);

    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 1.2, py + 1.2, tileDrawSpan - 2.4, tileDrawSpan - 2.4);
    ctx.clip();

    // Leve nuvem de micro-brilho no esmalte (±7 níveis)
    for (let cl = 0; cl < 2; cl++) {
      const cx = px + tileDrawSpan * (0.22 + rand() * 0.56);
      const cy = py + tileDrawSpan * (0.22 + rand() * 0.56);
      const cr = tileDrawSpan * (0.28 + rand() * 0.22);
      const mv = clampByte(rv + (cl % 2 === 0 ? -7 : 8));
      const cg = ctx.createRadialGradient(cx, cy, cr * 0.1, cx, cy, cr);
      cg.addColorStop(0.0, `rgba(${mv}, ${mv}, ${mv}, 0.26)`);
      cg.addColorStop(1.0, `rgba(${mv}, ${mv}, ${mv}, 0.0)`);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Micro-desgaste central levíssimo (preserva o brilho do esmalte intacto para destacar a quebra fosca circular da lixadeira)
    const wearCx = px + tileDrawSpan * (0.44 + rand() * 0.12);
    const wearCy = py + tileDrawSpan * (0.44 + rand() * 0.12);
    const wearR = tileDrawSpan * (0.30 + rand() * 0.08);
    const wearVal = clampByte((enamelRoughness + 0.04) * 255);
    const wearGrad = ctx.createRadialGradient(wearCx, wearCy, wearR * 0.1, wearCx, wearCy, wearR);
    wearGrad.addColorStop(0.0, `rgba(${wearVal}, ${wearVal}, ${wearVal}, 0.24)`);
    wearGrad.addColorStop(0.65, `rgba(${wearVal}, ${wearVal}, ${wearVal}, 0.10)`);
    wearGrad.addColorStop(1.0, `rgba(${wearVal}, ${wearVal}, ${wearVal}, 0.0)`);
    ctx.fillStyle = wearGrad;
    ctx.beginPath();
    ctx.arc(wearCx, wearCy, wearR, 0, Math.PI * 2);
    ctx.fill();

    // Microtextura fina de rugosidade do esmalte
    for (let m = 0; m < 64; m++) {
      const mx = px + rand() * tileDrawSpan;
      const my = py + rand() * tileDrawSpan;
      const delta = (rand() - 0.5) * 14;
      const mv = Math.max(50, Math.min(84, clampByte(rv + delta)));
      ctx.fillStyle = `rgba(${mv}, ${mv}, ${mv}, 0.24)`;
      ctx.fillRect(mx, my, 2.0 + rand() * 3.0, 2.0 + rand() * 3.0);
    }

    // Borda imediata ao rejunte com leve acúmulo encardido mais fosco
    ctx.strokeStyle = 'rgba(186, 186, 186, 0.26)';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(px + 1.2, py + 1.2, tileDrawSpan - 2.4, tileDrawSpan - 2.4);

    // Micro-riscos quebrando sutilmente o micro-brilho do esmalte
    for (const sc of tile.microScratches) {
      ctx.strokeStyle = 'rgba(156, 156, 156, 0.30)';
      ctx.lineWidth = sc.width + 0.2;
      ctx.beginPath();
      ctx.moveTo(sc.x1, sc.y1);
      ctx.lineTo(sc.x2, sc.y2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Poeira difusa ultra-leve (não pré-fosqueia o esmalte antes da lixadeira orbital, toroidal)
  for (const veil of layout.dustVeils) {
    drawToroidal(size, veil.x, veil.y, Math.max(veil.rx, veil.ry) + 12, (tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(veil.rot);
      ctx.scale(1, veil.ry / Math.max(1, veil.rx));
      const grad = ctx.createRadialGradient(0, 0, veil.rx * 0.1, 0, 0, veil.rx);
      const a = Math.min(0.08, veil.alpha * 0.85);
      grad.addColorStop(0.0, `rgba(${matteVal}, ${matteVal}, ${matteVal}, ${a.toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(${matteVal}, ${matteVal}, ${matteVal}, ${(a * 0.35).toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(${matteVal}, ${matteVal}, ${matteVal}, 0.0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, veil.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Véus discretos de cera velha (muito sutis para manter o contraste fosco da lixagem, toroidal)
  const plasterRoughVal = Math.round(0.84 * 255);
  for (const patch of layout.dryPlasterPatches) {
    drawToroidal(size, patch.x, patch.y, 140, (tx, ty) => {
      for (const lobe of patch.lobes) {
        ctx.save();
        ctx.translate(tx + lobe.dx, ty + lobe.dy);
        ctx.rotate(lobe.rot);
        ctx.scale(1, lobe.ry / Math.max(1, lobe.rx));
        const grad = ctx.createRadialGradient(0, 0, lobe.rx * 0.08, 0, 0, lobe.rx);
        grad.addColorStop(0.0, `rgba(${plasterRoughVal}, ${plasterRoughVal}, ${plasterRoughVal}, 0.085)`);
        grad.addColorStop(0.55, `rgba(${plasterRoughVal}, ${plasterRoughVal}, ${plasterRoughVal}, 0.042)`);
        grad.addColorStop(1.0, `rgba(${plasterRoughVal}, ${plasterRoughVal}, ${plasterRoughVal}, 0.0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, lobe.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(CERAMIC_REPEAT, CERAMIC_REPEAT);
  t.anisotropy = 4;
  t.needsUpdate = true;
  // RoughnessMap permanece em espaço linear (NoColorSpace)
  return t;
}

function renderAgedTileHeightCanvas(): HTMLCanvasElement {
  if (cachedAgedTileHeightCanvas) return cachedAgedTileHeightCanvas;

  const size = CERAMIC_CANVAS_SIZE;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createSeededTileRng(63109);
  const layout = generateRealisticCeramicLayout();

  // Canal de rejunte bem rebaixado com textura arenosa de argamassa cimentícia
  ctx.fillStyle = 'rgb(16, 16, 16)';
  ctx.fillRect(0, 0, size, size);

  for (let g = 0; g < 1800; g++) {
    const v = g % 3 === 0 ? 10 : g % 3 === 1 ? 34 : 48;
    const gx = rand() * size;
    const gy = rand() * size;
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.48)`;
    drawToroidal(size, gx, gy, 2.5, (tx, ty) => {
      ctx.fillRect(tx, ty, 1.7, 1.7);
    });
  }

  // Cruzamentos ligeiramente mais fundos no canal de rejunte
  for (const tile of layout.tiles) {
    drawToroidal(size, tile.px, tile.py, 7, (tx, ty) => {
      const cg = ctx.createRadialGradient(tx, ty, 0.5, tx, ty, 6.5);
      cg.addColorStop(0.0, 'rgba(6, 6, 6, 0.58)');
      cg.addColorStop(1.0, 'rgba(6, 6, 6, 0.0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(tx, ty, 6.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const tileInset = 1.35;
  const tileDrawSpan = CERAMIC_TILE_PX - tileInset * 2;
  for (const tile of layout.tiles) {
    const px = tile.px + tileInset;
    const py = tile.py + tileInset;
    const plateauH = clampByte(Math.max(216, tile.baseHeight));

    // Chanfro suave em 3 degraus graduais (saia -> bisel médio -> ombro arredondado -> face esmaltada)
    ctx.fillStyle = 'rgb(84, 84, 84)';
    ctx.fillRect(px - 0.6, py - 0.6, tileDrawSpan + 1.2, tileDrawSpan + 1.2);

    ctx.fillStyle = 'rgb(148, 148, 148)';
    ctx.fillRect(px + 0.3, py + 0.3, tileDrawSpan - 0.6, tileDrawSpan - 0.6);

    ctx.fillStyle = 'rgb(198, 198, 198)';
    ctx.fillRect(px + 1.2, py + 1.2, tileDrawSpan - 2.4, tileDrawSpan - 2.4);

    // Face principal da cerâmica com micro-diferença sutil de assentamento
    ctx.fillStyle = `rgb(${plateauH}, ${plateauH}, ${plateauH})`;
    ctx.fillRect(px + 2.2, py + 2.2, tileDrawSpan - 4.4, tileDrawSpan - 4.4);

    ctx.save();
    ctx.beginPath();
    ctx.rect(px + 2.2, py + 2.2, tileDrawSpan - 4.4, tileDrawSpan - 4.4);
    ctx.clip();

    // Micro-abaulamento sutil do esmalte cerâmico + micro-desgaste central levíssimo
    const domeGrad = ctx.createRadialGradient(
      px + tileDrawSpan * 0.5,
      py + tileDrawSpan * 0.5,
      tileDrawSpan * 0.08,
      px + tileDrawSpan * 0.5,
      py + tileDrawSpan * 0.5,
      tileDrawSpan * 0.62
    );
    domeGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.045)');
    domeGrad.addColorStop(0.68, 'rgba(255, 255, 255, 0.02)');
    domeGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.045)');
    ctx.fillStyle = domeGrad;
    ctx.fillRect(px + 2.2, py + 2.2, tileDrawSpan - 4.4, tileDrawSpan - 4.4);

    // Microtextura mineral sutil na superfície do esmalte (preserva leitura lisa do brilho e do relevo de pó da lixadeira)
    for (let m = 0; m < 48; m++) {
      const mx = px + 2.5 + rand() * (tileDrawSpan - 5);
      const my = py + 2.5 + rand() * (tileDrawSpan - 5);
      const mv = clampByte(plateauH + (m % 2 === 0 ? 3 : -3));
      ctx.fillStyle = `rgba(${mv}, ${mv}, ${mv}, 0.14)`;
      ctx.fillRect(mx, my, 2.0, 2.0);
    }

    ctx.restore();
  }

  cachedAgedTileHeightCanvas = c;
  return c;
}

export function generateOldTileBumpTexture(): THREE.CanvasTexture {
  const c = renderAgedTileHeightCanvas();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(CERAMIC_REPEAT, CERAMIC_REPEAT);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateOldTileNormalTexture(): THREE.CanvasTexture {
  const size = CERAMIC_CANVAS_SIZE;
  const heightCanvas = renderAgedTileHeightCanvas();
  const hCtx = heightCanvas.getContext('2d')!;
  const srcData = hCtx.getImageData(0, 0, size, size).data;
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const outImg = nCtx.createImageData(size, size);
  const out = outImg.data;
  const strength = 2.25;

  const sampleH = (x: number, y: number) => {
    const wx = (x + size) % size;
    const wy = (y + size) % size;
    return srcData[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  nCtx.putImageData(outImg, 0, 0);

  const t = new THREE.CanvasTexture(normalCanvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(CERAMIC_REPEAT, CERAMIC_REPEAT);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateRoughConcreteTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createSeededTileRng(77419);

  // Base mineral bruta terrosa-acinzentada calibrada para destacar riscos orbitais claros e cordão calcário da lixadeira
  ctx.fillStyle = '#5c5650';
  ctx.fillRect(0, 0, size, size);

  // 1. Manchas orgânicas de cura / hidratação heterogênea da laje (wrap toroidal)
  for (let i = 0; i < 30; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 44 + rand() * 88;
    const ry = rx * (0.58 + rand() * 0.42);
    const rot = rand() * Math.PI;
    const isDarkCure = rand() < 0.60;
    const alpha = isDarkCure ? 0.12 + rand() * 0.08 : 0.065 + rand() * 0.055;

    drawToroidal(size, cx, cy, rx + 4, (tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      g.addColorStop(
        0.0,
        isDarkCure
          ? `rgba(44, 40, 36, ${alpha.toFixed(3)})`
          : `rgba(122, 116, 108, ${alpha.toFixed(3)})`
      );
      g.addColorStop(
        0.65,
        isDarkCure
          ? `rgba(56, 52, 47, ${(alpha * 0.42).toFixed(3)})`
          : `rgba(116, 110, 102, ${(alpha * 0.4).toFixed(3)})`
      );
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // 2. Eflorescência mineral muito sutil de cura (sem manchas calcárias brancas que compitam com o anel de pó da lixadeira)
  for (let e = 0; e < 9; e++) {
    const ex = rand() * size;
    const ey = rand() * size;
    const er = 26 + rand() * 52;
    const alpha = 0.028 + rand() * 0.026;
    drawToroidal(size, ex, ey, er + 14, (tx, ty) => {
      for (let lobe = 0; lobe < 3; lobe++) {
        const lx = tx + (lobe === 0 ? 0 : (rand() - 0.5) * er * 0.7);
        const ly = ty + (lobe === 0 ? 0 : (rand() - 0.5) * er * 0.7);
        const lr = er * (0.55 + lobe * 0.18);
        const eg = ctx.createRadialGradient(lx, ly, lr * 0.15, lx, ly, lr);
        eg.addColorStop(0.0, `rgba(164, 159, 150, ${(alpha * 0.78).toFixed(3)})`);
        eg.addColorStop(0.58, `rgba(170, 165, 156, ${(alpha * 0.95).toFixed(3)})`);
        eg.addColorStop(1.0, 'rgba(170, 165, 156, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // 3. Ranhuras ásperas de sarrafeamento / desempenadeira de madeira (wrap toroidal)
  for (let s = 0; s < 160; s++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const len = 18 + rand() * 48;
    const ang = (rand() - 0.5) * 0.24;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    const light = s % 2 === 0;
    ctx.strokeStyle = light
      ? `rgba(142, 136, 128, ${(0.045 + rand() * 0.035).toFixed(3)})`
      : `rgba(38, 34, 30, ${(0.075 + rand() * 0.05).toFixed(3)})`;
    ctx.lineWidth = 0.9 + rand() * 1.4;
    drawToroidal(size, sx + dx * 0.5, sy + dy * 0.5, len * 0.55 + 2, (tx, ty) => {
      ctx.beginPath();
      ctx.moveTo(tx - dx * 0.5, ty - dy * 0.5);
      ctx.lineTo(tx + dx * 0.5, ty + dy * 0.5);
      ctx.stroke();
    });
  }

  // 4. Granulação mineral densa de areia grossa e agregado fino (quartzo, basalto, sílica - wrap toroidal)
  for (let i = 0; i < 4200; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const gw = 0.9 + Math.pow(rand(), 1.8) * 2.5;
    const gh = 0.9 + Math.pow(rand(), 1.8) * 2.1;
    const pick = rand();
    if (pick < 0.32) {
      ctx.fillStyle = `rgba(34, 31, 28, ${(0.20 + rand() * 0.22).toFixed(3)})`; // basalto escuro
    } else if (pick < 0.56) {
      ctx.fillStyle = `rgba(154, 148, 138, ${(0.14 + rand() * 0.16).toFixed(3)})`; // quartzo mineral equilibrado
    } else if (pick < 0.80) {
      ctx.fillStyle = `rgba(114, 103, 90, ${(0.16 + rand() * 0.16).toFixed(3)})`; // areia ocre/sílica
    } else {
      ctx.fillStyle = `rgba(68, 63, 58, ${(0.20 + rand() * 0.18).toFixed(3)})`; // argamassa grossa
    }
    drawToroidal(size, gx, gy, Math.max(gw, gh) + 1, (tx, ty) => {
      ctx.fillRect(tx, ty, gw, gh);
    });
  }

  // 5. Pequenos poros de ar (pinholes / brocas superficiais com borda iluminada e fundo escuro - toroidal)
  for (let p = 0; p < 270; p++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 0.75 + Math.pow(rand(), 2.1) * 2.15;
    const prY = pr * (0.68 + rand() * 0.45);
    const rot = rand() * Math.PI;
    const depthAlpha = 0.52 + rand() * 0.34;
    drawToroidal(size, px, py, pr + 2.5, (tx, ty) => {
      // Borda mineral clara captando luz rasante na extremidade oposta do poro
      ctx.fillStyle = 'rgba(156, 150, 140, 0.18)';
      ctx.beginPath();
      ctx.ellipse(tx + 0.65, ty + 0.65, pr * 1.05, prY * 1.05, rot, 0, Math.PI * 2);
      ctx.fill();

      // Cavidade escura do poro de ar
      ctx.fillStyle = `rgba(22, 19, 17, ${depthAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(tx, ty, pr, prY, rot, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 6. 2 micro-fissuras capilares discretas de retração (random-walk orgânico com wrap toroidal)
  const crackSeeds: Array<{ x: number; y: number; ang: number; steps: number }> = [
    { x: 96, y: 118, ang: 0.48, steps: 26 },
    { x: 342, y: 318, ang: -0.92, steps: 22 },
  ];
  for (const cr of crackSeeds) {
    let cx = cr.x;
    let cy = cr.y;
    let ang = cr.ang;
    for (let st = 0; st < cr.steps; st++) {
      ang += (rand() - 0.5) * 0.62;
      const segLen = 4.2 + rand() * 5.8;
      const nx = cx + Math.cos(ang) * segLen;
      const ny = cy + Math.sin(ang) * segLen;
      const env = Math.sin(((st + 0.5) / cr.steps) * Math.PI); // afina nas pontas
      const w = 0.45 + env * 0.72;
      const alpha = 0.18 + env * 0.38;

      const midX = ((cx + nx) * 0.5 % size + size) % size;
      const midY = ((cy + ny) * 0.5 % size + size) % size;
      const dx = nx - cx;
      const dy = ny - cy;

      drawToroidal(size, midX, midY, segLen + 2, (tx, ty) => {
        // Borda seca leve
        ctx.strokeStyle = `rgba(152, 146, 137, ${(alpha * 0.28).toFixed(3)})`;
        ctx.lineWidth = w + 0.85;
        ctx.beginPath();
        ctx.moveTo(tx - dx * 0.5 + 0.6, ty - dy * 0.5 + 0.6);
        ctx.lineTo(tx + dx * 0.5 + 0.6, ty + dy * 0.5 + 0.6);
        ctx.stroke();

        // Fissura capilar escura
        ctx.strokeStyle = `rgba(26, 23, 20, ${alpha.toFixed(3)})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(tx - dx * 0.5, ty - dy * 0.5);
        ctx.lineTo(tx + dx * 0.5, ty + dy * 0.5);
        ctx.stroke();
      });

      cx = nx;
      cy = ny;
    }
  }

  // 7. Junta de dilatação industrial discreta e levemente desgastada nas bordas
  ctx.strokeStyle = 'rgba(28, 25, 22, 0.48)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(size, 256);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, size);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(146, 140, 132, 0.15)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(0, 257.6);
  ctx.lineTo(size, 257.6);
  ctx.moveTo(257.6, 0);
  ctx.lineTo(257.6, size);
  ctx.stroke();

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateBurntCementFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createSeededTileRng(58321);

  // Base mineral grafite-ardósia de cimento queimado arquitetônico (contraste nítido para o disco fosco e anel de pó da lixadeira)
  ctx.fillStyle = '#5e646c';
  ctx.fillRect(0, 0, size, size);

  // CAMADA 1: Macro-nuvens orgânicas suaves de queima mineral (wrap toroidal)
  for (let i = 0; i < 24; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const rx = 74 + rand() * 88;
    const ry = rx * (0.58 + rand() * 0.42);
    const rot = rand() * Math.PI;
    const isBurned = i % 2 === 0;
    const alpha = isBurned ? 0.15 + rand() * 0.08 : 0.10 + rand() * 0.06;

    drawToroidal(size, gx, gy, rx + 4, (tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      grad.addColorStop(
        0.0,
        isBurned
          ? `rgba(40, 44, 50, ${alpha.toFixed(3)})`
          : `rgba(148, 153, 159, ${alpha.toFixed(3)})`
      );
      grad.addColorStop(
        0.58,
        isBurned
          ? `rgba(54, 59, 66, ${(alpha * 0.45).toFixed(3)})`
          : `rgba(134, 139, 145, ${(alpha * 0.42).toFixed(3)})`
      );
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // CAMADA 2: Manchas médias orgânicas de passagem cruzada de massa cimentícia (wrap toroidal)
  for (let i = 0; i < 56; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const rx = 26 + rand() * 44;
    const ry = rx * (0.45 + rand() * 0.5);
    const rot = rand() * Math.PI;
    const mode = i % 3;
    const alpha = 0.08 + rand() * 0.06;

    drawToroidal(size, gx, gy, rx + 4, (tx, ty) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
      if (mode === 0) {
        grad.addColorStop(0.0, `rgba(44, 48, 54, ${alpha.toFixed(3)})`);
      } else if (mode === 1) {
        grad.addColorStop(0.0, `rgba(142, 146, 150, ${(alpha * 0.85).toFixed(3)})`);
      } else {
        grad.addColorStop(0.0, `rgba(98, 95, 91, ${(alpha * 0.88).toFixed(3)})`); // nuance quente sutil de cimento
      }
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // CAMADA 3: Micro-nuvens finas + poeira mineral sutil (wrap toroidal)
  for (let i = 0; i < 110; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const r = 9 + rand() * 18;
    const light = i % 2 === 0;
    const alpha = 0.038 + rand() * 0.036;
    drawToroidal(size, gx, gy, r + 2, (tx, ty) => {
      const grad = ctx.createRadialGradient(tx, ty, 1, tx, ty, r);
      grad.addColorStop(
        0.0,
        light ? `rgba(154, 158, 163, ${alpha.toFixed(3)})` : `rgba(42, 46, 52, ${alpha.toFixed(3)})`
      );
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Marcas arqueadas suaves de queima acetinada de desempenadeira metálica (sem bordas claras que imitem riscos orbitais)
  for (let a = 0; a < 36; a++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 38 + rand() * 72;
    const startAng = rand() * Math.PI * 2;
    const sweep = 0.55 + rand() * 0.90;
    const isBurnishDark = a % 3 !== 0;
    const lineW = 6.0 + rand() * 12;
    const alpha = isBurnishDark ? 0.048 + rand() * 0.042 : 0.028 + rand() * 0.026;

    drawToroidal(size, cx, cy, rad + lineW + 4, (tx, ty) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = isBurnishDark
        ? `rgba(36, 40, 46, ${alpha.toFixed(3)})`
        : `rgba(142, 146, 152, ${alpha.toFixed(3)})`;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.arc(tx, ty, rad, startAng, startAng + sweep);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Granulação mineral ultrafina de cimento queimado liso (toroidal)
  for (let s = 0; s < 2200; s++) {
    const sx = rand() * size;
    const sy = rand() * size;
    ctx.fillStyle =
      s % 2 === 0
        ? `rgba(38, 42, 48, ${(0.055 + rand() * 0.05).toFixed(3)})`
        : `rgba(156, 160, 166, ${(0.036 + rand() * 0.035).toFixed(3)})`;
    drawToroidal(size, sx, sy, 2, (tx, ty) => {
      ctx.fillRect(tx, ty, 1.2, 1.2);
    });
  }

  // Juntas de corte finas e discretas (corte de serra de retração de piso monolítico)
  ctx.strokeStyle = 'rgba(30, 34, 40, 0.42)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(size, 256);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, size);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(154, 158, 164, 0.12)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, 257.1);
  ctx.lineTo(size, 257.1);
  ctx.moveTo(257.1, 0);
  ctx.lineTo(257.1, size);
  ctx.stroke();

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateOldWoodFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = createSeededTileRng(31957);

  // Fundo escuro profundo dos frisos chanfrados (relevo negativo entre tábuas)
  ctx.fillStyle = '#1b0f07';
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const plankW = size / planks;

  // Emendas de topo desencontradas (amarração real de réguas/tacos com 1–2 emendas por coluna)
  const columnJoints: number[][] = [
    [92, 348],
    [228],
    [46, 302],
    [164, 420],
    [118, 374],
    [268],
  ];

  // Paleta rica de madeira nobre envernizada (cumaru/imbuia-peroba) com contraste nítido para o fosqueamento orbital da lixadeira
  const basePalette: Array<[number, number, number]> = [
    [112, 66, 35],
    [98, 56, 28],
    [122, 74, 40],
    [91, 50, 24],
    [107, 63, 33],
    [117, 70, 37],
    [102, 59, 30],
  ];

  const grooveHalf = 1.25; // friso escuro longitudinal (~2.5px)

  for (let col = 0; col < planks; col++) {
    const px = col * plankW;
    const innerX = px + grooveHalf;
    const innerW = plankW - grooveHalf * 2;
    const joints = columnJoints[col];

    // Segmentos físicos da régua na coluna (o último segmento faz wrap contínuo com o topo y=0!)
    const segCount = joints.length;
    for (let s = 0; s < segCount; s++) {
      const yStart = joints[s];
      const yEnd = s + 1 < segCount ? joints[s + 1] : joints[0] + size;
      const segLen = yEnd - yStart;

      const pal = basePalette[(col * 3 + s * 2) % basePalette.length];
      const lum = 0.93 + rand() * 0.14;
      const warmShift = (rand() - 0.5) * 12;
      const r = clampByte(pal[0] * lum + warmShift);
      const g = clampByte(pal[1] * lum + warmShift * 0.55);
      const b = clampByte(pal[2] * lum - warmShift * 0.35);

      const grainPhase = rand() * Math.PI * 2;
      const grainAmp = 3.2 + rand() * 4.4;
      const hasKnot = rand() < 0.62;
      const knotRelY = 0.22 + rand() * 0.56;
      const knotX = innerX + innerW * (0.24 + rand() * 0.52);
      const knotRx = 2.6 + rand() * 3.0;
      const knotRy = knotRx * (1.8 + rand() * 1.1);

      // Desenha o segmento em y normal e, se cruzar 512, também deslocado -size para 100% seamless em Y
      const yOffsets = yEnd > size ? [0, -size] : [0];
      for (const yOff of yOffsets) {
        const sy0 = yStart + yOff;
        const sy1 = yEnd + yOff;
        const drawY0 = Math.max(0, sy0 + 1.2);
        const drawY1 = Math.min(size, sy1 - 1.2);
        if (drawY1 <= drawY0) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(innerX, drawY0, innerW, drawY1 - drawY0);
        ctx.clip();

        // Gradiente longitudinal orgânico de cerne da madeira
        const boardGrad = ctx.createLinearGradient(innerX, sy0, innerX + innerW, sy1);
        boardGrad.addColorStop(0.0, `rgb(${clampByte(r - 7)}, ${clampByte(g - 5)}, ${clampByte(b - 4)})`);
        boardGrad.addColorStop(0.42, `rgb(${clampByte(r + 6)}, ${clampByte(g + 4)}, ${clampByte(b + 2)})`);
        boardGrad.addColorStop(0.78, `rgb(${r}, ${g}, ${b})`);
        boardGrad.addColorStop(1.0, `rgb(${clampByte(r - 9)}, ${clampByte(g - 6)}, ${clampByte(b - 5)})`);
        ctx.fillStyle = boardGrad;
        ctx.fillRect(innerX, drawY0, innerW, drawY1 - drawY0);

        // Faixas amplas de cerne/alburno
        for (let band = 0; band < 5; band++) {
          const bx = innerX + ((band + 0.5) / 5) * innerW + (band % 2 === 0 ? -3 : 3);
          const bw = innerW * 0.24;
          const bGrad = ctx.createLinearGradient(bx - bw, 0, bx + bw, 0);
          const darker = band % 2 === 0;
          bGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
          bGrad.addColorStop(
            0.5,
            darker ? 'rgba(42, 20, 8, 0.14)' : 'rgba(196, 138, 86, 0.11)'
          );
          bGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = bGrad;
          ctx.fillRect(bx - bw, drawY0, bw * 2, drawY1 - drawY0);
        }

        // Fibras/veios longitudinais orgânicos contínuos (harmônicos suaves, deflexão ao redor do micro-nó)
        const knotAbsY = sy0 + segLen * knotRelY;
        const fiberCount = 26;
        for (let f = 0; f < fiberCount; f++) {
          const frac = (f + 0.5) / fiberCount;
          const baseX = innerX + 2 + frac * (innerW - 4);
          const isDarkFiber = f % 3 !== 0;
          const fAlpha = isDarkFiber ? 0.13 + (f % 4) * 0.032 : 0.065 + (f % 3) * 0.02;
          ctx.strokeStyle = isDarkFiber
            ? `rgba(38, 18, 7, ${fAlpha.toFixed(3)})`
            : `rgba(192, 136, 84, ${fAlpha.toFixed(3)})`;
          ctx.lineWidth = isDarkFiber ? 0.85 + (f % 3) * 0.35 : 0.75;

          ctx.beginPath();
          const step = 12;
          for (let y = drawY0 - step; y <= drawY1 + step; y += step) {
            const worldY = y - yOff;
            const wave =
              Math.sin((worldY / size) * Math.PI * 2 + grainPhase + f * 0.45) * grainAmp +
              Math.sin((worldY / size) * Math.PI * 4 - grainPhase * 0.7 + f * 0.9) * (grainAmp * 0.35);

            // Deflexão natural dos veios ao redor do micro-nó
            let deflect = 0;
            if (hasKnot) {
              const dy = y - knotAbsY;
              const dx = baseX + wave - knotX;
              const dist2 = dx * dx + (dy * 0.48) * (dy * 0.48);
              if (dist2 < 420) {
                const push = Math.exp(-dist2 / 140) * 5.2;
                deflect = dx >= 0 ? push : -push;
              }
            }

            const fx = baseX + wave + deflect;
            if (y === drawY0 - step) ctx.moveTo(fx, y);
            else ctx.lineTo(fx, y);
          }
          ctx.stroke();
        }

        // Micro-nó discreto de madeira real com anéis concêntricos suaves
        if (hasKnot && knotAbsY >= drawY0 - 18 && knotAbsY <= drawY1 + 18) {
          ctx.save();
          ctx.translate(knotX, knotAbsY);
          const halo = ctx.createRadialGradient(0, 0, knotRx * 0.4, 0, 0, knotRx * 2.5);
          halo.addColorStop(0.0, 'rgba(34, 15, 6, 0.56)');
          halo.addColorStop(0.55, 'rgba(54, 26, 11, 0.24)');
          halo.addColorStop(1.0, 'rgba(54, 26, 11, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.ellipse(0, 0, knotRx * 2.5, knotRy * 1.9, 0.08, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(26, 12, 5, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, 0, knotRx, knotRy, 0.06, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(72, 38, 16, 0.48)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.ellipse(0, 0, knotRx * 1.45, knotRy * 1.35, 0.06, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Micro-poros longitudinais finos da madeira (vasos abertos sutis)
        const poreSeed = createSeededTileRng(col * 911 + s * 353 + 17);
        const poreCount = Math.floor(segLen * 0.16);
        for (let p = 0; p < poreCount; p++) {
          const ppx = innerX + 3 + poreSeed() * (innerW - 6);
          const ppy = sy0 + 4 + poreSeed() * (segLen - 8);
          if (ppy < drawY0 || ppy > drawY1) continue;
          const plen = 4 + poreSeed() * 11;
          ctx.fillStyle = `rgba(30, 14, 5, ${(0.16 + poreSeed() * 0.18).toFixed(3)})`;
          ctx.fillRect(ppx, ppy, 0.85, plen);
        }

        // Chanfro escuro sombreado nas bordas longitudinais (relevo negativo, sem linhas claras artificiais)
        const bevelW = 4.5;
        const leftBevel = ctx.createLinearGradient(innerX, 0, innerX + bevelW, 0);
        leftBevel.addColorStop(0.0, 'rgba(24, 11, 4, 0.56)');
        leftBevel.addColorStop(0.45, 'rgba(34, 16, 6, 0.18)');
        leftBevel.addColorStop(1.0, 'rgba(34, 16, 6, 0.0)');
        ctx.fillStyle = leftBevel;
        ctx.fillRect(innerX, drawY0, bevelW, drawY1 - drawY0);

        const rightBevel = ctx.createLinearGradient(innerX + innerW, 0, innerX + innerW - bevelW, 0);
        rightBevel.addColorStop(0.0, 'rgba(22, 10, 4, 0.62)');
        rightBevel.addColorStop(0.45, 'rgba(34, 16, 6, 0.20)');
        rightBevel.addColorStop(1.0, 'rgba(34, 16, 6, 0.0)');
        ctx.fillStyle = rightBevel;
        ctx.fillRect(innerX + innerW - bevelW, drawY0, bevelW, drawY1 - drawY0);

        // Escurecimento sutil de chanfro junto às emendas de topo
        const endBevel = 4.2;
        if (sy0 >= -endBevel && sy0 <= size) {
          const topEnd = ctx.createLinearGradient(0, sy0 + 1.2, 0, sy0 + 1.2 + endBevel);
          topEnd.addColorStop(0.0, 'rgba(22, 10, 4, 0.58)');
          topEnd.addColorStop(1.0, 'rgba(22, 10, 4, 0.0)');
          ctx.fillStyle = topEnd;
          ctx.fillRect(innerX, sy0 + 1.2, innerW, endBevel);
        }
        if (sy1 >= 0 && sy1 <= size + endBevel) {
          const botEnd = ctx.createLinearGradient(0, sy1 - 1.2, 0, sy1 - 1.2 - endBevel);
          botEnd.addColorStop(0.0, 'rgba(22, 10, 4, 0.58)');
          botEnd.addColorStop(1.0, 'rgba(22, 10, 4, 0.0)');
          ctx.fillStyle = botEnd;
          ctx.fillRect(innerX, sy1 - 1.2 - endBevel, innerW, endBevel);
        }

        ctx.restore();
      }
    }

    // Frisos escuros chanfrados das emendas de topo desencontradas (wrap toroidal em Y)
    for (const jy of joints) {
      drawToroidal(size, px + plankW * 0.5, jy, 4, (_tx, ty) => {
        ctx.fillStyle = '#190d06';
        ctx.fillRect(px, ty - 1.2, plankW, 2.4);
      });
    }
  }

  // Pátina acetinada muito discreta de verniz envelhecido (sem halos circulares claros competindo com a marca orbital)
  for (let w = 0; w < 14; w++) {
    const wx = rand() * size;
    const wy = rand() * size;
    const wr = 34 + rand() * 58;
    const warm = w % 2 === 0;
    drawToroidal(size, wx, wy, wr + 2, (tx, ty) => {
      const wg = ctx.createRadialGradient(tx, ty, 4, tx, ty, wr);
      wg.addColorStop(
        0.0,
        warm ? 'rgba(154, 108, 66, 0.030)' : 'rgba(28, 13, 5, 0.058)'
      );
      wg.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(tx, ty, wr, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function generateFlakeEpoxyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // High-resistance industrial grey epoxy base
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 1024, 1024);

  // Dense multi-color vinyl flakes (black, white, slate, cobalt blue, silver)
  const flakeColors = ['#0f172a', '#f8fafc', '#cbd5e1', '#1e293b', '#38bdf8', '#475569'];
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = flakeColors[i % flakeColors.length];
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 2 + Math.random() * 6.5;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateOcean3DPorcelainTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Deep abyssal turquoise & sapphire gradient
  const bgGrad = ctx.createRadialGradient(512, 512, 60, 512, 512, 720);
  bgGrad.addColorStop(0, '#00b4d8');
  bgGrad.addColorStop(0.45, '#0077b6');
  bgGrad.addColorStop(0.8, '#03045e');
  bgGrad.addColorStop(1, '#022b3a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Translucent caustic light ripples & pearl veins (3D Floor Depth Effect)
  for (let i = 0; i < 18; i++) {
    const cx = 120 + Math.random() * 780;
    const cy = 120 + Math.random() * 780;
    const rad = 60 + Math.random() * 160;
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
    g.addColorStop(0, 'rgba(144, 224, 239, 0.55)');
    g.addColorStop(0.5, 'rgba(0, 180, 216, 0.22)');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
  }

  // Shimmering golden/white coral reef & gemstone veins
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    let x = Math.random() * 1024;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < 1024) {
      x += (Math.random() - 0.5) * 160;
      y += 90 + Math.random() * 120;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.2, 1.2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateIndustrialBrickWallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 8;
  const brickH = 512 / rows;
  const brickW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (brickW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * brickW + offset;
      const by = r * brickH;
      ctx.fillStyle = (r + col) % 3 === 0 ? '#475569' : (r + col) % 3 === 1 ? '#3e4c5e' : '#526075';
      ctx.fillRect(bx + 2, by + 2, brickW - 4, brickH - 4);
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateGrassLawnTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2d6a4f';
  ctx.fillRect(0, 0, 512, 512);

  const greens = ['#40916c', '#52b788', '#1b4332', '#2d6a4f', '#74c69d'];
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = greens[i % greens.length];
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillRect(x, y, 2, 6);
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateMarbleTexture(base: string, v1: string, v2: string | null = null, swirl = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 1024);

  if (swirl) {
    // 3D metallic pearlescent mica swirl
    for (let i = 0; i < 8; i++) {
      const gx = Math.random() * 1024;
      const gy = Math.random() * 1024;
      const grad = ctx.createRadialGradient(gx, gy, 40, 512, 512, 700);
      grad.addColorStop(0, v1);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 1024);
    }
  } else {
    // Primary marble fissures
    ctx.strokeStyle = v1;
    ctx.lineWidth = 14;
    ctx.filter = 'blur(14px)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      let x = Math.random() * 1024;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < 1024) {
        x += (Math.random() - 0.5) * 240;
        y += Math.random() * 180;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    if (v2) {
      // Secondary hairline veins
      ctx.strokeStyle = v2;
      ctx.lineWidth = 4.5;
      ctx.filter = 'blur(4px)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        let x = Math.random() * 1024;
        let y = 0;
        ctx.moveTo(x, y);
        while (y < 1024) {
          x += (Math.random() - 0.5) * 180;
          y += Math.random() * 220;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateTerrazzoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#ded9cf';
  ctx.fillRect(0, 0, 1024, 1024);

  const colors = ['#2b2d42', '#8d99ae', '#d90429', '#e09f3e', '#7f5539', '#588157'];
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.beginPath();
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 3 + Math.random() * 12;
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateJuteRugTexture(): THREE.CanvasTexture {
  return generateGeometricRugTexture();
}

export function generateGeometricRugTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Warmivory/taupe woven textile base
  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle fabric micro-weave
  ctx.fillStyle = 'rgba(120, 105, 88, 0.08)';
  for (let y = 0; y < 1024; y += 4) {
    ctx.fillRect(0, y, 1024, 1.5);
  }
  for (let x = 0; x < 1024; x += 6) {
    ctx.fillRect(x, 0, 1.5, 1024);
  }

  // Outer architectural double border frame
  ctx.strokeStyle = '#2c3539';
  ctx.lineWidth = 22;
  ctx.strokeRect(36, 36, 952, 952);

  ctx.strokeStyle = '#c59b27';
  ctx.lineWidth = 8;
  ctx.strokeRect(66, 66, 892, 892);

  // Elegant Bauhaus / Contemporary Geometric Diamond & Chevron Trellis
  const cols = 4;
  const rows = 4;
  const innerX = 88;
  const innerY = 88;
  const innerW = 848;
  const innerH = 848;
  const cellW = innerW / cols;
  const cellH = innerH / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = innerX + col * cellW + cellW * 0.5;
      const cy = innerY + r * cellH + cellH * 0.5;
      const hw = cellW * 0.44;
      const hh = cellH * 0.44;

      // Charcoal outer diamond
      ctx.fillStyle = (r + col) % 2 === 0 ? '#2b303a' : '#3d4552';
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fill();

      // Warm sand inner stepped diamond
      ctx.fillStyle = '#dfd5c6';
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh * 0.68);
      ctx.lineTo(cx + hw * 0.68, cy);
      ctx.lineTo(cx, cy + hh * 0.68);
      ctx.lineTo(cx - hw * 0.68, cy);
      ctx.closePath();
      ctx.fill();

      // Terracotta / Brushed Gold central geometric motif
      ctx.fillStyle = (r + col) % 2 === 0 ? '#b8860b' : '#9c5233';
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh * 0.34);
      ctx.lineTo(cx + hw * 0.34, cy);
      ctx.lineTo(cx, cy + hh * 0.34);
      ctx.lineTo(cx - hw * 0.34, cy);
      ctx.closePath();
      ctx.fill();

      // Interlocking corner lines
      ctx.strokeStyle = '#2b303a';
      ctx.lineWidth = 5;
      ctx.strokeRect(cx - hw * 0.14, cy - hh * 0.14, hw * 0.28, hh * 0.28);
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateMillimeterTapeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // High-visibility metrology yellow tape background
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 1024, 128);

  // Subtle gloss center stripe
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 42, 1024, 44);

  // Millimeter and centimeter graduation ticks along both edges
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 1024; i += 8) {
    const isMajor = i % 80 === 0;
    const isMed = i % 40 === 0;
    const tickH = isMajor ? 40 : isMed ? 26 : 15;
    const lineW = isMajor ? 4 : 2;
    ctx.fillRect(i, 0, lineW, tickH);
    ctx.fillRect(i, 128 - tickH, lineW, tickH);
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(8, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateDeckTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1e130c';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const w = 512 / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#824e2b' : '#734424';
    ctx.fillRect(i * w + 3, 0, w - 6, 512);
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateWoodSlatsTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#18120c';
  ctx.fillRect(0, 0, 512, 512);

  const slats = 16;
  const w = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * w;
    ctx.fillStyle = i % 2 === 0 ? '#9c6a3b' : '#8f5f32';
    ctx.fillRect(x + 5, 0, w - 10, 512);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 5, 0, 2, 512);
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateCementTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#a8a29e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)';
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.arc(x, y, 10 + Math.random() * 30, 0, Math.PI * 2);
    ctx.fill();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateWoodSlatsVariantTexture(
  tone: 'freijo' | 'imbuia' | 'marupa' = 'freijo'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const palette =
    tone === 'imbuia'
      ? { backing: '#0f0a07', slatA: '#4a2b1a', slatB: '#3e2315', grain: 'rgba(18,9,4,0.22)', rim: 'rgba(255,220,185,0.07)' }
      : tone === 'marupa'
      ? { backing: '#221c15', slatA: '#d9c09b', slatB: '#cfb38a', grain: 'rgba(120,88,52,0.14)', rim: 'rgba(255,255,255,0.16)' }
      : { backing: '#18110b', slatA: '#a56e3d', slatB: '#956134', grain: 'rgba(52,28,12,0.18)', rim: 'rgba(255,240,210,0.11)' };

  ctx.fillStyle = palette.backing;
  ctx.fillRect(0, 0, 512, 512);

  const slats = 16;
  const w = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * w;
    ctx.fillStyle = i % 2 === 0 ? palette.slatA : palette.slatB;
    ctx.fillRect(x + 4, 0, w - 8, 512);

    // Subtle vertical wood grain streaks
    ctx.fillStyle = palette.grain;
    for (let g = 0; g < 3; g++) {
      const gx = x + 6 + ((i * 7 + g * 5) % Math.max(4, Math.floor(w - 12)));
      ctx.fillRect(gx, 0, 1.5, 512);
    }

    // Specular edge bevel
    ctx.fillStyle = palette.rim;
    ctx.fillRect(x + 4, 0, 2, 512);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(x + w - 6, 0, 2, 512);
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateArchitecturalConcreteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#8b9096';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cast concrete tonal clouds
  for (let i = 0; i < 240; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    const r = 14 + (i % 34);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(24,28,34,0.045)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Board-formed architectural panel seams
  ctx.strokeStyle = 'rgba(30, 34, 40, 0.34)';
  ctx.lineWidth = 2;
  for (const sy of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(512, sy);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  // Signature tie-rod cone holes
  const tiePoints: Array<[number, number]> = [
    [64, 64], [192, 64], [320, 64], [448, 64],
    [64, 192], [192, 192], [320, 192], [448, 192],
    [64, 320], [192, 320], [320, 320], [448, 320],
    [64, 448], [192, 448], [320, 448], [448, 448],
  ];
  for (const [tx, ty] of tiePoints) {
    ctx.fillStyle = 'rgba(38, 42, 48, 0.55)';
    ctx.beginPath();
    ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(tx - 0.8, ty - 0.8, 5.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateWallpaper3DTexture(
  variant: 'geo' | 'waves' | 'modern' = 'geo'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (variant === 'waves') {
    ctx.fillStyle = '#dde3ea';
    ctx.fillRect(0, 0, 512, 512);
    const bands = 10;
    const bandH = 512 / bands;
    for (let b = -1; b <= bands + 1; b++) {
      const yBase = b * bandH;
      const grad = ctx.createLinearGradient(0, yBase - 18, 0, yBase + bandH);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.45, '#e2e8f0');
      grad.addColorStop(0.82, '#b9c4d0');
      grad.addColorStop(1, '#f1f5f9');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, yBase + bandH);
      for (let x = 0; x <= 512; x += 16) {
        const wave = Math.sin((x / 512) * Math.PI * 2 + (b % 2) * 0.9) * 14;
        ctx.lineTo(x, yBase + wave);
      }
      ctx.lineTo(512, yBase + bandH + 24);
      ctx.lineTo(0, yBase + bandH + 24);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'modern') {
    // Modern dark-slate & champagne beveled hexagonal 3D relief
    ctx.fillStyle = '#242c37';
    ctx.fillRect(0, 0, 512, 512);
    const r = 46;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let row = -1; row < 10; row++) {
      for (let col = -1; col < 10; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
        const pts: Array<[number, number]> = [];
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i;
          pts.push([cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2)]);
        }
        // Top-left illuminated facet
        const faceGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        faceGrad.addColorStop(0, '#3a4657');
        faceGrad.addColorStop(0.55, '#2b3442');
        faceGrad.addColorStop(1, '#181e27');
        ctx.fillStyle = faceGrad;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < 6; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  } else {
    // Crisp 3D geometric faceted prism relief (off-white architectural gypsum)
    ctx.fillStyle = '#e7ebf0';
    ctx.fillRect(0, 0, 512, 512);
    const cell = 128;
    for (let y = 0; y < 512; y += cell) {
      for (let x = 0; x < 512; x += cell) {
        const cx = x + cell * 0.5;
        const cy = y + cell * 0.5;

        // Top facet (brightest)
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cell, y);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();

        // Left facet (mid-light)
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(cx, cy);
        ctx.lineTo(x, y + cell);
        ctx.closePath();
        ctx.fill();

        // Right facet (cool shadow)
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(x + cell, y);
        ctx.lineTo(x + cell, y + cell);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();

        // Bottom facet (deepest shadow)
        ctx.fillStyle = '#b4c0cf';
        ctx.beginPath();
        ctx.moveTo(x, y + cell);
        ctx.lineTo(cx, cy);
        ctx.lineTo(x + cell, y + cell);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.5, 2.2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateResinWavesNormal(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(512, 512);

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const idx = (y * 512 + x) * 4;
      const waveX = Math.sin(x * 0.04) * Math.cos(y * 0.03) * 0.5 + 0.5;
      const waveY = Math.cos(x * 0.03) * Math.sin(y * 0.04) * 0.5 + 0.5;
      img.data[idx] = Math.floor(128 + (waveX - 0.5) * 35);
      img.data[idx + 1] = Math.floor(128 + (waveY - 0.5) * 35);
      img.data[idx + 2] = 255;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
}

export function generateContactShadowTexture(w = 256, h = 256, blur = 18): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.filter = `blur(${blur}px)`;
  ctx.fillRect(blur * 1.5, blur * 1.5, w - blur * 3, h - blur * 3);
  return new THREE.CanvasTexture(c);
}

export function generateEmblemTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(256, 256, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#e61c14';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 233, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#e61c14';
  ctx.beginPath();
  ctx.moveTo(100, 345);
  ctx.lineTo(165, 345);
  ctx.lineTo(165, 230);
  ctx.lineTo(232, 335);
  ctx.lineTo(280, 335);
  ctx.lineTo(347, 230);
  ctx.lineTo(347, 345);
  ctx.lineTo(412, 345);
  ctx.lineTo(412, 170);
  ctx.lineTo(350, 170);
  ctx.lineTo(256, 285);
  ctx.lineTo(162, 170);
  ctx.lineTo(100, 170);
  ctx.closePath();
  ctx.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateDenimTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#164e9e';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
  ctx.lineWidth = 2.5;
  for (let i = -512; i < 1024; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.20)';
  ctx.lineWidth = 1.2;
  for (let i = -512; i < 1024; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.0;
  for (let i = -512; i < 1024; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 512);
    ctx.lineTo(i + 512, 0);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateGloveDartsTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(128, 40);
  ctx.lineTo(128, 170);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(85, 55);
  ctx.lineTo(105, 165);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(171, 55);
  ctx.lineTo(151, 165);
  ctx.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateWornDenimTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Faded medium-blue worn denim base (Skin 1 - Aprendiz / Desempregado)
  ctx.fillStyle = '#3f5d82';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal twill denim weave
  ctx.strokeStyle = 'rgba(160, 185, 215, 0.35)';
  ctx.lineWidth = 2.0;
  for (let i = -512; i < 1024; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  // Cross weave subtlety
  ctx.strokeStyle = 'rgba(25, 40, 65, 0.28)';
  ctx.lineWidth = 1.2;
  for (let i = -512; i < 1024; i += 7) {
    ctx.beginPath();
    ctx.moveTo(i + 512, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  // Distressed / bleached knee & hip patches and soot/grease stains
  for (let i = 0; i < 36; i++) {
    const gx = 35 + ((i * 97) % 440);
    const gy = 35 + ((i * 139) % 440);
    const r = 16 + (i % 6) * 16;
    const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
    if (i % 3 === 0) {
      grad.addColorStop(0, 'rgba(20, 24, 30, 0.65)'); // Dark grease / black oil stain
    } else if (i % 3 === 1) {
      grad.addColorStop(0, 'rgba(175, 195, 220, 0.45)'); // Faded / worn thread highlight
    } else {
      grad.addColorStop(0, 'rgba(85, 68, 55, 0.48)'); // Soil / construction soot smudge
    }
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Ripped / frayed white thread scratches
  ctx.strokeStyle = 'rgba(240, 244, 250, 0.75)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 20; r++) {
    const rx = 50 + ((r * 109) % 410);
    const ry = 50 + ((r * 83) % 410);
    ctx.beginPath();
    ctx.moveTo(rx - 16, ry);
    ctx.lineTo(rx + 16, ry + (r % 3 === 0 ? 4 : -3));
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateDirtyShirtTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Rich red base with slight wear
  ctx.fillStyle = '#b31818';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cotton cloth weave
  ctx.strokeStyle = 'rgba(150, 20, 20, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Heavy soot, dust, and dark epoxy/grease smudges matching the reference image
  for (let i = 0; i < 40; i++) {
    const gx = 25 + ((i * 103) % 460);
    const gy = 25 + ((i * 149) % 460);
    const r = 18 + (i % 7) * 16;
    const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
    if (i % 2 === 0) {
      grad.addColorStop(0, 'rgba(28, 20, 16, 0.68)'); // Black soot / grime
    } else {
      grad.addColorStop(0, 'rgba(68, 45, 30, 0.52)'); // Dark soil / dirt
    }
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Torn thread scratches and frayed hole edges
  ctx.strokeStyle = 'rgba(235, 180, 160, 0.55)';
  ctx.lineWidth = 1.8;
  for (let r = 0; r < 16; r++) {
    const rx = 40 + ((r * 113) % 430);
    const ry = 40 + ((r * 91) % 430);
    ctx.beginPath();
    ctx.moveTo(rx - 12, ry);
    ctx.lineTo(rx + 12, ry + 2);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateDirtyGloveTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Off-white / beige dingy worn cotton base
  ctx.fillStyle = '#ded7cc';
  ctx.fillRect(0, 0, 512, 512);

  // Weave texture
  ctx.strokeStyle = 'rgba(160, 150, 140, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Black soot, grease smudges and grimy fingerprints matching the image
  for (let i = 0; i < 32; i++) {
    const gx = 20 + ((i * 87) % 470);
    const gy = 20 + ((i * 131) % 470);
    const r = 15 + (i % 6) * 18;
    const grad = ctx.createRadialGradient(gx, gy, 3, gx, gy, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(32, 26, 22, 0.65)' : 'rgba(75, 60, 48, 0.50)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Worn stitching and thread frays
  ctx.strokeStyle = 'rgba(90, 80, 70, 0.65)';
  ctx.lineWidth = 2.0;
  for (let s = 0; s < 12; s++) {
    const sx = 40 + ((s * 95) % 430);
    const sy = 40 + ((s * 115) % 430);
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy);
    ctx.lineTo(sx + 10, sy + 3);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateClassroomWhiteboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Glossy whiteboard surface
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Outer silver frame
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 1012, 500);

  // Title header banner (Blue dry-erase marker)
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('ESCOLA DE APLICADORES DE PORCELANATO LÍQUIDO', 48, 68);

  // Subtitle
  ctx.fillStyle = '#d97706';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('MÓDULO 01: NIVELAMENTO UNIFORME & DESAERAÇÃO TÉCNICA', 48, 105);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 122);
  ctx.lineTo(976, 122);
  ctx.stroke();

  // Step 1 diagram
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('1. PREPARO & PRIMER (0.25 kg/m²)', 48, 165);
  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  ctx.fillText('• Limpeza total e selagem das porosidades do contrapiso.', 48, 195);
  ctx.fillText('• Tempo de tack: 4h a 8h antes do vertimento da resina.', 48, 222);

  // Step 2 diagram (Leveling Squeegee)
  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('2. PASSADA DO RODO DENTADO (~2mm)', 48, 275);
  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  ctx.fillText('• Inclinação de 45° para distribuir a espessura ideal de 2mm.', 48, 305);
  ctx.fillText('• Elimina ondulações e garante planaridade autonivelante.', 48, 332);

  // Step 3 diagram (Spike Roller & Spiked Shoes)
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('3. ROLO FURA-BOLHAS & SAPATO DE PREGO', 48, 385);
  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  ctx.fillText('• Passada cruzada suave para liberar o ar aprisionado.', 48, 415);
  ctx.fillText('• O piso cura com 100% de brilho vitrificado espelhado!', 48, 442);

  // Side diagram sketch
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.strokeRect(740, 155, 230, 150);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('BANCADA DE TESTE (1 m²)', 755, 185);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(755, 205, 200, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('RESINA EPÓXI (2 mm)', 785, 225);
  ctx.fillStyle = '#78716c';
  ctx.fillRect(755, 237, 200, 45);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CONTRAPISO BASE', 800, 265);

  // Official certification stamp
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 3;
  ctx.strokeRect(740, 340, 230, 120);
  ctx.fillStyle = '#16a34a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('★ EXAME PRÁTICO ★', 765, 375);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Tire nota 100% no teste', 765, 405);
  ctx.fillText('para receber o DIPLOMA!', 765, 430);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateSupplyBagTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Kraft paper sack base
  ctx.fillStyle = '#d4b996';
  ctx.fillRect(0, 0, 512, 512);

  // Paper creases & texture
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
  }

  // Industrial printed blue/red band
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 120, 512, 90);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('PORCELANATO', 80, 180);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 210, 512, 24);

  ctx.fillStyle = '#262626';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('CARGA MINERAL EPÓXI', 80, 280);

  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('25 KG', 200, 340);

  ctx.font = '16px sans-serif';
  ctx.fillText('Resina de Alto Nivelamento · Uso Profissional', 80, 390);
  ctx.fillText('Lote: BR-2026-X · Validade: 24 Meses', 80, 420);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateWornBootLeatherTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Distressed, aged brown leather base
  ctx.fillStyle = '#5c2810';
  ctx.fillRect(0, 0, 512, 512);

  // Scuffed tan/ash patches from heavy street wear
  for (let i = 0; i < 42; i++) {
    const gx = 20 + ((i * 97) % 470);
    const gy = 20 + ((i * 139) % 470);
    const r = 18 + (i % 7) * 16;
    const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
    if (i % 3 === 0) {
      grad.addColorStop(0, 'rgba(24, 12, 6, 0.72)'); // Deep dark scuff / soot
    } else if (i % 3 === 1) {
      grad.addColorStop(0, 'rgba(148, 96, 62, 0.55)'); // Abraded lighter rawhide leather
    } else {
      grad.addColorStop(0, 'rgba(68, 48, 34, 0.58)'); // Mud / dust patina
    }
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Cracked leather creases & scratches
  ctx.strokeStyle = 'rgba(22, 10, 4, 0.75)';
  ctx.lineWidth = 2.2;
  for (let s = 0; s < 35; s++) {
    const sx = 24 + ((s * 89) % 460);
    const sy = 24 + ((s * 113) % 460);
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + (s % 2 === 0 ? -4 : 4));
    ctx.quadraticCurveTo(sx, sy - 6, sx + 18, sy + (s % 3 === 0 ? 5 : -3));
    ctx.stroke();
  }

  // Lighter scratch highlights along creases
  ctx.strokeStyle = 'rgba(185, 135, 95, 0.42)';
  ctx.lineWidth = 1.2;
  for (let s = 0; s < 24; s++) {
    const sx = 30 + ((s * 107) % 450);
    const sy = 30 + ((s * 79) % 450);
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy);
    ctx.lineTo(sx + 14, sy + 3);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateSoftSootSmudgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(34, 21, 14, 0.58)');
  grad.addColorStop(0.5, 'rgba(46, 28, 18, 0.30)');
  grad.addColorStop(0.82, 'rgba(58, 36, 24, 0.08)');
  grad.addColorStop(1, 'rgba(58, 36, 24, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateCamouflageTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Base olive khaki background
  ctx.fillStyle = '#626d48';
  ctx.fillRect(0, 0, 512, 512);

  const colors = ['#2e371f', '#8f885e', '#1c2214', '#525b3a', '#9e956b'];

  for (let i = 0; i < 70; i++) {
    const color = colors[i % colors.length];
    ctx.fillStyle = color;
    const cx = Math.random() * 512;
    const cy = Math.random() * 512;
    const r = 25 + Math.random() * 55;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    for (let j = 0; j < 5; j++) {
      const ox = cx + (Math.random() - 0.5) * r * 1.5;
      const oy = cy + (Math.random() - 0.5) * r * 1.5;
      const sr = r * (0.3 + Math.random() * 0.5);
      ctx.beginPath();
      ctx.arc(ox, oy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateTrainingCenterSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // White illuminated lightbox panel
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1024, 256);

  // Dark border frame
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 1012, 244);

  // Main bold title: CENTRO DE TREINAMENTO
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CENTRO DE TREINAMENTO', 512, 110);

  // Subtitle: CURSOS PROFISSIONALIZANTES
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('CURSOS PROFISSIONALIZANTES', 512, 185);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface OrganicGreaseStainVariant {
  greaseMap: THREE.CanvasTexture;
  foamMap: THREE.CanvasTexture;
}

export function createOrganicGreaseStainPool(variantCount = 6): OrganicGreaseStainVariant[] {
  const S = 320;
  const variants: OrganicGreaseStainVariant[] = [];

  const mulberry32 = (seed: number) => {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const hash2 = (ix: number, iy: number, seed: number) => {
    let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };

  const valNoise = (x: number, y: number, seed: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  const fbm3 = (x: number, y: number, seed: number) =>
    valNoise(x, y, seed) * 0.56 +
    valNoise(x * 2.17 + 4.3, y * 2.17 - 1.9, seed + 17) * 0.29 +
    valNoise(x * 4.61 - 2.1, y * 4.61 + 7.4, seed + 53) * 0.15;

  for (let v = 0; v < variantCount; v++) {
    const rand = mulberry32(0x52a19d + v * 19421);
    const seed = 101 + v * 37;

    // Esqueleto assimétrico de lóbulos irregulares (sem formato circular centralizado)
    const lobeCount = 5 + (v % 3);
    const lobes: Array<{
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      cosA: number;
      sinA: number;
      weight: number;
    }> = [];

    for (let i = 0; i < lobeCount; i++) {
      const ang = (i / lobeCount) * Math.PI * 2 + (rand() - 0.5) * 1.05;
      const dist = i === 0 ? 0.04 + rand() * 0.06 : 0.09 + rand() * 0.16;
      const rot = rand() * Math.PI * 2;
      const rx = i === 0 ? 0.16 + rand() * 0.06 : 0.08 + rand() * 0.11;
      const ry = rx * (0.42 + rand() * 0.56);
      lobes.push({
        cx: 0.5 + Math.cos(ang) * dist,
        cy: 0.5 + Math.sin(ang) * dist,
        rx,
        ry,
        cosA: Math.cos(rot),
        sinA: Math.sin(rot),
        weight: 0.78 + rand() * 0.34,
      });
    }

    // Poços densos de óleo viscoso escuro deslocados dentro de 1-2 lóbulos principais
    const poolCount = 2 + (v % 2);
    const oilPools: Array<{ cx: number; cy: number; r: number }> = [];
    for (let p = 0; p < poolCount; p++) {
      const host = lobes[p % Math.min(2, lobes.length)];
      oilPools.push({
        cx: host.cx + (rand() - 0.5) * 0.08,
        cy: host.cy + (rand() - 0.5) * 0.08,
        r: 0.065 + rand() * 0.055,
      });
    }

    const gCanvas = document.createElement('canvas');
    gCanvas.width = S;
    gCanvas.height = S;
    const gCtx = gCanvas.getContext('2d')!;
    const imgData = gCtx.createImageData(S, S);
    const pxData = imgData.data;

    for (let py = 0; py < S; py++) {
      const ny = py / S;
      for (let px = 0; px < S; px++) {
        const nx = px / S;
        const radialEdge = Math.hypot(nx - 0.5, ny - 0.5);
        const edgeFade = smoothstep(0.475, 0.34, radialEdge);
        if (edgeFade <= 0.001) continue;

        // Distorção orgânica multi-oitava das bordas
        const warp1X = fbm3(nx * 5.8 + 1.2, ny * 5.8 + 3.4, seed) - 0.5;
        const warp1Y = fbm3(nx * 5.8 + 8.7, ny * 5.8 - 2.1, seed + 29) - 0.5;
        const warp2X = valNoise(nx * 16.5, ny * 16.5, seed + 71) - 0.5;
        const warp2Y = valNoise(nx * 16.5 + 3.1, ny * 16.5 + 5.7, seed + 97) - 0.5;
        const wx = nx + warp1X * 0.14 + warp2X * 0.042;
        const wy = ny + warp1Y * 0.14 + warp2Y * 0.042;

        // Campo suave tipo metaballs entre os lóbulos assimétricos
        let shapeField = 0;
        for (let l = 0; l < lobes.length; l++) {
          const lb = lobes[l];
          const dx = wx - lb.cx;
          const dy = wy - lb.cy;
          const lx = (dx * lb.cosA - dy * lb.sinA) / lb.rx;
          const ly = (dx * lb.sinA + dy * lb.cosA) / lb.ry;
          const d2 = lx * lx + ly * ly;
          if (d2 < 2.4) {
            const val = Math.exp(-d2 * 1.45) * lb.weight;
            shapeField = Math.max(shapeField, val) + Math.min(shapeField, val) * 0.28;
          }
        }
        shapeField *= edgeFade;

        if (shapeField < 0.19) continue;

        const swirl = fbm3(wx * 10.5 + 2.4, wy * 10.5 - 4.1, seed + 131);
        const fineGrit = valNoise(nx * 46.0, ny * 46.0, seed + 181);
        const rimBand = smoothstep(0.19, 0.29, shapeField) * (1 - smoothstep(0.29, 0.41, shapeField));

        let poolStr = 0;
        for (let p = 0; p < oilPools.length; p++) {
          const pl = oilPools[p];
          const pd = Math.hypot(wx - pl.cx, wy - pl.cy) / pl.r;
          if (pd < 1.55) {
            poolStr = Math.max(poolStr, Math.exp(-pd * pd * 1.25));
          }
        }

        const baseBody = smoothstep(0.19, 0.64, shapeField);
        // Filme translúcido com bordas em degradê macio e concentração âmbar-marrom orgânica
        const mottled = baseBody * (0.34 + 0.64 * swirl) + poolStr * 0.56 + rimBand * 0.14;
        const density = Math.min(1.0, Math.max(0.0, mottled * (0.84 + 0.30 * fineGrit)));
        const featherFade = smoothstep(0.49, 0.25, radialEdge);
        const alpha = Math.min(0.76, Math.max(0.0, smoothstep(0.05, 0.88, density) * 0.72 * featherFade));
        if (alpha <= 0.012) continue;

        // Paleta marrom-âmbar / acinzentada translúcida (sem aspecto de mancha preta chapada)
        const darkT = smoothstep(0.26, 0.90, density);
        const rCol = Math.round(146 * (1 - darkT) + 66 * darkT - rimBand * 10);
        const gCol = Math.round(134 * (1 - darkT) + 44 * darkT - rimBand * 11);
        const bCol = Math.round(118 * (1 - darkT) + 24 * darkT - rimBand * 12);

        const idx = (py * S + px) * 4;
        pxData[idx] = Math.min(255, Math.max(0, rCol));
        pxData[idx + 1] = Math.min(255, Math.max(0, gCol));
        pxData[idx + 2] = Math.min(255, Math.max(0, bCol));
        pxData[idx + 3] = Math.round(alpha * 255);
      }
    }
    gCtx.putImageData(imgData, 0, 0);

    // Escorridos finos / filetes translúcidos âmbar saindo suavemente das bordas
    const tendrilCount = 6 + Math.floor(rand() * 5);
    for (let t = 0; t < tendrilCount; t++) {
      const host = lobes[t % lobes.length];
      const baseAng = rand() * Math.PI * 2;
      const startDist = (host.rx + host.ry) * 0.35 * S;
      let sx = host.cx * S + Math.cos(baseAng) * startDist;
      let sy = host.cy * S + Math.sin(baseAng) * startDist;
      const segs = 4 + Math.floor(rand() * 4);
      const stepLen = 3.2 + rand() * 4.5;
      let curAng = baseAng + (rand() - 0.5) * 0.45;
      let width = 1.6 + rand() * 1.8;

      for (let sg = 0; sg < segs; sg++) {
        curAng += (rand() - 0.5) * 0.55;
        const nx = sx + Math.cos(curAng) * stepLen;
        const ny = sy + Math.sin(curAng) * stepLen;
        if (Math.hypot(nx / S - 0.5, ny / S - 0.5) > 0.45) break;
        const fade = 1 - sg / segs;
        gCtx.strokeStyle =
          sg < 2
            ? `rgba(82, 56, 30, ${(0.44 * fade).toFixed(2)})`
            : `rgba(116, 94, 68, ${(0.32 * fade).toFixed(2)})`;
        gCtx.lineWidth = Math.max(0.6, width * fade);
        gCtx.lineCap = 'round';
        gCtx.beginPath();
        gCtx.moveTo(sx, sy);
        gCtx.lineTo(nx, ny);
        gCtx.stroke();
        sx = nx;
        sy = ny;
      }
    }

    // Respingos e micro-gotículas âmbar-acinzentadas suaves ao redor da mancha
    const dropletCount = 110 + Math.floor(rand() * 45);
    for (let d = 0; d < dropletCount; d++) {
      const host = lobes[d % lobes.length];
      const ang = rand() * Math.PI * 2;
      const distNorm = 0.06 + Math.pow(rand(), 0.72) * 0.25;
      const dx = host.cx * S + Math.cos(ang) * distNorm * S;
      const dy = host.cy * S + Math.sin(ang) * distNorm * S;
      if (Math.hypot(dx / S - 0.5, dy / S - 0.5) > 0.46) continue;

      const rad = 0.55 + Math.pow(rand(), 1.8) * 2.4;
      const stretch = 1.0 + rand() * 0.85;
      const dropAlpha = 0.16 + rand() * 0.42;
      const shade = rand();
      gCtx.fillStyle =
        shade < 0.48
          ? `rgba(76, 52, 28, ${dropAlpha.toFixed(2)})`
          : shade < 0.82
          ? `rgba(108, 82, 54, ${dropAlpha.toFixed(2)})`
          : `rgba(136, 122, 104, ${(dropAlpha * 0.72).toFixed(2)})`;
      gCtx.beginPath();
      gCtx.ellipse(dx, dy, rad * stretch, rad, ang, 0, Math.PI * 2);
      gCtx.fill();
    }

    // Textura de espuma alcalina emulsificada seguindo exatamente a silhueta da mancha
    const fCanvas = document.createElement('canvas');
    fCanvas.width = S;
    fCanvas.height = S;
    const fCtx = fCanvas.getContext('2d')!;
    const finalGreaseImg = gCtx.getImageData(0, 0, S, S).data;
    const foamImgData = fCtx.createImageData(S, S);
    const foamPx = foamImgData.data;

    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const idx = (py * S + px) * 4;
        const ga = finalGreaseImg[idx + 3] / 255;
        if (ga <= 0.04) continue;
        const bubNoise = valNoise((px / S) * 34.0, (py / S) * 34.0, seed + 307);
        const fAlpha = Math.min(0.88, smoothstep(0.04, 0.42, ga) * (0.45 + 0.55 * bubNoise));
        foamPx[idx] = 236;
        foamPx[idx + 1] = 253;
        foamPx[idx + 2] = 248;
        foamPx[idx + 3] = Math.round(fAlpha * 255);
      }
    }
    fCtx.putImageData(foamImgData, 0, 0);

    // Bolhas de espuma sobre as áreas onde existe gordura
    for (let b = 0; b < 240; b++) {
      const bx = Math.floor(rand() * S);
      const by = Math.floor(rand() * S);
      const ga = finalGreaseImg[(by * S + bx) * 4 + 3] / 255;
      if (ga < 0.14) continue;
      const br = 1.4 + rand() * 4.8;
      fCtx.fillStyle = `rgba(255, 255, 255, ${(0.35 + rand() * 0.45).toFixed(2)})`;
      fCtx.beginPath();
      fCtx.arc(bx, by, br, 0, Math.PI * 2);
      fCtx.fill();
      fCtx.strokeStyle = `rgba(153, 246, 228, ${(0.32 + rand() * 0.35).toFixed(2)})`;
      fCtx.lineWidth = 0.8;
      fCtx.stroke();
    }

    const greaseMap = new THREE.CanvasTexture(gCanvas);
    greaseMap.colorSpace = THREE.SRGBColorSpace;
    greaseMap.anisotropy = 8;
    greaseMap.minFilter = THREE.LinearMipmapLinearFilter;
    greaseMap.magFilter = THREE.LinearFilter;
    greaseMap.needsUpdate = true;

    const foamMap = new THREE.CanvasTexture(fCanvas);
    foamMap.colorSpace = THREE.SRGBColorSpace;
    foamMap.anisotropy = 8;
    foamMap.minFilter = THREE.LinearMipmapLinearFilter;
    foamMap.magFilter = THREE.LinearFilter;
    foamMap.needsUpdate = true;

    variants.push({ greaseMap, foamMap });
  }

  return variants;
}

export function generateMetallicOceanTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1024, 1024);
  bg.addColorStop(0, '#071b34');
  bg.addColorStop(0.35, '#0b3c68');
  bg.addColorStop(0.7, '#0284c7');
  bg.addColorStop(1, '#08203e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Pearlescent metallic mica waves
  for (let i = 0; i < 24; i++) {
    const cx = (i * 193 + 90) % 1024;
    const cy = (i * 277 + 60) % 1024;
    const r = 130 + (i % 6) * 48;
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
    if (i % 3 === 0) {
      g.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      g.addColorStop(0.55, 'rgba(14, 165, 233, 0.18)');
    } else if (i % 3 === 1) {
      g.addColorStop(0, 'rgba(186, 230, 253, 0.32)');
      g.addColorStop(0.5, 'rgba(2, 132, 199, 0.14)');
    } else {
      g.addColorStop(0, 'rgba(8, 47, 73, 0.50)');
      g.addColorStop(0.6, 'rgba(12, 74, 110, 0.20)');
    }
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
  }

  // Flowing silver-cyan metallic pigment ribbons
  for (let w = 0; w < 14; w++) {
    ctx.beginPath();
    const y0 = (w / 14) * 1024;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= 1024; x += 32) {
      const y =
        y0 +
        Math.sin(x * 0.009 + w * 0.8) * 54 +
        Math.cos(x * 0.021 - w * 1.1) * 24;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      w % 2 === 0
        ? 'rgba(125, 211, 252, 0.28)'
        : 'rgba(224, 242, 254, 0.18)';
    ctx.lineWidth = 4 + (w % 3) * 3;
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.3, 1.3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateRiverPebbles3DTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Deep riverbed substrate
  const bedGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
  bedGrad.addColorStop(0, '#1c252c');
  bedGrad.addColorStop(0.5, '#25323b');
  bedGrad.addColorStop(1, '#182228');
  ctx.fillStyle = bedGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Deterministic pseudo-random generator for clean, non-flickering 3D stones
  let seed = 48271;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const palettes = [
    ['#8d8273', '#5c5347', '#bdb2a2'], // Warm river granite
    ['#6c7882', '#424b54', '#9aa6b2'], // Blue-grey basalt
    ['#a3876a', '#6d5740', '#cbb499'], // Amber sandstone pebble
    ['#4b5358', '#272c30', '#778188'], // Dark slate stone
    ['#c2b9ac', '#877f74', '#e5dfd5'], // Quartz river cobble
  ];

  // Draw 220 layered 3D river pebbles with drop shadows, mineral speckles & wet highlights
  for (let i = 0; i < 220; i++) {
    const px = rand() * 1024;
    const py = rand() * 1024;
    const rx = 20 + rand() * 38;
    const ry = rx * (0.62 + rand() * 0.34);
    const rot = rand() * Math.PI;
    const pal = palettes[i % palettes.length];

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);

    // 3D depth cast shadow on riverbed
    ctx.fillStyle = 'rgba(6, 12, 16, 0.58)';
    ctx.beginPath();
    ctx.ellipse(6, 8, rx * 1.03, ry * 1.03, 0, 0, Math.PI * 2);
    ctx.fill();

    // Volumetric 3D stone body gradient
    const g = ctx.createRadialGradient(-rx * 0.28, -ry * 0.28, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, pal[2]);
    g.addColorStop(0.58, pal[0]);
    g.addColorStop(1, pal[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wet specular highlight under resin/water
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.32, -ry * 0.32, rx * 0.32, ry * 0.22, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Translucent crystal water stream tint & sun caustics encapsulated in epoxy
  const waterTint = ctx.createRadialGradient(512, 512, 100, 512, 512, 760);
  waterTint.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
  waterTint.addColorStop(0.6, 'rgba(20, 184, 166, 0.12)');
  waterTint.addColorStop(1, 'rgba(15, 118, 110, 0.18)');
  ctx.fillStyle = waterTint;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle caustic light net
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.24)';
  ctx.lineWidth = 2.2;
  for (let w = 0; w < 10; w++) {
    ctx.beginPath();
    const base = (w / 10) * 1024;
    ctx.moveTo(0, base);
    for (let x = 0; x <= 1024; x += 32) {
      ctx.lineTo(x, base + Math.sin(x * 0.015 + w) * 26);
    }
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.35, 1.35);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function generateGeometric3DFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 1024);

  // Isometric Escher/Cube 3D Optical Illusion Floor Pattern
  const r = 86;
  const dx = r * Math.sqrt(3);
  const dy = r * 1.5;

  const rows = Math.ceil(1024 / dy) + 2;
  const cols = Math.ceil(1024 / dx) + 2;

  for (let row = -1; row < rows; row++) {
    for (let col = -1; col < cols; col++) {
      const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
      const cy = row * dy;

      const pTop: [number, number] = [cx, cy - r];
      const pRightTop: [number, number] = [cx + dx * 0.5, cy - r * 0.5];
      const pRightBot: [number, number] = [cx + dx * 0.5, cy + r * 0.5];
      const pBot: [number, number] = [cx, cy + r];
      const pLeftBot: [number, number] = [cx - dx * 0.5, cy + r * 0.5];
      const pLeftTop: [number, number] = [cx - dx * 0.5, cy - r * 0.5];

      // Top diamond face (illuminated pearl/platinum)
      const topGrad = ctx.createLinearGradient(cx, cy - r, cx, cy);
      topGrad.addColorStop(0, '#f8fafc');
      topGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pLeftTop[0], pLeftTop[1]);
      ctx.lineTo(pTop[0], pTop[1]);
      ctx.lineTo(pRightTop[0], pRightTop[1]);
      ctx.closePath();
      ctx.fill();

      // Left vertical face (mid-tone cool slate with cyan metallic edge)
      const leftGrad = ctx.createLinearGradient(pLeftTop[0], cy - r * 0.5, cx, cy + r);
      leftGrad.addColorStop(0, '#475569');
      leftGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = leftGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pLeftTop[0], pLeftTop[1]);
      ctx.lineTo(pLeftBot[0], pLeftBot[1]);
      ctx.lineTo(pBot[0], pBot[1]);
      ctx.closePath();
      ctx.fill();

      // Right vertical face (deep shadow obsidian)
      const rightGrad = ctx.createLinearGradient(cx, cy, pRightBot[0], pBot[1]);
      rightGrad.addColorStop(0, '#1e293b');
      rightGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = rightGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pRightTop[0], pRightTop[1]);
      ctx.lineTo(pRightBot[0], pRightBot[1]);
      ctx.lineTo(pBot[0], pBot[1]);
      ctx.closePath();
      ctx.fill();

      // Inner 3D recessed core accent (gold / cyan architectural trim)
      ctx.strokeStyle = (row + col) % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(212, 175, 55, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pLeftTop[0], pLeftTop[1]);
      ctx.lineTo(cx, cy);
      ctx.lineTo(pRightTop[0], pRightTop[1]);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pBot[0], pBot[1]);
      ctx.stroke();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

