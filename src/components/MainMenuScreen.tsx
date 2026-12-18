import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Box,
  Briefcase,
  Camera,
  Gamepad2,
  Keyboard,
  Monitor,
  Palette,
  Power,
  RotateCcw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { menuMusic } from '../utils/menuMusic.ts';
import { MenuMusicMuteButton } from './MenuMusicMuteButton.tsx';
import type { GraphicsQualityPreset } from '../scene/engine.ts';
import { useGamepadMenuNavigation } from '../utils/useGamepadMenuNavigation.ts';

const MaosAObraStudio = lazy(() => import('./MaosAObraStudio'));

interface MainMenuScreenProps {
  onSelectSandbox: () => void;
  onSelectCampaign: () => void;
  onSelectPortfolio: () => void;
  graphicsQuality?: GraphicsQualityPreset;
  onChangeGraphicsQuality?: (preset: GraphicsQualityPreset) => void;
  loadedPaulaoGlbName?: string | null;
  isLoadingPaulaoGlb?: boolean;
  onSelectPaulaoGlb?: () => void;
}

const QUALITY_OPTIONS: Array<{ id: GraphicsQualityPreset; label: string }> = [
  { id: 'high', label: 'Alta' },
  { id: 'medium', label: 'Média' },
  { id: 'low', label: 'Baixa' },
];

const MENU_BG_IMAGE_URL = '/assets/capa-menu.webp';

const PC_CONTROLS: Array<{ key: string; action: string }> = [
  { key: 'WASD / Setas + Shift', action: 'Caminhar e correr pela obra' },
  { key: 'Clique Esq.', action: 'Usar / acionar ferramenta equipada (1ª e 3ªP)' },
  { key: 'E (Alto) · F (Chão)', action: 'Pegar itens (até 2 mãos) / Porta e Janela [E]' },
  { key: 'Q (Alto) · G (Chão)', action: 'Guardar na bancada [Q] / Soltar no chão [G]' },
  { key: '1 (Bolso) · R / Alt', action: 'Estilete [1] · R (Toque): Transportar Pesados | R/Alt (Segurar): Andar de Ré / Lateral' },
  { key: 'Tab / V · A', action: 'Vista Panorâmica [Tab/V] · 1ª / 3ª Pessoa [A]' },
  { key: 'Mouse 360° + Scroll', action: 'Girar câmera livre em 360° e zoom' },
  { key: 'ESC', action: 'Fechar modal / voltar ao menu' },
];

