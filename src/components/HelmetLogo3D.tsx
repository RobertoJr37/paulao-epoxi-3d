import React from 'react';

interface HelmetLogo3DProps {
  className?: string;
  size?: number | string;
  title?: string;
}

/**
 * Logotipo Oficial Porcelanato 3D:
 * Capacete de Plástico de Proteção de Obra tridimensional e reluzente
 * com a letra "P" em alto-relevo posicionada exatamente no TOPO (crista)
 * representando Paulo (Buiu) e a marca PORCELANATO.
 */
export const HelmetLogo3D: React.FC<HelmetLogo3DProps> = ({
  className = '',
  size = 76,
  title = 'Símbolo Oficial - Capacete de Obra com P em Alto-Relevo',
}) => {
  const pPathD =
    'M40 34 L40 16 L56 16 C62 16 64 19 64 22 C64 25 62 28 56 28 L48 28 L48 34 Z M48 20 L54 20 C57 20 58 21 58 22 C58 23 57 24 54 24 L48 24 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`official-helmet-logo flex-shrink-0 select-none ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Sombra de Contato Suave */}
        <radialGradient id="helmetGroundShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#000000" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        {/* Cúpula do Capacete: Plástico de Obra Branco/Pérola Reluzente */}
        <linearGradient id="helmetDomeGrad" x1="25%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="25%" stopColor="#f8fafc" />
          <stop offset="60%" stopColor="#e2e8f0" />
          <stop offset="90%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>

        {/* Brilho Especular Reluzente do Plástico */}
        <linearGradient id="helmetSheenGrad" x1="0%" y1="0%" x2="100%" y2="60%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        {/* Aba de Proteção Curva */}
        <linearGradient id="helmetBrimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="50%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>

        {/* Crista Central do Capacete */}
        <linearGradient id="helmetRidgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>

        {/* Letra P em Alto-Relevo: Face Superior com Vermelho/Laranja Reluzente */}
        <linearGradient id="pauloRedReliefFace" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>

        {/* Extrusão 3D e Sombreamento Inferior do Alto-Relevo */}
        <linearGradient id="pauloRedExtrusion" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b91c1c" />
          <stop offset="50%" stopColor="#7f1d1d" />
          <stop offset="100%" stopColor="#450a0a" />
        </linearGradient>

        {/* Bisel Dourado de Prestígio na Crista da Letra P */}
        <linearGradient id="pauloBevelGold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>

        <filter id="pReliefGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.5" floodColor="#7f1d1d" floodOpacity="0.8" />
          <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#ef4444" floodOpacity="0.4" />
        </filter>
      </defs>

      {/* 1. Sombra de Contato no Chão */}
      <ellipse cx="50" cy="88" rx="38" ry="7" fill="url(#helmetGroundShadow)" />

      {/* 2. Cúpula Tridimensional do Capacete (Dome) */}
      <g id="helmet-shell">
        {/* Casco Principal Arredondado */}
        <path
          d="M15 67 C15 36, 85 36, 85 67 C86 70, 83 73, 50 75 C17 73, 14 70, 15 67 Z"
          fill="url(#helmetDomeGrad)"
          stroke="#94a3b8"
          strokeWidth="1.2"
        />

        {/* Sombreamento Oclusivo Lateral Esquerdo */}
        <path
          d="M15 67 C15 45, 34 38, 40 37 C26 44, 21 55, 23 71 C19 70, 16 68, 15 67 Z"
          fill="#64748b"
          opacity="0.35"
        />

        {/* Nervura / Crista Estrutural Central (Eixo onde assenta a letra P) */}
        <path
          d="M44 34 Q50 32 56 34 L54 68 Q50 70 46 68 Z"
          fill="url(#helmetRidgeGrad)"
          stroke="#94a3b8"
          strokeWidth="0.8"
        />
        <line x1="50" y1="33" x2="50" y2="69" stroke="#ffffff" strokeWidth="1.2" opacity="0.8" />

        {/* Friso / Encaixe de Acessórios Lateral */}
        <path
          d="M19 62 C19 59, 23 59, 23 62 C23 65, 19 65, 19 62 Z"
          fill="#475569"
          opacity="0.6"
        />
        <path
          d="M77 62 C77 59, 81 59, 81 62 C81 65, 77 65, 77 62 Z"
          fill="#475569"
          opacity="0.6"
        />

        {/* Aba Protetora Curva com Projeção 3D */}
        <path
          d="M10 70 C16 68, 84 68, 90 70 C94 72, 93 78, 85 80 Q50 86 15 80 C7 78, 6 72, 10 70 Z"
          fill="url(#helmetBrimGrad)"
          stroke="#64748b"
          strokeWidth="1.4"
        />
        {/* Filete de Brilho da Borda da Aba */}
        <path
          d="M14 73 Q50 81 86 73"
          stroke="#ffffff"
          strokeWidth="1.2"
          fill="none"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Reflexo Especular Reluzente da Cúpula Superior */}
        <path
          d="M25 45 C30 38, 48 35, 60 38 C48 39, 32 44, 25 54 C24 50, 24 47, 25 45 Z"
          fill="url(#helmetSheenGrad)"
        />
        <ellipse cx="68" cy="48" rx="8" ry="4" fill="#ffffff" opacity="0.45" transform="rotate(-15 68 48)" />
      </g>

      {/* 3. A LETRA "P" EM ALTO-RELEVO EXATAMENTE NO TOPO (CRISTA) */}
      <g id="paulo-p-crest-high-relief" filter="url(#pReliefGlow)">
        {/* Base / Plinto de Encaixe em Alto-Relevo no Topo do Capacete */}
        <path
          d="M36 35 Q50 31 64 35 L62 38 Q50 35 38 38 Z"
          fill="url(#pauloBevelGold)"
          stroke="#b45309"
          strokeWidth="0.8"
        />

        {/* Extrusão 3D / Sombra de Profundidade da letra P */}
        <path
          d={pPathD}
          fillRule="evenodd"
          fill="url(#pauloRedExtrusion)"
          transform="translate(0, 1.8)"
        />

        {/* Face Principal da letra P em Alto-Relevo (Vermelho Vibrante com Bisel Dourado) */}
        <path
          d={pPathD}
          fillRule="evenodd"
          fill="url(#pauloRedReliefFace)"
          stroke="url(#pauloBevelGold)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Realce Especular da Crista Superior da Letra P */}
        <path
          d="M41 17 L55 17 M41 18 L41 33"
          stroke="#ffffff"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.9"
        />
      </g>
    </svg>
  );
};
