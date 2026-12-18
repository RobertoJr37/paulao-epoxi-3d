import React, { memo, useState } from 'react';
import {
  getToolIconEntry,
  hasToolIconFailed,
  markToolIconFailed,
} from '../utils/toolIcons.ts';

export const ToolFallbackSvg: React.FC<{ toolId: string }> = ({ toolId }) => {
  switch (toolId) {
    case 'laser_meter':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="24" y="18" width="26" height="48" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.2" />
          <rect x="29" y="25" width="16" height="16" rx="2.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <circle cx="37" cy="49" r="3.4" fill="#ef4444" />
          <line x1="37" y1="18" x2="37" y2="6" stroke="#ef4444" strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );
    case 'manual_tape':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <path
            d="M18 54 C18 33 30 20 46 20 C58 20 66 30 66 42 C66 54 56 62 44 62 H18 Z"
            fill="#eab308"
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          <circle cx="44" cy="41" r="10" fill="#18181b" stroke="#0f172a" strokeWidth="2" />
          <path d="M18 54 H8 V60 H18" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'spirit_level':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="8" y="32" width="64" height="16" rx="3" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <rect x="30" y="34" width="20" height="12" rx="2" fill="#0f172a" />
          <rect x="33" y="36" width="14" height="8" rx="2" fill="#22c55e" />
          <ellipse cx="40" cy="40" rx="3.5" ry="2.2" fill="#dcfce7" />
        </svg>
      );
    case 'pro_spreader':
    case 'rodo_dentado':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <line x1="40" y1="10" x2="40" y2="43" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="14" y="42" width="52" height="10" rx="3" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="1.8" />
          <path
            d="M16 52 L16 61 L20 61 L20 55 L24 55 L24 61 L28 61 L28 55 L32 55 L32 61 L36 61 L36 55 L40 55 L40 61 L44 61 L44 55 L48 55 L48 61 L52 61 L52 55 L56 55 L56 61 L60 61 L60 55 L64 55 L64 61 L64 52 Z"
            fill="#38bdf8"
          />
        </svg>
      );
    case 'rodo_nivelador':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <line x1="40" y1="10" x2="40" y2="44" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="12" y="44" width="56" height="9" rx="2.5" fill="#475569" stroke="#cbd5e1" strokeWidth="1.6" />
          <rect x="13" y="53" width="54" height="8" rx="2" fill="#0f172a" />
        </svg>
      );
    case 'rolo_quebra_bolhas':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <line x1="40" y1="12" x2="40" y2="40" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
          <rect x="14" y="40" width="52" height="18" rx="5" fill="#0284c7" stroke="#bae6fd" strokeWidth="2" />
        </svg>
      );
    case 'rolo_primer':
    case 'rolo_anti_gota':
    case 'rolo_gota':
    case 'primer_roller':
    case 'wool_roller':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          {/* Haste metálica em "L" conectando o cilindro ao cabo */}
          <path
            d="M61 23 H67 C69 23 70 24.5 70 26.5 V31 C70 34.5 67.5 37 64 37 H43 C40 37 38 39 38 42 V48"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Tampas laterais do eixo do rolo */}
          <rect x="12" y="17.5" width="4" height="11" rx="1.5" fill="#64748b" />
          <rect x="59" y="17.5" width="4" height="11" rx="1.5" fill="#64748b" />
          {/* Cilindro macio branco-pérola de algodão (anti-gota) com sombreamento suave */}
          <rect x="15" y="13" width="45" height="20" rx="7" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="17" y="25.5" width="41" height="5.5" rx="2.5" fill="#e2e8f0" />
          <line x1="21" y1="18" x2="54" y2="18" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="22" y1="22.5" x2="31" y2="22.5" stroke="#cbd5e1" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="37" y1="22.5" x2="49" y2="22.5" stroke="#cbd5e1" strokeWidth="1.4" strokeLinecap="round" />
          {/* Cabo ergonômico escuro/amarelo */}
          <rect x="32" y="47" width="12" height="23" rx="4.5" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
          <rect x="33.5" y="48.5" width="9" height="4.5" rx="1.5" fill="#f59e0b" />
          <line x1="35" y1="57" x2="41" y2="57" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="35" y1="60.5" x2="41" y2="60.5" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="38" cy="65.5" r="1.7" fill="#0f172a" />
        </svg>
      );
    case 'pro_blower_vent':
    case 'soprador_termico':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="14" y="24" width="34" height="17" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          <polygon points="48,27 60,29 60,36 48,38" fill="#cbd5e1" />
          <path d="M24 41 L20 60 L30 60 L33 41 Z" fill="#0f172a" stroke="#64748b" strokeWidth="1.8" />
          <rect x="27" y="45" width="5" height="6" rx="1.5" fill="#f59e0b" />
        </svg>
      );
    case 'metallic_3d_kit':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="13" y="24" width="24" height="40" rx="5" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="2" />
          <rect x="19" y="17" width="12" height="7" rx="2" fill="#e2e8f0" />
          <rect x="42" y="31" width="25" height="33" rx="5" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
        </svg>
      );
    case 'knee_pads':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="12" y="24" width="24" height="32" rx="8" fill="#1e293b" stroke="#f97316" strokeWidth="2" />
          <rect x="44" y="24" width="24" height="32" rx="8" fill="#1e293b" stroke="#f97316" strokeWidth="2" />
        </svg>
      );
    case 'spiked_shoes':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="14" y="40" width="52" height="9" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <path d="M20 49 L22 62 L24 49 M34 49 L36 62 L38 49 M48 49 L50 62 L52 49 M60 49 L62 62 L64 49" stroke="#e2e8f0" strokeWidth="2" />
        </svg>
      );
    case 'orbital_sander':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="18" y="46" width="44" height="12" rx="4" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
          <path d="M24 46 C26 24, 54 24, 56 46 Z" fill="#f59e0b" />
        </svg>
      );
    case 'desempenadeira':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="14" y="44" width="52" height="16" rx="2" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <rect x="26" y="24" width="28" height="10" rx="3" fill="#b45309" stroke="#78350f" strokeWidth="2" />
        </svg>
      );
    case 'espatula_acabamento':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <polygon points="18,16 62,16 48,46 32,46" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <rect x="35" y="46" width="10" height="22" rx="4" fill="#d97706" />
        </svg>
      );
    case 'rubber_mallet':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          <rect x="18" y="18" width="44" height="20" rx="5" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
          <rect x="36" y="38" width="8" height="30" rx="3" fill="#f59e0b" />
        </svg>
      );
    case 'degreaser_bottle':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          {/* Bico e cabeçote borrifador com gatilho spray */}
          <rect x="28" y="10" width="22" height="9" rx="2.5" fill="#f59e0b" stroke="#fbbf24" strokeWidth="1.5" />
          <polygon points="50,11 58,13 58,17 50,18" fill="#38bdf8" />
          <path d="M47 19 L54 28 L49 30 L43 19 Z" fill="#ef4444" />
          {/* Gargalo ergonômico */}
          <path d="M33 19 H43 L46 31 H30 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
          {/* Corpo do frasco borrifador desengraxante */}
          <rect x="23" y="31" width="30" height="37" rx="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          {/* Rótulo técnico amarelo/ciano */}
          <rect x="26" y="39" width="24" height="18" rx="3" fill="#0284c7" stroke="#f59e0b" strokeWidth="1.5" />
          <line x1="30" y1="45" x2="46" y2="45" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="30" y1="51" x2="42" y2="51" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'primer_gallon':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          {/* Tampa roscada azul-petróleo */}
          <rect x="20" y="11" width="14" height="7" rx="2" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
          {/* Corpo do galão cinza escuro com ombro inclinado e alça lateral */}
          <path
            d="M16 24 C16 20 20 18 26 18 H52 C59 18 64 23 64 30 V62 C64 66 60 68 56 68 H22 C18 68 16 65 16 61 Z"
            fill="#1e293b"
            stroke="#64748b"
            strokeWidth="2.2"
          />
          {/* Recorte vazado da alça lateral superior */}
          <rect x="46" y="23" width="11" height="14" rx="4" fill="#090d16" stroke="#475569" strokeWidth="1.6" />
          {/* Faixa superior e rótulo técnico de Primer Epóxi */}
          <rect x="21" y="40" width="36" height="21" rx="3.5" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.6" />
          <rect x="23" y="42" width="32" height="6" rx="1.5" fill="#f59e0b" />
          <line x1="26" y1="53" x2="51" y2="53" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="26" y1="57" x2="45" y2="57" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'primer_putty':
    case 'massa_epoxi':
    case 'epoxy_putty':
    case 'putty_bucket':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2" aria-hidden="true">
          {/* Alça metálica arqueada com pegador central */}
          <path
            d="M20 26 C20 11 60 11 60 26"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <rect x="31" y="10.5" width="18" height="5" rx="2.5" fill="#1e293b" stroke="#64748b" strokeWidth="1.4" />
          {/* Corpo cilíndrico vertical do balde industrial de Massa Epóxi */}
          <path
            d="M18 26 H62 L58 65.5 C57.7 68 55.5 69.5 53 69.5 H27 C24.5 69.5 22.3 68 22 65.5 Z"
            fill="#e2e8f0"
            stroke="#64748b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Sombreamento cilíndrico lateral */}
          <path
            d="M50 27.5 H59.5 L56.2 65 C56 66.8 54.4 68 52.5 68 H48 Z"
            fill="#cbd5e1"
          />
          {/* Orelhas laterais e tampa/borda superior reforçada */}
          <rect x="15" y="27" width="4" height="5" rx="1.2" fill="#94a3b8" />
          <rect x="61" y="27" width="4" height="5" rx="1.2" fill="#94a3b8" />
          <rect x="15" y="21.5" width="50" height="6.2" rx="2.8" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
          <line x1="18.5" y1="31" x2="61.5" y2="31" stroke="#94a3b8" strokeWidth="1.8" />
          {/* Faixa de rótulo técnico com mini-espátula / indicador de massa */}
          <rect x="21" y="37" width="38" height="23" rx="3" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.7" />
          <rect x="23" y="39" width="34" height="5.5" rx="1.2" fill="#f59e0b" />
          <line x1="25.5" y1="49.5" x2="41" y2="49.5" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
          <line x1="25.5" y1="54.5" x2="37.5" y2="54.5" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
          {/* Mini-espátula técnica no rótulo */}
          <polygon points="44.5,47 54.5,47 51.5,53 47.5,53" fill="#e2e8f0" />
          <rect x="48.3" y="53" width="2.4" height="4.8" rx="1" fill="#f59e0b" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full p-2.5" aria-hidden="true">
          <rect x="14" y="22" width="52" height="38" rx="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          <path d="M28 22 V16 H52 V22" fill="none" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="16" y1="38" x2="64" y2="38" stroke="#475569" strokeWidth="2" />
          <rect x="35" y="34" width="10" height="8" rx="2" fill="#f59e0b" />
        </svg>
      );
  }
};

