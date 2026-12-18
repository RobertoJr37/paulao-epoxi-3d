import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  RotateCcw,
  Smartphone,
  Star,
  Trophy,
} from 'lucide-react';
import {
  formatCampaignBRL,
  getCampaignClientReaction,
  getCampaignContractById,
  type CampaignCompanyTier,
  type CampaignDeliveryEvaluation,
} from '../utils/campaignV2';
import { useGamepadMenuNavigation } from '../utils/useGamepadMenuNavigation';
import {
  CampaignClientAvatar,
  CampaignClientPortraitModal,
} from './CampaignClientAvatar';

export interface CampaignDeliveryReportModalProps {
  evaluation: CampaignDeliveryEvaluation;
  updatedCashBRL: number;
  updatedReputationStars: number;
  updatedTier: CampaignCompanyTier;
  hasNextContractAvailable: boolean;
  onBackToOffice: () => void;
  onRetryContract?: () => void;
  onStartNextContract?: () => void;
}

export const CampaignDeliveryReportModal: React.FC<CampaignDeliveryReportModalProps> = ({
  evaluation,
  updatedCashBRL,
  updatedReputationStars,
  updatedTier,
  hasNextContractAvailable,
  onBackToOffice,
  onRetryContract,
  onStartNextContract,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [portraitPreviewOpen, setPortraitPreviewOpen] = useState(false);

  const contract = useMemo(
    () => getCampaignContractById(evaluation.contractId),
    [evaluation.contractId]
  );

  const deliveryReaction = useMemo(
    () =>
      getCampaignClientReaction({
        contract,
        isUnlocked: true,
        isActiveJob: false,
        evaluation,
      }),
    [contract, evaluation]
  );

  useGamepadMenuNavigation({
    enabled: true,
    containerRef,
    onBack: () => {
      if (portraitPreviewOpen) {
        setPortraitPreviewOpen(false);
        return;
      }
      onBackToOffice();
    },
    allowStartAsBack: true,
    focusResetKey: `delivery-report-${evaluation.contractId}-${evaluation.passed ? 'pass' : 'fail'}-${evaluation.totalPayoutBRL}-${portraitPreviewOpen ? 'portrait' : 'main'}`,
  });

  const fullStars = Math.floor(evaluation.stars);
  const isApproved = evaluation.passed;
  const showNextBtn = isApproved && hasNextContractAvailable && Boolean(onStartNextContract);
  const showRetryPrimary = !isApproved && Boolean(onRetryContract);
  const reactionToneClass =
    deliveryReaction.tone === 'positive'
      ? 'text-emerald-300'
      : deliveryReaction.tone === 'warning'
        ? 'text-rose-300'
        : 'text-amber-300';

  return (
    <div
      ref={containerRef}
      data-testid="campaign-delivery-report-modal"
      data-delivery-passed={isApproved ? 'true' : 'false'}
      className="fixed inset-0 z-[115] flex items-center justify-center p-3 sm:p-4 bg-slate-950/92 overflow-y-auto"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-slate-950 border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Cabeçalho */}
        <div className="shrink-0 px-5 sm:px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isApproved
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                  : 'bg-rose-500/15 border-rose-400/45 text-rose-400'
              }`}
            >
              {isApproved ? <Award className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div
                className={`text-[11px] font-bold uppercase tracking-[0.14em] ${
                  isApproved ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isApproved
                  ? 'Relatório de Entrega · Aprovado'
                  : 'Entrega Reprovada · Abaixo do Mínimo'}
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                {evaluation.contractTitle}
              </h2>
            </div>
          </div>

          <div className="text-right shrink-0 tabular-nums">
            <div className="flex items-center justify-end gap-0.5 text-amber-400">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-4 h-4 ${
                    n <= fullStars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
            <div
              className={`text-sm font-extrabold mt-0.5 ${
                isApproved ? 'text-amber-300' : 'text-rose-300'
              }`}
            >
              {evaluation.stars.toFixed(1).replace('.', ',')} / 5,0 ({evaluation.overallScore}%)
            </div>
          </div>
        </div>

        {/* Corpo */}
        <div className="flex-1 min-h-0 p-5 sm:p-6 space-y-5 overflow-y-auto epoxi-scroll">
          {/* Aviso de reprovação quando abaixo da nota mínima */}
          {!isApproved && evaluation.failReason && (
            <div
              data-testid="delivery-report-fail-banner"
              className="p-3.5 rounded-xl bg-rose-950/45 border border-rose-500/45 text-xs text-rose-100 flex items-start gap-2.5 leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-extrabold uppercase tracking-wider text-[10.5px] text-rose-300">
                  Mínimo para aprovação: {evaluation.minPassStars.toFixed(1).replace('.', ',')} ★ (
                  {evaluation.minPassScore}%) + Aplicação do Piso
                </div>
                <p>{evaluation.failReason}</p>
              </div>
            </div>
          )}

          {/* Comentário e Perfil do Cliente (estilo WhatsApp) */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 leading-relaxed flex items-start gap-3.5">
            <CampaignClientAvatar
              contract={contract}
              size="lg"
              completed={isApproved}
              showZoomCue
              onClick={() => setPortraitPreviewOpen(true)}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    {evaluation.clientName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {contract.clientRoleLabel} · “{contract.clientStatusText}”
                  </div>
                </div>
                <span className={`text-[11px] font-bold shrink-0 ${reactionToneClass}`}>
                  {deliveryReaction.label}
                </span>
              </div>
              <p className="text-xs text-slate-200 pt-1 leading-relaxed">
                {evaluation.clientComment}
              </p>
            </div>
          </div>

          {/* 4 Critérios Objetivos */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Critérios Técnicos da Obra
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {evaluation.criteria.map((c) => {
                const barColor =
                  c.status === 'excelente'
                    ? 'bg-emerald-400'
                    : c.status === 'bom'
                      ? 'bg-sky-400'
                      : c.status === 'atencao'
                        ? 'bg-amber-400'
                        : 'bg-rose-400';

                return (
                  <div
                    key={c.id}
                    data-testid={`report-criterion-${c.id}`}
                    className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white">{c.label}</span>
                      <span
                        className={`font-extrabold font-mono tabular-nums ${
                          c.score === 0 ? 'text-rose-300' : 'text-slate-100'
                        }`}
                      >
                        {c.score}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${c.score}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{c.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Resumo Financeiro e Progresso da Empresa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs tabular-nums">
            <div
              className={`p-4 rounded-xl border space-y-1.5 ${
                isApproved
                  ? 'bg-emerald-950/30 border-emerald-500/40'
                  : 'bg-rose-950/25 border-rose-500/35'
              }`}
            >
              <div
                className={`text-[10.5px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  isApproved ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{isApproved ? 'Pagamento Recebido' : 'Pagamento Retido'}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>
                  Valor base
                  {!isApproved ? ' (obra não aprovada)' : evaluation.isFirstCompletion ? '' : ' (repetição 75%)'}:
                </span>
                <strong className="text-white">{formatCampaignBRL(evaluation.basePayoutBRL)}</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Bônus de excelência:</span>
                <strong className={isApproved ? 'text-amber-300' : 'text-slate-400'}>
                  +{formatCampaignBRL(evaluation.excellenceBonusBRL)}
                </strong>
              </div>
              <div
                className={`pt-1.5 border-t flex justify-between text-sm font-extrabold ${
                  isApproved
                    ? 'border-emerald-500/30 text-emerald-300'
                    : 'border-rose-500/30 text-rose-300'
                }`}
              >
                <span>Total creditado:</span>
                <span>+{formatCampaignBRL(evaluation.totalPayoutBRL)}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" />
                <span>Status Atual da Empresa</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Caixa atual:</span>
                <strong className="text-emerald-300">{formatCampaignBRL(updatedCashBRL)}</strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Reputação média:</span>
                <strong className="text-amber-300">
                  {updatedReputationStars.toFixed(1).replace('.', ',')} / 5,0 ★
                </strong>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Nível da empresa:</span>
                <strong className="text-white">{updatedTier.title}</strong>
              </div>
            </div>
          </div>

          {isApproved && evaluation.unlockedNextContractTitle && (
            <div className="p-3 rounded-xl bg-sky-950/35 border border-sky-400/40 text-xs text-sky-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                Novo contrato liberado no Celular:{' '}
                <strong className="text-white">{evaluation.unlockedNextContractTitle}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Ações Finais fixas no rodapé */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-t border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            data-testid="report-back-office-btn"
            data-gp-autofocus={!showNextBtn && !showRetryPrimary ? 'true' : undefined}
            onClick={onBackToOffice}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>Voltar ao Escritório / Loja</span>
          </button>

          {onRetryContract && (!isApproved || !showNextBtn) && (
            <button
              type="button"
              data-testid="report-retry-contract-btn"
              data-gp-autofocus={showRetryPrimary ? 'true' : undefined}
              onClick={onRetryContract}
              className={`px-5 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
                showRetryPrimary
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/40'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Repetir Obra</span>
            </button>
          )}

          {showNextBtn && onStartNextContract && (
            <button
              type="button"
              data-testid="report-next-contract-btn"
              data-gp-autofocus="true"
              onClick={onStartNextContract}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Próximo Contrato</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {portraitPreviewOpen && (
        <CampaignClientPortraitModal
          contract={contract}
          reaction={deliveryReaction}
          zIndexClass="z-[120]"
          onClose={() => setPortraitPreviewOpen(false)}
        />
      )}
    </div>
  );
};

export default CampaignDeliveryReportModal;
