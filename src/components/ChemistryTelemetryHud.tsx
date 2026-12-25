import React from 'react';
import { AlertTriangle, CheckCircle2, FlaskConical, Layers, Scale, Timer } from 'lucide-react';
import type { PreparationState, SubstrateType } from '../types.ts';
import { POT_LIFE_DURATION_SEC } from '../scene/workstation/workstationTypesAndCatalog.ts';
import {
  TECNOPOXI_MAX_BATCH_KG,
  TECNOPOXI_POT_LIFE_SEC,
  TECNOPOXI_RESIN_YIELD_KG_M2,
  calculateTecnopoxiBatchPlan,
  type PrimerSystemType,
  type TecnopoxiBatchPlan,
} from '../scene/workstation/mixingStation.ts';
import { getSubstrateTechProfile } from '../utils/substratePrep.ts';

const POT_LIFE_CRITICAL_THRESHOLD_SEC = 300; // < 5 min (300s) na janela real de 25 min (1500s)

/** Scratch dedicado da HUD para não compartilhar referência com o loop da Workstation */
const _hudBatchPlanScratch: TecnopoxiBatchPlan = {
  areaM2: 0,
  stage: 'topcoat',
  yieldKgM2: TECNOPOXI_RESIN_YIELD_KG_M2,
  totalKg: 0,
  batchCount: 1,
  kgPerBatch: TECNOPOXI_MAX_BATCH_KG,
  resinAKg: 3.34,
  hardenerBKg: 1.66,
};

export interface ChemistryTelemetryHudProps {
  prepState: PreparationState;
  activeSubstrate: SubstrateType;
  /** Segundos restantes já convertidos para a janela Tecnopoxi v1.1 (0..1500s) */
  tecnopoxiPotLifeSec: number;
  /** Peso vivo atual no balde/balança durante a dosagem (kg) */
  liveDosingKg?: number;
  /** Etapa guiada atual (1..6) */
  currentStageNumber?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Override opcional caso o sistema de primer seja alternado explicitamente */
  primerSystemOverride?: PrimerSystemType | null;
}

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatKgPt(kg: number): string {
  return kg.toFixed(1).replace('.', ',');
}

export function resolveTecnopoxiPotLifeDisplaySec(rawPotLifeSec: number): number {
  if (!Number.isFinite(rawPotLifeSec) || rawPotLifeSec <= 0) return 0;
  if (rawPotLifeSec > POT_LIFE_DURATION_SEC) {
    return Math.min(TECNOPOXI_POT_LIFE_SEC, Math.ceil(rawPotLifeSec));
  }
  return Math.min(
    TECNOPOXI_POT_LIFE_SEC,
    Math.max(0, Math.ceil((rawPotLifeSec / POT_LIFE_DURATION_SEC) * TECNOPOXI_POT_LIFE_SEC))
  );
}

export function resolvePrimerSystemFromSubstrate(
  substrate: SubstrateType,
  override?: PrimerSystemType | null
): { system: PrimerSystemType; label: string } {
  if (override === 'tricomponent_calcita') {
    return { system: 'tricomponent_calcita', label: 'Primer Tricomponente' };
  }
  if (override === 'adhesion_promoter') {
    return { system: 'adhesion_promoter', label: 'Promotor de Aderência' };
  }
  const profile = getSubstrateTechProfile(substrate);
  const usesPromoter =
    substrate === 'burnt_cement' ||
    substrate === 'old_wood' ||
    /promotor/i.test(profile.primerLabel) ||
    /promotor/i.test(profile.recommendedSystem);

  return usesPromoter
    ? { system: 'adhesion_promoter', label: 'Promotor de Aderência' }
    : { system: 'tricomponent_calcita', label: 'Primer Tricomponente' };
}

