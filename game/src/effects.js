// Particles, trails, screen shake, floating text.
import { makeRng } from './random.js';

export class FX {
  constructor() { this.parts = []; this.texts = []; this.confetti = []; }
  burst(x, y, n, color, speed = 180) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.9);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.5 + Math.random() * 0.5, max: 1, size: 2 + Math.random() * 4, color });
    }
  }
  dust(x, y, n, strength) {
    for (let i = 0; i < n; i++) {
      this.parts.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 60, life: 0.4 + Math.random() * 0.4, max: 0.8, size: 3 + Math.random() * 5, color: '#cbb98f' });
    }
  }
  sparks(x, y, n) { this.burst(x, y, n, '#ffd34d', 320); }
  confettiBurst(rng) {
    const colors = ['#e84a5f', '#e8a91c', '#2e7d6b', '#5b8dd9', '#9b59b6'];
    for (let i = 0; i < 90; i++) {
      this.confetti.push({ x: 120 + rng() * 1040, y: -20 - rng() * 200, vx: (rng() - 0.5) * 60, vy: 60 + rng() * 90, rot: rng() * 6, vr: (rng() - 0.5) * 6, color: colors[i % colors.length], w: 7, h: 11 });
    }
  }
  floatText(x, y, text, color = '#3a2c1c') { this.texts.push({ x, y, text, life: 1.2, color }); }
  update(dt) {
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const c of this.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; if (c.y > 730) c.y = -10; }
    for (const t of this.texts) { t.y -= 30 * dt; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const c of this.confetti) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
    }
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life);
      ctx.fillStyle = t.color; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
