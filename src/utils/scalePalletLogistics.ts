export type ScaleRatioStatus = 'idle' | 'pouring' | 'ideal' | 'over';

export interface ScaleLcdPalette {
  bgTop: string;
  bgBottom: string;
  border: string;
  glow: string;
  textPrimary: string;
  textSecondary: string;
  badgeBg: string;
  badgeText: string;
  barTrack: string;
  barFill: string;
  statusBannerBg: string;
  statusBannerText: string;
}

export interface FormattedScaleWeight {
  value: string;
  unit: 'g' | 'kg';
  fullText: string;
}

export interface ScaleLcdInput {
  displayKg: number;
  grossKg: number;
  resinKg: number;
  catalystKg: number;
  resinTargetKg: number;
  catalystTargetKg: number;
  totalTargetKg: number;
  isTared: boolean;
  isBucketOnScale: boolean;
  activeComponent: 'A' | 'B' | null;
  isPouring: boolean;
  isCompleted2to1: boolean;
  activeGallonARemainingKg?: number;
  activeGallonBRemainingKg?: number;
}

export interface ScaleLcdState {
  status: ScaleRatioStatus;
  palette: ScaleLcdPalette;
  weight: FormattedScaleWeight;
  tareActive: boolean;
  ratioHeadline: string;
  subReadout: string;
  targetReadout: string;
  progressRatio: number;
  idealBandMinRatio: number;
  idealBandMaxRatio: number;
  ratio2to1Label: string;
}

export const JOBSITE_AREA_M2 = 45;
export const EPOXY_CONSUMPTION_KG_PER_M2 = 1.2;
export const GALLON_A_CAPACITY_KG = 12;
export const GALLON_B_CAPACITY_KG = 6;
export const EMPTY_GALLON_THRESHOLD_KG = 0.05;

export const SCALE_WEIGHING_CAMERA_LOCAL = {
  // Posição em espaço local do digitalScaleGroup (frente da balança = +Z local, voltada ao operador)
  // Enquadra o visor LCD iluminado com folga acima do rodapé discreto e o balde/jato de despejo acima
  eye: { x: 0.03, y: 0.45, z: 1.04 },
  target: { x: 0.0, y: 0.16, z: 0.14 },
  fov: 42,
  near: 0.04,
} as const;

const LCD_PALETTES: Record<ScaleRatioStatus, ScaleLcdPalette> = {
  idle: {
    bgTop: '#082036',
    bgBottom: '#0d3152',
    border: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.35)',
    textPrimary: '#e0f2fe',
    textSecondary: '#7dd3fc',
    badgeBg: '#0284c7',
    badgeText: '#f0f9ff',
    barTrack: 'rgba(125, 211, 252, 0.18)',
    barFill: '#38bdf8',
    statusBannerBg: 'rgba(14, 165, 233, 0.22)',
    statusBannerText: '#bae6fd',
  },
  pouring: {
    bgTop: '#2c1b06',
    bgBottom: '#422808',
    border: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.40)',
    textPrimary: '#fef3c7',
    textSecondary: '#fcd34d',
    badgeBg: '#d97706',
    badgeText: '#fffbeb',
    barTrack: 'rgba(251, 191, 36, 0.20)',
    barFill: '#f59e0b',
    statusBannerBg: 'rgba(245, 158, 11, 0.24)',
    statusBannerText: '#fde68a',
  },
  ideal: {
    bgTop: '#052e1e',
    bgBottom: '#064e3b',
    border: '#10b981',
    glow: 'rgba(16, 185, 129, 0.48)',
    textPrimary: '#d1fae5',
    textSecondary: '#6ee7b7',
    badgeBg: '#059669',
    badgeText: '#ecfdf5',
    barTrack: 'rgba(110, 231, 183, 0.22)',
    barFill: '#10b981',
    statusBannerBg: 'rgba(16, 185, 129, 0.28)',
    statusBannerText: '#a7f3d0',
  },
  over: {
    bgTop: '#3b0a12',
    bgBottom: '#570d1a',
    border: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.50)',
    textPrimary: '#ffe4e6',
    textSecondary: '#fda4af',
    badgeBg: '#dc2626',
    badgeText: '#fff1f2',
    barTrack: 'rgba(253, 164, 175, 0.22)',
    barFill: '#ef4444',
    statusBannerBg: 'rgba(239, 68, 68, 0.30)',
    statusBannerText: '#fecdd3',
  },
};

