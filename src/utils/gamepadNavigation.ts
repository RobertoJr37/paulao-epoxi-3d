import { PS4_BUTTONS } from './gamepadController.ts';

export type NavDirection = 'up' | 'down' | 'left' | 'right';

export interface NavRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
}

export interface GridNavItem {
  row: number;
  col: number;
  cx?: number;
  cy?: number;
}

/**
 * Gate centralizado para processar o acionamento do botão Start (OPTIONS)
 * com cooldown mínimo e exigência estrita de liberação prévia do botão.
 */
export class StartButtonGate {
  private lastToggleAtMs = 0;
  private hasReleased = true;
  private readonly cooldownMs: number;

  constructor(cooldownMs = 300) {
    this.cooldownMs = cooldownMs;
  }

  /**
   * Processa o estado atual do botão Start.
   * Retorna true APENAS quando o botão for pressionado após ter sido totalmente
   * solto e após o término do cooldown de 300ms.
   */
  public handleStartPress(isHeld: boolean, nowMs = performance.now()): boolean {
    if (!isHeld) {
      this.hasReleased = true;
      return false;
    }

    if (this.hasReleased && nowMs - this.lastToggleAtMs >= this.cooldownMs) {
      this.hasReleased = false;
      this.lastToggleAtMs = nowMs;
      return true;
    }

    return false;
  }

  /**
   * Notifica que o estado de pausa/menu foi alterado externamente (ex.: via clique de mouse no botão 'Retomar Obra' ou ESC),
   * reiniciando a exigência de liberação e o cooldown para evitar reaberturas acidentais.
   */
  public notifyToggle(nowMs = performance.now()): void {
    this.hasReleased = false;
    this.lastToggleAtMs = nowMs;
  }

  public reset(): void {
    this.hasReleased = true;
    this.lastToggleAtMs = 0;
  }

  public isReady(nowMs = performance.now()): boolean {
    return this.hasReleased && nowMs - this.lastToggleAtMs >= this.cooldownMs;
  }
}

export const globalStartButtonGate = new StartButtonGate(300);

/**
 * Navegação em grade 2D estrita por linhas e colunas.
 * - Esquerda / Direita: alterna APENAS entre os itens da linha atual (com wrap circular dentro da linha).
 * - Cima / Baixo: move o foco entre as linhas da grade, selecionando a coluna mais próxima.
 */
export function findNext2DGridFocusIndex<T extends GridNavItem>(
  items: T[],
  currentIndex: number,
  dir: NavDirection
): number {
  const count = items.length;
  if (count === 0) return -1;
  if (count === 1) return 0;

  const safeIdx = currentIndex >= 0 && currentIndex < count ? currentIndex : 0;
  const current = items[safeIdx];
  const currentRow = current.row;
  const currentCol = current.col;

  const allRows = Array.from(new Set(items.map((it) => it.row))).sort((a, b) => a - b);
  const currentRowIdx = allRows.indexOf(currentRow);
  const validRowIdx = currentRowIdx >= 0 ? currentRowIdx : 0;

  if (dir === 'left' || dir === 'right') {
    // Filtra e ordena apenas os itens da linha atual
    const rowEntries = items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.row === currentRow)
      .sort((a, b) => a.item.col - b.item.col);

    if (rowEntries.length <= 1) return safeIdx;

    const currentPosInRow = rowEntries.findIndex(({ idx }) => idx === safeIdx);
    const safePos = currentPosInRow >= 0 ? currentPosInRow : 0;

    if (dir === 'right') {
      const nextPos = (safePos + 1) % rowEntries.length;
      return rowEntries[nextPos].idx;
    } else {
      const prevPos = (safePos - 1 + rowEntries.length) % rowEntries.length;
      return rowEntries[prevPos].idx;
    }
  }

  if (dir === 'up' || dir === 'down') {
    if (allRows.length <= 1) return safeIdx;

    let targetRow: number;
    if (dir === 'down') {
      targetRow = allRows[(validRowIdx + 1) % allRows.length];
    } else {
      targetRow = allRows[(validRowIdx - 1 + allRows.length) % allRows.length];
    }

    const targetRowEntries = items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.row === targetRow)
      .sort((a, b) => a.item.col - b.item.col);

    if (targetRowEntries.length === 0) return safeIdx;

    // Se houver coordenadas horizontais cx calculadas, prioriza a coluna mais próxima visualmente
    if (current.cx !== undefined) {
      let bestIdx = targetRowEntries[0].idx;
      let minDiff = Infinity;
      for (const entry of targetRowEntries) {
        if (entry.item.cx !== undefined) {
          const diff = Math.abs(entry.item.cx - current.cx);
          if (diff < minDiff) {
            minDiff = diff;
            bestIdx = entry.idx;
          }
        }
      }
      return bestIdx;
    }

    // Mapeamento proporcional de coluna (ex.: Linha 0 [2 itens] <-> Linha 1 [3 itens])
    const currentRowCount = items.filter((it) => it.row === currentRow).length;
    const ratio = currentCol / Math.max(1, currentRowCount - 1);
    const targetCol = Math.round(ratio * (targetRowEntries.length - 1));
    const clampedCol = Math.max(0, Math.min(targetRowEntries.length - 1, targetCol));
    return targetRowEntries[clampedCol].idx;
  }

  return safeIdx;
}

/**
 * Navegação espacial livre para modais/painéis sem grade explícita.
 */
export function findNextSpatialFocusIndex(
  rects: NavRect[],
  currentIndex: number,
  dir: NavDirection
): number {
  const count = rects.length;
  if (count === 0) return -1;
  if (count === 1) return 0;

  const safeIdx = currentIndex >= 0 && currentIndex < count ? currentIndex : 0;
  const cur = rects[safeIdx];

  const dirX = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
  const dirY = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;

  let bestIdx = -1;
  let bestScore = Infinity;

  for (let i = 0; i < count; i++) {
    if (i === safeIdx) continue;
    const cand = rects[i];
    const dx = cand.cx - cur.cx;
    const dy = cand.cy - cur.cy;
    const primary = dx * dirX + dy * dirY;
    if (primary <= 4) continue;

    const perp = Math.abs(dirX !== 0 ? dy : dx);
    const score = primary + perp * 2.25;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  if (bestIdx >= 0) {
    return bestIdx;
  }

  // Wrap-around suave na mesma direção quando chegar à borda
  if (dir === 'down' || dir === 'right') {
    return (safeIdx + 1) % count;
  }
  return (safeIdx - 1 + count) % count;
}

export function resolveMenuGamepadDirection(
  buttons: ReadonlyArray<{ pressed?: boolean; value?: number } | undefined>,
  axes: ReadonlyArray<number>,
  stickThreshold = 0.48
): NavDirection | null {
  if (buttons[PS4_BUTTONS.DPAD_UP]?.pressed) return 'up';
  if (buttons[PS4_BUTTONS.DPAD_DOWN]?.pressed) return 'down';
  if (buttons[PS4_BUTTONS.DPAD_LEFT]?.pressed) return 'left';
  if (buttons[PS4_BUTTONS.DPAD_RIGHT]?.pressed) return 'right';

  const ax = Number.isFinite(axes[0]) ? axes[0] : 0;
  const ay = Number.isFinite(axes[1]) ? axes[1] : 0;
  const absX = Math.abs(ax);
  const absY = Math.abs(ay);
  if (absX < stickThreshold && absY < stickThreshold) {
    return null;
  }
  if (absY >= absX) {
    return ay < 0 ? 'up' : 'down';
  }
  return ax < 0 ? 'left' : 'right';
}
