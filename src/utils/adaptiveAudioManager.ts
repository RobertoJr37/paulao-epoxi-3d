/**
 * Gerenciador de Trilha Sonora Híbrida e Adaptativa, Ducking de Ferramentas e Stingers
 * Projeto: Paulão Epóxi 3D
 * 
 * Arquitetura e Travas de Integridade:
 * - Trilha de Menu: HTMLAudioElement pré-alocado apontando para /audio/musica_menu.ogg com loop e fade-in/fade-out suave.
 * - Modo Obra ('jobsite'): Silêncio musical total (100%) para destacar a sonoplastia rica das ferramentas.
 * - Modo Laudo ('laudo' / 'laudo_approved'): HTMLAudioElement pré-alocado apontando para /audio/sucesso_laudo.ogg
 *   com cooldown de ~1.5s contra chamadas duplas e controle de volume SFX/BGM.
 * - Stingers curtos ('step_complete', 'scale_green', 'warning'): 100% Web Audio API procedural com vozes pré-alocadas (Zero-GC).
 * - Zero-GC estrito: elementos de áudio e nós Web Audio pré-alocados de forma contínua sem alocação em loop.
 * - Desbloqueio mobile robusto: lazy-init em eventos de toque ('pointerdown', 'touchstart', 'keydown', 'click').
 * - Suspende ('suspend') e retoma ('resume') automaticamente via 'visibilitychange' ao minimizar no Android/mobile.
 * - Persistência em localStorage para mudo e volumes independentes de BGM e SFX.
 */

// #region Storage & Configuration

export const STORAGE_KEY_MUTED = 'epoxi_audio_muted';
export const STORAGE_KEY_BGM_VOL = 'epoxi_audio_bgm_vol';
export const STORAGE_KEY_SFX_VOL = 'epoxi_audio_sfx_vol';

// Fallbacks de compatibilidade com chaves legadas do projeto
const LEGACY_STORAGE_MUTED_A = 'epoxipro_menu_music_muted';
const LEGACY_STORAGE_MUTED_B = 'porcelanato3d_menu_muted';
const LEGACY_STORAGE_BGM_VOL = 'epoxipro_menu_music_volume';

export const DEFAULT_BGM_VOLUME = 0.35;
export const DEFAULT_SFX_VOLUME = 0.75;
export const DUCKED_BGM_RATIO = 0.25; // 25% do volume BGM quando a ferramenta está ativa

// Caminhos oficiais dos arquivos de áudio em public/audio/
export const MENU_AUDIO_PATH = '/audio/musica_menu.ogg';
export const LAUDO_AUDIO_PATH = '/audio/sucesso_laudo.ogg';

export type AdaptiveAudioSceneMode = 'menu' | 'jobsite' | 'laudo';
export type StageTransitionStingerKind = 'step_complete' | 'scale_green' | 'warning' | 'laudo_approved';

export interface AdaptiveAudioState {
  sceneMode: AdaptiveAudioSceneMode;
  isToolDucked: boolean;
  isMuted: boolean;
  bgmVolume: number;
  sfxVolume: number;
  isUnlocked: boolean;
  audioState: AudioContextState | 'uninitialized';
}

export type AdaptiveAudioListener = (state: AdaptiveAudioState) => void;

// #endregion

// #region Adaptive Audio Manager Class

export class AdaptiveAudioManager {
  private ctx: AudioContext | null = null;
  private isUnlocked: boolean = false;
  private isMuted: boolean = false;
  private isToolDucked: boolean = false;
  private sceneMode: AdaptiveAudioSceneMode = 'menu';
  private bgmVolume: number = DEFAULT_BGM_VOLUME;
  private sfxVolume: number = DEFAULT_SFX_VOLUME;

  // Master Gain Nodes
  private masterGain: GainNode | null = null;
  private bgmMasterGain: GainNode | null = null;
  private bgmDuckingGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;

  // BGM Voice Engine (Zero-GC: Continuous Oscillators & Filters preservados para compatibilidade)
  private padOscillators: OscillatorNode[] = [];
  private padGainNodes: GainNode[] = [];
  private bgmFilter: BiquadFilterNode | null = null;
  private bassOscillator: OscillatorNode | null = null;
  private bassGain: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private textureOscillator: OscillatorNode | null = null;
  private textureGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;