export function formatScaleWeight(kgInput: number): FormattedScaleWeight {
  const safeKg = Math.max(0, Number.isFinite(kgInput) ? kgInput : 0);
  if (safeKg < 1.0) {
    const grams = Math.round(safeKg * 1000);
    return {
      value: String(grams),
      unit: 'g',
      fullText: `${grams} g`,
    };
  }
  const formatted = safeKg < 10 ? safeKg.toFixed(2) : safeKg.toFixed(2);
  return {
    value: formatted,
    unit: 'kg',
    fullText: `${formatted} kg`,
  };
}

export function computeScaleLcdState(input: ScaleLcdInput): ScaleLcdState {
  const displayKg = Math.max(0, Number.isFinite(input.displayKg) ? input.displayKg : 0);
  const grossKg = Math.max(0, Number.isFinite(input.grossKg) ? input.grossKg : 0);
  const resinKg = Math.max(0, Number.isFinite(input.resinKg) ? input.resinKg : 0);
  const catalystKg = Math.max(0, Number.isFinite(input.catalystKg) ? input.catalystKg : 0);
  const resinTarget = Math.max(0.05, input.resinTargetKg);
  const catalystTarget = Math.max(0.025, input.catalystTargetKg);
  const totalTarget = Math.max(0.075, input.totalTargetKg);
  const isSmallMeasuredBatch = resinTarget < 10;

  const weight = formatScaleWeight(displayKg);
  const formatTargetQty = (val: number) =>
    val < 1 ? formatScaleWeight(val).fullText : `${val.toFixed(1)}kg`;
  const subReadout = isSmallMeasuredBatch
    ? `A ${formatScaleWeight(resinKg).fullText}/${formatTargetQty(resinTarget)} • B ${formatScaleWeight(catalystKg).fullText}/${formatTargetQty(catalystTarget)}`
    : `A ${resinKg.toFixed(1)}/${resinTarget.toFixed(1)}kg  •  B ${catalystKg.toFixed(1)}/${catalystTarget.toFixed(1)}kg`;
  const totalLabel = totalTarget < 1 ? formatScaleWeight(totalTarget).fullText : `${totalTarget.toFixed(1)} kg`;

  if (!input.isBucketOnScale) {
    return {
      status: 'idle',
      palette: LCD_PALETTES.idle,
      weight,
      tareActive: input.isTared,
      ratioHeadline: 'POSICIONE O BALDE NA BALANÇA',
      subReadout,
      targetReadout: `META 2:1 • ${totalLabel}`,
      progressRatio: 0,
      idealBandMinRatio: 0.85,
      idealBandMaxRatio: 0.97,
      ratio2to1Label: '2:1 AGUARDANDO',
    };
  }

  const resinTol = isSmallMeasuredBatch ? Math.max(0.05, resinTarget * 0.12) : 1.5;
  const catalystTol = isSmallMeasuredBatch ? Math.max(0.025, catalystTarget * 0.12) : 0.5;
  const totalOverTol = isSmallMeasuredBatch ? Math.max(0.04, totalTarget * 0.08) : 0.5;
  const totalUnderTol = isSmallMeasuredBatch ? Math.max(0.06, totalTarget * 0.12) : 1.5;

  const resinMin = Math.max(0.03, resinTarget - resinTol);
  const resinMax = resinTarget + resinTol;
  const totalMin = Math.max(resinTarget + 0.02, totalTarget - totalUnderTol);
  const totalMax = totalTarget + totalOverTol;

  const isStepB =
    input.activeComponent === 'B' ||
    (catalystKg > (isSmallMeasuredBatch ? 0.008 : 0.05) && input.activeComponent !== 'A');

  let status: ScaleRatioStatus = 'idle';
  let ratioHeadline = 'PRONTA • SEGURE [A] RESINA';
  let ratio2to1Label = 'PROPORÇÃO 2:1';
  let targetReadout = `META A: ${formatTargetQty(resinTarget)}`;
  let progressRatio = 0;
  let idealBandMinRatio = 0.80;
  let idealBandMaxRatio = 0.96;

  if (input.isCompleted2to1 && grossKg <= totalMax + 0.05) {
    status = 'ideal';
    ratioHeadline = '2:1 EXATO • PRONTO P/ MISTURAR';
    ratio2to1Label = '2:1 OK';
    targetReadout = `TOTAL ${totalLabel} (2:1)`;
    progressRatio = 1;
    const pad = Math.max(0.15, Math.min(1.5, totalTarget * 0.25));
    idealBandMinRatio = totalMin / (totalTarget + pad);
    idealBandMaxRatio = totalMax / (totalTarget + pad);
  } else if (isStepB) {
    const stepTarget = input.isTared ? catalystTarget : totalTarget;
    const stepValue = input.isTared ? catalystKg : resinKg + catalystKg;
    const stepMin = input.isTared
      ? Math.max(0.02, catalystTarget - (isSmallMeasuredBatch ? catalystTol : 1.5))
      : totalMin;
    const stepMax = input.isTared ? catalystTarget + catalystTol : totalMax;
    const barPad = isSmallMeasuredBatch ? Math.max(0.15, stepTarget * 0.3) : 1.5;
    const barCeiling = stepTarget + barPad;

    const catLabel = catalystTarget < 1 ? formatScaleWeight(catalystTarget).fullText : `${catalystTarget.toFixed(1)} kg`;
    targetReadout = input.isTared
      ? `META B (+TARA): ${catLabel}`
      : `META TOTAL 2:1: ${totalLabel}`;
    progressRatio = Math.max(0, Math.min(1.15, stepValue / barCeiling));
    idealBandMinRatio = Math.max(0.05, Math.min(0.95, stepMin / barCeiling));
    idealBandMaxRatio = Math.max(idealBandMinRatio + 0.04, Math.min(0.99, stepMax / barCeiling));

    if (stepValue > stepMax) {
      status = 'over';
      ratioHeadline = 'EXCESSO DE COMP. B (> 2:1)';
      ratio2to1Label = 'EXCESSO B';
    } else if (stepValue >= stepMin && stepValue <= stepMax) {
      status = 'ideal';
      ratioHeadline = '2:1 EXATO • PRONTO P/ MISTURAR';
      ratio2to1Label = '2:1 EXATO';
    } else if (input.isPouring || stepValue > (isSmallMeasuredBatch ? 0.008 : 0.05)) {
      status = 'pouring';
      ratioHeadline = input.isPouring
        ? 'DESPEJANDO COMP. B (2:1)...'
        : 'ABAIXO DA MEDIDA • SEGURE [B]';
      ratio2to1Label = 'COMP. B';
    } else {
      status = 'idle';
      ratioHeadline = input.isTared
        ? `TARA ATIVA • SEGURE [B] (+${catLabel})`
        : 'APERTE [T] TARA • SEGURE [B]';
      ratio2to1Label = 'AGUARD. B';
    }
  } else {
    const barPad = isSmallMeasuredBatch ? Math.max(0.2, resinTarget * 0.3) : 2.0;
    const barCeiling = resinTarget + barPad;
    const resinLabel = resinTarget < 1 ? formatScaleWeight(resinTarget).fullText : `${resinTarget.toFixed(1)} kg`;
    targetReadout = `META A (2 PARTES): ${resinLabel}`;
    progressRatio = Math.max(0, Math.min(1.15, resinKg / barCeiling));
    idealBandMinRatio = Math.max(0.05, Math.min(0.95, resinMin / barCeiling));
    idealBandMaxRatio = Math.max(idealBandMinRatio + 0.04, Math.min(0.99, resinMax / barCeiling));

    if (resinKg > resinMax) {
      status = 'over';
      ratioHeadline = 'EXCESSO DE RESINA A!';
      ratio2to1Label = 'EXCESSO A';
    } else if (resinKg >= resinMin && resinKg <= resinMax) {
      status = 'ideal';
      ratioHeadline = 'RESINA A OK • [T] TARA + [B]';
      ratio2to1Label = 'COMP. A OK';
    } else if (input.isPouring || resinKg > (isSmallMeasuredBatch ? 0.008 : 0.05)) {
      status = 'pouring';
      ratioHeadline = input.isPouring
        ? 'DESPEJANDO RESINA A...'
        : 'ABAIXO DA MEDIDA • SEGURE [A]';
      ratio2to1Label = 'COMP. A';
    } else {
      status = 'idle';
      ratioHeadline = 'PRONTA • SEGURE [A] RESINA';
      ratio2to1Label = '2:1 PRONTA';
    }
  }

  return {
    status,
    palette: LCD_PALETTES[status],
    weight,
    tareActive: input.isTared,
    ratioHeadline,
    subReadout,
    targetReadout,
    progressRatio,
    idealBandMinRatio,
    idealBandMaxRatio,
    ratio2to1Label,
  };
}

