class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicPlaying = false;
  private sfxEnabled = true;
  private loopTimer: number | null = null;
  private stepIndex = 0;

  // Erik Satie Gymnopédie No. 1 inspired gentle left-hand + melody frequencies (Hz)
  private readonly progression: Array<{ bass: number; chord: number[]; melody: number }> = [
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 369.99 }, // Gmaj7 -> F#4
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 440.0 }, // Dmaj7 -> A4
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 369.99 }, // Gmaj7 -> F#4
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 329.63 }, // Dmaj7 -> E4
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 293.66 }, // Gmaj7 -> D4
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 277.18 }, // Dmaj7 -> C#4
    { bass: 98.0, chord: [196.0, 246.94, 293.66], melody: 246.94 }, // Gmaj7 -> B3
    { bass: 73.42, chord: [185.0, 220.0, 277.18], melody: 220.0 },  // Dmaj7 -> A3
  ];

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public isMusicEnabled(): boolean {
    return this.musicPlaying;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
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

  public startMusic(): void {
    if (this.musicPlaying) return;
    this.ensureContext();
    this.musicPlaying = true;
    this.playNextMeasureBeat();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private playPianoNote(freq: number, duration: number, peakGain: number, delay = 0): void {
    if (!this.ctx || !this.musicPlaying) return;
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
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private playNextMeasureBeat(): void {
    if (!this.musicPlaying) return;

    const bar = this.progression[Math.floor(this.stepIndex / 3) % this.progression.length];
    const beatInBar = this.stepIndex % 3; // 3/4 waltz time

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
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playCardSnap(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }
}

export const soundEngine = new SoundEngine();
