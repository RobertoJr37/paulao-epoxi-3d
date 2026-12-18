/**
 * Gerenciador da Trilha Sonora de Abertura e Menu
 * 
 * Reproduz o arquivo local /audio/abertura.mp3 em loop com volume suave (0.32),
 * suporte a fade-in/fade-out (~0.6s), respeito à política de autoplay de navegadores,
 * sincronização com modos de jogo e controle de mudo persistente.
 */

export interface MenuMusicState {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
}

export type MenuMusicListener = (state: MenuMusicState) => void;

class MenuMusicController {
  private audio: HTMLAudioElement | null = null;
  private isMuted: boolean = false;
  private isPlaying: boolean = false;
  private targetVolume: number = 0.32;
  private fadeIntervalId: number | null = null;
  private fadeDirection: 'in' | 'out' | null = null;
  private shouldBePlaying: boolean = false;
  private interactionListenersAdded: boolean = false;
  private listeners: Set<MenuMusicListener> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedMute = window.localStorage.getItem('epoxipro_menu_music_muted');
        if (savedMute === 'true') {
          this.isMuted = true;
        }
        const savedVol = window.localStorage.getItem('epoxipro_menu_music_volume');
        if (savedVol !== null) {
          const parsed = parseFloat(savedVol);
          if (!isNaN(parsed) && parsed > 0 && parsed <= 1) {
            this.targetVolume = parsed;
          }
        }
      } catch {
        // Ignora erros de localStorage
      }
      this.initAudio();
      this.setupFirstInteractionListener();
    }
  }

  private initAudio(): void {
    if (typeof window === 'undefined') return;
    try {
      this.audio = new Audio('/audio/abertura.mp3');
      this.audio.loop = true;
      this.audio.volume = 0;
      this.audio.preload = 'auto';

      this.audio.addEventListener('error', () => {
        // Trata erro silenciosamente caso o arquivo não seja encontrado ou não decodifique
        this.clearFade();
        this.isPlaying = false;
        this.emit();
      });

      this.audio.addEventListener('pause', () => {
        if (this.fadeDirection === 'in') {
          this.clearFade();
        }
        this.isPlaying = false;
        this.emit();
        if (this.shouldBePlaying && !this.isMuted) {
          this.setupFirstInteractionListener();
        }
      });
    } catch {
      this.audio = null;
    }
  }

  private setupFirstInteractionListener(): void {
    if (this.interactionListenersAdded || typeof window === 'undefined') return;
    this.interactionListenersAdded = true;

    const onUserGesture = () => {
      window.removeEventListener('pointerdown', onUserGesture);
      window.removeEventListener('keydown', onUserGesture);
      window.removeEventListener('click', onUserGesture);
      this.interactionListenersAdded = false;

      // Se a música deveria estar tocando e o usuário interagiu, dispara play
      if (this.shouldBePlaying && !this.isMuted && (!this.audio || this.audio.paused)) {
        this.play(true);
      }
    };

    window.addEventListener('pointerdown', onUserGesture, { passive: true });
    window.addEventListener('keydown', onUserGesture, { passive: true });
    window.addEventListener('click', onUserGesture, { passive: true });
  }

  public play(withFade: boolean = true): void {
    this.shouldBePlaying = true;
    if (this.isMuted) {
      this.emit();
      return;
    }

    if (!this.audio) {
      this.initAudio();
    }
    if (!this.audio) return;

    const validTarget = this.targetVolume > 0 ? this.targetVolume : 0.32;
    if (this.targetVolume <= 0) {
      this.targetVolume = validTarget;
    }

    // Se o áudio já está em reprodução ativa, evita zerar o volume ou interromper fadeIn em curso
    if (!this.audio.paused && this.isPlaying) {
      if (this.fadeDirection === 'out') {
        this.clearFade();
        if (withFade) {
          this.fadeIn(validTarget, 750);
        } else {
          this.audio.volume = validTarget;
        }
      } else if (this.fadeIntervalId === null && this.audio.volume < validTarget) {
        if (withFade) {
          this.fadeIn(validTarget, 750);
        } else {
          this.audio.volume = validTarget;
        }
      }
      this.emit();
      return;
    }

    this.clearFade();

    if (withFade) {
      this.audio.volume = 0;
    } else {
      this.audio.volume = validTarget;
    }

    const promise = this.audio.play();
    if (promise !== undefined) {
      promise
        .then(() => {
          if (!this.shouldBePlaying || this.isMuted) {
            try {
              this.audio?.pause();
            } catch {}
            this.isPlaying = false;
            this.emit();
            return;
          }
          this.isPlaying = true;
          this.emit();
          if (withFade) {
            this.fadeIn(validTarget, 750);
          } else if (this.audio) {
            this.audio.volume = validTarget;
          }
        })
        .catch(() => {
          // Autoplay bloqueado pelo navegador; aguarda próxima interação do usuário
          this.clearFade();
          this.isPlaying = false;
          this.emit();
          this.setupFirstInteractionListener();
        });
    }
  }

  public pause(withFade: boolean = true): void {
    this.shouldBePlaying = false;
    if (!this.audio) {
      this.clearFade();
      this.isPlaying = false;
      this.emit();
      return;
    }

    this.clearFade();

    if (withFade && !this.audio.paused && this.audio.volume > 0.01) {
      this.fadeOut(600, () => {
        if (!this.shouldBePlaying || this.isMuted) {
          try {
            this.audio?.pause();
          } catch {}
          this.isPlaying = false;
          this.emit();
        }
      });
    } else {
      try {
        this.audio.volume = 0;
        this.audio.pause();
      } catch {}
      this.isPlaying = false;
      this.emit();
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    try {
      window.localStorage.setItem('epoxipro_menu_music_muted', String(this.isMuted));
    } catch {}

    if (this.isMuted) {
      const keepShouldBePlaying = this.shouldBePlaying;
      this.pause(true);
      this.shouldBePlaying = keepShouldBePlaying;
    } else {
      if (this.shouldBePlaying) {
        this.play(true);
      }
    }
    this.emit();
    return this.isMuted;
  }

  public setMuted(muted: boolean): void {
    if (this.isMuted === muted) return;
    this.toggleMute();
  }

  public setVolume(volume01: number): number {
    const clamped = Math.max(0, Math.min(1, volume01));
    this.targetVolume = clamped;
    try {
      window.localStorage.setItem('epoxipro_menu_music_volume', clamped.toFixed(2));
    } catch {}

    if (this.audio && this.isPlaying && !this.fadeIntervalId) {
      this.audio.volume = clamped;
    }
    this.emit();
    return clamped;
  }

  public getVolume(): number {
    return this.targetVolume;
  }

  public isAudioMuted(): boolean {
    return this.isMuted;
  }

  public isAudioPlaying(): boolean {
    return this.isPlaying;
  }

  public getState(): MenuMusicState {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.targetVolume,
    };
  }

  public subscribe(listener: MenuMusicListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const s = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(s);
      } catch {}
    });
  }

  private clearFade(): void {
    if (this.fadeIntervalId !== null) {
      window.clearInterval(this.fadeIntervalId);
      this.fadeIntervalId = null;
    }
    this.fadeDirection = null;
  }

  private fadeIn(target: number, durationMs: number): void {
    this.clearFade();
    const safeTarget = Math.max(0.01, Math.min(1, target > 0 ? target : 0.32));
    if (!this.audio) return;

    let current = Math.max(0, Math.min(safeTarget, this.audio.volume));
    if (durationMs <= 0 || current >= safeTarget) {
      this.audio.volume = safeTarget;
      return;
    }

    const steps = 25;
    const intervalMs = Math.max(16, Math.floor(durationMs / steps));
    const stepDelta = Math.max(0.005, (safeTarget - current) / steps);
    this.fadeDirection = 'in';

    this.fadeIntervalId = window.setInterval(() => {
      if (!this.audio || !this.shouldBePlaying || this.isMuted) {
        this.clearFade();
        return;
      }
      current = Math.min(safeTarget, current + stepDelta);
      this.audio.volume = current;
      if (current >= safeTarget - 0.001) {
        this.audio.volume = safeTarget;
        this.clearFade();
      }
    }, intervalMs);
  }

  private fadeOut(durationMs: number, onComplete?: () => void): void {
    this.clearFade();
    if (!this.audio) {
      onComplete?.();
      return;
    }

    const start = this.audio.volume;
    if (durationMs <= 0 || start <= 0.01) {
      this.audio.volume = 0;
      onComplete?.();
      return;
    }

    const steps = 25;
    const intervalMs = Math.max(16, Math.floor(durationMs / steps));
    const stepDelta = Math.max(0.005, start / steps);
    let current = start;
    this.fadeDirection = 'out';

    this.fadeIntervalId = window.setInterval(() => {
      if (!this.audio) {
        this.clearFade();
        onComplete?.();
        return;
      }
      current = Math.max(0, current - stepDelta);
      this.audio.volume = current;
      if (current <= 0.01) {
        this.clearFade();
        this.audio.volume = 0;
        onComplete?.();
      }
    }, intervalMs);
  }
}

export const menuMusic = new MenuMusicController();