export interface PalletGallonSlot {
  id: string;
  component: 'A' | 'B';
  row: number;
  col: number;
  capacityKg: number;
  remainingKg: number;
  taken: boolean;
}

export interface JobsiteLogisticsState {
  areaM2: number;
  activeAKg: number;
  activeBKg: number;
  activeAEmpty: boolean;
  activeBEmpty: boolean;
  palletSlots: PalletGallonSlot[];
}

export function createInitial45m2LogisticsState(): JobsiteLogisticsState {
  // 45 m² a ~1.2 kg/m² = 54 kg de consumo base em proporção 2:1 (36 kg A + 18 kg B).
  // Palete carrega 3 galões Comp. A (12 kg cada = 36 kg) + 3 galões Comp. B (6 kg cada = 18 kg) = 54 kg no palete,
  // além de 1 galão A (12 kg) e 1 galão B (6 kg) já ativos na bancada para a 1ª batida (margem técnica de obra).
  const palletSlots: PalletGallonSlot[] = [
    { id: 'pallet_A_1', component: 'A', row: 0, col: 0, capacityKg: GALLON_A_CAPACITY_KG, remainingKg: GALLON_A_CAPACITY_KG, taken: false },
    { id: 'pallet_A_2', component: 'A', row: 0, col: 1, capacityKg: GALLON_A_CAPACITY_KG, remainingKg: GALLON_A_CAPACITY_KG, taken: false },
    { id: 'pallet_A_3', component: 'A', row: 0, col: 2, capacityKg: GALLON_A_CAPACITY_KG, remainingKg: GALLON_A_CAPACITY_KG, taken: false },
    { id: 'pallet_B_1', component: 'B', row: 1, col: 0, capacityKg: GALLON_B_CAPACITY_KG, remainingKg: GALLON_B_CAPACITY_KG, taken: false },
    { id: 'pallet_B_2', component: 'B', row: 1, col: 1, capacityKg: GALLON_B_CAPACITY_KG, remainingKg: GALLON_B_CAPACITY_KG, taken: false },
    { id: 'pallet_B_3', component: 'B', row: 1, col: 2, capacityKg: GALLON_B_CAPACITY_KG, remainingKg: GALLON_B_CAPACITY_KG, taken: false },
  ];

  return {
    areaM2: JOBSITE_AREA_M2,
    activeAKg: GALLON_A_CAPACITY_KG,
    activeBKg: GALLON_B_CAPACITY_KG,
    activeAEmpty: false,
    activeBEmpty: false,
    palletSlots,
  };
}

