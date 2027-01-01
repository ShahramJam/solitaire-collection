// Optional classical music playlist + synthesized, volume-controlled card sound effects
import type { AudioSettings } from './audioSettings';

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
  private musicVolume = 0.35;
  private sfxVolume = 0.65;
  private audioEl: HTMLAudioElement | null = null;
  private currentTrackIndex = 0;

  applySettings(settings: AudioSettings): void {
    this.musicEnabled = settings.musicEnabled;
    this.sfxEnabled = settings.sfxEnabled;
    this.muted = settings.muted;
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    if (this.audioEl) this.audioEl.volume = this.musicVolume;
    if (this.musicEnabled && !this.muted) this.playCurrentTrack();
    else this.audioEl?.pause();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch { return null; }
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || PLAYLIST_URLS.length === 0) return null;
    try {
      if (!this.audioEl) {
        const audio = new Audio();
        audio.volume = this.musicVolume;
        audio.preload = 'none';
        audio.addEventListener('ended', () => {
          this.currentTrackIndex = (this.currentTrackIndex + 1) % PLAYLIST_URLS.length;
          this.playCurrentTrack();
        });
        this.audioEl = audio;
      }
      return this.audioEl;
    } catch { return null; }
  }

  private playCurrentTrack(): void {
    if (!this.musicEnabled || this.muted || PLAYLIST_URLS.length === 0) return;
    try {
      const audio = this.ensureAudioElement();
      if (!audio) return;
      audio.volume = this.musicVolume;
      const targetSrc = PLAYLIST_URLS[this.currentTrackIndex];
      if (!audio.src.endsWith(targetSrc)) audio.src = targetSrc;
      void audio.play().catch(() => {});
    } catch { /* Ignore playback errors in restricted environments. */ }
  }

  private playTone(frequency: number, endFrequency: number, duration: number, volume: number, type: OscillatorType): void {
    if (!this.sfxEnabled || this.muted || this.sfxVolume <= 0) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
      gain.gain.setValueAtTime(volume * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.005);
    } catch { /* Ignore Web Audio errors in headless or restricted browsers. */ }
  }

  playCardSlide(): void {
    if (!this.sfxEnabled || this.muted || this.sfxVolume <= 0) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const duration = 0.065;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * 0.16;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      gain.gain.value = this.sfxVolume;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch { /* Ignore Web Audio errors in restricted browsers. */ }
  }

  playCardSnap(): void { this.playTone(240, 95, 0.05, 0.14, 'triangle'); }
  playCardFlip(): void { this.playTone(520, 260, 0.075, 0.075, 'sine'); }
  playVictory(): void {
    this.playTone(523.25, 523.25, 0.18, 0.09, 'sine');
    if (!this.sfxEnabled || this.muted || this.sfxVolume <= 0) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      [659.25, 783.99].forEach((frequency, index) => {
        const now = ctx.currentTime + 0.12 * (index + 1);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      });
    } catch { /* Ignore Web Audio errors in restricted browsers. */ }
  }

  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled && !this.muted) this.playCurrentTrack();
    else this.audioEl?.pause();
    return this.musicEnabled;
  }

  toggleSfx(): boolean { this.sfxEnabled = !this.sfxEnabled; return this.sfxEnabled; }
  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) this.audioEl?.pause();
    else if (this.musicEnabled) this.playCurrentTrack();
    return this.muted;
  }
  isMusicOn(): boolean { return this.musicEnabled; }
  isSfxOn(): boolean { return this.sfxEnabled; }
  isMuted(): boolean { return this.muted; }
}

export const soundEngine = new SoundEngine();
