import React, { useId } from 'react';

interface ResinDropIconProps {
  className?: string;
  size?: number | string;
  title?: string;
}

/**
 * Minimalist glossy liquid epoxy resin drop SVG icon
 * with cyan-blue to liquid-gold gradient and crisp internal specular highlight.
 */
export const ResinDropIcon: React.FC<ResinDropIconProps> = ({
  className = '',
  size = 32,
  title = 'Menu Porcelanato Líquido',
}) => {
  const uid = useId().replace(/:/g, '');
  const fillId = `resinDropFill_${uid}`;
  const sheenId = `resinDropSheen_${uid}`;
  const rimId = `resinDropRim_${uid}`;
  const glowId = `resinDropGlow_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 select-none ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Gradiente líquido azul-ciano para dourado vitrificado */}
        <linearGradient id={fillId} x1="16" y1="8" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="34%" stopColor="#0ea5e9" />
          <stop offset="68%" stopColor="#0284c7" />
          <stop offset="86%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>

        {/* Reflexo especular interno brilhante */}
        <linearGradient id={sheenId} x1="20" y1="18" x2="36" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#e0f2fe" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        {/* Contorno luminoso vitrificado */}
        <linearGradient id={rimId} x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0.95" />
        </linearGradient>

        {/* Brilho dourado suave no fundo da gota */}
        <radialGradient id={glowId} cx="52%" cy="76%" r="36%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.72" />
          <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Corpo principal minimalista da gota de resina líquida */}
      <path
        d="M32 6C32 6 13 28.4 13 40.5C13 50.717 21.507 59 32 59C42.493 59 51 50.717 51 40.5C51 28.4 32 6 32 6Z"
        fill={`url(#${fillId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Acúmulo interno dourado luminoso na base da gota */}
      <ellipse cx="33" cy="46.5" rx="13.5" ry="9" fill={`url(#${glowId})`} />

      {/* Reflexo branco interno principal (efeito resina vitrificada) */}
      <path
        d="M25.5 23.5C21.5 29.5 18.8 35.8 19.3 41.8C19.6 45.2 21.4 47.6 23.8 48.6C22.4 45.2 22.1 40.7 23.2 35.9C24.2 31.6 26.2 27.6 28.6 24.4C27.5 23.6 26.3 23.3 25.5 23.5Z"
        fill={`url(#${sheenId})`}
      />

      {/* Ponto especular branco nítido */}
      <circle cx="24.2" cy="51.2" r="2.1" fill="#ffffff" fillOpacity="0.88" />
    </svg>
  );
};
