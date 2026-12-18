/**
 * Módulo de Áudio Isolado da Caixinha de Som Bluetooth
 *
 * Funcionalidades:
 * 1. Modo "MP3 Local": carregamento de arquivos de áudio locais via URL.createObjectURL
 *    com reprodução em sequência contínua.
 * 2. Modo "Streaming": integração com links / iframes de streaming (Spotify, YouTube, Deezer, etc.).
 * 3. Som Espacial 3D: atenuação dinâmica de volume e filtragem acústica baseadas na distância
 *    entre o Paulão e a caixinha Bluetooth.
 * 4. Analisador de Beat em tempo real: expõe valor de pulso (0..1) para animação 3D do cone,
 *    radiadores passivos e LED ciano.
 */

export interface BluetoothTrackInfo {
  id: string;
  title: string;
  artist: string;
  type: 'synth' | 'mp3';
  bpm?: number;
  stepMs?: number;
}

export interface BluetoothSpeakerState {
  isPlaying: boolean;
  mode: 'radio' | 'mp3' | 'spotify';
  trackIndex: number;
  trackName: string;
  trackArtist: string;
  volume: number; // 0..1 (volume do usuário)
  distanceM: number;
  spatialAttenuation: number; // 0..1 (ganho por distância)
  effectiveVolume: number;
  tracks: BluetoothTrackInfo[];
  mp3Playlist: Array<{ name: string; url: string }>;
  spotifyUrl: string | null;
  spotifyEmbedUrl: string | null;
  spotifyItemType: string | null;
  isSpotifyPlaying: boolean;
}

export type BluetoothSpeakerListener = (state: BluetoothSpeakerState) => void;

class BluetoothSpeakerAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private spatialGain: GainNode | null = null;
  private distanceFilter: BiquadFilterNode | null = null;
  private toneShapingFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqByteData: Uint8Array<ArrayBuffer> | null = null;

  // HTMLAudioElement para MP3 local
  private audioElement: HTMLAudioElement | null = null;
  private mediaSourceNode: MediaElementAudioSourceNode | null = null;

  // Estado interno
  private isPlaying = false;
  private currentMode: 'radio' | 'mp3' | 'spotify' = 'mp3';
  private radioTrackIndex = 0;
  private mp3TrackIndex = 0;
  private userVolume01 = 0.75;
  private currentDistanceM = 1.0;
  private currentSpatialGain01 = 1.0;
  private beatPulseEnergy = 0.0;
  private spotifyUrl: string | null = null;
  private spotifyEmbedUrl: string | null = null;
  private spotifyItemType: string | null = null;

  // Sequenciador desativado (mantido apenas por compatibilidade de assinatura)
  private synthTimerId: number | null = null;

  // Playlist MP3 local
  private mp3Playlist: Array<{ name: string; url: string; file?: File }> = [];

  // Ouvintes de estado
  private listeners = new Set<BluetoothSpeakerListener>();

  // Sem faixas genéricas procedurais (apenas Streaming e MP3 local do usuário)
  private readonly radioTracks: BluetoothTrackInfo[] = [];

  constructor() {
    this.setupUnlockGestures();
  }

  private setupUnlockGestures() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('click', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) return null;

      const ctx = new AudioCtxClass();

      // Master volume do usuário
      const master = ctx.createGain();
      master.gain.value = this.userVolume01;

      // Ganho de distância 3D
      const spatial = ctx.createGain();
      spatial.gain.value = 1.0;

      // Filtro acústico de distância (ar/sala absorve agudos com a distância)
      const distFilt = ctx.createBiquadFilter();
      distFilt.type = 'lowpass';
      distFilt.frequency.value = 18000;
      distFilt.Q.value = 0.7;

      // Filtro modelador acústico da caixa Bluetooth portátil (graves quentes de radiador passivo + presença vocal)
      const toneFilt = ctx.createBiquadFilter();
      toneFilt.type = 'peaking';
      toneFilt.frequency.value = 140; // reforço de graves estilo caixa JBL
      toneFilt.gain.value = 4.2;
      toneFilt.Q.value = 1.1;

      // Analisador de frequências para medição real de beat
      const an = ctx.createAnalyser();
      an.fftSize = 64;
      this.freqByteData = new Uint8Array(new ArrayBuffer(an.frequencyBinCount));

      // Cadeia: [Fontes de Áudio] -> toneFilt -> distFilt -> spatial -> master -> an -> destination
      toneFilt.connect(distFilt);
      distFilt.connect(spatial);
      spatial.connect(master);
      master.connect(an);
      an.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.spatialGain = spatial;
      this.distanceFilter = distFilt;
      this.toneShapingFilter = toneFilt;
      this.analyser = an;

      this.setupAudioElement();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private setupAudioElement() {
    if (typeof window === 'undefined' || !this.ctx || this.audioElement) return;
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';

    try {
      const srcNode = this.ctx.createMediaElementSource(audio);
      if (this.toneShapingFilter) {
        srcNode.connect(this.toneShapingFilter);
      }
      this.mediaSourceNode = srcNode;
    } catch {
      // Fallback gracioso se createMediaElementSource falhar
    }

    audio.onended = () => {
      if (this.currentMode === 'mp3' && this.mp3Playlist.length > 0) {
        this.nextTrack();
      }
    };

    audio.onerror = () => {
      if (this.isPlaying && this.currentMode === 'mp3') {
        // Tenta próxima faixa se houver erro no arquivo
        this.nextTrack();
      }
    };

    this.audioElement = audio;
  }

  // ===========================================================================
  // CONTROLE PÚBLICO DE REPRODUÇÃO (PLAY / PAUSE / TOGGLE / NEXT / PREV)
  // ===========================================================================

  public togglePlay(): boolean {
    if (this.isPlaying) {
      this.pause();
      return false;
    } else {
      this.play();
      return this.isPlaying;
    }
  }

  public play(): void {
    const ctx = this.ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (this.currentMode === 'spotify' && this.spotifyEmbedUrl) {
      this.isPlaying = true;
      this.beatPulseEnergy = 0.9;
      this.playConnectionChime(true);
      this.emitState();
      return;
    }

    if (this.mp3Playlist.length > 0) {
      this.currentMode = 'mp3';
      this.isPlaying = true;
      this.playConnectionChime(true);
      this.startMp3Playback();
      this.emitState();
      return;
    }

    if (this.spotifyEmbedUrl) {
      this.currentMode = 'spotify';
      this.isPlaying = true;
      this.beatPulseEnergy = 0.9;
      this.playConnectionChime(true);
      this.emitState();
      return;
    }

    // Sem Streaming nem MP3 carregado: permanece pausado sem tocar músicas procedurais
    this.isPlaying = false;
    this.stopRadioPlayback();
    this.emitState();
  }

  public pause(): void {
    this.isPlaying = false;
    this.stopRadioPlayback();

    if (this.audioElement) {
      this.audioElement.pause();
    }

    this.playConnectionChime(false);
    this.emitState();
  }

  public nextTrack(): number {
    if (this.mp3Playlist.length === 0) {
      this.emitState();
      return 0;
    }
    this.currentMode = 'mp3';
    this.mp3TrackIndex = (this.mp3TrackIndex + 1) % this.mp3Playlist.length;
    if (this.isPlaying) {
      this.startMp3Playback();
    }
    this.playConnectionChime(true);
    this.emitState();
    return this.mp3TrackIndex;
  }

  public prevTrack(): number {
    if (this.mp3Playlist.length === 0) {
      this.emitState();
      return 0;
    }
    this.currentMode = 'mp3';
    this.mp3TrackIndex =
      (this.mp3TrackIndex - 1 + this.mp3Playlist.length) % this.mp3Playlist.length;
    if (this.isPlaying) {
      this.startMp3Playback();
    }
    this.playConnectionChime(true);
    this.emitState();
    return this.mp3TrackIndex;
  }

  public setMode(mode: 'radio' | 'mp3' | 'spotify'): void {
    const normalizedMode: 'mp3' | 'spotify' = mode === 'spotify' ? 'spotify' : 'mp3';
    if (normalizedMode === this.currentMode) return;
    this.currentMode = normalizedMode;
    this.stopRadioPlayback();

    if (normalizedMode === 'mp3') {
      if (this.isPlaying) {
        if (this.mp3Playlist.length > 0) {
          this.startMp3Playback();
        } else {
          this.isPlaying = false;
        }
      }
    } else if (normalizedMode === 'spotify') {
      if (this.audioElement) this.audioElement.pause();
      if (this.isPlaying) {
        if (this.spotifyEmbedUrl) {
          this.beatPulseEnergy = 0.9;
        } else {
          this.isPlaying = false;
        }
      }
    }
    this.emitState();
  }

  public loadSpotify(originalUrl: string, embedUrl: string, itemType: string): void {
    // Pausa automaticamente o MP3 local para não sobrepor os áudios
    this.stopRadioPlayback();
    if (this.audioElement) {
      this.audioElement.pause();
    }
    this.currentMode = 'spotify';
    this.spotifyUrl = originalUrl;
    this.spotifyEmbedUrl = embedUrl;
    this.spotifyItemType = itemType;
    this.isPlaying = true;
    this.beatPulseEnergy = 0.95;
    this.playConnectionChime(true);
    this.emitState();
  }

  public clearSpotify(): void {
    this.spotifyUrl = null;
    this.spotifyEmbedUrl = null;
    this.spotifyItemType = null;
    if (this.currentMode === 'spotify') {
      this.currentMode = 'mp3';
      if (this.isPlaying && this.mp3Playlist.length > 0) {
        this.startMp3Playback();
      } else {
        this.isPlaying = false;
      }
    }
    this.emitState();
  }

  public selectTrack(index: number): number {
    if (this.mp3Playlist.length === 0) {
      this.emitState();
      return 0;
    }
    this.currentMode = 'mp3';
    this.mp3TrackIndex =
      ((Math.round(index) % this.mp3Playlist.length) + this.mp3Playlist.length) %
      this.mp3Playlist.length;
    if (this.isPlaying) {
      this.startMp3Playback();
    }
    this.emitState();
    return this.mp3TrackIndex;
  }

  public setVolume(volume01: number): number {
    this.userVolume01 = Math.max(0, Math.min(1, volume01));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.userVolume01, this.ctx.currentTime, 0.04);
    }
    if (this.audioElement && !this.mediaSourceNode) {
      this.audioElement.volume = this.userVolume01 * this.currentSpatialGain01;
    }
    this.emitState();
    return this.userVolume01;
  }

  // ===========================================================================
  // CARREGAMENTO DE ARQUIVOS LOCAIS MP3 ("Minhas Músicas")
  // ===========================================================================

  public loadLocalAudioFiles(files: FileList | File[]): void {
    const list = Array.from(files).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(f.name));
    if (list.length === 0) return;

    const newEntries = list.map((file) => ({
      name: file.name.replace(/\.[^/.]+$/, ''),
      url: URL.createObjectURL(file),
      file,
    }));

    this.mp3Playlist = [...this.mp3Playlist, ...newEntries];
    this.currentMode = 'mp3';
    this.mp3TrackIndex = this.mp3Playlist.length - newEntries.length;

    this.ensureAudioContext();
    if (!this.isPlaying) {
      this.play();
    } else {
      this.startMp3Playback();
    }

    this.emitState();
  }

  public clearMp3Playlist(): void {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
    }
    for (const item of this.mp3Playlist) {
      try {
        URL.revokeObjectURL(item.url);
      } catch {
        // Ignora
      }
    }
    this.mp3Playlist = [];
    this.mp3TrackIndex = 0;
    if (this.spotifyEmbedUrl) {
      this.currentMode = 'spotify';
    } else {
      this.currentMode = 'mp3';
      this.isPlaying = false;
    }
    this.emitState();
  }

  // ===========================================================================
  // ATENUAÇÃO ESPACIAL POR DISTÂNCIA 3D (Paulão <-> Caixinha de Som)
  // ===========================================================================

  public updateSpatialDistance(
    speakerWorldPos: { x: number; y: number; z: number },
    listenerWorldPos: { x: number; y: number; z: number }
  ): void {
    const dx = speakerWorldPos.x - listenerWorldPos.x;
    const dy = speakerWorldPos.y - listenerWorldPos.y;
    const dz = speakerWorldPos.z - listenerWorldPos.z;
    const dist = Math.hypot(dx, dy, dz);

    this.currentDistanceM = dist;

    // Próximo à bancada (<= 1.5m): ganho 100%
    // A partir de 1.5m: atenuação física suave (curva inversa com piso de 12%)
    let atten = 1.0;
    if (dist > 1.5) {
      atten = Math.max(0.12, 1.0 / (1.0 + (dist - 1.5) * 0.28));
    }
    this.currentSpatialGain01 = atten;

    // Filtro acústico de distância: frequências agudas diminuem com a distância da sala
    if (this.ctx && this.spatialGain && this.distanceFilter) {
      const now = this.ctx.currentTime;
      this.spatialGain.gain.setTargetAtTime(atten, now, 0.08);

      const cutoff = Math.max(2600, 18000 - Math.min(15000, (dist - 1.5) * 1100));
      this.distanceFilter.frequency.setTargetAtTime(cutoff, now, 0.1);
    }

    if (this.audioElement && !this.mediaSourceNode) {
      this.audioElement.volume = this.userVolume01 * atten;
    }
  }

  // ===========================================================================
  // ENERGIA DE BEAT (Para feedback visual 3D: vibração de cone, radiador e LED)
  // ===========================================================================

  public getBeatValue(): number {
    if (!this.isPlaying) return 0;

    // Se estiver no modo Spotify, simula um pulso rítmico orgânico (~110 BPM) para animar cone e LED 3D
    if (this.currentMode === 'spotify') {
      const nowMs = performance.now();
      const phase = (nowMs % 545) / 545;
      const beat = Math.pow(Math.max(0, 1 - phase * 2.2), 2);
      return Math.min(1.0, beat * 0.95);
    }

    // Se estiver no modo MP3 e houver analisador de frequências Web Audio, mede a energia real dos graves (sub 150Hz)
    if (this.currentMode === 'mp3' && this.analyser && this.freqByteData) {
      this.analyser.getByteFrequencyData(this.freqByteData);
      // Analisa os primeiros 3 bins (graves/batidas)
      const bass1 = this.freqByteData[0] || 0;
      const bass2 = this.freqByteData[1] || 0;
      const bass3 = this.freqByteData[2] || 0;
      const avgBass = (bass1 + bass2 + bass3) / (3 * 255);
      return Math.min(1.0, avgBass * 1.6);
    }

    // Modo Rádio Obra: decaimento suave a partir do pulso gerado no sequenciador
    const current = this.beatPulseEnergy;
    this.beatPulseEnergy = Math.max(0, this.beatPulseEnergy - 0.085);
    return current;
  }

  // ===========================================================================
  // REPRODUÇÃO DE ARQUIVOS MP3 LOCAIS
  // ===========================================================================

  private stopRadioPlayback(): void {
    if (this.synthTimerId !== null) {
      window.clearInterval(this.synthTimerId);
      this.synthTimerId = null;
    }
  }

  private startMp3Playback(): void {
    if (this.mp3Playlist.length === 0) {
      this.isPlaying = false;
      this.stopRadioPlayback();
      return;
    }

    this.stopRadioPlayback();
    const item = this.mp3Playlist[this.mp3TrackIndex];
    if (!item) return;

    if (!this.audioElement) {
      this.setupAudioElement();
    }

    if (this.audioElement) {
      if (this.audioElement.src !== item.url) {
        this.audioElement.src = item.url;
      }
      this.audioElement.play().catch(() => {});
    }
  }

  private playConnectionChime(connected: boolean): void {
    if (!this.ctx || !this.toneShapingFilter) return;
    const now = this.ctx.currentTime;
    const freqs = connected ? [523.25, 783.99] : [783.99, 440.0];
    for (let i = 0; i < freqs.length; i++) {
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(g);
      g.connect(this.toneShapingFilter);
      osc.start(t);
      osc.stop(t + 0.14);
    }
  }

  // ===========================================================================
  // ESTADO PÚBLICO E SUBSCRIBERS
  // ===========================================================================

  public getState(): BluetoothSpeakerState {
    const isSpotify = this.currentMode === 'spotify' && Boolean(this.spotifyEmbedUrl);
    const activeMp3 = this.mp3Playlist[this.mp3TrackIndex];

    let trackName = '';
    let trackArtist = 'Sem áudio';

    if (isSpotify) {
      const providerLabel = this.spotifyItemType || 'Streaming';
      trackName = `${providerLabel} • Streaming`;
      trackArtist = 'Player de Streaming';
    } else if (activeMp3) {
      trackName = activeMp3.name;
      trackArtist = 'MP3 Local';
    }

    return {
      isPlaying: this.isPlaying,
      mode: this.currentMode,
      trackIndex: isSpotify ? 0 : this.mp3TrackIndex,
      trackName,
      trackArtist,
      volume: this.userVolume01,
      distanceM: Number(this.currentDistanceM.toFixed(1)),
      spatialAttenuation: Number(this.currentSpatialGain01.toFixed(2)),
      effectiveVolume: Number((this.userVolume01 * this.currentSpatialGain01).toFixed(2)),
      tracks: this.radioTracks,
      mp3Playlist: this.mp3Playlist.map((p) => ({ name: p.name, url: p.url })),
      spotifyUrl: this.spotifyUrl,
      spotifyEmbedUrl: this.spotifyEmbedUrl,
      spotifyItemType: this.spotifyItemType,
      isSpotifyPlaying: isSpotify && this.isPlaying,
    };
  }

  public subscribe(listener: BluetoothSpeakerListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(): void {
    const s = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(s);
      } catch {
        // Ignora
      }
    }
  }
}

export const bluetoothSpeakerAudio = new BluetoothSpeakerAudioController();
