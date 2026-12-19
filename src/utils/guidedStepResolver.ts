import type { PreparationState } from '../types.ts';

export type GuidedWaypointKind =
  | 'measure_length_C'
  | 'measure_width_L'
  | 'retract_curtain'
  | 'hollow_tiles'
  | 'spirit_level_check'
  | 'floor_defects'
  | 'degreaser_or_grease'
  | 'dry_floor'
  | 'sanding_floor'
  | 'vacuum_or_floor'
  | 'masking_tape'
  | 'primer_or_floor'
  | 'workbench_mixing'
  | 'pour_floor'
  | 'stage5_spread'
  | 'stage5_bubbles'
  | 'stage5_heat'
  | 'final_report'
  | 'completed';

export interface GuidedPreparationState extends PreparationState {
  ceramicGroutPuttyPct?: number;
  puttyKitRetiredInJob?: boolean;
}

export interface GuidedNextStepInfo {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  stageTitle: string;
  stagePct: number;
  actionText: string;
  toolName: string;
  commandHint: string;
  epiHint: string | null;
  recommendedToolboxItemIds: string[];
  requiredToolId?: string;
  waypointKind: GuidedWaypointKind;
}

const EMPTY_TOOLBOX_ITEM_IDS: string[] = [];

export function resolveGuidedNextStep(
  prepState: GuidedPreparationState,
  equippedToolId: string | null,
  hasLaserMeter = true
): GuidedNextStepInfo {
  const activeSub = prepState.activeSubstrate ?? 'ceramic';
  const eq = equippedToolId ?? '';

  const hasSafetyGlasses = Boolean(prepState.hasSafetyGlasses);
  const hasKneePads = Boolean(prepState.hasKneePads);

  const isMeasured = Boolean(prepState.isRoomMeasured);
  const isLeveled = Boolean(prepState.isFloorLeveled);
  const isSanded = Boolean(prepState.isFloorSanded);
  const isPrimer = Boolean(prepState.isPrimerApplied);
  const isClean = Boolean(
    prepState.isFloorClean ||
      isPrimer ||
      prepState.isStage2Complete ||
      prepState.isFloorEpoxyPoured ||
      prepState.isResinSpread ||
      prepState.isWorkCompleted
  );

  const hollowTotal = prepState.ceramicHollowTotalCount ?? 0;
  const hollowFixed = prepState.ceramicHollowFixedCount ?? 0;
  const isHollowDone =
    activeSub !== 'ceramic' ||
    Boolean(prepState.substrateCare?.hollow_tile_check) ||
    hollowTotal === 0 ||
    hollowFixed >= hollowTotal;

  const greaseTotal = prepState.ceramicGreaseTotalCount ?? 0;
  const greaseDegreased = prepState.ceramicGreaseDegreasedCount ?? 0;
  const greaseWashed = prepState.ceramicGreaseWashedCount ?? 0;
  const isDegreaseSprayedDone =
    greaseTotal === 0 || greaseDegreased >= greaseTotal;
  const isVapoWashDone =
    greaseTotal === 0 || greaseWashed >= greaseTotal;

  const moisturePct = Math.round(prepState.ceramicMoisturePct ?? 0);
  const isCeramicWet = activeSub === 'ceramic' && moisturePct > 0;

  const b2State = prepState.bucket2State ?? 'vazio';
  const mixingDone = Boolean(prepState.isStage2Complete || b2State === 'misturado_pronto');
  const isPoured = Boolean(prepState.isFloorEpoxyPoured);
  const isSpread = Boolean(prepState.isResinSpread);
  const isBubbles = Boolean(prepState.isBubblesPopped);
  const isHeat = Boolean(prepState.isHeatGunFinished);
  const isWorkCompleted = Boolean(prepState.isWorkCompleted);

  const stage1Pct = Math.min(100, Math.max(0, Math.round(prepState.stage1Pct ?? 0)));
  const stage2Pct = Math.min(100, Math.max(0, Math.round(prepState.stage2Pct ?? 0)));
  const stage3Pct = Math.min(100, Math.max(0, Math.round(prepState.stage3Pct ?? prepState.primerPct ?? 0)));

  // =========================================================================
  // ETAPA 1 — Limpeza Prévia (Oficina/Loft), Medição, Diagnóstico e Reparo
  // =========================================================================
  if (!isDegreaseSprayedDone) {
    const holdingDegreaser = eq === 'degreaser_bottle';
    return {
      stageNumber: 1,
      stageTitle: 'Limpeza & Medição',
      stagePct: stage1Pct,
      actionText: holdingDegreaser
        ? `Borrife o Desengraxante nas manchas marcadas (${greaseDegreased}/${greaseTotal})`
        : 'Pegue o Desengraxante no ponto marcado e aplique no piso',
      toolName: 'Desengraxante Alcalino',
      commandHint: holdingDegreaser ? 'Segure Clique / X / R2' : 'Pegar [E / X]',
      epiHint: null,
      recommendedToolboxItemIds: [],
      waypointKind: 'degreaser_or_grease',
    };
  }

  if (!isVapoWashDone) {
    const holdingVapo = eq === 'pressure_washer';
    return {
      stageNumber: 1,
      stageTitle: 'Limpeza & Medição',
      stagePct: stage1Pct,
      actionText: holdingVapo
        ? `Enxágue a espuma e gordura com a Lavadora Vapo (${greaseWashed}/${greaseTotal})`
        : 'Pegue a Lavadora Vapo no ponto marcado para enxaguar a espuma',
      toolName: 'Lavadora Vapo',
      commandHint: holdingVapo ? 'Segure Clique / X / R2' : 'Pegar [E / X / P]',
      epiHint: null,
      recommendedToolboxItemIds: [],
      waypointKind: 'degreaser_or_grease',
    };
  }

  if (!isMeasured) {
    const tapeSnap = prepState.tapeMeasurement;
    const hasLengthC = tapeSnap?.activeLengthM !== null && tapeSnap?.activeLengthM !== undefined;
    const hasWidthL = tapeSnap?.activeWidthM !== null && tapeSnap?.activeWidthM !== undefined;
    const holdingTape = eq === 'laser_meter' || eq === 'manual_tape';
    const laserArmed = Boolean(tapeSnap?.laserBeamArmed);
    const defaultTapeToolName = hasLaserMeter ? 'Trena a Laser' : 'Trena Manual';
    const recommendedTapeIds = hasLaserMeter ? ['laser_meter', 'manual_tape'] : ['manual_tape'];
    const isPostWashMeasure = activeSub === 'ceramic' && greaseTotal > 0 && isVapoWashDone;
    const hasWetFloorPuddle = Boolean(prepState.hasWetFloorPuddle);

    if (
      isPostWashMeasure &&
      hasWetFloorPuddle &&
      !holdingTape &&
      !laserArmed &&
      !hasLengthC &&
      !hasWidthL
    ) {
      const holdingVac = eq === 'aspirador';
      return {
        stageNumber: 1,
        stageTitle: 'Limpeza & Medição',
        stagePct: stage1Pct,
        actionText:
          '💧 Passe o Aspirador Industrial (Água e Pó) para sugar a poça da lavagem (ou equipe a Trena a Laser para seguir).',
        toolName: 'Aspirador Industrial',
        commandHint: holdingVac ? 'Segure Clique / X / R2' : 'Pegar Aspirador [E / X]',
        epiHint: null,
        recommendedToolboxItemIds: EMPTY_TOOLBOX_ITEM_IDS,
        waypointKind: 'vacuum_or_floor',
      };
    }

    if (hasLengthC && !hasWidthL) {
      return {
        stageNumber: 1,
        stageTitle: 'Medição & Diagnóstico',
        stagePct: Math.max(stage1Pct, 18),
        actionText: isPostWashMeasure
          ? holdingTape
            ? laserArmed
              ? 'Piso lavado! Enquanto a umidade seca 100%, mire na parede lateral e confirme a Largura (L)'
              : 'Piso lavado! Enquanto a umidade seca 100%, grave a Largura (L) na parede lateral'
            : 'Piso lavado! Enquanto a umidade seca 100% (primer e resina não aceitam água), meça a Largura (L) com a Trena a Laser.'
          : holdingTape
            ? laserArmed
              ? 'Mire na parede lateral destacada e confirme a Largura (L)'
              : hasLaserMeter
                ? 'Encoste/mire na parede lateral destacada e grave a Largura (L)'
                : 'Encoste na parede lateral destacada e grave a Largura (L)'
            : hasLaserMeter
              ? 'Equipe a Trena a Laser e grave a Largura (L) na parede lateral'
              : 'Equipe a Trena Manual (Gaveta 5 ou Bancada) e grave a Largura (L) na parede lateral',
        toolName: eq === 'manual_tape' ? 'Trena Manual 5m' : defaultTapeToolName,
        commandHint: holdingTape ? 'Clique / X / E' : 'Caixa [I / □] → Clique / X',
        epiHint: null,
        recommendedToolboxItemIds: recommendedTapeIds,
        waypointKind: 'measure_width_L',
      };
    }

    return {
      stageNumber: 1,
      stageTitle: 'Medição & Diagnóstico',
      stagePct: stage1Pct,
      actionText: isPostWashMeasure
        ? holdingTape
          ? laserArmed
            ? 'Piso lavado! Enquanto a umidade seca 100% (primer e resina não aceitam água), mire na parede frontal e confirme o Comprimento (C)'
            : 'Piso lavado! Enquanto a umidade seca 100% (primer e resina não aceitam água), faça a medição do Comprimento (C) com a Trena a Laser.'
          : hasLaserMeter
            ? 'Piso lavado! Enquanto a umidade seca 100% (primer e resina não aceitam água), faça a medição com a Trena a Laser.'
            : 'Piso lavado! Enquanto a umidade seca 100% (primer e resina não aceitam água), faça a medição com a Trena Manual.'
        : holdingTape
          ? laserArmed
            ? 'Mire na parede frontal destacada e confirme o Comprimento (C)'
            : hasLaserMeter
              ? 'Encoste/mire na parede frontal destacada e grave o Comprimento (C)'
              : 'Encoste na parede frontal destacada e grave o Comprimento (C)'
          : hasLaserMeter
            ? 'Equipe a Trena a Laser na Caixa e meça o Comprimento (C)'
            : 'Equipe a Trena Manual (Gaveta 5 ou Bancada) e meça o Comprimento (C)',
      toolName: eq === 'manual_tape' ? 'Trena Manual 5m' : defaultTapeToolName,
      commandHint: holdingTape ? 'Clique / X / E' : 'Caixa [I / □] → Clique / X',
      epiHint: null,
      recommendedToolboxItemIds: recommendedTapeIds,
      waypointKind: 'measure_length_C',
    };
  }

  if (prepState.hasCurtainInRoom && !prepState.isCurtainRetracted) {
    return {
      stageNumber: 1,
      stageTitle: 'Medição & Diagnóstico',
      stagePct: Math.max(stage1Pct, 25),
      actionText: 'Recolha a cortina da janela [E / X] para protegê-la da lavagem e da resina',
      toolName: 'Cortina da Sala',
      commandHint: 'Perto da Cortina [E / X / Clique]',
      epiHint: null,
      recommendedToolboxItemIds: [],
      waypointKind: 'retract_curtain',
    };
  }

  if (!isHollowDone) {
    const holdingMallet = eq === 'rubber_mallet';
    const recIds = ['rubber_mallet'];
    if (!hasSafetyGlasses) recIds.push('oculos_protecao');
    return {
      stageNumber: 1,
      stageTitle: 'Medição & Diagnóstico',
      stagePct: stage1Pct,
      actionText: holdingMallet
        ? `Bata nos pontos marcados no piso para corrigir peças ocas (${hollowFixed}/${hollowTotal})`
        : `Equipe o Martelo de Borracha e teste as peças ocas (${hollowFixed}/${hollowTotal})`,
      toolName: 'Martelo de Borracha',
      commandHint: holdingMallet ? 'Clique / X / R2 nos anéis' : 'Caixa [I] → Preparação',
      epiHint: !hasSafetyGlasses ? 'EPI: Óculos de Proteção' : null,
      recommendedToolboxItemIds: recIds,
      waypointKind: 'hollow_tiles',
    };
  }

  const areDepressionsRepaired =
    isLeveled ||
    (prepState.totalSpotsCount ?? 0) === 0 ||
    (prepState.leveledSpotsCount ?? 0) >= (prepState.totalSpotsCount ?? 0);
  const areHollowTilesRepaired =
    isHollowDone ||
    hollowTotal === 0 ||
    hollowFixed >= hollowTotal;

  if (activeSub === 'ceramic' && areHollowTilesRepaired && areDepressionsRepaired) {
    const rawGroutPct = (prepState as { ceramicGroutPuttyPct?: number }).ceramicGroutPuttyPct;
    const groutPct = Math.round(Math.max(0, Math.min(100, rawGroutPct ?? 0)));
    const isGroutCareDone = Boolean(
      (prepState.substrateCare as Record<string, boolean | undefined> | undefined)?.grout_putty ||
      (prepState.substrateCare as Record<string, boolean | undefined> | undefined)?.grout_filling ||
      (prepState.substrateCare as Record<string, boolean | undefined> | undefined)?.ceramic_grout
    );
    if (groutPct < 95 && !isGroutCareDone) {
      const holdingPutty = eq === 'desempenadeira' || eq === 'primer_putty';
      const recIds = !hasKneePads
        ? ['primer_putty', 'desempenadeira', 'knee_pads']
        : ['primer_putty', 'desempenadeira'];
      return {
        stageNumber: 1,
        stageTitle: 'Estucamento dos Frisos',
        stagePct: Math.max(stage1Pct, groutPct),
        actionText: `Passe a desempenadeira em diagonal para estucar os frisos da ceramica (${groutPct}%)`,
        toolName: eq === 'primer_putty' ? 'Massa de Estucamento' : 'Desempenadeira',
        commandHint: holdingPutty
          ? 'Passe a desempenadeira em diagonal nos frisos'
          : 'Caixa [I] → Preparação',
        epiHint: !hasKneePads ? 'EPI: Joelheira em Gel' : null,
        recommendedToolboxItemIds: recIds,
        waypointKind: 'dry_floor',
      };
    }
    if (
      groutPct >= 100 &&
      !prepState.puttyKitRetiredInJob &&
      !isSanded &&
      !isClean &&
      !isPrimer
    ) {
      return {
        stageNumber: 1,
        stageTitle: 'Descartar / Limpar Kit Reparo',
        stagePct: 100,
        actionText:
          'Vá até o papelão na lona da bancada e aperte [E] para deixar massa, espátula e desempenadeira (limpeza com solvente, nunca água).',
        toolName: 'Kit Reparo (Papelão)',
        commandHint: 'Aproxime-se do papelão na lona e aperte [E]',
        epiHint: null,
        recommendedToolboxItemIds: EMPTY_TOOLBOX_ITEM_IDS,
        requiredToolId: 'primer_putty',
        waypointKind: 'dry_floor',
      };
    }
  }

  const totalSpotsForCheck = prepState.totalSpotsCount ?? 0;
  const checkedSpotsCount = prepState.spiritLevelCheckedCount ?? 0;
  const isFlatnessChecked = Boolean(
    prepState.isFloorFlatnessChecked || isLeveled || totalSpotsForCheck === 0
  );
  if (!isFlatnessChecked) {
    const holdingLevel = eq === 'spirit_level';
    const recIds = ['spirit_level'];
    if (!hasKneePads) recIds.push('knee_pads');
    return {
      stageNumber: 1,
      stageTitle: 'Medição & Diagnóstico',
      stagePct: stage1Pct,
      actionText: holdingLevel
        ? `Aproxime-se dos pontos marcados e meça o desnível com a Régua de Nível (${checkedSpotsCount}/${totalSpotsForCheck})`
        : `Equipe a Régua de Nível na Caixa para diagnosticar os desníveis (${checkedSpotsCount}/${totalSpotsForCheck})`,
      toolName: 'Régua de Nível 1.20m',
      commandHint: holdingLevel ? 'Clique / X / R2 nos pontos' : 'Caixa [I / □] → Preparação',
      epiHint: !hasKneePads ? 'EPI: Joelheira em Gel' : null,
      recommendedToolboxItemIds: recIds,
      waypointKind: 'spirit_level_check',
    };
  }

  if (!isLeveled) {
    const holdingRepair = eq === 'espatula_acabamento' || eq === 'desempenadeira';
    const fixedSpots = prepState.leveledSpotsCount ?? 0;
    const totalSpots = prepState.totalSpotsCount ?? 0;
    const recIds = ['espatula_acabamento', 'desempenadeira'];
    if (!hasKneePads) recIds.push('knee_pads');
    return {
      stageNumber: 1,
      stageTitle: 'Medição & Diagnóstico',
      stagePct: stage1Pct,
      actionText: holdingRepair
        ? `Repare os desníveis marcados no piso (${fixedSpots}/${totalSpots})`
        : 'Equipe a Espátula (ou Desempenadeira) para reparar os desníveis',
      toolName: eq === 'desempenadeira' ? 'Desempenadeira' : 'Espátula de Acabamento',
      commandHint: holdingRepair ? 'Segure Clique / X / R2' : 'Caixa [I] → Preparação',
      epiHint: !hasKneePads ? 'EPI: Joelheira em Gel' : null,
      recommendedToolboxItemIds: recIds,
      waypointKind: 'floor_defects',
    };
  }

  // =========================================================================
  // ETAPA 2 — Secagem, Lixamento e Aspiração
  // =========================================================================

  if (isCeramicWet) {
    return {
      stageNumber: 2,
      stageTitle: 'Limpeza & Lixamento',
      stagePct: stage2Pct,
      actionText: `Secando o piso até 0% de umidade (atual: ${moisturePct}%) — aguarde ~6s ou use o Soprador`,
      toolName: 'Secagem Rápida / Soprador',
      commandHint: 'Secagem automática rápida até 0%',
      epiHint: null,
      recommendedToolboxItemIds: ['soprador_termico', 'rodo_nivelador'],
      waypointKind: 'dry_floor',
    };
  }

  if (!isSanded) {
    const holdingSander = eq === 'orbital_sander';
    const sandPct = Math.round(prepState.sandingPct ?? 0);
    const recIds = ['orbital_sander'];
    if (!hasSafetyGlasses) recIds.push('oculos_protecao');
    if (!hasKneePads) recIds.push('knee_pads');
    return {
      stageNumber: 2,
      stageTitle: 'Limpeza & Lixamento',
      stagePct: stage2Pct,
      actionText: holdingSander
        ? `Lixe o piso para abrir porosidade da base (${sandPct}%)`
        : 'Equipe a Lixadeira Orbital na Caixa e lixe a superfície',
      toolName: 'Lixadeira Orbital',
      commandHint: holdingSander ? 'Segure Clique / X / R2' : 'Caixa [I / □] → Preparação',
      epiHint: !hasSafetyGlasses
        ? 'EPI: Óculos de Proteção'
        : !hasKneePads
          ? 'EPI: Joelheira em Gel'
          : null,
      recommendedToolboxItemIds: recIds,
      waypointKind: 'sanding_floor',
    };
  }

  if (!isClean) {
    const holdingVac = eq === 'aspirador';
    return {
      stageNumber: 2,
      stageTitle: 'Limpeza & Lixamento',
      stagePct: stage2Pct,
      actionText: holdingVac
        ? 'Aspire toda a poeira do piso com o Aspirador Industrial'
        : 'Vá até o Aspirador Industrial no ponto marcado e pressione [E / X] para trocar e aspirar',
      toolName: 'Aspirador Industrial',
      commandHint: holdingVac ? 'Segure Clique / X / R2' : 'Pegar Aspirador [E / X]',
      epiHint: null,
      recommendedToolboxItemIds: [],
      waypointKind: 'vacuum_or_floor',
    };
  }

  // =========================================================================
  // ETAPA 3 — Isolamento com Fita Crepe, Vedação e Primer Epóxi
  // =========================================================================
  const isPerimeterMasked = Boolean(
    prepState.isPerimeterMasked || isPrimer || prepState.isStage2Complete || isPoured || isWorkCompleted
  );
  if (!isPerimeterMasked) {
    const holdingTape = eq === 'masking_tape';
    const maskPct = Math.min(99, Math.max(0, Math.round(prepState.perimeterMaskingPct ?? 0)));
    return {
      stageNumber: 3,
      stageTitle: 'Isolamento & Primer',
      stagePct: Math.min(35, Math.round(maskPct * 0.35)),
      actionText: holdingTape
        ? `Aplique a Fita Crepe nos rodapés e soleira (${maskPct}%)`
        : 'Pegue a Fita Crepe na bancada [E / X] para isolar os rodapés',
      toolName: 'Fita Crepe (Rodapés)',
      commandHint: holdingTape ? 'Clique / X / R2 junto ao rodapé' : 'Na Bancada [E / X]',
      epiHint: null,
      recommendedToolboxItemIds: [],
      waypointKind: 'masking_tape',
    };
  }

  if (!isPrimer) {
    const primerPctNow = Math.min(100, Math.max(0, Math.round(prepState.primerPct ?? 0)));
    const isPrimerPouredStage = primerPctNow >= 15;
    const holdingGallon = eq === 'primer_gallon';
    const holdingPrimerRoller =
      eq === 'rolo_primer' || eq === 'rolo_anti_gota' || eq === 'primer_roller';
    const recIds = [isPrimerPouredStage ? 'rolo_primer' : 'primer_gallon'];
    if (!hasKneePads) recIds.push('knee_pads');

    return {
      stageNumber: 3,
      stageTitle: 'Isolamento & Primer',
      stagePct: Math.max(35, stage3Pct),
      actionText: !isPrimerPouredStage
        ? holdingGallon
          ? `Passo 1/2: Despeje o Primer Epóxi no piso (${primerPctNow}%)`
          : 'Passo 1/2: Equipe o Galão de Primer Epóxi e despeje no piso'
        : holdingPrimerRoller
          ? `Passo 2/2: Espalhe com o Rolo Gota para selar 100% da superfície (${primerPctNow}%)`
          : 'Passo 2/2: Primer despejado! Equipe o Rolo Gota para espalhar e selar 100% da superfície',
      toolName: isPrimerPouredStage ? 'Rolo Gota (Primer)' : 'Galão de Primer Epóxi',
      commandHint: !isPrimerPouredStage
        ? holdingGallon
          ? 'Segure [E] / Clique / R2'
          : 'Pegar Galão [E / X] ou Caixa [I / □]'
        : holdingPrimerRoller
          ? 'Segure [E] / Clique e caminhe'
          : 'Caixa [I / □] → Rolo Gota',
      epiHint: !hasKneePads ? 'EPI: Joelheira em Gel' : null,
      recommendedToolboxItemIds: recIds,
      waypointKind: 'primer_or_floor',
    };
  }

  // =========================================================================
  // ETAPA 4 — Mistura 2:1, Pigmento e Double Potting
  // =========================================================================
  if (!mixingDone && !isPoured) {
    const recIds = ['drill_mixer'];
    if (!hasSafetyGlasses) recIds.push('oculos_protecao');
    const stage4Pct = prepState.hasMixingActivity ? 55 : 10;
    return {
      stageNumber: 4,
      stageTitle: 'Mistura 2:1 na Bancada',
      stagePct: stage4Pct,
      actionText: 'Vá até a Bancada: pese 2:1 na Faixa Verde, pigmente e misture',
      toolName: 'Estação de Mistura',
      commandHint: 'Aproxime da Bancada → [F / X]',
      epiHint: !hasSafetyGlasses ? 'EPI: Óculos de Proteção' : null,
      recommendedToolboxItemIds: recIds,
      waypointKind: 'workbench_mixing',
    };
  }

  // =========================================================================
  // ETAPA 5 — Aplicação e Acabamento
  // =========================================================================
  if (!isPoured) {
    return {
      stageNumber: 5,
      stageTitle: 'Aplicação & Acabamento',
      stagePct: 10,
      actionText: 'Pegue o Balde Azul pronto e despeje a resina no centro do piso',
      toolName: 'Balde Azul (Resina Pronta)',
      commandHint: 'Pegar [E / X] → Despejar [R2 / Clique]',
      epiHint: 'EPI: Sapato Prego',
      recommendedToolboxItemIds: ['spiked_shoes'],
      waypointKind: 'pour_floor',
    };
  }

  if (!isSpread) {
    const holdingRodo = eq === 'rodo_nivelador' || eq === 'rodo_dentado';
    const spreadPct = Math.round(prepState.totalRoomSpreadPct ?? prepState.squeegeeSpreadPct ?? 0);
    return {
      stageNumber: 5,
      stageTitle: 'Aplicação & Acabamento',
      stagePct: Math.min(60, Math.max(15, Math.round(spreadPct * 0.6))),
      actionText: holdingRodo
        ? `Espalhe a resina uniformemente sobre o piso (${spreadPct}%)`
        : 'Equipe o Rodo Nivelador ou Rodo Dentado 2mm para espalhar a poça',
      toolName: eq === 'rodo_dentado' ? 'Rodo Dentado 2mm' : 'Rodo Nivelador / Dentado',
      commandHint: holdingRodo ? 'Segure Clique / X / R2' : 'Caixa [I] → Aplicação',
      epiHint: 'EPI: Sapato Prego',
      recommendedToolboxItemIds: ['rodo_nivelador', 'rodo_dentado', 'spiked_shoes'],
      waypointKind: 'stage5_spread',
    };
  }

  if (!isBubbles) {
    const holdingRoller = eq === 'rolo_quebra_bolhas';
    const rollerPct = Math.round(prepState.rollerBubblesPct ?? 0);
    return {
      stageNumber: 5,
      stageTitle: 'Aplicação & Acabamento',
      stagePct: Math.min(82, 60 + Math.round(rollerPct * 0.22)),
      actionText: holdingRoller
        ? `Passe o Rolo Fura-Bolhas para eliminar microbolhas (${rollerPct}%)`
        : 'Equipe o Rolo Fura-Bolhas na Caixa e desaire a resina',
      toolName: 'Rolo Fura-Bolhas',
      commandHint: holdingRoller ? 'Segure Clique / X / R2' : 'Caixa [I] → Aplicação',
      epiHint: 'EPI: Sapato Prego',
      recommendedToolboxItemIds: ['rolo_quebra_bolhas', 'spiked_shoes'],
      waypointKind: 'stage5_bubbles',
    };
  }

  if (!isHeat) {
    const holdingHeat = eq === 'soprador_termico';
    const heatPct = Math.round(prepState.heatGunFinishPct ?? 0);
    return {
      stageNumber: 5,
      stageTitle: 'Aplicação & Acabamento',
      stagePct: Math.min(99, 82 + Math.round(heatPct * 0.18)),
      actionText: holdingHeat
        ? `Faça varredura suave com o Soprador Térmico (${heatPct}%)`
        : 'Equipe o Soprador Térmico na Caixa para o acabamento vítreo',
      toolName: 'Soprador Térmico',
      commandHint: holdingHeat ? 'Segure Clique / X / R2' : 'Caixa [I] → Aplicação',
      epiHint: null,
      recommendedToolboxItemIds: ['soprador_termico'],
      waypointKind: 'stage5_heat',
    };
  }

  // =========================================================================
  // ETAPA 6 — Cura Final e Laudo Técnico
  // =========================================================================
  if (!isWorkCompleted) {
    return {
      stageNumber: 6,
      stageTitle: 'Cura & Laudo Técnico',
      stagePct: 50,
      actionText: 'Pressione [Enter / X] ou clique em "Avançar Cura Final e Emitir Laudo"',
      toolName: 'Cura Final & Laudo Técnico',
      commandHint: 'Atalho [Enter / X] ou Botão na HUD',
      epiHint: null,
      recommendedToolboxItemIds: [],
      waypointKind: 'final_report',
    };
  }

  return {
    stageNumber: 6,
    stageTitle: 'Obra Concluída',
    stagePct: 100,
    actionText: 'Todas as 6 etapas concluídas! Consulte sua nota na aba Laudo do Celular',
    toolName: 'Laudo da Obra',
    commandHint: 'Celular [C] → Aba Laudo',
    epiHint: null,
    recommendedToolboxItemIds: [],
    waypointKind: 'completed',
  };
}