export interface ConsumeGallonResult {
  actualConsumedKg: number;
  remainingKg: number;
  justEmptied: boolean;
  isEmpty: boolean;
}

export function consumeActiveGallon(
  state: JobsiteLogisticsState,
  component: 'A' | 'B',
  requestedDeltaKg: number
): ConsumeGallonResult {
  const delta = Math.max(0, Number.isFinite(requestedDeltaKg) ? requestedDeltaKg : 0);
  if (component === 'A') {
    const wasEmpty = state.activeAEmpty || state.activeAKg <= EMPTY_GALLON_THRESHOLD_KG;
    if (wasEmpty) {
      state.activeAKg = 0;
      state.activeAEmpty = true;
      return { actualConsumedKg: 0, remainingKg: 0, justEmptied: false, isEmpty: true };
    }
    const actual = Math.min(state.activeAKg, delta);
    state.activeAKg = Math.max(0, Number((state.activeAKg - actual).toFixed(4)));
    const isNowEmpty = state.activeAKg <= EMPTY_GALLON_THRESHOLD_KG;
    if (isNowEmpty) {
      state.activeAKg = 0;
      state.activeAEmpty = true;
    }
    return {
      actualConsumedKg: actual,
      remainingKg: state.activeAKg,
      justEmptied: !wasEmpty && isNowEmpty,
      isEmpty: isNowEmpty,
    };
  }

  const wasEmpty = state.activeBEmpty || state.activeBKg <= EMPTY_GALLON_THRESHOLD_KG;
  if (wasEmpty) {
    state.activeBKg = 0;
    state.activeBEmpty = true;
    return { actualConsumedKg: 0, remainingKg: 0, justEmptied: false, isEmpty: true };
  }
  const actual = Math.min(state.activeBKg, delta);
  state.activeBKg = Math.max(0, Number((state.activeBKg - actual).toFixed(4)));
  const isNowEmpty = state.activeBKg <= EMPTY_GALLON_THRESHOLD_KG;
  if (isNowEmpty) {
    state.activeBKg = 0;
    state.activeBEmpty = true;
  }
  return {
    actualConsumedKg: actual,
    remainingKg: state.activeBKg,
    justEmptied: !wasEmpty && isNowEmpty,
    isEmpty: isNowEmpty,
  };
}