export const ChemistryTelemetryHud: React.FC<ChemistryTelemetryHudProps> = ({
  prepState,
  activeSubstrate,
  tecnopoxiPotLifeSec,
  liveDosingKg = 0,
  currentStageNumber,
  primerSystemOverride = null,
}) => {
  if (prepState.isWorkCompleted) {
    return null;
  }

  const b1State = prepState.mixingBucketState ?? 'vazio';
  const b2State = prepState.bucket2State ?? 'vazio';

  // 1. Pot Life (25 min = 1500s): exibir apenas com mistura ativa ou na etapa de resina
  const hasActiveCatalyzedMixture =
    b1State === 'misturado_pronto' ||
    b2State === 'transferido' ||
    b2State === 'misturado_pronto' ||
    Boolean(prepState.isFloorEpoxyPoured);

  const hasBenchMixingActivity =
    Boolean(prepState.hasMixingActivity) ||
    b1State !== 'vazio' ||
    b2State !== 'vazio' ||
    (prepState.mixtureState !== undefined && prepState.mixtureState !== 'IDLE');

  const isResinStage =
    currentStageNumber === 4 ||
    currentStageNumber === 5 ||
    Boolean(prepState.isStage2Complete) ||
    Boolean(prepState.isFloorEpoxyPoured);

  const isPotLifeFrozen = Boolean(
    prepState.isStage3Complete ||
      (prepState.isResinSpread && prepState.isBubblesPopped && prepState.isHeatGunFinished)
  );

  const showPotLife = hasActiveCatalyzedMixture || hasBenchMixingActivity || isResinStage;
  const effectivePotLifeSec = hasActiveCatalyzedMixture
    ? Math.max(0, Math.min(TECNOPOXI_POT_LIFE_SEC, tecnopoxiPotLifeSec))
    : TECNOPOXI_POT_LIFE_SEC;
  const isPotLifeCritical =
    hasActiveCatalyzedMixture &&
    !isPotLifeFrozen &&
    effectivePotLifeSec < POT_LIFE_CRITICAL_THRESHOLD_SEC;
  const potLifeFormatted = formatMmSs(effectivePotLifeSec);

  // 2. SmartMix 5 kg (Lote / Fracionamento real da bancada e área medida)
  const measuredAreaM2 =
    prepState.tapeMeasurement?.totalUsefulAreaM2 && prepState.tapeMeasurement.totalUsefulAreaM2 > 0
      ? prepState.tapeMeasurement.totalUsefulAreaM2
      : prepState.measuredAreaM2 && prepState.measuredAreaM2 > 0
        ? prepState.measuredAreaM2
        : 0;

  const isPrepBeforeResin = !prepState.isPrimerApplied && !showPotLife;
  const batchPlan =
    measuredAreaM2 > 0
      ? calculateTecnopoxiBatchPlan(
          measuredAreaM2,
          isPrepBeforeResin ? 'primer' : 'topcoat',
          _hudBatchPlanScratch
        )
      : null;

  const syncedBatchKg =
    typeof prepState.batchWeightKg === 'number' &&
    prepState.batchWeightKg > 0 &&
    prepState.batchWeightKg <= TECNOPOXI_MAX_BATCH_KG
      ? prepState.batchWeightKg
      : typeof prepState.targetTotalLiters === 'number' &&
          prepState.targetTotalLiters > 0 &&
          prepState.targetTotalLiters <= TECNOPOXI_MAX_BATCH_KG
        ? prepState.targetTotalLiters
        : batchPlan
          ? batchPlan.kgPerBatch
          : TECNOPOXI_MAX_BATCH_KG;

  const isActivelyDosingOnBench =
    !hasActiveCatalyzedMixture &&
    (b1State === 'vazio' || b1State === 'com_resina' || b1State === 'dosado') &&
    liveDosingKg > 0.02;

  const clampedLiveKg = Math.min(TECNOPOXI_MAX_BATCH_KG, Math.max(0, liveDosingKg));
  const isExothermicOverload = liveDosingKg > TECNOPOXI_MAX_BATCH_KG + 0.05;

  const plannedTotalBatches = batchPlan
    ? batchPlan.batchCount
    : Math.max(1, prepState.totalBatchesNeeded ?? 1);
  const showBatchFractionTag = Boolean(
    (measuredAreaM2 > 0 && plannedTotalBatches > 1) || (prepState.completedBatchesCount ?? 0) > 0
  );
  const currentBatchIndex = Math.min(
    plannedTotalBatches,
    Math.max(1, prepState.currentBatchNumber ?? (prepState.completedBatchesCount ?? 0) + 1)
  );

  const desktopSmartMixText = isActivelyDosingOnBench
    ? `${formatKgPt(clampedLiveKg)} / ${formatKgPt(syncedBatchKg)} kg`
    : syncedBatchKg < TECNOPOXI_MAX_BATCH_KG - 0.04
      ? `${formatKgPt(syncedBatchKg)} / ${formatKgPt(TECNOPOXI_MAX_BATCH_KG)} kg`
      : `${formatKgPt(TECNOPOXI_MAX_BATCH_KG)} kg`;

  const mobileKgText = isActivelyDosingOnBench
    ? `${formatKgPt(clampedLiveKg)}/${formatKgPt(syncedBatchKg)} kg`
    : `${formatKgPt(syncedBatchKg)} kg`;

  // 3. Sistema de Primer v1.1 conforme substrato/estado real
  const effectiveSubstrate = prepState.activeSubstrate ?? activeSubstrate;
  const primerInfo = resolvePrimerSystemFromSubstrate(effectiveSubstrate, primerSystemOverride);
  const isPrimerDone = Boolean(prepState.isPrimerApplied);
  const primerPctRounded = Math.min(100, Math.max(0, Math.round(prepState.primerPct ?? 0)));

  return (
    <div
      data-testid="chemistry-telemetry-hud"
      role="status"
      aria-label="Telemetria Química Tecnopoxi v1.1"
      className={`pointer-events-none select-none bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/75 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-xl border ring-1 shadow-[0_12px_32px_rgba(0,0,0,0.55)] transition-colors ${
        isPotLifeCritical
          ? 'border-red-500/70 ring-red-500/30'
          : 'border-slate-700/60 ring-white/5'
      } rounded-xl`}
    >
      {/* Mobile / Touch / Paisagem curta (ex.: Galaxy A05 e A53 deitados): linha única ultracompacta (ícone + timer + kg) */}
      <div
        data-testid="chemistry-telemetry-mobile"
        className="flex [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:hidden items-center gap-1.5 px-2.5 py-1 text-[11px] whitespace-nowrap tabular-nums"
      >
        {isPotLifeCritical ? (
          <AlertTriangle className="w-3.5 h-3.5 text-red-400 animate-pulse shrink-0" />
        ) : showPotLife ? (
          <Timer className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
        ) : (
          <FlaskConical className="w-3.5 h-3.5 text-[#06b6d4] shrink-0" />
        )}

        <span
          data-testid="chemistry-pot-life-mobile"
          className={`font-mono font-extrabold tracking-tight ${
            isPotLifeCritical
              ? 'text-red-400 animate-pulse'
              : isPotLifeFrozen
                ? 'text-emerald-300'
                : showPotLife
                  ? 'text-[#f59e0b]'
                  : 'text-slate-300'
          }`}
        >
          {potLifeFormatted}
        </span>
        <span className="text-slate-500" aria-hidden="true">
          ·
        </span>

        <span
          data-testid="chemistry-smartmix-mobile"
          className={`font-mono font-bold ${
            isExothermicOverload ? 'text-red-300 animate-pulse' : 'text-[#06b6d4]'
          }`}
        >
          {mobileKgText}
        </span>
      </div>

      {/* Desktop (pointer: fine e altura normal): telemetria completa e compacta (<= 310px para não cobrir o 3D) */}
      <div
        data-testid="chemistry-telemetry-desktop"
        className="hidden [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:flex flex-col items-end gap-1 px-2.5 py-1.5 max-w-[310px] text-[11px]"
      >
        <div className="flex items-center justify-end gap-2 whitespace-nowrap tabular-nums">
          {showPotLife && (
            <>
              <div
                data-testid="chemistry-pot-life-badge"
                className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md border ${
                  isPotLifeCritical
                    ? 'bg-red-500/20 border-red-500/65 text-red-200 animate-pulse'
                    : isPotLifeFrozen
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-[#f59e0b]/15 border-[#f59e0b]/40 text-amber-100'
                }`}
                title={
                  isPotLifeFrozen
                    ? 'Pot Life congelado após conclusão da aplicação'
                    : hasActiveCatalyzedMixture
                      ? 'Pot Life regressivo de 25 min da mistura catalisada'
                      : 'Janela de Pot Life Tecnopoxi (25 min após catálise)'
                }
              >
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  {isPotLifeCritical ? (
                    <>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-85" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                    </>
                  ) : (
                    <span
                      className={`inline-flex rounded-full h-2 w-2 ${
                        isPotLifeFrozen
                          ? 'bg-emerald-400'
                          : hasActiveCatalyzedMixture
                            ? 'bg-[#f59e0b] animate-pulse'
                            : 'bg-[#f59e0b]/80'
                      }`}
                    />
                  )}
                </span>
                <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-300">
                  Pot Life
                </span>
                <span
                  data-testid="chemistry-pot-life-mmss"
                  className={`font-mono text-[11px] font-black ${
                    isPotLifeCritical
                      ? 'text-red-300'
                      : isPotLifeFrozen
                        ? 'text-emerald-300'
                        : 'text-[#f59e0b]'
                  }`}
                >
                  {potLifeFormatted}
                </span>
              </div>

              <span className="w-px h-3.5 bg-slate-700/70 shrink-0" aria-hidden="true" />
            </>
          )}

          {/* SmartMix 5 kg */}
          <div
            data-testid="chemistry-smartmix-badge"
            className="inline-flex items-center gap-1.5 text-slate-200"
            title="Fracionamento SmartMix Tecnopoxi v1.1 (máx. 5,0 kg por balde)"
          >
            <Scale className="w-3.5 h-3.5 text-[#06b6d4] shrink-0" />
            <span className="text-[10px] font-bold text-slate-300">SmartMix</span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-mono font-extrabold ${
                isExothermicOverload ? 'text-red-300 animate-pulse' : 'text-[#06b6d4]'
              }`}
            >
              {desktopSmartMixText}
            </span>
            {showBatchFractionTag && (
              <span className="px-1 py-0.2 rounded bg-slate-800/90 border border-slate-700/70 font-mono text-[9.5px] font-bold text-[#f59e0b]">
                {currentBatchIndex}/{plannedTotalBatches}
              </span>
            )}
          </div>
        </div>

        {/* Badge discreto do Sistema de Primer v1.1 */}
        <div
          data-testid="chemistry-primer-system-badge"
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${
            isPrimerDone
              ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
              : 'bg-[#06b6d4]/10 border-[#06b6d4]/35 text-cyan-200'
          }`}
          title={`Sistema ativo na preparação (${effectiveSubstrate}): ${primerInfo.label}`}
        >
          {isPrimerDone ? (
            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
          ) : (
            <Layers className="w-3 h-3 text-[#06b6d4] shrink-0" />
          )}
          <span>{primerInfo.label}</span>
          {!isPrimerDone && primerPctRounded > 0 && (
            <span className="font-mono font-bold text-[#f59e0b] tabular-nums ml-0.5">
              {primerPctRounded}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChemistryTelemetryHud;
