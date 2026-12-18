import React, { useEffect, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
import { menuMusic, type MenuMusicState } from '../utils/menuMusic.ts';

interface MenuMusicMuteButtonProps {
  className?: string;
  variant?: 'hud' | 'showroom';
}

export const MenuMusicMuteButton: React.FC<MenuMusicMuteButtonProps> = ({
  className = '',
  variant = 'hud',
}) => {
  const [state, setState] = useState<MenuMusicState>(() => menuMusic.getState());

  useEffect(() => {
    const unsub = menuMusic.subscribe(setState);
    return unsub;
  }, []);

  const isMuted = state.isMuted;
  const isPlaying = state.isPlaying && !isMuted;

  const baseStyle =
    variant === 'showroom'
      ? 'w-9 h-9 rounded-xl epoxi-glass-panel flex items-center justify-center transition-all hover:scale-105 cursor-pointer border'
      : 'group relative w-9 h-9 rounded-full flex items-center justify-center shadow-lg backdrop-blur-md cursor-pointer transition-all hover:scale-105 border';

  const colorStyle = isMuted
    ? 'bg-slate-950/85 hover:bg-slate-900 border-white/20 text-slate-400 hover:text-slate-200'
    : isPlaying
      ? 'bg-slate-950/85 hover:bg-slate-900 border-amber-400/70 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
      : 'bg-slate-950/85 hover:bg-slate-900 border-white/20 hover:border-amber-400/60 text-slate-300 hover:text-amber-200';

  return (
    <button
      type="button"
      data-testid="menu-music-mute-btn"
      onClick={() => menuMusic.toggleMute()}
      title="Música de Abertura"
      aria-label="Música de Abertura"
      className={`${baseStyle} ${colorStyle} ${className}`}
    >
      {isMuted ? (
        <VolumeX className="w-4 h-4" />
      ) : (
        <Music className={`w-4 h-4 ${isPlaying ? 'animate-pulse' : ''}`} />
      )}

      {/* Ponto luminoso pulsante quando ativa e tocando */}
      {isPlaying && (
        <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5 pointer-events-none">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 border border-slate-950" />
        </span>
      )}

      {/* Tooltip flutuante no hover */}
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-11 right-0 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-white/15 text-[10px] font-semibold text-slate-100 shadow-xl z-50">
        {isMuted ? 'Música de Abertura (Mutada)' : 'Música de Abertura'}
      </span>
    </button>
  );
};