  // Stinger Pre-Allocated Voice Pool (Zero-GC: 6 continuous voices para Web Audio API)
  private stingerOscillators: OscillatorNode[] = [];
  private stingerGainNodes: GainNode[] = [];
  private stingerFilterNodes: BiquadFilterNode[] = [];

  // Instâncias pré-alocadas de HTMLAudioElement (Zero-GC)
  private menuAudio: HTMLAudioElement | null = null;
  private laudoAudio: HTMLAudioElement | null = null;
  private wasMenuAudioPlayingBeforeHide: boolean = false;

  // Cooldown de segurança para o Laudo (~1.5s contra chamadas duplas de setAudioSceneMode e stinger)
  private lastLaudoPlayTime: number = 0;
  private readonly LAUDO_COOLDOWN_MS: number = 1500;

  // Controlador de Fade In / Fade Out do Menu
  private menuFadeIntervalId: number | null = null;
  private currentMenuAudioVol: number = 0;

  // Event Listeners & State Subscriptions
  private unlockBound: boolean = false;
  private visibilityBound: boolean = false;
  private listeners: Set<AdaptiveAudioListener> = new Set();

  constructor() {
    this.readLocalStorage();
    if (typeof window !== 'undefined') {
      this.initAudioElements();
      this.setupUnlockListeners();
      this.setupVisibilityListener();
    }
  }

  // === Inicialização dos Elementos HTMLAudioElement Pré-Alocados (Zero-GC) ===

  private initAudioElements(): void {
    if (typeof window === 'undefined') return;
    try {
      // 1. Menu Music: /audio/musica_menu.ogg em loop com volume controlado
      this.menuAudio = new Audio(MENU_AUDIO_PATH);
      this.menuAudio.loop = true;
      this.menuAudio.preload = 'auto';
      this.menuAudio.volume = 0;

      // 2. Laudo Sucesso: /audio/sucesso_laudo.ogg uma única vez
      this.laudoAudio = new Audio(LAUDO_AUDIO_PATH);
      this.laudoAudio.loop = false;
      this.laudoAudio.preload = 'auto';
      this.laudoAudio.volume = 0;
    } catch {
      // Silencia em ambientes restritos ou headless
    }
  }

  // === Inicialização e Desbloqueio Mobile ===

  private readLocalStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const savedMuted = window.localStorage.getItem(STORAGE_KEY_MUTED);
      if (savedMuted !== null) {
        this.isMuted = savedMuted === 'true';
      } else {
        const legA = window.localStorage.getItem(LEGACY_STORAGE_MUTED_A);
        const legB = window.localStorage.getItem(LEGACY_STORAGE_MUTED_B);
        this.isMuted = legA === 'true' || legB === 'true';
      }