export interface TakeFromPalletResult {
  success: boolean;
  component: 'A' | 'B' | null;
  takenSlotId: string | null;
  remainingAOnPallet: number;
  remainingBOnPallet: number;
  message: string;
}

export function takeGallonFromPallet(
  state: JobsiteLogisticsState,
  preferredComponent?: 'A' | 'B' | null,
  specificSlotId?: string | null
): TakeFromPalletResult {
  const countRemaining = (comp: 'A' | 'B') =>
    state.palletSlots.filter((s) => s.component === comp && !s.taken).length;

  let slot: PalletGallonSlot | undefined;
  if (specificSlotId) {
    slot = state.palletSlots.find((s) => s.id === specificSlotId && !s.taken);
  }

  let targetComp: 'A' | 'B' | null = slot?.component ?? preferredComponent ?? null;
  if (!targetComp) {
    if (state.activeAEmpty && countRemaining('A') > 0) {
      targetComp = 'A';
    } else if (state.activeBEmpty && countRemaining('B') > 0) {
      targetComp = 'B';
    } else {
      const ratioA = state.activeAKg / GALLON_A_CAPACITY_KG;
      const ratioB = state.activeBKg / GALLON_B_CAPACITY_KG;
      if (ratioA <= ratioB && countRemaining('A') > 0) {
        targetComp = 'A';
      } else if (countRemaining('B') > 0) {
        targetComp = 'B';
      } else if (countRemaining('A') > 0) {
        targetComp = 'A';
      }
    }
  }

  if (!slot && targetComp) {
    slot = state.palletSlots.find((s) => s.component === targetComp && !s.taken);
  }

  if (!slot) {
    const compName =
      targetComp === 'A'
        ? 'Resina Comp. A'
        : targetComp === 'B'
          ? 'Endurecedor Comp. B'
          : 'insumos';
    return {
      success: false,
      component: targetComp,
      takenSlotId: null,
      remainingAOnPallet: countRemaining('A'),
      remainingBOnPallet: countRemaining('B'),
      message: `Palete sem galões restantes de ${compName}!`,
    };
  }

  slot.taken = true;
  slot.remainingKg = 0;

  if (slot.component === 'A') {
    state.activeAKg = GALLON_A_CAPACITY_KG;
    state.activeAEmpty = false;
  } else {
    state.activeBKg = GALLON_B_CAPACITY_KG;
    state.activeBEmpty = false;
  }

  const remA = countRemaining('A');
  const remB = countRemaining('B');
  const label =
    slot.component === 'A'
      ? `Resina Comp. A (${GALLON_A_CAPACITY_KG} kg)`
      : `Endurecedor Comp. B (${GALLON_B_CAPACITY_KG} kg)`;

  return {
    success: true,
    component: slot.component,
    takenSlotId: slot.id,
    remainingAOnPallet: remA,
    remainingBOnPallet: remB,
    message: `📦 Novo galão de ${label} reposto na bancada! Estoque no palete: ${remA}× A • ${remB}× B.`,
  };
}