export interface ToolThumbnailProps {
  toolId: string;
  alt?: string;
  srcOverride?: string | null;
  className?: string;
  highlighted?: boolean;
  dataTestId?: string;
}

export const ToolThumbnail: React.FC<ToolThumbnailProps> = memo(({
  toolId,
  alt,
  srcOverride,
  className = 'w-14 h-14 rounded-xl',
  highlighted = false,
  dataTestId,
}) => {
  const entry = getToolIconEntry(toolId);
  const resolvedSrc =
    srcOverride && srcOverride.trim().length > 0 ? srcOverride.trim() : entry.src;
  const resolvedAlt = alt ?? entry.alt;

  const [, setFailureVersion] = useState(0);
  const shouldShowImage = Boolean(resolvedSrc) && !hasToolIconFailed(resolvedSrc);

  return (
    <div
      data-testid={dataTestId}
      data-media-mode={shouldShowImage ? 'image' : 'fallback'}
      className={`relative shrink-0 border flex items-center justify-center overflow-hidden select-none ${
        highlighted
          ? 'bg-emerald-950/35 border-emerald-500/45'
          : 'bg-slate-950/90 border-slate-700/80'
      } ${className}`}
    >
      {shouldShowImage && resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={resolvedAlt}
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="async"
          onLoad={(event) => {
            if (event.currentTarget.naturalWidth === 0) {
              markToolIconFailed(resolvedSrc);
              setFailureVersion((v) => v + 1);
            }
          }}
          onError={() => {
            markToolIconFailed(resolvedSrc);
            setFailureVersion((v) => v + 1);
          }}
          className="w-full h-full p-1.5 object-contain"
        />
      ) : (
        <ToolFallbackSvg toolId={entry.fallbackId} />
      )}
    </div>
  );
});
ToolThumbnail.displayName = 'ToolThumbnail';

