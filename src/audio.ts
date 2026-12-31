// Classical music MP3 playlist + synthesized card sound effects

const MP3_MODULES = import.meta.glob('./assets/audio/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const PLAYLIST_URLS: string[] = Object.entries(MP3_MODULES)
  .sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
  .map(([, url]) => url);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicEnabled = false;
  private sfxEnabled = true;
  private muted = false;
  private audioEl: HTMLAudioElement | null = null;
  private currentTrackIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || PLAYLIST_URLS.length === 0) return null;
    try {
      if (!this.audioEl) {
        const audio = new Audio();
        audio.volume = 0.35;
        audio.preload = 'auto';
        audio.addEventListener('ended', () => {
          this.currentTrackIndex = (this.currentTrackIndex + 1) % PLAYLIST_URLS.length;
          this.playCurrentTrack();
        });
        this.audioEl = audio;
      }
      return this.audioEl;
    } catch {
      return null;
    }
  }

  private playCurrentTrack(): void {
    if (!this.musicEnabled || this.muted || PLAYLIST_URLS.length === 0) return;
    try {
      const audio = this.ensureAudioElement();
      if (!audio) return;

      const targetSrc = PLAYLIST_URLS[this.currentTrackIndex];
      if (!audio.src.endsWith(targetSrc)) {
        audio.src = targetSrc;
      }
      void audio.play().catch(() => {});
    } catch {
      // Ignore playback errors in restricted environments
    }
  }

  playCardSlide(): void {
    if (!this.sfxEnabled || this.muted) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const duration = 0.065;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        const envelope = 1 - i / bufferSize;
        data[i] = (Math.random() * 2 - 1) * envelope * 0.16;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;

      noise.connect(filter);
      filter.connect(ctx.destination);
      noise.start();
    } catch {
      // Ignore Web Audio errors in headless or restricted browsers
    }
  }

  playCardSnap(): void {
    if (!this.sfxEnabled || this.muted) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // Ignore Web Audio errors in headless or restricted browsers
    }
  }

  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled && !this.muted) {
      this.playCurrentTrack();
    } else if (this.audioEl) {
      this.audioEl.pause();
    }
    return this.musicEnabled;
  }

  toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      if (this.audioEl) this.audioEl.pause();
    } else if (this.musicEnabled) {
      this.playCurrentTrack();
    }
    return this.muted;
  }

  isMusicOn(): boolean {
    return this.musicEnabled;
  }

  isSfxOn(): boolean {
    return this.sfxEnabled;
  }

  isMuted(): boolean {
    return this.muted;
  }
}

export const soundEngine = new SoundEngine();
