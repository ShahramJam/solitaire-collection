export interface MusicTrack {
  id: string;
  title: string;
  src: string;
  credit?: string;
}

const modules = import.meta.glob<string>('./assets/audio/*.mp3', {
  eager: true,
  import: 'default',
});

export const DEFAULT_MUSIC_PLAYLIST: MusicTrack[] = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, src]) => {
    const file = path.split('/').pop() ?? path;
    const id = file.replace(/\.mp3$/i, '');
    const title = id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    return { id, title, src };
  });

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicPlaying = false;
  private sfxEnabled = true;
  private muted = false;
  private loopTimer: number | null = null;
  private stepIndex = 0;

  private audioEl: HTMLAudioElement | null = null;
  private playlist: MusicTrack[] = DEFAULT_MUSIC_PLAYLIST;
  private trackIndex = 0;
  private musicVolume = 0.35;
  private usingSynthFallback = false;

  // Erik Satie Gymnopédie No. 1 inspired fallback frequencies (Hz)
  private readonly progression: Array<{ bass: number; chord: number[]; melody: number }> = [
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 369.99 },
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 440.0 },
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 369.99 },
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 329.63 },
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 293.66 },
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 277.18 },
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 246.94 },
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 220.0 },
  ];

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay-blocked resume rejections
      });
    }
    return this.ctx;
  }

  public setPlaylist(tracks: MusicTrack[]): void {
    this.playlist = tracks;
    this.trackIndex = 0;
    if (this.musicPlaying) {
      this.playCurrentTrack();
    }
  }

  public getCurrentTrack(): MusicTrack | null {
    return this.playlist[this.trackIndex] ?? null;
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.audioEl) {
      this.audioEl.volume = this.musicVolume;
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicPlaying;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.audioEl) {
      this.audioEl.muted = this.muted;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.015);
    }
    return this.muted;
  }

  public toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }

  public toggleMusic(): boolean {
    if (this.musicPlaying) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.musicPlaying;
  }

  public nextTrack(): MusicTrack | null {
    if (this.playlist.length === 0) return null;
    this.trackIndex = (this.trackIndex + 1) % this.playlist.length;
    if (this.musicPlaying) {
      this.stopSynthFallback();
      this.playCurrentTrack();
    }
    return this.getCurrentTrack();
  }

  public startMusic(): void {
    if (this.musicPlaying) return;
    this.musicPlaying = true;

    if (this.playlist.length === 0) {
      this.startSynthFallback();
      return;
    }

    this.playCurrentTrack();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.stopSynthFallback();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  }

  private playCurrentTrack(): void {
    const track = this.getCurrentTrack();
    if (!track) {
      this.startSynthFallback();
      return;
    }

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'metadata';
      this.audioEl.addEventListener('ended', () => {
        if (!this.musicPlaying) return;
        this.trackIndex = (this.trackIndex + 1) % this.playlist.length;
        this.playCurrentTrack();
      });
      this.audioEl.addEventListener('error', () => {
        if (!this.musicPlaying) return;
        this.startSynthFallback();
      });
    }

    this.usingSynthFallback = false;
    this.audioEl.volume = this.musicVolume;
    this.audioEl.muted = this.muted;
    this.audioEl.loop = this.playlist.length === 1;
    this.audioEl.src = track.src;

    this.audioEl.play().catch(() => {
      if (this.musicPlaying && !this.usingSynthFallback) {
        this.startSynthFallback();
      }
    });
  }

  private startSynthFallback(): void {
    if (this.usingSynthFallback) return;
    this.usingSynthFallback = true;
    this.ensureContext();
    this.playNextMeasureBeat();
  }

  private stopSynthFallback(): void {
    this.usingSynthFallback = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private playPianoNote(freq: number, duration: number, peakGain: number, delay = 0): void {
    if (!this.ctx || !this.masterGain || !this.musicPlaying || !this.usingSynthFallback) return;
    const now = this.ctx.currentTime + delay;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.08, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private playNextMeasureBeat(): void {
    if (!this.musicPlaying || !this.usingSynthFallback) return;

    const bar = this.progression[Math.floor(this.stepIndex / 3) % this.progression.length];
    const beatInBar = this.stepIndex % 3;

    if (beatInBar === 0) {
      this.playPianoNote(bar.bass, 2.6, 0.045, 0);
    } else if (beatInBar === 1) {
      bar.chord.forEach((note, idx) => {
        this.playPianoNote(note, 2.0, 0.024, idx * 0.03);
      });
    } else if (beatInBar === 2) {
      this.playPianoNote(bar.melody, 2.3, 0.032, 0.02);
    }

    this.stepIndex++;
    this.loopTimer = window.setTimeout(() => this.playNextMeasureBeat(), 880);
  }

  public playCardSlide(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.07);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  public playCardSnap(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }
}

export const soundEngine = new SoundEngine();