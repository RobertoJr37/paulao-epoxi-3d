export const STRICT_INTERACT_REACH_M = 1.15;
export const CLOSE_FLOOR_DROP_OFFSET_M = 0.45;
export const TRANSLUCENT_SELECT_OPACITY = 0.55;

export type HandSide = 'left' | 'right';
export type InteractHeightZone = 'high' | 'low';

export const BIMANUAL_ITEM_IDS: ReadonlySet<string> = new Set(['drill_mixer']);

export interface DualHandState {
  leftItemId: string | null;
  rightItemId: string | null;
  isBimanual: boolean;
}

export interface ProximityCandidate {
  id: string;
  label: string;
  shortLabel: string;
  dist: number;
  heightZone: InteractHeightZone;
  dot?: number;
}

export interface ProximitySelectorState {
  openHand: HandSide | null;
  candidates: ProximityCandidate[];
  highlightedIndex: number;
}

export interface DualHandSlotHudInfo {
  itemId: string | null;
  label: string | null;
  isBimanual: boolean;
}

export interface DualHandHudSnapshot {
  left: DualHandSlotHudInfo;
  right: DualHandSlotHudInfo;
  activeActionHand: HandSide | null;
  activeActionItemId: string | null;
  selector: ProximitySelectorState;
  nearbyCount: number;
  nearestCandidateLabel: string | null;
  nearestCandidateDist: number | null;
}

export function isBimanualItem(itemId: string | null | undefined): boolean {
  if (!itemId) return false;
  return BIMANUAL_ITEM_IDS.has(itemId);
}

export function createInitialDualHandState(): DualHandState {
  return {
    leftItemId: null,
    rightItemId: null,
    isBimanual: false,
  };
}

export function createClosedProximitySelector(): ProximitySelectorState {
  return {
    openHand: null,
    candidates: [],
    highlightedIndex: 0,
  };
}

export function createEmptyDualHandHudSnapshot(): DualHandHudSnapshot {
  return {
    left: { itemId: null, label: null, isBimanual: false },
    right: { itemId: null, label: null, isBimanual: false },
    activeActionHand: null,
    activeActionItemId: null,
    selector: createClosedProximitySelector(),
    nearbyCount: 0,
    nearestCandidateLabel: null,
    nearestCandidateDist: null,
  };
}

/**
 * Filtra estritamente candidatos dentro do alcance físico curto (<= 1.15m)
 * e ordena sempre do mais próximo possível para o mais distante (usando alinhamento frontal
 * apenas como critério de desempate em diferenças menores que 0.08m).
 */
export function filterStrictProximityCandidates<T extends { dist: number; dot?: number }>(
  candidates: readonly T[],
  maxReach: number = STRICT_INTERACT_REACH_M
): T[] {
  const effectiveMaxReach = Math.min(maxReach, STRICT_INTERACT_REACH_M);
  return candidates
    .filter((c) => Number.isFinite(c.dist) && c.dist >= 0 && c.dist <= effectiveMaxReach + 1e-6)
    .sort((a, b) => {
      if (Math.abs(a.dist - b.dist) > 0.08) {
        return a.dist - b.dist;
      }
      return (b.dot ?? 0) - (a.dot ?? 0);
    });
}

/**
 * Regra de gatilho R2:
 * - Usa o item da Mão Direita quando ocupada.
 * - Faz fallback automático para a Mão Esquerda se a Mão Direita estiver livre.
 */
export function resolveActiveActionItem(hands: DualHandState): {
  hand: HandSide | null;
  itemId: string | null;
} {
  if (hands.rightItemId === 'estilete') {
    return { hand: 'right', itemId: 'estilete' };
  }
  if (hands.leftItemId === 'estilete') {
    return { hand: 'left', itemId: 'estilete' };
  }
  if (hands.rightItemId) {
    return { hand: 'right', itemId: hands.rightItemId };
  }
  if (hands.leftItemId) {
    return { hand: 'left', itemId: hands.leftItemId };
  }
  return { hand: null, itemId: null };
}

