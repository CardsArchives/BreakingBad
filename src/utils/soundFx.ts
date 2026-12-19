// Lightweight Web Audio API synthesizer for footsteps, jumps, hat-tips, and crystal surge

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;

  public setEnabled(val: boolean) {
    this.enabled = val;
    if (val) {
      this.ensureCtx();
    }
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playFootstep(isRun: boolean) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = isRun ? 135 : 105;
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.065);

    gain.gain.setValueAtTime(isRun ? 0.08 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playJump() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.14);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLand() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playCrystalSurge() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + 0.25);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.05, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.34);
    });
  }

  public playHatTip() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCollect() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 987.77];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playHit() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playVictory() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playGameOver() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [329.63, 277.18, 220.0, 164.81];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playMenuMove() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.045);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playMenuConfirm() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    [293.66, 440, 587.33].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playCarDoor() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playCarHorn() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    [392.0, 493.88].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.setValueAtTime(0.045, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  /**
   * Plays a ~24s Breaking Bad-inspired western slide-guitar & metallic drone score
   * synced to the 8-beat pixel opening credits. Returns a cleanup stop() function.
   */
  public startIntroTheme(): () => void {
    const ctx = this.ensureCtx();
    if (!ctx) return () => {};

    let stopped = false;
    const nodes: AudioNode[] = [];
    const master = ctx.createGain();
    master.gain.value = this.enabled ? 0.52 : 0;
    master.connect(ctx.destination);
    nodes.push(master);

    const start = ctx.currentTime + 0.06;

    // Deep atmospheric D-drone pad across the 24s intro
    const droneOsc = ctx.createOscillator();
    const droneSub = ctx.createOscillator();
    const droneFilter = ctx.createBiquadFilter();
    const droneGain = ctx.createGain();
    droneOsc.type = 'sawtooth';
    droneSub.type = 'triangle';
    droneOsc.frequency.setValueAtTime(73.42, start); // D2
    droneSub.frequency.setValueAtTime(36.71, start); // D1
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(190, start);
    droneFilter.frequency.linearRampToValueAtTime(420, start + 19.5);
    droneFilter.frequency.linearRampToValueAtTime(140, start + 24.5);

    droneGain.gain.setValueAtTime(0.001, start);
    droneGain.gain.linearRampToValueAtTime(0.16, start + 1.8);
    droneGain.gain.setValueAtTime(0.18, start + 20.0);
    droneGain.gain.exponentialRampToValueAtTime(0.001, start + 24.4);

    droneOsc.connect(droneFilter);
    droneSub.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(master);
    droneOsc.start(start);
    droneSub.start(start);
    droneOsc.stop(start + 24.6);
    droneSub.stop(start + 24.6);

    // Helper for twangy desert slide-guitar / dobro plucks
    const playTwang = (timeOffset: number, freq: number, slideTo?: number, dur = 1.4, vol = 0.16) => {
      if (stopped) return;
      const t = start + timeOffset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, t + Math.min(0.32, dur * 0.4));
      }
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(980, t);
      filter.Q.value = 2.6;

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    };

    // Helper for dry desert rimshot / shaker beat
    const playPulse = (timeOffset: number, accent = false) => {
      if (stopped) return;
      const t = start + timeOffset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 145 : 92, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.09);
      g.gain.setValueAtTime(accent ? 0.14 : 0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.12);
    };

    // Western-industrial motif phrases across the 8 intro beats
    const motifOffsets = [
      // Beat 1: Lab mist
      { t: 0.35, f: 146.83, s: 164.81, d: 1.5 },
      { t: 1.65, f: 174.61, s: 146.83, d: 1.4 },
      // Beat 2: Walter White
      { t: 2.9, f: 220.0, s: 246.94, d: 1.4 },
      { t: 4.1, f: 293.66, s: 261.63, d: 1.5 },
      // Beat 3: Jesse desert RV
      { t: 5.9, f: 146.83, s: 174.61, d: 1.3 },
      { t: 7.2, f: 220.0, s: 196.0, d: 1.5 },
      // Beat 4: Skyler & Hank
      { t: 8.9, f: 261.63, s: 293.66, d: 1.4 },
      { t: 10.2, f: 220.0, s: 174.61, d: 1.4 },
      // Beat 5: Saul Goodman
      { t: 11.7, f: 196.0, s: 220.0, d: 1.3 },
      { t: 13.0, f: 293.66, s: 329.63, d: 1.3 },
      // Beat 6: Gus Fring & Mike
      { t: 14.5, f: 146.83, s: 138.59, d: 1.5 },
      { t: 15.9, f: 220.0, s: 207.65, d: 1.5 },
      // Beat 7: 99.1% Crystal climax
      { t: 17.5, f: 293.66, s: 349.23, d: 1.3 },
      { t: 18.7, f: 440.0, s: 392.0, d: 1.2 },
      { t: 19.6, f: 293.66, s: undefined, d: 1.2 },
    ];
    motifOffsets.forEach((m) => playTwang(m.t, m.f, m.s, m.d, 0.17));

    // Steady tense desert pulse
    for (let t = 2.8; t < 20.4; t += 0.65) {
      playPulse(t, Math.round(t / 0.65) % 2 === 0);
    }

    // Beat 8 (20.6s): Final iconic Breaking Bad Title Card twang + chime chord
    playTwang(20.6, 146.83, 146.83, 3.4, 0.22);
    playTwang(20.68, 220.0, 220.0, 3.3, 0.16);
    playTwang(20.76, 349.23, 329.63, 3.1, 0.14);
    playPulse(20.6, true);

    const syncInterval = window.setInterval(() => {
      if (stopped) return;
      master.gain.setTargetAtTime(this.enabled ? 0.52 : 0, ctx.currentTime, 0.08);
    }, 150);

    return () => {
      stopped = true;
      window.clearInterval(syncInterval);
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      } catch {
        // Ignore already-closed AudioContext
      }
      window.setTimeout(() => {
        try {
          droneOsc.stop();
          droneSub.stop();
          master.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      }, 120);
    };
  }
}

export const soundFx = new SoundEngine();