export interface LogisticsSummary {
  areaM2: number;
  palletRemainingA: number;
  palletRemainingB: number;
  palletTotalKg: number;
  totalAvailableKg: number;
  coverageM2Remaining: number;
  activeAPct: number;
  activeBPct: number;
  needsRefillA: boolean;
  needsRefillB: boolean;
}

export function getLogisticsSummary(state: JobsiteLogisticsState): LogisticsSummary {
  const palletRemainingA = state.palletSlots.filter((s) => s.component === 'A' && !s.taken).length;
  const palletRemainingB = state.palletSlots.filter((s) => s.component === 'B' && !s.taken).length;
  const palletTotalKg =
    palletRemainingA * GALLON_A_CAPACITY_KG + palletRemainingB * GALLON_B_CAPACITY_KG;
  const totalAvailableKg = Number((palletTotalKg + state.activeAKg + state.activeBKg).toFixed(2));
  const coverageM2Remaining = Math.round(totalAvailableKg / EPOXY_CONSUMPTION_KG_PER_M2);

  return {
    areaM2: state.areaM2,
    palletRemainingA,
    palletRemainingB,
    palletTotalKg,
    totalAvailableKg,
    coverageM2Remaining,
    activeAPct: Math.round((state.activeAKg / GALLON_A_CAPACITY_KG) * 100),
    activeBPct: Math.round((state.activeBKg / GALLON_B_CAPACITY_KG) * 100),
    needsRefillA: state.activeAEmpty || state.activeAKg <= EMPTY_GALLON_THRESHOLD_KG,
    needsRefillB: state.activeBEmpty || state.activeBKg <= EMPTY_GALLON_THRESHOLD_KG,
  };
}

export interface SupportAreaRect {
  minWorldX: number;
  maxWorldX: number;
  minWorldZ: number;
  maxWorldZ: number;
}

const SUPPORT_AREA_RECT_BY_ENV: Record<string, SupportAreaRect> = {
  school: { minWorldX: -3.50, maxWorldX: 3.50, minWorldZ: 3.00, maxWorldZ: 8.40 },
  living_room: { minWorldX: -10.0, maxWorldX: 10.0, minWorldZ: 7.50, maxWorldZ: 12.90 },
  kitchen: { minWorldX: -6.20, maxWorldX: 6.20, minWorldZ: 5.10, maxWorldZ: 10.50 },
  bathroom: { minWorldX: -6.10, maxWorldX: 6.10, minWorldZ: 5.10, maxWorldZ: 10.50 },
  garage: { minWorldX: -7.80, maxWorldX: 7.80, minWorldZ: 6.40, maxWorldZ: 11.80 },
  backyard: { minWorldX: -5.40, maxWorldX: 5.40, minWorldZ: 6.00, maxWorldZ: 11.80 },
};