/**
 * Aplica equipamento de um item na mão solicitada (ou em ambas se for ferramenta bimanual).
 * Retorna o próximo estado e a lista de itens eventualmente deslocados que precisam ser soltos/recolocados.
 */
export function applyEquipToHand(
  hands: DualHandState,
  hand: HandSide,
  itemId: string
): { next: DualHandState; displacedItemIds: string[] } {
  const displaced: string[] = [];

  if (isBimanualItem(itemId)) {
    if (hands.leftItemId && hands.leftItemId !== itemId) {
      displaced.push(hands.leftItemId);
    }
    if (
      hands.rightItemId &&
      hands.rightItemId !== itemId &&
      !displaced.includes(hands.rightItemId)
    ) {
      displaced.push(hands.rightItemId);
    }
    return {
      next: {
        leftItemId: itemId,
        rightItemId: itemId,
        isBimanual: true,
      },
      displacedItemIds: displaced,
    };
  }

  // Se estava segurando ferramenta bimanual, precisa liberar ambas as mãos antes de segurar item unilateral
  let nextLeft = hands.leftItemId;
  let nextRight = hands.rightItemId;
  if (hands.isBimanual) {
    if (hands.rightItemId && hands.rightItemId !== itemId) {
      displaced.push(hands.rightItemId);
    } else if (hands.leftItemId && hands.leftItemId !== itemId) {
      displaced.push(hands.leftItemId);
    }
    nextLeft = null;
    nextRight = null;
  }

  if (hand === 'left') {
    if (nextLeft && nextLeft !== itemId) {
      displaced.push(nextLeft);
    }
    // Se o mesmo item já estava na direita, transfere para a esquerda
    if (nextRight === itemId) {
      nextRight = null;
    }
    nextLeft = itemId;
  } else {
    if (nextRight && nextRight !== itemId) {
      displaced.push(nextRight);
    }
    // Se o mesmo item já estava na esquerda, transfere para a direita
    if (nextLeft === itemId) {
      nextLeft = null;
    }
    nextRight = itemId;
  }

  return {
    next: {
      leftItemId: nextLeft,
      rightItemId: nextRight,
      isBimanual: false,
    },
    displacedItemIds: displaced,
  };
}

/**
 * Libera a mão solicitada (ou ambas se o item atual for bimanual).
 */
export function applyClearHand(
  hands: DualHandState,
  hand: HandSide
): { next: DualHandState; clearedItemId: string | null } {
  if (hands.isBimanual) {
    const cleared = hands.rightItemId ?? hands.leftItemId;
    return {
      next: createInitialDualHandState(),
      clearedItemId: cleared,
    };
  }
  if (hand === 'left') {
    return {
      next: {
        leftItemId: null,
        rightItemId: hands.rightItemId,
        isBimanual: false,
      },
      clearedItemId: hands.leftItemId,
    };
  }
  return {
    next: {
      leftItemId: hands.leftItemId,
      rightItemId: null,
      isBimanual: false,
    },
    clearedItemId: hands.rightItemId,
  };
}

/**
 * Atualiza o estado do seletor sob demanda (L1 = Esquerda, R1 = Direita).
 * - Só ativa quando há ambiguidade real (>= 2 itens dentro de <= 1.15m).
 * - Se houver 0 ou apenas 1 item próximo (sem ambiguidade), nunca abre e retorna fechado.
 * - Toques repetidos no mesmo gatilho alternam ciclicamente os itens próximos (destacando o 3D translúcido).
 */
export function stepProximitySelector(
  prev: ProximitySelectorState,
  hand: HandSide,
  nearbyCandidates: readonly ProximityCandidate[]
): ProximitySelectorState {
  const valid = filterStrictProximityCandidates(nearbyCandidates, STRICT_INTERACT_REACH_M);
  if (valid.length < 2) {
    return createClosedProximitySelector();
  }

  if (prev.openHand === hand && prev.candidates.length > 0) {
    const prevId = prev.candidates[prev.highlightedIndex]?.id;
    const prevIdxInValid = prevId ? valid.findIndex((c) => c.id === prevId) : -1;
    const nextIdx =
      prevIdxInValid >= 0 ? (prevIdxInValid + 1) % valid.length : 0;
    return {
      openHand: hand,
      candidates: valid,
      highlightedIndex: nextIdx,
    };
  }

  return {
    openHand: hand,
    candidates: valid,
    highlightedIndex: 0,
  };
}

