class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private isMuted = true;
  private isAmbientRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, now, 0.08);
    if (!muted && !this.isAmbientRunning) {
      this.startAmbient();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  private startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.isAmbientRunning) return;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.14;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.2;

    this.ambientGain.connect(filter);
    filter.connect(this.masterGain);

    // Subtle harmonic fifth + octave cosmic drone
    const freqs = [55.0, 82.41, 110.0, 164.81];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;

      const oscGain = ctx.createGain();
      oscGain.gain.value = idx === 0 ? 0.45 : idx === 1 ? 0.25 : 0.14;

      osc.connect(oscGain);
      oscGain.connect(this.ambientGain!);
      osc.start();
      this.ambientOscs.push(osc);
    });

    this.isAmbientRunning = true;
  }

  public playSelectChime(baseFreq = 528): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playWarpWhoosh(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.85);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.85);
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public playDiscoveryChord(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [440, 554.37, 659.25, 880];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.16, now + i * 0.06 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 1.35);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 1.4);
    });
  }

  public playCymaticNote(freq: number, harmonicDepth = 0.5): void {
    // Allow Lumina's synth instrument to play even if ambient drone is muted,
    // by ensuring context and temporarily boosting master if needed.
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (this.isMuted) {
      this.masterGain.gain.setTargetAtTime(0.45, ctx.currentTime, 0.04);
      this.isMuted = false;
    }

    const now = ctx.currentTime;
    const carrier = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 1.5, now);
    harmGain.gain.value = 0.25 * harmonicDepth;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800 + harmonicDepth * 1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 1.5);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

    carrier.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    carrier.start(now);
    harmonic.start(now);
    carrier.stop(now + 1.7);
    harmonic.stop(now + 1.7);
  }

  public dispose(): void {
    this.ambientOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // ignore already stopped
      }
    });
    this.ambientOscs = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.isAmbientRunning = false;
  }
}

export const cosmicAudio = new CosmicAudioEngine();