      const savedBgm = window.localStorage.getItem(STORAGE_KEY_BGM_VOL);
      if (savedBgm !== null) {
        const parsed = parseFloat(savedBgm);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          this.bgmVolume = parsed;
        }
      } else {
        const legBgm = window.localStorage.getItem(LEGACY_STORAGE_BGM_VOL);
        if (legBgm !== null) {
          const parsed = parseFloat(legBgm);
          if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
            this.bgmVolume = parsed;
          }
        }
      }

      const savedSfx = window.localStorage.getItem(STORAGE_KEY_SFX_VOL);
      if (savedSfx !== null) {
        const parsed = parseFloat(savedSfx);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          this.sfxVolume = parsed;
        }
      }
    } catch {
      // Ignora erro em ambientes restritos ou iframe sem permissão
    }
  }

  private setupUnlockListeners(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;

    const onUserGesture = () => {
      this.unlockAdaptiveAudio().catch(() => {});
      this.removeUnlockListeners(onUserGesture);
    };

    window.addEventListener('pointerdown', onUserGesture, { passive: true, once: true });
    window.addEventListener('touchstart', onUserGesture, { passive: true, once: true });
    window.addEventListener('keydown', onUserGesture, { passive: true, once: true });
    window.addEventListener('click', onUserGesture, { passive: true, once: true });
  }

  private removeUnlockListeners(handler: () => void): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', handler);
    window.removeEventListener('touchstart', handler);
    window.removeEventListener('keydown', handler);
    window.removeEventListener('click', handler);
  }

  private setupVisibilityListener(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // App minimizado no Android / mobile: suspende Web Audio e pausa áudios para economizar bateria e CPU
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
        if (this.menuAudio && !this.menuAudio.paused) {
          this.wasMenuAudioPlayingBeforeHide = true;
          this.menuAudio.pause();
        }
        if (this.laudoAudio && !this.laudoAudio.paused) {
          this.laudoAudio.pause();
        }
      } else {
        // App retornou ao primeiro plano no Android: retoma suavemente
        if (this.ctx && this.ctx.state === 'suspended' && !this.isMuted) {
          this.ctx.resume().catch(() => {});
        }
        if (this.wasMenuAudioPlayingBeforeHide && !this.isMuted && this.sceneMode === 'menu') {
          this.wasMenuAudioPlayingBeforeHide = false;
          this.startMenuMusicFadeIn();
        }
      }
      this.emitState();
    });
  }

  public async unlockAdaptiveAudio(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    if (!this.ctx) {
      try {
        const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtxClass) return false;
        this.ctx = new AudioCtxClass();
        this.initAudioGraph();
      } catch {
        return false;
      }
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // O navegador ainda pode estar aguardando toque
      }
    }

    this.isUnlocked = this.ctx.state === 'running';

    // Se desbloqueado e no menu, inicia fade-in da música do menu
    if (this.isUnlocked && this.sceneMode === 'menu' && !this.isMuted) {
      this.startMenuMusicFadeIn();
    }

    this.emitState();
    return this.isUnlocked;
  }

  // === Construção do Grafo de Áudio Zero-GC para SFX e Stingers ===

  private initAudioGraph(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    // 1. Master Gain
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : 1.0, ctx.currentTime);
    this.masterGain.connect(ctx.destination);

    // 2. Barramento BGM com Ducking
    this.bgmMasterGain = ctx.createGain();
    this.bgmMasterGain.gain.setValueAtTime(this.bgmVolume, ctx.currentTime);

    this.bgmDuckingGain = ctx.createGain();
    this.bgmDuckingGain.gain.setValueAtTime(this.isToolDucked ? DUCKED_BGM_RATIO : 1.0, ctx.currentTime);

    this.bgmDuckingGain.connect(this.bgmMasterGain);
    this.bgmMasterGain.connect(this.masterGain);

    // 3. Barramento SFX
    this.sfxMasterGain = ctx.createGain();
    this.sfxMasterGain.gain.setValueAtTime(this.sfxVolume, ctx.currentTime);
    this.sfxMasterGain.connect(this.masterGain);

    // 4. Filtro BGM Master
    this.bgmFilter = ctx.createBiquadFilter();
    this.bgmFilter.type = 'lowpass';
    this.bgmFilter.frequency.setValueAtTime(950, ctx.currentTime);
    this.bgmFilter.Q.setValueAtTime(1.1, ctx.currentTime);
    this.bgmFilter.connect(this.bgmDuckingGain);

    // 5. 4 Vozes Contínuas para Acordes / Pads (Ganhos zerados para silêncio procedural)
    this.padOscillators = [];
    this.padGainNodes = [];
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      osc.connect(gain);
      gain.connect(this.bgmFilter);
      try {
        osc.start();
      } catch {}
      this.padOscillators.push(osc);
      this.padGainNodes.push(gain);
    }

    // 6. Voz de Baixo Contínua
    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowpass';
    this.bassFilter.frequency.setValueAtTime(160, ctx.currentTime);
    this.bassFilter.connect(this.bgmDuckingGain);

    this.bassGain = ctx.createGain();
    this.bassGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.bassGain.connect(this.bassFilter);

    this.bassOscillator = ctx.createOscillator();
    this.bassOscillator.type = 'sine';
    this.bassOscillator.frequency.setValueAtTime(73.42, ctx.currentTime);
    this.bassOscillator.connect(this.bassGain);
    try {
      this.bassOscillator.start();
    } catch {}

    // 7. Voz de Textura / Brilho Cristalino
    this.textureGain = ctx.createGain();
    this.textureGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.textureGain.connect(this.bgmDuckingGain);

    this.textureOscillator = ctx.createOscillator();
    this.textureOscillator.type = 'sine';
    this.textureOscillator.frequency.setValueAtTime(1046.50, ctx.currentTime);
    this.textureOscillator.connect(this.textureGain);
    try {
      this.textureOscillator.start();
    } catch {}

    // 8. Camada Suave de Ruído (silenciada)
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const noiseBuffer = ctx.createBuffer(1, sampleRate * 2, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2 + white * 0.5362) * 0.08;
      }
      this.noiseFilter = ctx.createBiquadFilter();
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.setValueAtTime(1100, ctx.currentTime);
      this.noiseFilter.connect(this.bgmDuckingGain);

      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.noiseGain.connect(this.noiseFilter);

      this.noiseNode = ctx.createBufferSource();
      this.noiseNode.buffer = noiseBuffer;
      this.noiseNode.loop = true;
      this.noiseNode.connect(this.noiseGain);
      try {
        this.noiseNode.start();
      } catch {}
    } catch {
      // Ignora se o buffer não puder ser gerado
    }

    // 9. Pool Pré-Alocado de Vozes Contínuas para Stingers (Zero-GC: 6 vozes)
    this.stingerOscillators = [];
    this.stingerGainNodes = [];
    this.stingerFilterNodes = [];
    for (let i = 0; i < 6; i++) {
      const sOsc = ctx.createOscillator();
      const sGain = ctx.createGain();
      const sFilt = ctx.createBiquadFilter();
      sOsc.type = 'sine';
      sOsc.frequency.setValueAtTime(440, ctx.currentTime);
      sGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      sFilt.type = 'lowpass';
      sFilt.frequency.setValueAtTime(4000, ctx.currentTime);

      sOsc.connect(sGain);
      sGain.connect(sFilt);
      sFilt.connect(this.sfxMasterGain);
      try {
        sOsc.start();
      } catch {}

      this.stingerOscillators.push(sOsc);
      this.stingerGainNodes.push(sGain);
      this.stingerFilterNodes.push(sFilt);
    }

    // Aplica parâmetros do modo inicial
    this.applySceneModeConfig(this.sceneMode, true);
  }

  // === Silenciador Imediato de Sons Procedurais ===

  private silenceProceduralBgm(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < this.padGainNodes.length; i++) {
      const g = this.padGainNodes[i];
      if (g) {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(0.0001, now);
      }
    }
    if (this.bassGain) {
      this.bassGain.gain.cancelScheduledValues(now);
      this.bassGain.gain.setValueAtTime(0.0001, now);
    }
    if (this.textureGain) {
      this.textureGain.gain.cancelScheduledValues(now);
      this.textureGain.gain.setValueAtTime(0.0001, now);
    }
    if (this.noiseGain) {
      this.noiseGain.gain.cancelScheduledValues(now);
      this.noiseGain.gain.setValueAtTime(0.0001, now);
    }
  }

  // === Controle de Volume e Fade-In / Fade-Out da Música do Menu ===

  private getTargetMenuVolume(): number {
    if (this.isMuted) return 0;
    const duckRatio = this.isToolDucked ? DUCKED_BGM_RATIO : 1.0;
    return Math.max(0, Math.min(1, this.bgmVolume * duckRatio));
  }

  private startMenuMusicFadeIn(): void {
    if (typeof window === 'undefined' || !this.menuAudio) return;
    if (this.isMuted) {
      this.menuAudio.volume = 0;
      return;
    }

    if (this.menuFadeIntervalId !== null) {
      window.clearInterval(this.menuFadeIntervalId);
      this.menuFadeIntervalId = null;
    }

    const targetVol = this.getTargetMenuVolume();
    if (this.menuAudio.paused) {
      this.menuAudio.volume = 0;
      this.currentMenuAudioVol = 0;
      const playPromise = this.menuAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    }

    const stepTimeMs = 25;
    const totalSteps = 20; // 500ms fade-in
    const volStep = Math.max(0.015, (targetVol - this.currentMenuAudioVol) / totalSteps);

    this.menuFadeIntervalId = window.setInterval(() => {
      if (!this.menuAudio || this.isMuted || this.sceneMode !== 'menu') {
        if (this.menuFadeIntervalId !== null) {
          window.clearInterval(this.menuFadeIntervalId);
          this.menuFadeIntervalId = null;
        }
        return;
      }

      const curTarget = this.getTargetMenuVolume();
      if (this.currentMenuAudioVol < curTarget) {
        this.currentMenuAudioVol = Math.min(curTarget, this.currentMenuAudioVol + volStep);
        this.menuAudio.volume = this.currentMenuAudioVol;
      } else {
        this.currentMenuAudioVol = curTarget;
        this.menuAudio.volume = this.currentMenuAudioVol;
        if (this.menuFadeIntervalId !== null) {
          window.clearInterval(this.menuFadeIntervalId);
          this.menuFadeIntervalId = null;
        }
      }
    }, stepTimeMs);
  }

  private stopMenuMusic(immediate: boolean = false): void {
    if (typeof window === 'undefined' || !this.menuAudio) return;

    if (this.menuFadeIntervalId !== null) {
      window.clearInterval(this.menuFadeIntervalId);
      this.menuFadeIntervalId = null;
    }

    if (immediate || this.menuAudio.paused || this.menuAudio.volume <= 0.02) {
      this.currentMenuAudioVol = 0;
      this.menuAudio.volume = 0;
      this.menuAudio.pause();
      return;
    }

    // Fade-out limpo em ~250ms
    const stepTimeMs = 25;
    const totalSteps = 10;
    const volStep = Math.max(0.025, this.currentMenuAudioVol / totalSteps);

    this.menuFadeIntervalId = window.setInterval(() => {
      if (!this.menuAudio) {
        if (this.menuFadeIntervalId !== null) {
          window.clearInterval(this.menuFadeIntervalId);
          this.menuFadeIntervalId = null;
        }
        return;
      }

      this.currentMenuAudioVol = Math.max(0, this.currentMenuAudioVol - volStep);
      this.menuAudio.volume = this.currentMenuAudioVol;

      if (this.currentMenuAudioVol <= 0.005) {
        this.currentMenuAudioVol = 0;
        this.menuAudio.volume = 0;
        this.menuAudio.pause();
        if (this.menuFadeIntervalId !== null) {
          window.clearInterval(this.menuFadeIntervalId);
          this.menuFadeIntervalId = null;
        }
      }
    }, stepTimeMs);
  }

  // === Fanfarra do Laudo / Sucesso (/audio/sucesso_laudo.ogg) com Cooldown ===

  private playLaudoSuccessAudio(): void {
    if (this.isMuted) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastLaudoPlayTime < this.LAUDO_COOLDOWN_MS) {
      return; // Cooldown ativo: previne disparo duplicado se sceneMode e stinger chamarem juntos
    }
    this.lastLaudoPlayTime = now;

    // Pausa imediatamente qualquer resquício da música do menu
    this.stopMenuMusic(true);

    if (!this.laudoAudio) return;
    try {
      const effectiveVol = this.isMuted
        ? 0
        : Math.max(0, Math.min(1, this.sfxVolume > 0 ? this.sfxVolume : this.bgmVolume));
      this.laudoAudio.volume = effectiveVol;
      this.laudoAudio.currentTime = 0;
      const playPromise = this.laudoAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    } catch {
      // Silencia se o áudio estiver bloqueado ou inacessível
    }
  }

  // === Troca de Cena Musical (Menu / Obra / Laudo) ===

  private applySceneModeConfig(mode: AdaptiveAudioSceneMode, isInit: boolean = false): void {
    if (mode === 'jobsite') {
      // 2. OBRA (mode === 'jobsite'):
      // Pause e zere a música do menu — 100% de silêncio musical durante a obra para destacar sons de ferramentas
      this.stopMenuMusic(true);
      this.silenceProceduralBgm();
    } else if (mode === 'laudo') {
      // 3. LAUDO / SUCESSO (mode === 'laudo'):
      // Pausa a música do menu e toca a fanfarra do início uma única vez respeitando volumes e cooldown
      this.stopMenuMusic(true);
      this.silenceProceduralBgm();
      if (!isInit) {
        this.playLaudoSuccessAudio();
      }
    } else {
      // 1. MENU (mode === 'menu'):
      // Substitui trilha procedural por HTMLAudioElement /audio/musica_menu.ogg com fade-in suave
      this.silenceProceduralBgm();
      if (!isInit && this.isUnlocked && !this.isMuted) {
        this.startMenuMusicFadeIn();
      }
    }
  }

  public setAudioSceneMode(mode: AdaptiveAudioSceneMode): void {
    if (this.sceneMode === mode) {
      if (mode === 'laudo') {
        this.playLaudoSuccessAudio();
      }
      return;
    }
    this.sceneMode = mode;
    this.applySceneModeConfig(mode);
    this.emitState();
  }

  public getAudioSceneMode(): AdaptiveAudioSceneMode {
    return this.sceneMode;
  }

  // === Ducking Automático de Ferramentas (Lixadeira, Soprador, Rodo, Batedor) ===

  public setToolDucking(isToolActive: boolean): void {
    if (this.isToolDucked === isToolActive) return;
    this.isToolDucked = isToolActive;

    if (this.bgmDuckingGain && this.ctx) {
      const now = this.ctx.currentTime;
      if (isToolActive) {
        this.bgmDuckingGain.gain.setTargetAtTime(DUCKED_BGM_RATIO, now, 0.08);
      } else {
        this.bgmDuckingGain.gain.setTargetAtTime(1.0, now, 0.12);
      }
    }

    if (this.sceneMode === 'menu' && this.menuAudio && !this.menuAudio.paused && !this.isMuted) {
      if (this.menuFadeIntervalId === null) {
        this.currentMenuAudioVol = this.getTargetMenuVolume();
        this.menuAudio.volume = this.currentMenuAudioVol;
      }
    }

    this.emitState();
  }

  public isToolDuckingActive(): boolean {
    return this.isToolDucked;
  }

  // === Stingers de Passagem de Etapa e Feedback ASMR ===

  public playStageTransitionStinger(kind: StageTransitionStingerKind): void {
    if (this.isMuted) return;

    if (kind === 'laudo_approved') {
      this.playLaudoSuccessAudio();
      return;
    }

    if (!this.ctx || this.ctx.state !== 'running') {
      this.unlockAdaptiveAudio().then((unlocked) => {
        if (unlocked) {
          this.executeStinger(kind);
        }
      }).catch(() => {});
      return;
    }

    this.executeStinger(kind);
  }

  private executeStinger(kind: StageTransitionStingerKind): void {
    if (kind === 'laudo_approved') {
      this.playLaudoSuccessAudio();
      return;
    }

    if (!this.ctx || this.stingerOscillators.length < 6) return;
    const now = this.ctx.currentTime;

    // Reseta ganhos das 6 vozes de stinger para evitar sobreposição ou estalos
    for (let i = 0; i < 6; i++) {
      const g = this.stingerGainNodes[i];
      if (g) {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(0.0001, now);
      }
    }

    switch (kind) {
      // 1. Acorde ascendente cristalino com chime suave ao concluir cada etapa (~1.0s)
      case 'step_complete': {
        const notes = [523.25, 659.25, 783.99, 987.77, 1318.51]; // C5, E5, G5, B5, E6
        for (let i = 0; i < 5; i++) {
          const osc = this.stingerOscillators[i];
          const gain = this.stingerGainNodes[i];
          const filter = this.stingerFilterNodes[i];
          if (!osc || !gain || !filter) continue;

          const noteDelay = i * 0.07;
          const noteStart = now + noteDelay;

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(notes[i], noteStart);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(3600, noteStart);

          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.setTargetAtTime(0.28, noteStart, 0.012);
          gain.gain.setTargetAtTime(0.0001, noteStart + 0.12, 0.22);
        }

        // Chime agudo no topo (Voz 5)
        const chimeOsc = this.stingerOscillators[5];
        const chimeGain = this.stingerGainNodes[5];
        const chimeFilter = this.stingerFilterNodes[5];
        if (chimeOsc && chimeGain && chimeFilter) {
          const chimeStart = now + 0.30;
          chimeOsc.type = 'sine';
          chimeOsc.frequency.setValueAtTime(2637.02, chimeStart); // E7
          chimeFilter.type = 'highpass';
          chimeFilter.frequency.setValueAtTime(1800, chimeStart);
          chimeGain.gain.setValueAtTime(0.0001, chimeStart);
          chimeGain.gain.setTargetAtTime(0.18, chimeStart, 0.01);
          chimeGain.gain.setTargetAtTime(0.0001, chimeStart + 0.08, 0.35);
        }
        break;
      }

      // 2. Ping digital limpo ao cravar a Balança 2:1 na zona verde (~0.35s)
      case 'scale_green': {
        // Voz 0: Tom A5 (880 Hz)
        const osc0 = this.stingerOscillators[0];
        const gain0 = this.stingerGainNodes[0];
        const filt0 = this.stingerFilterNodes[0];
        if (osc0 && gain0 && filt0) {
          osc0.type = 'sine';
          osc0.frequency.setValueAtTime(880, now);
          filt0.type = 'lowpass';
          filt0.frequency.setValueAtTime(3200, now);
          gain0.gain.setValueAtTime(0.0001, now);
          gain0.gain.setTargetAtTime(0.35, now, 0.004);
          gain0.gain.setTargetAtTime(0.0001, now + 0.05, 0.08);
        }

        // Voz 1: Oitava A6 (1760 Hz)
        const osc1 = this.stingerOscillators[1];
        const gain1 = this.stingerGainNodes[1];
        const filt1 = this.stingerFilterNodes[1];
        if (osc1 && gain1 && filt1) {
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(1760, now);
          filt1.type = 'lowpass';
          filt1.frequency.setValueAtTime(4500, now);
          gain1.gain.setValueAtTime(0.0001, now);
          gain1.gain.setTargetAtTime(0.22, now, 0.004);
          gain1.gain.setTargetAtTime(0.0001, now + 0.04, 0.07);
        }

        // Voz 2: Harmônico sutil (2640 Hz) para snap digital
        const osc2 = this.stingerOscillators[2];
        const gain2 = this.stingerGainNodes[2];
        if (osc2 && gain2) {
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(2640, now);
          gain2.gain.setValueAtTime(0.0001, now);
          gain2.gain.setTargetAtTime(0.09, now, 0.002);
          gain2.gain.setTargetAtTime(0.0001, now + 0.02, 0.04);
        }
        break;
      }

      // 3. Pulso grave discreto para alertas (~0.35s)
      case 'warning': {
        const osc = this.stingerOscillators[0];
        const gain = this.stingerGainNodes[0];
        const filter = this.stingerFilterNodes[0];
        if (osc && gain && filter) {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(115, now);
          osc.frequency.setTargetAtTime(70, now, 0.08);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(200, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.setTargetAtTime(0.40, now, 0.01);
          gain.gain.setTargetAtTime(0.0001, now + 0.08, 0.08);
        }

        // Sub-grave suave na Voz 1
        const subOsc = this.stingerOscillators[1];
        const subGain = this.stingerGainNodes[1];
        if (subOsc && subGain) {
          subOsc.type = 'sine';
          subOsc.frequency.setValueAtTime(55, now);
          subGain.gain.setValueAtTime(0.0001, now);
          subGain.gain.setTargetAtTime(0.25, now, 0.01);
          subGain.gain.setTargetAtTime(0.0001, now + 0.07, 0.07);
        }
        break;
      }
    }
  }

  // === Controle de Volume e Mudo Persistente ===

  public setAudioMuted(muted: boolean): void {
    if (this.isMuted === muted) return;
    this.isMuted = muted;

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY_MUTED, String(muted));
      }
    } catch {}

    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(muted ? 0.0 : 1.0, now, 0.03);
    }

    if (muted) {
      if (this.menuFadeIntervalId !== null) {
        window.clearInterval(this.menuFadeIntervalId);
        this.menuFadeIntervalId = null;
      }
      this.currentMenuAudioVol = 0;
      if (this.menuAudio) {
        this.menuAudio.volume = 0;
      }
      if (this.laudoAudio) {
        this.laudoAudio.volume = 0;
      }
    } else {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.sceneMode === 'menu') {
        this.startMenuMusicFadeIn();
      }
    }

    this.emitState();
  }

  public toggleMute(): boolean {
    this.setAudioMuted(!this.isMuted);
    return this.isMuted;
  }

  public isAudioMuted(): boolean {
    return this.isMuted;
  }

  public setBgmVolume(volume01: number): void {
    const clamped = Math.max(0, Math.min(1, volume01));
    this.bgmVolume = clamped;

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY_BGM_VOL, clamped.toFixed(2));
      }
    } catch {}

    if (this.bgmMasterGain && this.ctx) {
      this.bgmMasterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }

    if (this.sceneMode === 'menu' && !this.isMuted && this.menuAudio && !this.menuAudio.paused) {
      if (this.menuFadeIntervalId === null) {
        this.currentMenuAudioVol = this.getTargetMenuVolume();
        this.menuAudio.volume = this.currentMenuAudioVol;
      }
    }

    this.emitState();
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setSfxVolume(volume01: number): void {
    const clamped = Math.max(0, Math.min(1, volume01));
    this.sfxVolume = clamped;

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY_SFX_VOL, clamped.toFixed(2));
      }
    } catch {}

    if (this.sfxMasterGain && this.ctx) {
      this.sfxMasterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
    }

    if (this.laudoAudio && !this.laudoAudio.paused && !this.isMuted) {
      this.laudoAudio.volume = clamped;
    }

    this.emitState();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  // === Estado e Diagnóstico ===

  public getState(): AdaptiveAudioState {
    return {
      sceneMode: this.sceneMode,
      isToolDucked: this.isToolDucked,
      isMuted: this.isMuted,
      bgmVolume: this.bgmVolume,
      sfxVolume: this.sfxVolume,
      isUnlocked: this.isUnlocked,
      audioState: this.ctx ? this.ctx.state : 'uninitialized',
    };
  }

  public subscribe(listener: AdaptiveAudioListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(): void {
    const state = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(state);
      } catch {}
    });
  }

  public dispose(): void {
    this.stopMenuMusic(true);
    if (this.menuAudio) {
      try {
        this.menuAudio.pause();
        this.menuAudio.src = '';
      } catch {}
      this.menuAudio = null;
    }
    if (this.laudoAudio) {
      try {
        this.laudoAudio.pause();
        this.laudoAudio.src = '';
      } catch {}
      this.laudoAudio = null;
    }
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {}
      this.ctx = null;
    }
    this.isUnlocked = false;
    this.listeners.clear();
  }
}

