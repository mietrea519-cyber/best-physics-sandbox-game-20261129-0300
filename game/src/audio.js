// Synthesized sounds — WebAudio tones made in code, no sound files.
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
    if (this.muted) return;
    const ctx = this.ensure(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  thud(strength) {
    const s = Math.min(1, strength / 500);
    this.tone(90 + s * 40, 0.16, 'sine', 0.1 + s * 0.25, -50);
    if (s > 0.5) this.tone(55, 0.2, 'triangle', 0.18, -20);
  }
  tick() { this.tone(1200, 0.04, 'square', 0.04); }
  click() { this.tone(660, 0.06, 'sine', 0.08); }
  pop() { this.tone(420, 0.09, 'sine', 0.12, 380); }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.14), i * 110));
  }
  boom() { this.tone(70, 0.5, 'sawtooth', 0.25, -40); this.tone(45, 0.6, 'sine', 0.3, -15); }
}