const GAMEPAD_CONTROLS: Array<{ key: string; action: string }> = [
  { key: 'Analógico Esq. + L3', action: 'Mover Paulão e correr (ou R2 com mãos livres)' },
  { key: 'Analógico Dir. + R3', action: 'Câmera 360° livre · Alternar 1ª / 3ª Pessoa [R3]' },
  { key: 'R2 (Gatilho Dir.)', action: 'Usar / acionar ferramenta equipada (1ª e 3ªP)' },
  { key: '□ (Alto) · ✕ (Chão)', action: 'Pegar itens (até 2 mãos) / Porta e Janela [□]' },
  { key: '△ (Alto) · ○ (Chão)', action: 'Guardar na bancada [△] / Soltar no chão [○]' },
  { key: 'L1 (Estilete) · R1', action: 'R1 (Toque): Transportar Pesados | R1 (Segurar): Andar de Ré / Lateral' },
  { key: 'L2 (Gatilho Esq.)', action: 'Alternar Vista Panorâmica da sala' },
];

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  onSelectSandbox,
  onSelectCampaign,
  onSelectPortfolio,
  graphicsQuality = 'high',
  onChangeGraphicsQuality,
  loadedPaulaoGlbName,
  isLoadingPaulaoGlb = false,
  onSelectPaulaoGlb,
}) => {
  const [isMuted, setIsMuted] = useState<boolean>(() => menuMusic.isAudioMuted());
  const [volume, setVolume] = useState<number>(() => menuMusic.getVolume());
  const [isOptionsOpen, setIsOptionsOpen] = useState<boolean>(false);
  const [isMaosAObraOpen, setIsMaosAObraOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState<boolean>(false);
  const [isSessionExited, setIsSessionExited] = useState<boolean>(false);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
  const [bgImageFailed, setBgImageFailed] = useState<boolean>(false);

  const parallaxLayerRef = React.useRef<HTMLDivElement | null>(null);
  const targetOffsetRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentOffsetRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const mainMenuContainerRef = React.useRef<HTMLDivElement | null>(null);
  const optionsModalContainerRef = React.useRef<HTMLDivElement | null>(null);
  const exitModalContainerRef = React.useRef<HTMLDivElement | null>(null);
  const sessionExitedContainerRef = React.useRef<HTMLDivElement | null>(null);

  useGamepadMenuNavigation({
    enabled: !isOptionsOpen && !isExitConfirmOpen && !isSessionExited && !isFadingOut,
    containerRef: mainMenuContainerRef,
    allowStartAsBack: false,
    focusResetKey: 'main-menu-root',
  });

  useGamepadMenuNavigation({
    enabled: isOptionsOpen && !isSessionExited,
    containerRef: optionsModalContainerRef,
    onBack: () => setIsOptionsOpen(false),
    allowStartAsBack: true,
    focusResetKey: `options-${isOptionsOpen}`,
  });

  useGamepadMenuNavigation({
    enabled: isExitConfirmOpen && !isOptionsOpen && !isSessionExited,
    containerRef: exitModalContainerRef,
    onBack: () => setIsExitConfirmOpen(false),
    allowStartAsBack: true,
    focusResetKey: `exit-${isExitConfirmOpen}`,
  });

  useGamepadMenuNavigation({
    enabled: isSessionExited,
    containerRef: sessionExitedContainerRef,
    onBack: () => {
      setIsSessionExited(false);
      menuMusic.play(true);
    },
    allowStartAsBack: true,
    focusResetKey: `exited-${isSessionExited}`,
  });

  // Inicia e sincroniza a trilha de abertura ao exibir o menu principal
  useEffect(() => {
    menuMusic.play(true);
    const unsubscribe = menuMusic.subscribe((state) => {
      setIsMuted(state.isMuted);
      setVolume(state.volume);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Efeito parallax suave no fundo (~10-14px com scale(1.04) para nunca mostrar bordas)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    const animateParallax = () => {
      const cur = currentOffsetRef.current;
      const tgt = targetOffsetRef.current;
      cur.x += (tgt.x - cur.x) * 0.085;
      cur.y += (tgt.y - cur.y) * 0.085;
      if (parallaxLayerRef.current) {
        parallaxLayerRef.current.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0) scale(1.04)`;
      }
      rafId = window.requestAnimationFrame(animateParallax);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const normX = e.clientX / vw - 0.5;
      const normY = e.clientY / vh - 0.5;
      targetOffsetRef.current.x = -normX * 26; // ±13px
      targetOffsetRef.current.y = -normY * 20; // ±10px
    };

    const handleMouseLeave = () => {
      targetOffsetRef.current.x = 0;
      targetOffsetRef.current.y = 0;
    };

    rafId = window.requestAnimationFrame(animateParallax);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  const triggerStartSandbox = () => {
    if (isFadingOut) return;
    setIsFadingOut(true);
    menuMusic.pause(true);
    onSelectSandbox();
  };

  const triggerStartCampaign = () => {
    if (isFadingOut) return;
    setIsFadingOut(true);
    menuMusic.pause(true);
    onSelectCampaign();
  };

  const triggerOpenPortfolio = () => {
    if (isFadingOut) return;
    setIsFadingOut(true);
    onSelectPortfolio();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSessionExited || isFadingOut) return;
      if (isOptionsOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setIsOptionsOpen(false);
        }
        return;
      }
      if (isExitConfirmOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setIsExitConfirmOpen(false);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'BUTTON') return;
        e.preventDefault();
        triggerStartSandbox();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOptionsOpen, isExitConfirmOpen, isSessionExited, isFadingOut, onSelectSandbox]);

  const handleToggleAudio = () => {
    const nextMuted = menuMusic.toggleMute();
    setIsMuted(nextMuted);
    setVolume(menuMusic.getVolume());
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = Number(e.target.value) / 100;
    const applied = menuMusic.setVolume(nextVol);
    setVolume(applied);
    setIsMuted(menuMusic.isAudioMuted());
  };

  const volumePercent = isMuted ? 0 : Math.round(volume * 100);

  if (isSessionExited) {
    return (
      <div
        ref={sessionExitedContainerRef}
        data-testid="menu-session-exited"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-slate-950/95 text-center select-none pointer-events-auto"
      >
        <div className="max-w-md w-full bg-slate-900 border border-white/15 rounded-2xl p-8 shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center mx-auto mb-4">
            <Power className="w-6 h-6 text-amber-400" />
          </div>
          <h2 className="text-xl font-black text-white tracking-wide mb-2">
            Sessão Encerrada
          </h2>
          <p className="text-xs text-slate-300 mb-6 leading-relaxed">
            Obrigado por jogar Epoxi Pro 3D — Simulador de Porcelanato Líquido. Você pode
            reabrir o menu principal a qualquer momento.
          </p>
          <button
            type="button"
            data-testid="btn-reopen-menu"
            data-gp-autofocus="true"
            onClick={() => {
              setIsSessionExited(false);
              menuMusic.play(true);
            }}
            className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Voltar ao Menu Principal</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mainMenuContainerRef}
      data-testid="main-menu-screen"
      className={`fixed inset-0 z-40 overflow-hidden bg-slate-950 select-none pointer-events-auto transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Fundo em Tela Cheia com Parallax Suave (~10-15px + scale(1.04)) */}
      <div
        ref={parallaxLayerRef}
        aria-hidden="true"
        className="absolute inset-0 will-change-transform"
        style={{ transform: 'translate3d(0px, 0px, 0) scale(1.04)' }}
      >
        {!bgImageFailed ? (
          <img
            src={MENU_BG_IMAGE_URL}
            alt="Epoxi Pro 3D - Simulador de Porcelanato Líquido"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setBgImageFailed(true)}
            className="w-full h-full object-cover object-center select-none pointer-events-none"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950" />
        )}
      </div>

      {/* Vinhetas escuras sutis no topo esquerdo e base inferior para leitura perfeita */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_left,rgba(2,6,23,0.72)_0%,rgba(2,6,23,0.28)_38%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[44%] pointer-events-none bg-gradient-to-t from-slate-950/88 via-slate-950/40 to-transparent"
      />

      {/* Camada de UI Flutuante */}
      <div className="relative z-10 w-full h-full flex flex-col justify-between p-5 sm:p-8">
        {/* 1. Canto Superior Esquerdo: Logotipo Metálico Dourado/Prata + Subtítulo | Canto Superior Direito: Mudo Trilha */}
        <header className="flex items-start justify-between gap-4">
          <div data-testid="main-brand-banner" className="max-w-xl">
            <img
              src="/assets/logo-paulao-epoxi-3d.webp"
              alt="Paulão Epóxi 3D"
              className="h-auto w-auto object-contain object-left max-h-24 sm:max-h-32 md:max-h-40 select-none drop-shadow-[0_6px_16px_rgba(245,158,11,0.18)] transition-all duration-500 ease-out hover:scale-[1.02] hover:brightness-105 hover:drop-shadow-[0_8px_24px_rgba(245,158,11,0.34)]"
            />
          </div>

          <div data-gp-skip="true" className="flex items-center gap-2 pt-1 pointer-events-auto">
            <MenuMusicMuteButton />
          </div>
        </header>

        {/* Centro totalmente livre para preservar o rosto e tronco do Paulão na arte */}

        {/* 2. Parte Inferior Central: Cards Translúcidos + Rodapé + Versão */}
        <footer className="relative w-full flex flex-col items-center">
          {/* Dois Cards Principais Lado a Lado (Linha 0 da Grade de Controle) */}
          <div className="w-full max-w-[720px] grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Esquerda: MODO CAMPANHA (Linha 0, Coluna 0) */}
            <button
              type="button"
              data-testid="card-mode-campaign"
              data-gp-row="0"
              data-gp-col="0"
              data-gp-autofocus="true"
              onClick={triggerStartCampaign}
              className="group relative flex items-center gap-3.5 text-left px-4 py-3 rounded-xl bg-slate-950/60 hover:bg-slate-900/75 backdrop-blur-md border border-amber-400/75 hover:border-amber-300 shadow-[0_14px_34px_rgba(0,0,0,0.68),0_0_24px_rgba(245,158,11,0.18)] transition-all duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <div className="relative w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/45 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-amber-400 group-hover:scale-105 transition-transform" />
                <Briefcase className="w-3.5 h-3.5 text-amber-200 absolute -bottom-1 -right-1 bg-slate-950 rounded p-0.5 border border-amber-400/50" />
              </div>

              <div className="min-w-0 flex-1">
                <div
                  data-testid="btn-mode-campaign"
                  className="text-base sm:text-[17px] font-black tracking-wide text-amber-300 group-hover:text-amber-200 uppercase leading-tight"
                >
                  MODO CAMPANHA
                </div>
                <div className="text-[11.5px] text-slate-100/95 font-medium leading-snug mt-0.5">
                  Do serviço de bairro a grandes obras
                </div>
                <div className="text-[11px] text-amber-200/90 font-semibold leading-snug">
                  Evolua sua empresa
                </div>
              </div>
            </button>

            {/* Direita: SIMULADOR LIVRE (Linha 0, Coluna 1) */}
            <button
              type="button"
              data-testid="card-mode-sandbox"
              data-gp-row="0"
              data-gp-col="1"
              onClick={triggerStartSandbox}
              className="group relative flex items-center gap-3.5 text-left px-4 py-3 rounded-xl bg-slate-950/60 hover:bg-slate-900/75 backdrop-blur-md border border-cyan-400/75 hover:border-cyan-300 shadow-[0_14px_34px_rgba(0,0,0,0.68),0_0_24px_rgba(34,211,238,0.18)] transition-all duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <div className="relative w-10 h-10 rounded-lg bg-cyan-500/20 border border-cyan-400/45 flex items-center justify-center shrink-0">
                <Palette className="w-5 h-5 text-cyan-400 group-hover:scale-105 transition-transform" />
                <Camera className="w-3.5 h-3.5 text-cyan-200 absolute -bottom-1 -right-1 bg-slate-950 rounded p-0.5 border border-cyan-400/50" />
              </div>

              <div className="min-w-0 flex-1">
                <div
                  data-testid="btn-mode-sandbox"
                  className="text-base sm:text-[17px] font-black tracking-wide text-cyan-300 group-hover:text-cyan-200 uppercase leading-tight"
                >
                  SIMULADOR LIVRE
                </div>
                <div className="text-[11.5px] text-slate-100/95 font-medium leading-snug mt-0.5">
                  Cores, efeitos e texturas infinitas
                </div>
                <div className="text-[11px] text-cyan-200/90 font-semibold leading-snug">
                  Crie sem limites
                </div>
              </div>
            </button>
          </div>

          {/* Rodapé Compacto: Portfólio, Opções e Sair (Linha 1 da Grade de Controle) */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-center relative mt-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-testid="btn-menu-portfolio"
                data-gp-row="1"
                data-gp-col="0"
                onClick={triggerOpenPortfolio}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/65 hover:bg-slate-900/85 backdrop-blur-md border border-white/20 hover:border-cyan-400/60 text-[11px] sm:text-xs font-extrabold tracking-wide text-slate-100 uppercase shadow-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-slate-200 shrink-0" />
                <span>PORTFÓLIO & VISUALIZAÇÃO</span>
              </button>

              <button
                type="button"
                data-testid="btn-menu-maos-a-obra"
                data-gp-row="1"
                data-gp-col="1"
                onClick={() => setIsMaosAObraOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/65 hover:bg-slate-900/85 backdrop-blur-md border border-white/20 hover:border-emerald-400/60 text-[11px] sm:text-xs font-extrabold tracking-wide text-slate-100 uppercase shadow-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>MÃOS À OBRA</span>
              </button>

              <button
                type="button"
                data-testid="btn-menu-options"
                data-gp-row="1"
                data-gp-col="2"
                onClick={() => setIsOptionsOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/65 hover:bg-slate-900/85 backdrop-blur-md border border-white/20 hover:border-amber-400/60 text-[11px] sm:text-xs font-extrabold tracking-wide text-slate-100 uppercase shadow-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-slate-200 shrink-0" />
                <span>OPÇÕES</span>
              </button>

              <button
                type="button"
                data-testid="btn-menu-exit"
                data-gp-row="1"
                data-gp-col="3"
                onClick={() => setIsExitConfirmOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/65 hover:bg-rose-950/85 backdrop-blur-md border border-white/20 hover:border-rose-400/60 text-[11px] sm:text-xs font-extrabold tracking-wide text-slate-100 uppercase shadow-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>SAIR</span>
              </button>
            </div>
          </div>

          <div className="mt-3.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-slate-950/65 via-slate-950/85 to-slate-950/65 backdrop-blur-sm border border-white/10 shadow-[0_4px_16px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-slate-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pointer-events-none">
            <span className="font-bold text-amber-300/95 tracking-wide">Paulão Epóxi 3D</span>
            <span aria-hidden="true" className="text-white/30">•</span>
            <span className="tracking-wide">
              Idealização e Desenvolvimento: <strong className="font-semibold text-white/95">Paulo Roberto da Silva Júnior</strong>
            </span>
            <span aria-hidden="true" className="text-white/30">•</span>
            <span className="tracking-wide text-slate-200/90">Contato: (11) 92510-2051</span>
            <span aria-hidden="true" className="text-white/30">•</span>
            <span className="font-mono text-[10.5px] text-cyan-300/85 shrink-0">v1.0</span>
          </div>
        </footer>
      </div>

      {/* Modal de Opções (Áudio, Qualidade Gráfica e Controles PC + Gamepad) */}
      {isOptionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-options-modal-title"
          data-testid="menu-controls-modal"
          onClick={() => setIsOptionsOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto"
        >
          <div
            ref={optionsModalContainerRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-slate-900 border border-white/15 rounded-2xl p-6 shadow-[0_24px_65px_rgba(0,0,0,0.92)] text-left max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Settings className="w-5 h-5 text-amber-400" />
                <h3
                  id="menu-options-modal-title"
                  className="text-lg font-bold text-white tracking-tight"
                >
                  Opções & Controles
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOptionsOpen(false)}
                aria-label="Fechar janela de opções"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Seção 1: Áudio & Qualidade Gráfica */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-white/10">
              <div className="bg-slate-950/80 border border-white/10 rounded-xl p-3.5">
                <div className="text-xs font-bold text-amber-300 mb-2.5">
                  Trilha Sonora de Abertura
                </div>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    data-testid="menu-audio-toggle-btn"
                    onClick={handleToggleAudio}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isMuted
                        ? 'bg-slate-800 text-slate-400 hover:text-white'
                        : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-400/40'
                    }`}
                    title={
                      isMuted
                        ? 'Ativar música de abertura (/audio/abertura.mp3)'
                        : 'Silenciar música de abertura'
                    }
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isMuted ? 'Áudio OFF' : 'Áudio ON'}</span>
                  </button>

                  <div className="flex items-center gap-2 flex-1 justify-end">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={volumePercent}
                      onChange={handleVolumeChange}
                      aria-label="Volume da trilha sonora"
                      data-testid="menu-audio-volume-slider"
                      className="w-24 h-1.5 accent-amber-400 cursor-pointer bg-slate-700 rounded-lg"
                    />
                    <span className="text-[11px] font-mono tabular-nums text-slate-300 w-9 text-right">
                      {volumePercent}%
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="bg-slate-950/80 border border-white/10 rounded-xl p-3.5"
                role="group"
                aria-label="Qualidade gráfica"
                data-testid="menu-quality-selector"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 mb-2.5">
                  <Monitor className="w-3.5 h-3.5 shrink-0" />
                  <span>Qualidade Gráfica 3D</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-lg">
                  {QUALITY_OPTIONS.map((opt) => {
                    const active = graphicsQuality === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`menu-quality-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => onChangeGraphicsQuality?.(opt.id)}
                        className={`py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-400 text-slate-950 shadow-sm'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {onSelectPaulaoGlb && (
              <div className="py-3.5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
                    <Box className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100">
                      Modelo 3D do Paulão (.GLB)
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {loadedPaulaoGlbName
                        ? `Ativo: ${loadedPaulaoGlbName}`
                        : 'Nenhum arquivo .GLB carregado localmente'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="menu-load-paulao-glb-btn"
                  disabled={isLoadingPaulaoGlb}
                  onClick={onSelectPaulaoGlb}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/50 text-emerald-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  {isLoadingPaulaoGlb
                    ? 'Carregando 3D...'
                    : loadedPaulaoGlbName
                      ? 'Trocar Paulão 3D (.GLB)'
                      : 'Carregar Paulão 3D (.GLB)'}
                </button>
              </div>
            )}

            {/* Seção 2: Controles de PC e Controle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 mb-3">
                  <Keyboard className="w-4 h-4 shrink-0" />
                  <span>Teclado e Mouse (PC)</span>
                </div>
                <dl className="space-y-2 text-xs">
                  {PC_CONTROLS.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 py-1 border-b border-white/5 last:border-b-0"
                    >
                      <dt className="font-mono font-semibold text-slate-100 whitespace-nowrap">
                        {item.key}
                      </dt>
                      <dd className="text-slate-300 text-right">{item.action}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400 mb-3">
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>Controle (Xbox / PlayStation)</span>
                </div>
                <dl className="space-y-2 text-xs">
                  {GAMEPAD_CONTROLS.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 py-1 border-b border-white/5 last:border-b-0"
                    >
                      <dt className="font-mono font-semibold text-slate-100 whitespace-nowrap">
                        {item.key}
                      </dt>
                      <dd className="text-slate-300 text-right">{item.action}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOptionsOpen(false)}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-black text-slate-950 transition-colors cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação ao Sair */}
      {isExitConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="menu-exit-confirm-modal"
          onClick={() => setIsExitConfirmOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto"
        >
          <div
            ref={exitModalContainerRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-slate-900 border border-white/15 rounded-2xl p-6 shadow-2xl text-center"
          >
            <h3 className="text-base font-black text-white mb-2">
              Deseja sair do simulador?
            </h3>
            <p className="text-xs text-slate-300 mb-5">
              Seu progresso salvo localmente continuará preservado no navegador.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                data-gp-autofocus="true"
                onClick={() => setIsExitConfirmOpen(false)}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                data-testid="btn-confirm-exit"
                onClick={() => {
                  setIsExitConfirmOpen(false);
                  menuMusic.pause(true);
                  setIsSessionExited(true);
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white transition-colors cursor-pointer"
              >
                Sair Agora
              </button>
            </div>
          </div>
        </div>
      )}

      {isMaosAObraOpen && (
        <Suspense fallback={null}>
          <MaosAObraStudio isOpen={isMaosAObraOpen} onClose={() => setIsMaosAObraOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