/**
 * Escolhe o candidato mais próximo dentro de <= 1.15m na faixa de altura solicitada (alto/baixo).
 */
export function pickBestCandidateForHeight(
  candidates: readonly ProximityCandidate[],
  heightZone: InteractHeightZone
): ProximityCandidate | null {
  const valid = filterStrictProximityCandidates(candidates, STRICT_INTERACT_REACH_M);
  return valid.find((c) => c.heightZone === heightZone) ?? null;
}

/**
 * Auto-preenchimento das 2 mãos ao pegar item pequeno/médio (□/E ou ✕/F):
 * - Mão Direita primeiro; se já estiver ocupada, vai automaticamente para Mão Esquerda.
 * - Retorna null se o item atual for bimanual ou ambas as mãos já estiverem ocupadas.
 */
export function resolveAutoFillPickupHand(hands: DualHandState): HandSide | null {
  if (hands.isBimanual) return null;
  if (!hands.rightItemId) return 'right';
  if (!hands.leftItemId) return 'left';
  return null;
}

/**
 * Soltar / guardar item (△/Q alto, ○/G baixo), 1 item por aperto:
 * - Ordem: Mão Esquerda primeiro (ou bimanual), depois Mão Direita.
 */
export function resolveAutoDropHand(hands: DualHandState): HandSide | null {
  if (hands.isBimanual) return 'right';
  if (hands.leftItemId) return 'left';
  if (hands.rightItemId) return 'right';
  return null;
}

/**
 * Valida se o Paulão pode iniciar transporte de equipamento pesado (R1 / R):
 * ambas as mãos precisam estar livres para segurar/empurrar com segurança.
 */
export function canStartHeavyTransport(hands: DualHandState): {
  allowed: boolean;
  reason: string | null;
} {
  if (hands.isBimanual || hands.leftItemId || hands.rightItemId) {
    return {
      allowed: false,
      reason: 'Solte os itens das mãos para transportar',
    };
  }
  return { allowed: true, reason: null };
}

/**
 * Saca ou guarda o estilete do bolso direito do Paulão (L1 / [1]):
 * - Se já estiver na mão direita ou esquerda, guarda de volta no bolso.
 * - Caso contrário, coloca na Mão Direita (ou Esquerda se a Direita estiver ocupada).
 * - Se ambas as mãos estiverem ocupadas (ou item bimanual), bloqueia e orienta o jogador.
 */
export function togglePocketEstileteState(hands: DualHandState): {
  next: DualHandState;
  action: 'drawn' | 'sheathed' | 'blocked';
  hand: HandSide | null;
  message: string | null;
} {
  if (hands.leftItemId === 'estilete') {
    return {
      next: applyClearHand(hands, 'left').next,
      action: 'sheathed',
      hand: 'left',
      message: '🔪 Estilete guardado no bolso.',
    };
  }
  if (hands.rightItemId === 'estilete') {
    return {
      next: applyClearHand(hands, 'right').next,
      action: 'sheathed',
      hand: 'right',
      message: '🔪 Estilete guardado no bolso.',
    };
  }
  const targetHand = resolveAutoFillPickupHand(hands);
  if (!targetHand) {
    return {
      next: hands,
      action: 'blocked',
      hand: null,
      message: 'Libere uma mão para sacar o estilete',
    };
  }
  const equipped = applyEquipToHand(hands, targetHand, 'estilete');
  return {
    next: equipped.next,
    action: 'drawn',
    hand: targetHand,
    message: '🔪 Estilete sacado do bolso! [R2 / Clique] para cortar.',
  };
}

