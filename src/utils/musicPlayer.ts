// Controller for the official Breaking Bad theme MP3 track used in Main Menu and Intro Cutscene

const THEME_SRC = '/assets/aistudio/Breaking_Bad_Theme_c6e6c5cc.mp3';

class ThemeMusicController {
  private audio: HTMLAudioElement | null = null;
  private enabled = true;
  private mode: 'menu' | 'intro' | 'stopped' = 'stopped';
  private fadeTimer: number | null = null;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const a = new Audio(THEME_SRC);
      a.preload = 'auto';
      a.volume = 0.58;
      this.audio = a;
    }
    return this.audio;
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
    const a = this.audio;
    if (!a) return;
    if (!val) {
      a.pause();
    } else if (this.mode !== 'stopped') {
      a.volume = 0.58;
      a.play().catch(() => {});
    }
  }

  public playMenuLoop(): void {
    this.clearFade();
    this.mode = 'menu';
    const a = this.ensureAudio();
    if (!a) return;
    a.loop = true;
    a.volume = 0.55;
    if (this.enabled && a.paused) {
      a.play().catch(() => {});
    }
  }

  /**
   * Restarts the full 1:06 Breaking Bad Theme from 0:00 for the opening intro cutscene.
   */
  public playIntroFromStart(): void {
    this.clearFade();
    this.mode = 'intro';
    const a = this.ensureAudio();
    if (!a) return;
    a.loop = false;
    a.volume = 0.65;
    try {
      a.currentTime = 0;
    } catch {
      // Ignore seek before metadata ready
    }
    if (this.enabled) {
      a.play().catch(() => {});
    }
  }

  /**
   * Unlocks playback on first user interaction if browser autoplay blocked the initial mount play.
   */
  public resumeIfBlocked(): void {
    if (!this.enabled || this.mode === 'stopped') return;
    const a = this.ensureAudio();
    if (a && a.paused) {
      a.play().catch(() => {});
    }
  }

  public getCurrentTime(): number {
    if (!this.audio) return 0;
    return this.audio.currentTime || 0;
  }

  public getDuration(): number {
    if (!this.audio || !Number.isFinite(this.audio.duration)) return 66;
    return this.audio.duration || 66;
  }

  public isPlaying(): boolean {
    return Boolean(this.audio && !this.audio.paused);
  }

  public fadeOutAndStop(ms = 650): void {
    this.mode = 'stopped';
    this.clearFade();
    const a = this.audio;
    if (!a || a.paused) return;

    const steps = 12;
    const startVol = a.volume;
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step++;
      a.volume = Math.max(0, startVol * (1 - step / steps));
      if (step >= steps) {
        this.clearFade();
        a.pause();
        a.volume = 0.58;
      }
    }, Math.max(20, Math.round(ms / steps)));
  }
}

export const themeMusic = new ThemeMusicController();