export interface PalletLocalPlacement {
  x: number;
  z: number;
  rotY: number;
  halfW: number;
  halfD: number;
}

export function computePalletLocalPlacement(
  envId: string,
  containerPos: { x: number; z: number }
): PalletLocalPlacement {
  const rect = SUPPORT_AREA_RECT_BY_ENV[envId] ?? SUPPORT_AREA_RECT_BY_ENV.living_room;
  const maxLocalX = rect.maxWorldX - containerPos.x;

  // Ordem organizada sobre a lona preta (Esquerda -> Direita):
  // Carrinho Caixa Ferramentas (-3.68) -> Papelão/Balde Misturador (-2.62) -> Bancada (-0.90) -> Palete Galões (+1.56)
  const preferredX = 1.56;
  const halfW = 0.86;
  const halfD = 0.58;

  if (preferredX + halfW <= maxLocalX - 0.18) {
    return {
      x: preferredX,
      z: -0.58,
      rotY: 0,
      halfW,
      halfD,
    };
  }

  // Ambientes mais estreitos (ex: school): gira 90° e encosta no canto direito mantendo passagem e ordem Esq->Dir
  const rotHalfW = halfD; // 0.58
  const rotHalfD = halfW; // 0.86
  const safeX = Math.min(maxLocalX - rotHalfW - 0.22, 2.45);
  return {
    x: Number(safeX.toFixed(3)),
    z: -0.44,
    rotY: Math.PI / 2,
    halfW: rotHalfW,
    halfD: rotHalfD,
  };
}

