// Pure procedural Web Audio API realistic dual-thump "Lub-Dub" (S1 & S2) heart sound synthesizer
export class HeartbeatAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;

  public toggle(): boolean {
    if (!this.enabled) {
      this.enable();
    } else {
      this.enabled = false;
    }
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private enable(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.enabled = true;
      this.playLub();
    } catch {
      this.enabled = false;
    }
  }

  // S1 ("Lub"): Mitral & tricuspid valve closure — lower, fuller thump
  public playLub(): void {
    if (!this.enabled || !this.ctx) return;
    this.playThump(58, 34, 0.16, 0.24);
  }

  // S2 ("Dub"): Aortic & pulmonary valve closure — slightly sharper, higher pitch
  public playDub(): void {
    if (!this.enabled || !this.ctx) return;
    this.playThump(76, 44, 0.11, 0.17);
  }

  public playSelectTick(): void {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch {
      // Ignore audio failures
    }
  }

  private playThump(startFreq: number, endFreq: number, duration: number, peakGain: number): void {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

      filter.type = 'lowpass';
      filter.frequency.value = 140;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.06);
    } catch {
      // Ignore Web Audio autoplay blocks
    }
  }

  public dispose(): void {
    try {
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.enabled = false;
  }
}
