import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Smartphone,
  AlertTriangle,
  Wind,
  ShieldCheck,
} from 'lucide-react';
import type { PreparationState } from '../types';
import {
  formatCampaignBRL,
  type CampaignContractV2,
  type CampaignUpgradeId,
} from '../utils/campaignV2';

export interface CampaignJobChecklistHudProps {
  contract: CampaignContractV2;
  prepState: PreparationState;
  unlockedUpgradeIds: CampaignUpgradeId[];
  onDeliverJob: () => void;
  onOpenCareerOffice: () => void;
  onOpenPaulaoPhone?: () => void;
  hasPendingDoorDelivery?: boolean;
  belowPillSlot?: React.ReactNode;
}

export const CampaignJobChecklistHud: React.FC<CampaignJobChecklistHudProps> = ({
  contract,
  prepState,
  unlockedUpgradeIds: _unlockedUpgradeIds,
  onDeliverJob,
  onOpenCareerOffice,
  onOpenPaulaoPhone,
  hasPendingDoorDelivery = false,
  belowPillSlot,
}) => {
  const [collapsed, setCollapsed] = useState(true);
  const [confirmEarlyDeliver, setConfirmEarlyDeliver] = useState(false);

  const measuredArea =
    prepState.tapeMeasurement?.totalUsefulAreaM2 && prepState.tapeMeasurement.totalUsefulAreaM2 > 0
      ? prepState.tapeMeasurement.totalUsefulAreaM2
      : prepState.measuredAreaM2 ?? 0;
  const step1MeasureDone = Boolean(prepState.isRoomMeasured && measuredArea > 0);

  const prepCount = [
    Boolean(prepState.isFloorClean),
    Boolean(prepState.isFloorSanded),
    Boolean(prepState.isPrimerApplied),
    Boolean(prepState.isFloorLeveled),
  ].filter(Boolean).length;
  const isWindowOpenNow = Boolean(prepState.isArchWindowOpen);
  const isWindowOpenInResin = Boolean(prepState.isWindowOpenDuringResinStage);
  const isWindowOpenInPrep = Boolean(prepState.isWindowOpenDuringPrepStage);
  const prepDustExposureSec = Math.max(0, Math.round(prepState.windowOpenDuringPrepSec ?? 0));
  const resinDustExposureSec = Math.max(0, Math.round(prepState.windowOpenDuringResinSec ?? 0));
  const totalWindowExposureSec = prepDustExposureSec + resinDustExposureSec;
  const step2PrepDone = prepCount >= 4 && !isWindowOpenNow && !isWindowOpenInResin;

  const step3ScaleDone = Boolean(
    prepState.isStage2Complete ||
      prepState.isFloorEpoxyPoured ||
      (prepState.completedBatchesCount ?? 0) > 0
  );

  const spreadPct = Math.max(
    prepState.totalRoomSpreadPct ?? 0,
    prepState.squeegeeSpreadPct ?? 0
  );
  const step4FinishDone = Boolean(
    prepState.isWorkCompleted ||
      (prepState.isResinSpread && (prepState.isBubblesPopped || prepState.isHeatGunFinished))
  );

  const steps = [
    {
      id: 'measure',
      label: contract.recommendsSubtraction
        ? 'Medir área útil (- Subtrair ilha)'
        : 'Medir área útil (m²)',
      done: step1MeasureDone,
      statusText: step1MeasureDone ? `${measuredArea.toFixed(1)} m²` : 'Pendente',
    },
    {
      id: 'prep',
      label: 'Preparar piso & fechar janela',
      done: step2PrepDone,
      statusText: isWindowOpenInResin
        ? 'Poeira na resina!'
        : isWindowOpenInPrep
          ? 'Brisa no preparo'
          : isWindowOpenNow
            ? 'Janela aberta!'
            : `${prepCount}/4 etapas`,
      warning: isWindowOpenNow || isWindowOpenInResin,
    },
    {
      id: 'scale',
      label: 'Pesar mistura 2:1 na Balança',
      done: step3ScaleDone,
      statusText: step3ScaleDone
        ? `${prepState.completedBatchesCount ?? 0}/${Math.max(1, prepState.totalBatchesNeeded ?? contract.expectedBatches)} bat.`
        : '1,2 kg/m²',
    },
    {
      id: 'finish',
      label: 'Aplicar & finalizar brilho',
      done: step4FinishDone,
      statusText: `${spreadPct}%`,
    },
  ];

  const completedStepsCount = steps.filter((s) => s.done).length;
  const readyForFullDelivery = step4FinishDone || spreadPct >= 90;

  const handleDeliverClick = () => {
    if (!readyForFullDelivery && !confirmEarlyDeliver) {
      setConfirmEarlyDeliver(true);
      return;
    }
    setConfirmEarlyDeliver(false);
    onDeliverJob();
  };

  return (
    <div className="fixed top-3 right-3 z-40 flex flex-col items-end gap-1.5 pointer-events-none">
      <aside
        data-testid="campaign-job-checklist-hud"
        className={`pointer-events-auto text-xs overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.65)] border border-slate-700/60 bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/80 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-xl ${
          collapsed
            ? 'w-auto max-w-[calc(100vw-24px)] rounded-xl'
            : 'w-[290px] sm:w-[310px] [@media(max-height:520px)]:max-h-[calc(100vh-24px)] [@media(max-height:520px)]:overflow-y-auto rounded-2xl'
        }`}
      >
      {collapsed ? (
        <div className="px-2.5 py-1.5 bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/70 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:backdrop-blur-xl flex items-center gap-2">
          <button
            type="button"
            data-testid="hud-open-office-btn"
            onClick={onOpenCareerOffice}
            className="relative p-1 rounded-lg hover:bg-slate-800 text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer shrink-0"
            title="Abrir Celular / WhatsApp da Campanha"
            aria-label="Abrir Celular / WhatsApp da Campanha"
          >
            <Smartphone className="w-3.5 h-3.5" />
            {hasPendingDoorDelivery && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-950" />
            )}
          </button>

          <span className="w-px h-4 bg-slate-700/80 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer hover:opacity-90 transition-opacity pr-0.5"
            title="Expandir checklist da obra"
            aria-label="Expandir checklist da obra"
          >
            <span className="text-[11px] font-bold text-amber-400 whitespace-nowrap tracking-wide">
              Obra 0{contract.order}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] font-bold text-white truncate">
              {contract.clientName} ({completedStepsCount}/4)
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] font-extrabold text-emerald-400 whitespace-nowrap tabular-nums">
              {formatCampaignBRL(contract.basePayoutBRL)}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-300 shrink-0 ml-0.5" />
          </button>
        </div>
      ) : (
        /* Header compacto expandido */
        <div className="px-3 py-2.5 bg-slate-900/92 [@media(min-width:768px)_and_(min-height:521px)_and_(pointer:fine)]:bg-slate-900/75 border-b border-slate-700/50 flex items-center gap-2">
          <button
            type="button"
            data-testid="hud-open-office-btn"
            onClick={onOpenCareerOffice}
            className="relative p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border border-slate-700/80 transition-colors cursor-pointer shrink-0"
            title="Abrir Celular / WhatsApp da Campanha"
            aria-label="Abrir Celular / WhatsApp da Campanha"
          >
            <Smartphone className="w-3.5 h-3.5" />
            {hasPendingDoorDelivery && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-950" />
            )}
          </button>

          <span className="w-px h-6 bg-slate-700/80 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="flex-1 flex items-center justify-between gap-2 min-w-0 text-left cursor-pointer hover:opacity-90 transition-opacity"
            title="Recolher checklist"
            aria-label="Recolher checklist"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-400 truncate">
                Obra 0{contract.order} · {contract.clientName}
              </div>
              <div className="text-xs font-extrabold text-white truncate">{contract.shortTitle}</div>
            </div>
            <ChevronUp className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          </button>
        </div>
      )}

      {!collapsed && (
        <div className="p-3 space-y-2.5">
          {/* Resumo da meta */}
          <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
            <span className="truncate">
              Acabamento: <strong className="text-white">{contract.finishLabel}</strong>
            </span>
            <span className="font-bold text-emerald-400 shrink-0 ml-2">
              {formatCampaignBRL(contract.basePayoutBRL)}+
            </span>
          </div>

          {/* Lista compacta de 4 passos */}
          <ul className="space-y-1.5">
            {steps.map((step) => (
              <li
                key={step.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                  step.done
                    ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                    : step.warning
                      ? 'bg-amber-950/35 border-amber-500/40 text-amber-200'
                      : 'bg-slate-900/80 border-slate-800 text-slate-300'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : step.warning ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span className="truncate text-[11px] font-medium">{step.label}</span>
                </span>
                <span className="text-[10.5px] font-mono tabular-nums shrink-0 opacity-90">
                  {step.statusText}
                </span>
              </li>
            ))}
          </ul>

          {/* Estado vivo da Janela / Controle de Poeira */}
          {(() => {
            const isWindowActuallyOpen =
              isWindowOpenNow ||
              isWindowOpenInResin ||
              isWindowOpenInPrep ||
              (prepState.windowOpen01 ?? 0) > 0.02;
            return (
              <div
                data-testid="hud-window-dust-status"
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                  isWindowOpenInResin
                    ? 'bg-rose-950/45 border-rose-500/45 text-rose-200'
                    : isWindowActuallyOpen
                      ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                      : 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0 font-medium">
                  {isWindowActuallyOpen ? (
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isWindowOpenInResin ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">
                    {isWindowActuallyOpen
                      ? 'Aberta • Risco de poeira!'
                      : 'Janela fechada • Sem poeira'}
                  </span>
                </span>
                <span className="text-[10px] font-mono font-bold tabular-nums shrink-0 opacity-90">
                  {isWindowActuallyOpen
                    ? totalWindowExposureSec > 0
                      ? `${totalWindowExposureSec}s exp.`
                      : 'Aberta'
                    : 'OK'}
                </span>
              </div>
            );
          })()}

          {onOpenPaulaoPhone && (
            <button
              type="button"
              onClick={onOpenPaulaoPhone}
              className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-cyan-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Abrir Celular do Paulão: Etapas, Piso e Reposição (C)"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Celular do Paulão · Guia &amp; Reposição [C]</span>
            </button>
          )}

          {/* Confirmação rápida se entregar antes de concluir */}
          {confirmEarlyDeliver ? (
            <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-400/50 space-y-2">
              <p className="text-[11px] text-amber-100 leading-snug">
                Ainda restam etapas ({completedStepsCount}/4). Entregas abaixo de 3,0 ★ (60%) ou sem
                aplicar o piso não são aprovadas nem liberam pagamento. Confirmar entrega?
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmEarlyDeliver(false)}
                  className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
                >
                  Continuar Obra
                </button>
                <button
                  type="button"
                  data-testid="confirm-deliver-job-btn"
                  onClick={handleDeliverClick}
                  className="flex-1 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] cursor-pointer"
                >
                  Entregar Agora
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="deliver-job-btn"
              onClick={handleDeliverClick}
              className={`w-full py-2.5 px-3 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                readyForFullDelivery
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Entregar Obra ({completedStepsCount}/4)</span>
            </button>
          )}
        </div>
      )}
      </aside>
      {belowPillSlot}
    </div>
  );
};

export default CampaignJobChecklistHud;