export interface ProtectedTarpBounds {
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function computeProtectedTarpBounds(
  envId: string,
  containerPos: { x: number; z: number },
  pallet: PalletLocalPlacement
): ProtectedTarpBounds {
  const rect = SUPPORT_AREA_RECT_BY_ENV[envId] ?? SUPPORT_AREA_RECT_BY_ENV.living_room;
  const roomMinLocalX = rect.minWorldX - containerPos.x + 0.12;
  const roomMaxLocalX = rect.maxWorldX - containerPos.x - 0.12;
  // Mantém a lona estritamente DENTRO da área de recuo/apoio (nunca invade o piso cerâmico principal do cômodo)
  const roomMinLocalZ = rect.minWorldZ - containerPos.z + 0.35;
  const roomMaxLocalZ = rect.maxWorldZ - containerPos.z - 0.16;

  // Envolve a estação sobre a lona Esq->Dir (Carrinho -3.62 -> Papelão/Balde -2.62 -> Bancada -0.90 -> Palete +1.56), mantendo Lixeira, WAP e Aspirador fora da lona à esquerda
  const desiredMinX = Math.min(pallet.x - pallet.halfW, -3.96) - 0.26;
  const desiredMaxX = Math.max(pallet.x + pallet.halfW, 0.20) + 0.55;
  const desiredMinZ = Math.min(pallet.z - pallet.halfD, -1.32) - 0.64;
  const desiredMaxZ = Math.max(pallet.z + pallet.halfD, 0.24) + 0.56;

  const minX = Math.max(roomMinLocalX, desiredMinX);
  const maxX = Math.min(roomMaxLocalX, desiredMaxX);
  const minZ = Math.max(roomMinLocalZ, desiredMinZ);
  const maxZ = Math.min(roomMaxLocalZ, desiredMaxZ);

  const width = Math.max(2.6, Number((maxX - minX).toFixed(3)));
  const depth = Math.max(2.0, Number((maxZ - minZ).toFixed(3)));

  return {
    centerX: Number(((minX + maxX) * 0.5).toFixed(3)),
    centerZ: Number(((minZ + maxZ) * 0.5).toFixed(3)),
    width,
    depth,
    minX: Number(minX.toFixed(3)),
    maxX: Number(maxX.toFixed(3)),
    minZ: Number(minZ.toFixed(3)),
    maxZ: Number(maxZ.toFixed(3)),
  };
}

export function chooseNeededDeliveryComponent(state: JobsiteLogisticsState): 'A' | 'B' {
  const remA = state.palletSlots.filter((s) => s.component === 'A' && !s.taken).length;
  const remB = state.palletSlots.filter((s) => s.component === 'B' && !s.taken).length;
  if (remA === 0 || state.activeAEmpty) return 'A';
  if (remB === 0 || state.activeBEmpty) return 'B';
  return state.activeAKg / GALLON_A_CAPACITY_KG <= state.activeBKg / GALLON_B_CAPACITY_KG ? 'A' : 'B';
}

export interface DeliveryRestockResult {
  success: boolean;
  component: 'A' | 'B';
  stockedTo: 'active' | 'pallet';
  restoredSlotId: string | null;
  refilledActiveBench: boolean;
  remainingAOnPallet: number;
  remainingBOnPallet: number;
  message: string;
}

export function deliverReplacementGallonToLogistics(
  state: JobsiteLogisticsState,
  preferredComponent?: 'A' | 'B' | null
): DeliveryRestockResult {
  const comp: 'A' | 'B' = preferredComponent ?? chooseNeededDeliveryComponent(state);
  const takenSlot = [...state.palletSlots]
    .reverse()
    .find((s) => s.component === comp && s.taken);

  let restoredSlotId: string | null = null;
  let refilledActiveBench = false;
  let stockedTo: 'active' | 'pallet' = 'pallet';

  if (comp === 'A' && (state.activeAEmpty || state.activeAKg <= EMPTY_GALLON_THRESHOLD_KG)) {
    state.activeAKg = GALLON_A_CAPACITY_KG;
    state.activeAEmpty = false;
    refilledActiveBench = true;
    stockedTo = 'active';
  } else if (comp === 'B' && (state.activeBEmpty || state.activeBKg <= EMPTY_GALLON_THRESHOLD_KG)) {
    state.activeBKg = GALLON_B_CAPACITY_KG;
    state.activeBEmpty = false;
    refilledActiveBench = true;
    stockedTo = 'active';
  } else if (takenSlot) {
    takenSlot.taken = false;
    takenSlot.remainingKg = takenSlot.capacityKg;
    restoredSlotId = takenSlot.id;
    stockedTo = 'pallet';
  } else if (comp === 'A' && state.activeAKg < GALLON_A_CAPACITY_KG) {
    state.activeAKg = GALLON_A_CAPACITY_KG;
    state.activeAEmpty = false;
    refilledActiveBench = true;
    stockedTo = 'active';
  } else if (comp === 'B' && state.activeBKg < GALLON_B_CAPACITY_KG) {
    state.activeBKg = GALLON_B_CAPACITY_KG;
    state.activeBEmpty = false;
    refilledActiveBench = true;
    stockedTo = 'active';
  } else {
    // Se todos os slots do palete e bancada já estiverem cheios, garante reserva de reposição no último slot
    const fallbackSlot = state.palletSlots.find((s) => s.component === comp);
    if (fallbackSlot) {
      fallbackSlot.taken = false;
      fallbackSlot.remainingKg = fallbackSlot.capacityKg;
      restoredSlotId = fallbackSlot.id;
      stockedTo = 'pallet';
    }
  }

  const remA = state.palletSlots.filter((s) => s.component === 'A' && !s.taken).length;
  const remB = state.palletSlots.filter((s) => s.component === 'B' && !s.taken).length;
  const label =
    comp === 'A'
      ? `Resina Comp. A (${GALLON_A_CAPACITY_KG} kg)`
      : `Endurecedor Comp. B (${GALLON_B_CAPACITY_KG} kg)`;

  return {
    success: true,
    component: comp,
    stockedTo,
    restoredSlotId,
    refilledActiveBench,
    remainingAOnPallet: remA,
    remainingBOnPallet: remB,
    message: `📦 Reposição de ${label} estocada na obra! Palete atualizado: ${remA}× A • ${remB}× B.`,
  };
}
