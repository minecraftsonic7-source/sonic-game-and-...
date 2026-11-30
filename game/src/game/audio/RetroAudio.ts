import { SaveManager } from '../save/SaveManager';

type BgmTrack = 'none' | 'menu' | 'emerald_hill';

/**
 * Zero-dependency 16-bit FM/PSG style Web Audio synthesizer.
 * Produces authentic retro SFX and original chiptune music without copyrighted audio files.
 */
export class RetroAudio {
  private static ctx: AudioContext | null = null;
  private static masterGain: GainNode | null = null;
  private static muted = SaveManager.load().muted;
  private static ringToggle = false;
  private static bgmTimer: number | null = null;
  private static activeTrack: BgmTrack = 'none';
  private static stepIndex = 0;

  private static ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.32;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  static unlock(): void {
    this.ensureContext();
  }

  static isMuted(): boolean {
    return this.muted;
  }

  static setMuted(muted: boolean): boolean {
    this.muted = muted;
    SaveManager.setMuted(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.32, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  static toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  private static playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private static playNoise(duration: number, volume: number, highpassHz = 900, delay = 0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  static playJump(): void {
    this.playTone(230, 620, 0.14, 'square', 0.24);
  }

  static playRing(): void {
    this.ringToggle = !this.ringToggle;
    const f1 = this.ringToggle ? 1318.5 : 1396.9; // E6 / F6
    const f2 = 1975.5; // B6
    this.playTone(f1, f1, 0.06, 'square', 0.2);
    this.playTone(f2, f2, 0.14, 'triangle', 0.26, 0.045);
  }

  static playRingLoss(): void {
    for (let i = 0; i < 6; i++) {
      this.playTone(1550 - i * 110, 920 - i * 80, 0.08, 'triangle', 0.16, i * 0.032);
    }
  }

  static playSpinDashRev(level: number): void {
    const base = 180 + Math.min(level, 6) * 55;
    this.playTone(base, base * 1.45, 0.09, 'sawtooth', 0.22);
  }

  static playSpinDashRelease(): void {
    this.playTone(460, 140, 0.22, 'sawtooth', 0.28);
    this.playNoise(0.18, 0.2, 600);
  }

  static playSkid(): void {
    this.playNoise(0.12, 0.18, 1800);
    this.playTone(540, 420, 0.09, 'square', 0.1);
  }

  static playSpring(): void {
    this.playTone(210, 760, 0.16, 'triangle', 0.3);
    this.playTone(420, 1080, 0.18, 'square', 0.16, 0.04);
  }

  static playPop(): void {
    this.playNoise(0.12, 0.22, 400);
    this.playTone(340, 110, 0.11, 'square', 0.22);
    this.playTone(720, 1200, 0.1, 'triangle', 0.14, 0.06);
  }

  static playHurt(): void {
    this.playTone(190, 65, 0.26, 'sawtooth', 0.3);
    this.playNoise(0.2, 0.24, 300);
  }

  static playCheckpoint(): void {
    this.playTone(659.25, 659.25, 0.07, 'square', 0.2);
    this.playTone(880, 880, 0.07, 'square', 0.2, 0.07);
    this.playTone(1318.5, 1318.5, 0.18, 'triangle', 0.25, 0.14);
  }

  static playMonitorBreak(): void {
    this.playNoise(0.1, 0.22, 800);
    this.playTone(523.25, 1046.5, 0.14, 'square', 0.22);
  }

  static playShield(): void {
    this.playTone(392, 784, 0.12, 'triangle', 0.24);
    this.playTone(587.33, 1174.66, 0.16, 'square', 0.16, 0.06);
  }

  static playExtraLife(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, idx === notes.length - 1 ? 0.24 : 0.08, 'square', 0.2, idx * 0.085);
    });
  }

  static playActClear(): void {
    this.stopBgm();
    const melody = [
      { f: 523.25, d: 0.11, t: 0 },
      { f: 659.25, d: 0.11, t: 0.11 },
      { f: 783.99, d: 0.11, t: 0.22 },
      { f: 1046.5, d: 0.22, t: 0.33 },
      { f: 783.99, d: 0.11, t: 0.56 },
      { f: 1046.5, d: 0.42, t: 0.68 },
    ];
    melody.forEach((m) => {
      this.playTone(m.f, m.f, m.d, 'square', 0.24, m.t);
      this.playTone(m.f * 0.5, m.f * 0.5, m.d, 'triangle', 0.2, m.t);
    });
  }

  static playMenuSelect(): void {
    this.playTone(587.33, 880, 0.09, 'square', 0.2);
  }

  static startBgm(track: BgmTrack): void {
    if (this.activeTrack === track && this.bgmTimer !== null) return;
    this.stopBgm();
    this.activeTrack = track;
    if (track === 'none') return;

    this.stepIndex = 0;
    const stepMs = track === 'emerald_hill' ? 135 : 180;

    // Original upbeat 16-bit chiptune patterns (no copyrighted melodies)
    const hillLead = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
      440.0, 0, 523.25, 659.25, 587.33, 0, 493.88, 392.0,
      523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
      587.33, 659.25, 523.25, 0, 392.0, 440.0, 493.88, 0,
    ];
    const hillBass = [
      130.81, 130.81, 261.63, 130.81, 146.83, 146.83, 293.66, 146.83,
      110.0, 110.0, 220.0, 110.0, 98.0, 98.0, 196.0, 123.47,
      130.81, 130.81, 261.63, 130.81, 174.61, 174.61, 349.23, 174.61,
      196.0, 196.0, 146.83, 146.83, 98.0, 110.0, 123.47, 146.83,
    ];

    const menuLead = [
      392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0,
      392.0, 493.88, 587.33, 783.99, 880.0, 783.99, 659.25, 587.33,
    ];
    const menuBass = [
      98.0, 0, 196.0, 0, 130.81, 0, 146.83, 0,
      98.0, 0, 196.0, 0, 174.61, 0, 196.0, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.stepIndex++;
      if (track === 'emerald_hill') {
        const l = hillLead[idx % hillLead.length];
        const b = hillBass[idx % hillBass.length];
        if (l > 0) this.playTone(l, l, 0.11, 'square', 0.075);
        if (b > 0) this.playTone(b, b, 0.11, 'triangle', 0.12);
        if (idx % 4 === 2) this.playNoise(0.045, 0.045, 2200);
        if (idx % 4 === 0) this.playTone(95, 42, 0.06, 'sine', 0.12);
      } else {
        const l = menuLead[idx % menuLead.length];
        const b = menuBass[idx % menuBass.length];
        if (l > 0) this.playTone(l, l, 0.14, 'triangle', 0.07);
        if (b > 0) this.playTone(b, b, 0.15, 'sine', 0.09);
      }
    }, stepMs);
  }

  static stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.activeTrack = 'none';
  }
}