// #endregion

// #region Public Helper Functions & Singleton

export const adaptiveAudioManager = new AdaptiveAudioManager();

export function unlockAdaptiveAudio(): Promise<boolean> {
  return adaptiveAudioManager.unlockAdaptiveAudio();
}

export function setAudioSceneMode(mode: AdaptiveAudioSceneMode): void {
  adaptiveAudioManager.setAudioSceneMode(mode);
}

export function getAudioSceneMode(): AdaptiveAudioSceneMode {
  return adaptiveAudioManager.getAudioSceneMode();
}

export function setToolDucking(isToolActive: boolean): void {
  adaptiveAudioManager.setToolDucking(isToolActive);
}

export function isToolDuckingActive(): boolean {
  return adaptiveAudioManager.isToolDuckingActive();
}

export function playStageTransitionStinger(kind: StageTransitionStingerKind): void {
  adaptiveAudioManager.playStageTransitionStinger(kind);
}

export function setAudioMuted(muted: boolean): void {
  adaptiveAudioManager.setAudioMuted(muted);
}

export function isAudioMuted(): boolean {
  return adaptiveAudioManager.isAudioMuted();
}

export function toggleAudioMute(): boolean {
  return adaptiveAudioManager.toggleMute();
}

export function setBgmVolume(volume01: number): void {
  adaptiveAudioManager.setBgmVolume(volume01);
}

export function getBgmVolume(): number {
  return adaptiveAudioManager.getBgmVolume();
}

export function setSfxVolume(volume01: number): void {
  adaptiveAudioManager.setSfxVolume(volume01);
}

export function getSfxVolume(): number {
  return adaptiveAudioManager.getSfxVolume();
}

// #endregion

