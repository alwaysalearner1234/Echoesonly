// Procedural Web Audio API synthesizer with spatial panning and safe fallback

class SonarAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(on: boolean): void {
    this.enabled = on;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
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
    } catch {
      // Safe fallback when Web Audio is unavailable or blocked
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state === 'closed') return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private connectOutput(ctx: AudioContext, pan = 0): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      panner.connect(ctx.destination);
      return panner;
    }
    return ctx.destination;
  }

  public playFootstep(pan = 0): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.connectOutput(ctx, pan);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115 + Math.random() * 18, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // ignore audio failures
    }
  }

  public playWallBump(pan = 0): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.connectOutput(ctx, pan);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(88, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // ignore
    }
  }

  public playSonarPing(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Primary resonant ping with two fading echo taps
      const echoes = [
        { delay: 0, freq: 980, endFreq: 760, amp: 0.13, dur: 0.65 },
        { delay: 0.24, freq: 940, endFreq: 720, amp: 0.045, dur: 0.5 },
        { delay: 0.48, freq: 900, endFreq: 690, amp: 0.02, dur: 0.4 },
      ];

      for (const e of echoes) {
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(e.freq, now + e.delay);
        osc.frequency.exponentialRampToValueAtTime(e.endFreq, now + e.delay + e.dur);

        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(e.freq * 1.995, now + e.delay);
        harmonic.frequency.exponentialRampToValueAtTime(e.endFreq * 1.98, now + e.delay + e.dur * 0.6);

        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.18, now + e.delay);

        gain.gain.setValueAtTime(0.0001, now + e.delay);
        gain.gain.linearRampToValueAtTime(e.amp, now + e.delay + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + e.delay + e.dur);

        osc.connect(gain);
        harmonic.connect(hGain);
        hGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + e.delay);
        harmonic.start(now + e.delay);
        osc.stop(now + e.delay + e.dur + 0.05);
        harmonic.stop(now + e.delay + e.dur + 0.05);
      }
    } catch {
      // ignore
    }
  }

  public playDecoyClink(pan = 0): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.connectOutput(ctx, pan);

      // Metallic double pebble bounce
      const hits = [
        { delay: 0, freqs: [2450, 3680], amp: 0.085, dur: 0.16 },
        { delay: 0.11, freqs: [2720, 4120], amp: 0.045, dur: 0.12 },
      ];

      for (const hit of hits) {
        for (const f of hit.freqs) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now + hit.delay);
          osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + hit.delay + hit.dur);

          gain.gain.setValueAtTime(0.0001, now + hit.delay);
          gain.gain.linearRampToValueAtTime(hit.amp, now + hit.delay + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + hit.delay + hit.dur);

          osc.connect(gain);
          gain.connect(out);
          osc.start(now + hit.delay);
          osc.stop(now + hit.delay + hit.dur + 0.02);
        }
      }
    } catch {
      // ignore
    }
  }

  public playCorePickup(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.4);
      });
    } catch {
      // ignore
    }
  }

  public playExitUnlocked(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const chord = [293.66, 440, 587.33];

      for (const freq of chord) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.05);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 0.75);

        gain.gain.setValueAtTime(0.0001, now + 0.05);
        gain.gain.linearRampToValueAtTime(0.065, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + 0.05);
        osc.stop(now + 0.9);
      }
    } catch {
      // ignore
    }
  }

  public playListenerAlert(isHunt: boolean, pan = 0): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const out = this.connectOutput(ctx, pan);

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = isHunt ? 'sawtooth' : 'triangle';
      const startFreq = isHunt ? 260 : 148;
      const endFreq = isHunt ? 102 : 92;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + (isHunt ? 0.34 : 0.28));

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isHunt ? 1150 : 480, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.35);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(isHunt ? 0.11 : 0.095, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isHunt ? 0.38 : 0.32));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.42);
    } catch {
      // ignore
    }
  }

  public playDamageHit(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.32);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // ignore
    }
  }

  public playSectorClear(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const arp = [392.0, 493.88, 587.33, 783.99];
      arp.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.09;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    } catch {
      // ignore
    }
  }

  public playGameOver(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const desc = [293.66, 233.08, 174.61];
      desc.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.14;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.88, t + 0.45);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.56);
      });
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SonarAudioEngine();
