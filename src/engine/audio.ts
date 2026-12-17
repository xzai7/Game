/**
 * Lightweight Web Audio API sound synthesizer with graceful no-op fallback.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, durationSec: number, type: OscillatorType, gainPeak: number, delaySec = 0): void {
    const ctx = this.getContext();
    if (!ctx) {
      return;
    }
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore audio errors when context is blocked
    }
  }

  playFeedback(kind: 'too_low' | 'too_high' | 'correct' | 'error' | 'defeat' | 'click', muted: boolean): void {
    if (muted) {
      return;
    }
    switch (kind) {
      case 'click':
        this.playTone(520, 0.06, 'triangle', 0.05);
        break;
      case 'too_low':
        this.playTone(330, 0.09, 'sine', 0.08);
        this.playTone(440, 0.11, 'sine', 0.07, 0.07);
        break;
      case 'too_high':
        this.playTone(440, 0.09, 'sine', 0.08);
        this.playTone(310, 0.11, 'sine', 0.07, 0.07);
        break;
      case 'error':
        this.playTone(170, 0.14, 'sawtooth', 0.05);
        break;
      case 'correct':
        this.playTone(523.25, 0.14, 'triangle', 0.09, 0);
        this.playTone(659.25, 0.14, 'triangle', 0.09, 0.09);
        this.playTone(783.99, 0.28, 'triangle', 0.1, 0.18);
        break;
      case 'defeat':
        this.playTone(293.66, 0.18, 'triangle', 0.08, 0);
        this.playTone(220.0, 0.32, 'triangle', 0.08, 0.14);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
