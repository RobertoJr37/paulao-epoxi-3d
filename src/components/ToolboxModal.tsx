import React, { useEffect } from 'react';

export type CompactToolId =
  | 'manual_tape'
  | 'laser_meter'
  | 'orbital_sander'
  | 'desempenadeira'
  | 'spirit_level'
  | 'spiked_shoes'
  | 'knee_pads'
  | 'drill_mixer'
  | 'rodo_nivelador'
  | 'rodo_dentado'
  | 'rolo_quebra_bolhas'
  | 'soprador_termico';

export interface ToolboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCompactTool: (toolId: CompactToolId) => void;
  currentStep: string;
  isDrillStoredInToolbox?: boolean;
  hasSpikedShoes?: boolean;
  hasKneePads?: boolean;
  lockedToolIds?: CompactToolId[];
}

export const ToolboxModal: React.FC<ToolboxModalProps> = ({
  isOpen,
  onClose,
  onSelectCompactTool,
  currentStep,
  isDrillStoredInToolbox = false,
  hasSpikedShoes = false,
  hasKneePads = false,
  lockedToolIds = [],
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tools = [
    {
      id: 'manual_tape' as CompactToolId,
      name: 'Trena Manual (Fita 3D)',
      badge: '📏 Gaveta 5 • Fita 5m',
      category: 'Preparação',
      recommendedFor: 'CLEANING',
      description:
        'Carretel amarelo com gancho metálico na Gaveta 5 da Caixa de Ferramentas. Trave a ponta no piso/rodapé, caminhe esticando a fita 3D para medir cada seção e calcular os m² úteis (2:1).',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <path
            d="M14 44 C14 27 24 16 38 16 C48 16 54 24 54 34 C54 44 46 50 36 50 H14 Z"
            fill="#eab308"
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="36" cy="33" r="8" fill="#18181b" stroke="#0f172a" strokeWidth="2" />
          <path d="M14 44 H5 V49 H14" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="6" y1="49" x2="6" y2="54" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ),
      actionLabel: 'Equipar Trena Manual',
    },
    {
      id: 'laser_meter' as CompactToolId,
      name: 'Trena a Laser',
      badge: '📐 Gaveta 5 • Ref. Traseira',
      category: 'Preparação',
      recommendedFor: 'CLEANING',
      description:
        'Medidor digital com feixe vermelho contínuo e referência traseira. Aponte para paredes ou pilares para registrar Comprimento (C) e Largura (L) e gerar a meta 2:1 na balança.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="20" y="14" width="24" height="42" rx="4" fill="#eab308" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="23" y="18" width="18" height="14" rx="2" fill="#0f172a" />
          <rect x="25" y="20" width="14" height="10" rx="1" fill="#38bdf8" fillOpacity="0.85" />
          <circle cx="32" cy="40" r="4" fill="#ef4444" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="26" y="48" width="12" height="4" rx="1" fill="#18181b" />
          <line x1="32" y1="14" x2="32" y2="4" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ),
      actionLabel: 'Equipar Trena a Laser',
    },
    {
      id: 'orbital_sander' as CompactToolId,
      name: 'Lixadeira Orbital',
      badge: '🌀 Preparação • Abrasão',
      category: 'Preparação',
      recommendedFor: 'CLEANING',
      description:
        'Remove o brilho esmaltado da cerâmica criando micro-ranhuras de ancoragem e gerando poeira fina (que deve ser aspirada em seguida).',
      iconSvg: (
        <img
          src="/assets/aistudio/lixadeira_ce37b145.png"
          alt="Lixadeira Orbital"
          className="w-12 h-12 object-contain"
        />
      ),
      actionLabel: 'Equipar Lixadeira Orbital',
    },
    {
      id: 'desempenadeira' as CompactToolId,
      name: 'Desempenadeira / Espátula',
      badge: '🧱 Preparação • Primer & Rejunte',
      category: 'Preparação',
      recommendedFor: 'CLEANING',
      description:
        'Após aspirar a poeira da lixadeira, aplique o Primer e regularize a massa nos rejuntes/fissuras antes de passar a Régua de Nível.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="12" y="34" width="40" height="14" rx="2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M22 34 V24 H42 V34" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="20" y="18" width="24" height="8" rx="3" fill="#92400e" stroke="#0f172a" strokeWidth="2" />
        </svg>
      ),
      actionLabel: 'Equipar Desempenadeira',
    },
    {
      id: 'spirit_level' as CompactToolId,
      name: 'Régua de Nível',
      badge: '📏 Preparação • 1.20m',
      category: 'Preparação',
      recommendedFor: 'CLEANING',
      description:
        'Régua metálica de alumínio (1.20m) com bolha verde. Após aplicar a massa com a Desempenadeira, sarrafeie os pontos com [A] para nivelar.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="6" y="25" width="52" height="14" rx="2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="6" y="25" width="7" height="14" rx="1.5" fill="#18181b" />
          <rect x="51" y="25" width="7" height="14" rx="1.5" fill="#18181b" />
          <rect x="24" y="27" width="16" height="10" rx="2" fill="#18181b" />
          <rect x="26" y="29" width="12" height="6" rx="2" fill="#22c55e" />
          <ellipse cx="32" cy="32" rx="3" ry="2" fill="#dcfce7" />
        </svg>
      ),
      actionLabel: 'Equipar Régua de Nível',
    },
    {
      id: 'spiked_shoes' as CompactToolId,
      name: 'Sapato Prego',
      badge: hasSpikedShoes ? '🥾 EPI • CALÇADO' : '🥾 EPI • Pés',
      category: 'EPI',
      recommendedFor: 'APPLICATION',
      description:
        'Calçado com pinos metálicos para caminhar sobre o porcelanato líquido fresco sem deixar marcas.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <path
            d="M12 32 C12 24 20 20 28 20 H34 L38 28 L52 31 C55 32 56 35 56 38 V41 H10 V36 C10 34 11 32 12 32 Z"
            fill="#92400e"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="9" y="40" width="48" height="5" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <path
            d="M14 45 L15.5 55 L17 45 M22 45 L23.5 55 L25 45 M30 45 L31.5 55 L33 45 M38 45 L39.5 55 L41 45 M46 45 L47.5 55 L49 45 M52 45 L53.5 54 L55 45"
            fill="#e2e8f0"
            stroke="#334155"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ),
      actionLabel: hasSpikedShoes ? 'Remover Sapato Prego' : 'Calçar Sapato Prego',
    },
    {
      id: 'knee_pads' as CompactToolId,
      name: 'Joelheira em Gel (EPI)',
      badge: hasKneePads ? '🦵 EPI • EQUIPADA' : '🦵 EPI • Joelhos',
      category: 'EPI',
      recommendedFor: 'CLEANING',
      description:
        'Proteção anatômica em gel e neoprene nos joelhos. Aumenta em 3.5x a resistência e evita dor nos joelhos em tarefas ajoelhado (lixar, despejar, aplicar primer/massa e nivelar).',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="8" y="20" width="21" height="26" rx="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <rect x="11" y="24" width="15" height="18" rx="5" fill="#f97316" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="14" y="28" width="9" height="10" rx="3" fill="#0f172a" />
          <rect x="35" y="20" width="21" height="26" rx="7" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <rect x="38" y="24" width="15" height="18" rx="5" fill="#f97316" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="41" y="28" width="9" height="10" rx="3" fill="#0f172a" />
        </svg>
      ),
      actionLabel: hasKneePads ? 'Remover Joelheira' : 'Equipar Joelheira',
    },
    {
      id: 'rodo_nivelador' as CompactToolId,
      name: 'Rodo Nivelador',
      badge: '1º Passo • Lâmina Lisa',
      category: 'Espalhamento Inicial',
      recommendedFor: 'APPLICATION',
      description:
        'Lâmina lisa de borracha grafite escura para abrir e espalhar inicialmente a poça branca despejada (sem estrias) antes do Rodo Dentado.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="30" y="6" width="4" height="33" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <path d="M22 39 L32 31 L42 39" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="8" y="38" width="48" height="7" rx="2" fill="#475569" stroke="#0f172a" strokeWidth="2" />
          <rect x="9" y="45" width="46" height="8" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="12" y1="48" x2="52" y2="48" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      ),
      actionLabel: 'Equipar Rodo Nivelador',
    },
    {
      id: 'rodo_dentado' as CompactToolId,
      name: 'Rodo Dentado',
      badge: '2º Passo • Calibração 2mm',
      category: 'Calibração',
      recommendedFor: 'APPLICATION',
      description:
        'Rodo serrilhado para calibrar a espessura uniforme de 2 mm após o Rodo Nivelador, deixando estrias paralelas que se autonivelam.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="30" y="6" width="4" height="34" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <rect x="8" y="38" width="48" height="8" rx="2" fill="#ffb703" stroke="#0f172a" strokeWidth="2" />
          <path d="M10 46 H54 V52 L50 48 L46 52 L42 48 L38 52 L34 48 L30 52 L26 48 L22 52 L18 48 L14 52 L10 48 Z" fill="#e63946" stroke="#0f172a" strokeWidth="1.5" />
        </svg>
      ),
      actionLabel: 'Equipar Rodo Dentado',
    },
    {
      id: 'rolo_quebra_bolhas' as CompactToolId,
      name: 'Rolo Fura-Bolhas',
      badge: '3º Passo • Desaeramento',
      category: 'Desaeramento',
      recommendedFor: 'APPLICATION',
      description:
        'Cilindro denso de cravos para eliminar as microbolhas de ar aprisionadas na camada autonivelante e finalizar o setor.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <rect x="30" y="6" width="4" height="30" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <rect x="10" y="36" width="44" height="14" rx="4" fill="#1b9aaa" stroke="#0f172a" strokeWidth="2" />
        </svg>
      ),
      actionLabel: 'Equipar Rolo Fura-Bolhas',
    },
    {
      id: 'soprador_termico' as CompactToolId,
      name: 'Soprador Térmico',
      badge: '🔥 Aplicação • Acabamento',
      category: 'Acabamento',
      recommendedFor: 'APPLICATION',
      description:
        'Varredura térmica a ~20cm do piso após o Rolo Fura-Bolhas para eliminar microbolhas residuais e obter brilho espelhado vitrificado.',
      iconSvg: (
        <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12">
          <path d="M12 20 H38 L44 24 V32 L38 34 H28 L24 50 H16 L18 34 H12 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="44" y="23" width="10" height="10" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="2" />
          <path d="M56 24 L61 21 M56 28 L62 28 M56 32 L61 35" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      ),
      actionLabel: 'Equipar Soprador Térmico',
    },
  ];

  return (
    <div
      data-testid="toolbox-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-slate-900 border-2 border-amber-500/80 rounded-3xl shadow-[0_25px_60px_-15px_rgba(245,158,11,0.3)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 border-b border-amber-400/40 text-slate-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center font-black text-xl shadow-inner">
              🧰
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-wide text-slate-950">
                Interior da Caixa de Ferramentas
              </h2>
              <p className="text-xs font-bold text-amber-950/80">
                Ferramentas operacionais disponíveis na caixa de ferramentas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-950/15 hover:bg-slate-950/30 text-slate-950 font-black flex items-center justify-center transition-colors text-lg"
            title="Fechar (ESC)"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between bg-slate-800/80 rounded-2xl px-4 py-2.5 border border-white/10 text-xs text-slate-300">
            <span>
              Etapa Atual:{' '}
              <strong className="text-amber-400 uppercase tracking-wider">
                {currentStep === 'CLEANING'
                  ? 'Etapa 1: Preparação & Limpeza'
                  : currentStep === 'MIXING'
                  ? 'Etapa 2: Mistura da Resina'
                  : 'Etapa 3: Aplicação de Resina'}
              </strong>
            </span>
            <span className="text-slate-400">Clique no item desejado para retirar da caixa</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tools.map((tool) => {
              const isRecommended =
                (currentStep === 'MIXING' && tool.recommendedFor === 'MIXING') ||
                (currentStep === 'APPLICATION' && tool.recommendedFor === 'APPLICATION');

              const isActiveEpi =
                (tool.id === 'spiked_shoes' && hasSpikedShoes) ||
                (tool.id === 'knee_pads' && hasKneePads);
              const isLocked = lockedToolIds.includes(tool.id);
              return (
                <div
                  key={tool.id}
                  className={`group relative flex flex-col justify-between p-4 rounded-2xl border transition-all duration-200 ${
                    isLocked
                      ? 'bg-slate-900/80 border-slate-700/70 opacity-75'
                      : isActiveEpi
                        ? 'bg-emerald-950/35 border-emerald-400/80 shadow-lg shadow-emerald-500/15'
                        : isRecommended
                          ? 'bg-amber-950/20 border-amber-500/80 shadow-lg shadow-amber-500/10'
                          : 'bg-slate-800/60 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 group-hover:border-amber-400/50 transition-colors">
                        {tool.iconSvg}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                            isLocked
                              ? 'bg-slate-800 text-slate-300 border-slate-600'
                              : isActiveEpi
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                                : 'bg-amber-400/20 text-amber-300 border-amber-400/30'
                          }`}
                        >
                          {isLocked ? '🔒 Loja da Campanha' : tool.badge}
                        </span>
                        {isRecommended && !isActiveEpi && !isLocked && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            Recomendado
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base font-black text-slate-100 group-hover:text-amber-300 transition-colors">
                      {tool.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      {isLocked
                        ? 'Equipamento bloqueado no Modo Campanha. Compre na Loja do Escritório (Celular do Paulão) para liberar na Gaveta 5.'
                        : tool.description}
                    </p>
                  </div>

                  <button
                    disabled={isLocked}
                    onClick={() => {
                      if (isLocked) return;
                      onSelectCompactTool(tool.id);
                      onClose();
                    }}
                    className={`mt-4 w-full py-2.5 px-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md ${
                      isLocked
                        ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                        : isActiveEpi
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 active:scale-95'
                          : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 active:scale-95'
                    }`}
                  >
                    <span>{isLocked ? 'Disponível na Loja' : tool.actionLabel}</span>
                    {!isLocked && <span>→</span>}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <kbd className="px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-[11px] font-mono text-slate-300">
              ESC
            </kbd>{' '}
            para fechar a caixa
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ToolboxModal;
