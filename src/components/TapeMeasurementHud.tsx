import React from 'react';
import {
  formatAreaM2PtBr,
  formatMassKgOrGramsPtBr,
  formatMetersPtBr,
  type TapeMeasurementHudSnapshot,
} from '../utils/tapeMeasurement.ts';

export interface TapeMeasurementHudProps {
  snapshot?: TapeMeasurementHudSnapshot;
  onSwapAxis: () => void;
  onAddSection: () => void;
  onSubtractSection: () => void;
  onReset: () => void;
}

export const TapeMeasurementHud: React.FC<TapeMeasurementHudProps> = ({
  snapshot,
  onSwapAxis,
  onAddSection,
  onSubtractSection,
  onReset,
}) => {
  if (!snapshot || snapshot.activeTool === 'none') {
    return null;
  }

  const isManual = snapshot.activeTool === 'manual_tape';
  const isLengthNext = snapshot.nextAxis === 'length';
  const isSubtractPending = snapshot.pendingSign === -1;
  const hasBothAxes =
    snapshot.activeLengthM !== null &&
    snapshot.activeWidthM !== null &&
    snapshot.activeLengthM > 0 &&
    snapshot.activeWidthM > 0;
  const isBlankCurrent = snapshot.activeLengthM === null && snapshot.activeWidthM === null;

  const canAddAction = hasBothAxes || (isBlankCurrent && isSubtractPending);
  const canSubtractAction = hasBothAxes || (isBlankCurrent && !isSubtractPending);

  const isLaserBeamArmed = Boolean(snapshot.laserBeamArmed);
  const isCasePressing = Boolean(snapshot.manualTapeCasePressActive);

  const liveReadoutLabel = isManual
    ? snapshot.manualTapeAnchored
      ? isCasePressing
        ? 'Encostando caixa na parede (+7,5 cm)...'
        : snapshot.hasRearWallContact
          ? 'Fita Crepe no zero · Caixa na parede (+7,5 cm)'
          : 'Fita Crepe no ponto zero · Recuo Strafe ativo'
      : 'Pronta para fixar ponta com Fita Crepe no zero'
    : isLaserBeamArmed
      ? snapshot.hasRearWallContact
        ? 'Laser ligado · Medição Parede-a-Parede'
        : 'Laser ligado · Ref. traseira em mão livre'
      : 'Laser desligado · 1º toque liga e posiciona';

  const { scaleTargets } = snapshot;

  return (
    <div
      data-testid="tape-measurement-hud"
      className="fixed bottom-12 left-3 z-[64] pointer-events-auto w-[348px] max-w-[calc(100vw-24px)] rounded-xl border border-white/15 bg-slate-950/92 px-3.5 py-2.5 text-slate-100 shadow-2xl select-none space-y-2"
    >
      {/* Cabeçalho + Leitura Instantânea */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-2">
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold tracking-wide text-amber-300 uppercase">
            {isManual ? 'Trena Manual (Fita 3D)' : 'Trena a Laser (Ref. Traseira)'}
          </div>
          <div className="text-[10.5px] font-medium text-slate-300 truncate">
            {liveReadoutLabel}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div
            data-testid="tape-hud-live-distance"
            className="text-lg font-black leading-none text-white tabular-nums"
          >
            {formatMetersPtBr(snapshot.liveDistanceMeters)}
          </div>
          <div className="mt-1 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
            {isSubtractPending ? 'Seção atual: Subtrair (-)' : 'Seção atual: Somar (+)'}
          </div>
        </div>
      </div>

      {/* Status de Encoste na Parede (Trena Manual e Trena a Laser) */}
      <div
        data-testid="tape-hud-rear-ref-status"
        className={`flex items-center justify-between rounded-lg border px-2.5 py-1 text-[10.5px] transition-colors ${
          snapshot.hasRearWallContact
            ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
            : !isManual && isLaserBeamArmed
              ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
              : 'border-white/10 bg-slate-900/60 text-slate-400'
        }`}
      >
        <div className="flex items-center gap-1.5 font-bold">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              snapshot.hasRearWallContact
                ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse'
                : !isManual && isLaserBeamArmed
                  ? 'bg-rose-400 shadow-[0_0_8px_#fb7185] animate-pulse'
                  : 'bg-slate-500'
            }`}
          />
          <span>
            {isManual
              ? snapshot.hasRearWallContact
                ? 'Ponta: Encostada na parede ✓ (+7,5 cm caixa)'
                : snapshot.manualTapeAnchored
                  ? 'Zero: Fita Crepe colada · Esticando fita'
                  : 'Gancho: Aproxime da parede/rodapé'
              : !isLaserBeamArmed
                ? 'Feixe Laser: Desligado (Standby)'
                : snapshot.hasRearWallContact
                  ? 'Ref. Traseira: Encostada na parede ✓'
                  : 'Ref. Traseira: Mão livre'}
          </span>
        </div>
        <div className="font-extrabold tabular-nums">
          {isManual
            ? snapshot.hasRearWallContact
              ? 'Parede-a-Parede'
              : snapshot.manualTapeAnchored
                ? 'Strafe ativo'
                : 'Aguardando 1º ponto'
            : !isLaserBeamArmed
              ? '1º Toque: Ligar'
              : snapshot.hasRearWallContact
                ? 'Parede-a-Parede'
                : 'Base portátil'}
        </div>
      </div>

      {/* Orientação Direta de Eixo: COMP. (C) -> LARG. (L) */}
      <div
        data-testid="tape-hud-axis-guide"
        className={`rounded-lg border px-2.5 py-1 text-[10.5px] font-bold leading-snug ${
          hasBothAxes
            ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
            : !isLengthNext
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
              : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
        }`}
      >
        {hasBothAxes
          ? '✅ COMP. (C) e LARG. (L) gravados — área útil pronta!'
          : !isLengthNext
            ? '👉 Agora mire/encoste na parede lateral destacada e grave LARG. (L) [Clique / X]'
            : '👉 1º passo: mire/encoste na parede frontal destacada e grave COMP. (C) [Clique / X]'}
      </div>

      {/* Eixos Ativos (C / L) e Área da Seção Atual */}
      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
        <div
          className={`rounded-lg border px-2 py-1.5 ${
            isLengthNext
              ? 'border-amber-400/75 bg-amber-500/15 text-amber-100'
              : 'border-white/10 bg-slate-900/80 text-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Comp. (C)</span>
            {isLengthNext && <span className="text-amber-300">Próx.</span>}
          </div>
          <div
            data-testid="tape-hud-length"
            className="mt-0.5 font-extrabold text-xs tabular-nums text-white"
          >
            {formatMetersPtBr(snapshot.activeLengthM)}
          </div>
        </div>

        <div
          className={`rounded-lg border px-2 py-1.5 ${
            !isLengthNext
              ? 'border-amber-400/75 bg-amber-500/15 text-amber-100'
              : 'border-white/10 bg-slate-900/80 text-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            <span>Larg. (L)</span>
            {!isLengthNext && <span className="text-amber-300">Próx.</span>}
          </div>
          <div
            data-testid="tape-hud-width"
            className="mt-0.5 font-extrabold text-xs tabular-nums text-white"
          >
            {formatMetersPtBr(snapshot.activeWidthM)}
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-slate-900/80 px-2 py-1.5">
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            Seção (C×L)
          </div>
          <div
            data-testid="tape-hud-section-area"
            className={`mt-0.5 font-extrabold text-xs tabular-nums ${
              isSubtractPending ? 'text-rose-300' : 'text-cyan-300'
            }`}
          >
            {snapshot.activeSectionAreaM2 !== null
              ? `${isSubtractPending ? '-' : ''}${formatAreaM2PtBr(snapshot.activeSectionAreaM2)}`
              : '—'}
          </div>
        </div>
      </div>

      {/* Área Total Útil & Meta 2:1 na Balança */}
      <div className="rounded-lg border border-emerald-400/30 bg-slate-900/90 px-2.5 py-2 space-y-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-200">
            Área Total Útil
            {snapshot.sectionsCount > 0 ? ` (${snapshot.sectionsCount} reg.)` : ''}
          </span>
          <span
            data-testid="tape-hud-total-area"
            className="font-black text-emerald-300 tabular-nums"
          >
            {formatAreaM2PtBr(snapshot.totalUsefulAreaM2)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-300 border-t border-white/10 pt-1 tabular-nums">
          <span className="font-semibold text-slate-400">Meta 2:1 (1,2 kg/m²)</span>
          <span data-testid="tape-hud-scale-targets" className="font-bold text-amber-200">
            {scaleTargets.hasMeasurement
              ? `${formatMassKgOrGramsPtBr(scaleTargets.batchResinAKg)} A + ${formatMassKgOrGramsPtBr(scaleTargets.batchCatalystBKg)} B${
                  scaleTargets.totalBatchesNeeded > 1
                    ? ` (${scaleTargets.totalBatchesNeeded}x bat.)`
                    : ''
                }`
              : '800 g A + 400 g B / m²'}
          </span>
        </div>
      </div>

      {/* Controles Diretos */}
      <div className="grid grid-cols-4 gap-1.5 text-[10.5px] font-bold">
        <button
          type="button"
          data-testid="tape-hud-swap-axis-btn"
          onClick={onSwapAxis}
          title="Alternar manualmente entre Comprimento (C) e Largura (L) [2]"
          className="rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 px-1.5 py-1.5 text-slate-100 transition-colors cursor-pointer truncate"
        >
          C ↔ L [2]
        </button>

        <button
          type="button"
          data-testid="tape-hud-add-section-btn"
          disabled={!canAddAction}
          onClick={onAddSection}
          title="Registrar seção e iniciar próxima área a somar [3]"
          className={`rounded-lg border px-1.5 py-1.5 transition-colors truncate ${
            canAddAction
              ? 'border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 cursor-pointer'
              : 'border-white/10 bg-slate-900/50 text-slate-500 cursor-not-allowed'
          }`}
        >
          + Seção [3]
        </button>

        <button
          type="button"
          data-testid="tape-hud-subtract-section-btn"
          disabled={!canSubtractAction}
          onClick={onSubtractSection}
          title="Salvar seção atual e subtrair próxima área (ilha/pilar) [4]"
          className={`rounded-lg border px-1.5 py-1.5 transition-colors truncate ${
            canSubtractAction
              ? 'border-rose-400/50 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 cursor-pointer'
              : 'border-white/10 bg-slate-900/50 text-slate-500 cursor-not-allowed'
          }`}
        >
          - Subtr. [4]
        </button>

        <button
          type="button"
          data-testid="tape-hud-reset-btn"
          onClick={onReset}
          title="Zerar todas as medições das trenas [5]"
          className="rounded-lg border border-white/15 bg-slate-900 hover:bg-rose-950/60 hover:border-rose-400/40 px-1.5 py-1.5 text-slate-200 transition-colors cursor-pointer truncate"
        >
          Zerar [5]
        </button>
      </div>

      {/* Dica Única Compacta */}
      <div className="text-[10px] text-slate-400 leading-snug whitespace-normal">
        {isManual
          ? snapshot.manualTapeAnchored
            ? '[Clique / X / E] Encostar caixa (+7,5cm) e gravar · [ESC / ○ / Dir.] Cancelar'
            : '[Clique / X / E] Prender Fita Crepe no ponto zero · [2-5] Ações'
          : isLaserBeamArmed
            ? `[Clique / X / E] Gravar ${isLengthNext ? 'COMP. (C)' : 'LARG. (L)'} · [ESC / ○ / Dir.] Desligar laser`
            : `[Clique / X / E] Ligar laser para ${isLengthNext ? 'COMP. (C)' : 'LARG. (L)'} · [2-5] Ações`}
      </div>
    </div>
  );
};

export default TapeMeasurementHud;
