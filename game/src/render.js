// Rendering: sky, pegboard, bench, bodies, joints, particles, overlays.
import { PALETTE, FLOOR_Y, GAP_LEFT, GAP_RIGHT, WORLD_W, WORLD_H } from './config.js';
import { worldVerts } from './physics.js';

export function drawScene(ctx, game) {
  const w = game.world;
  ctx.save();
  if (w.shake > 0.3) ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  drawBackground(ctx, game);
  drawGrid(ctx);
  drawBench(ctx);
  // trails
  for (const b of w.bodies) {
    if (b.trail && b.trail.length > 1) {
      ctx.strokeStyle = 'rgba(60,40,20,0.25)'; ctx.lineWidth = 3; ctx.beginPath();
      b.trail.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    }
  }
  for (const b of w.bodies) drawBody(ctx, b);
  drawJoints(ctx, w);
  drawMissionMarks(ctx, game);
  game.fx.draw(ctx);
  ctx.restore();
  drawHud(ctx, game);
}

function drawBackground(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // sun + clouds
  ctx.fillStyle = 'rgba(255,236,170,0.9)';
  ctx.beginPath(); ctx.arc(1120, 90, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[220, 90, 1], [520, 60, 0.8], [820, 110, 1.1]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2); ctx.arc(cx + 28 * s, cy - 8 * s, 20 * s, 0, Math.PI * 2); ctx.arc(cx + 52 * s, cy, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // pegboard wall band
  ctx.fillStyle = PALETTE.pegboard; ctx.fillRect(0, 150, WORLD_W, 190);
  ctx.fillStyle = PALETTE.pegDot;
  for (let x = 30; x < WORLD_W; x += 44) for (let y = 175; y < 320; y += 40) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
  // hanging tools silhouettes on the pegboard
  ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(90, 190); ctx.lineTo(90, 260); ctx.moveTo(70, 210); ctx.lineTo(110, 210); ctx.stroke();
  ctx.beginPath(); ctx.arc(170, 230, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c96f2e'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Gravity Atelier', 24, 52);
  ctx.fillStyle = PALETTE.inkSoft; ctx.font = '16px Georgia, serif';
  ctx.fillText('Build it. Drop it. Watch gravity do the rest.', 24, 78);
}

function drawGrid(ctx) {
  ctx.strokeStyle = PALETTE.grid; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_W; x += 40) { ctx.moveTo(x, 340); ctx.lineTo(x, FLOOR_Y); }
  for (let y = 340; y <= FLOOR_Y; y += 40) { ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); }
  ctx.stroke();
}

function drawBench(ctx) {
  ctx.fillStyle = PALETTE.benchDark; ctx.fillRect(0, FLOOR_Y, WORLD_W, 80);
  ctx.fillStyle = PALETTE.bench; ctx.fillRect(0, FLOOR_Y, WORLD_W, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, FLOOR_Y + 14, WORLD_W, 4);
  // chasm pit shading
  ctx.fillStyle = '#5d4126'; ctx.fillRect(GAP_LEFT, FLOOR_Y, GAP_RIGHT - GAP_LEFT, 80);
  ctx.fillStyle = '#3f2c18'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('— the chasm —', (GAP_LEFT + GAP_RIGHT) / 2, FLOOR_Y + 46);
  // bench front label
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('workbench', 16, FLOOR_Y + 58);
}

export function drawBody(ctx, b) {
  if (b.label === 'floor') return; // bench drawn separately
  ctx.save();
  ctx.translate(b.x, b.y);
  // soft shadow
  const floorDist = Math.max(0, FLOOR_Y - b.y);
  if (!b.static && floorDist < 320) {
    ctx.save(); ctx.translate(0, 0); ctx.restore();
    ctx.fillStyle = `rgba(60,35,10,${Math.max(0.03, 0.16 - floorDist / 2200)})`;
    ctx.beginPath(); ctx.ellipse(0, FLOOR_Y - b.y + 8, (b.kind === 'circle' ? b.radius : b.w / 2) * 0.9, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.rotate(b.angle);
  if (b.kind === 'circle') {
    ctx.beginPath(); ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = b.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = b.edge; ctx.stroke();
    if (b.isWell) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.radius * 0.55, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, b.radius * 0.25, 0, Math.PI * 2); ctx.stroke();
    } else if (b.isBomb) {
      ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(0, -b.radius * 0.55, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -b.radius * 0.55); ctx.lineTo(6, -b.radius - 6); ctx.stroke();
    } else {
      // hub + spoke so rotation reads
      ctx.fillStyle = b.edge; ctx.beginPath(); ctx.arc(0, 0, Math.max(3, b.radius * 0.18), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.radius * 0.85, 0); ctx.stroke();
    }
  } else {
    const vs = b.verts || [[-b.w / 2, -b.h / 2], [b.w / 2, -b.h / 2], [b.w / 2, b.h / 2], [-b.w / 2, b.h / 2]];
    ctx.beginPath();
    vs.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = b.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = b.edge; ctx.stroke();
    // wood grain / material texture lines
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    const lines = Math.max(1, Math.floor(b.h / 18));
    for (let i = 1; i <= lines; i++) {
      const yy = -b.h / 2 + (b.h * i) / (lines + 1);
      ctx.moveTo(-b.w / 2 + 6, yy); ctx.lineTo(b.w / 2 - 6, yy);
    }
    ctx.stroke();
    if (b.isSpringPad) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const xx = -b.w / 2 + 8 + (i * (b.w - 16)) / 6; const yy = i % 2 ? -4 : 4; if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
      ctx.stroke();
    }
    if (b.isBasket) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill(); }
  }
  ctx.restore();
}

function drawJoints(ctx, w) {
  for (const j of w.joints) {
    if (j.broken) continue;
    if (j.type === 'pin') {
      ctx.fillStyle = '#e8a91c'; ctx.strokeStyle = '#8a5f00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(j.wx, j.wy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      continue;
    }
    if (!j.a || !j.b) continue;
    const rot = (b, lx, ly) => { const c = Math.cos(b.angle), s = Math.sin(b.angle); return [b.x + lx * c - ly * s, b.y + lx * s + ly * c]; };
    const [ax, ay] = rot(j.a, j.ax, j.ay);
    const [bx, by] = rot(j.b, j.bx, j.by);
    if (j.type === 'weld') {
      ctx.fillStyle = '#5d6b7a'; ctx.strokeStyle = '#2f3842'; ctx.lineWidth = 2;
      for (const [x, y] of [[ax, ay], [bx, by]]) { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = '#5d6b7a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    } else if (j.type === 'spring') {
      ctx.strokeStyle = '#2e7d6b'; ctx.lineWidth = 3; ctx.beginPath();
      const n = 8, dx = (bx - ax) / n, dy = (by - ay) / n;
      const px = -(by - ay), py = (bx - ax);
      const pl = Math.hypot(px, py) || 1;
      for (let i = 0; i <= n; i++) {
        const off = i === 0 || i === n ? 0 : (i % 2 ? 8 : -8);
        const x = ax + dx * i + (px / pl) * off, y = ay + dy * i + (py / pl) * off;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (j.type === 'rope') {
      const mx = (ax + bx) / 2, my = Math.max(ay, by) + Math.hypot(bx - ax, by - ay) * 0.12 + 8;
      ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    }
  }
}

function drawMissionMarks(ctx, game) {
  const m = game.mission;
  if (!m || !m.active) return;
  ctx.save();
  ctx.textAlign = 'center';
  if (m.active.id === 'basket' && m.basket) {
    ctx.fillStyle = '#2e7d6b'; ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('⛳ BASKET', m.basket.x, m.basket.y - 70);
  }
  if (m.active.id === 'vehicle') {
    ctx.fillStyle = '#c0392b'; ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('⚑ FLAG', m.flagX, FLOOR_Y - 90);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(m.flagX, FLOOR_Y); ctx.lineTo(m.flagX, FLOOR_Y - 84); ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(m.flagX, FLOOR_Y - 84); ctx.lineTo(m.flagX + 34, FLOOR_Y - 74); ctx.lineTo(m.flagX, FLOOR_Y - 62); ctx.closePath(); ctx.fill();
  }
  if (m.active.id === 'bridge') {
    ctx.fillStyle = '#2e7d6b'; ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('→ ROLL ACROSS →', (GAP_LEFT + GAP_RIGHT) / 2, FLOOR_Y - 120);
    ctx.fillStyle = '#c96f2e'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('★ FAR SIDE', GAP_RIGHT + 130, FLOOR_Y - 60);
  }
  ctx.restore();
}

function drawHud(ctx, game) {
  const w = game.world;
  // selection / joint-first highlight
  if (game.tools.jointFirst) {
    const b = game.tools.jointFirst;
    ctx.save(); ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.arc(b.x, b.y, (b.kind === 'circle' ? b.radius : Math.max(b.w, b.h) / 2) + 8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // ghost preview of the spawn tool at the cursor
  if (game.tools.tool && game.tools.tool !== 'grab' && game.tools.tool !== 'eraser' && game.input.down === false) {
    const { x, y } = game.input;
    if (x > 0 && y > 0 && y < FLOOR_Y + 40) {
      ctx.save(); ctx.globalAlpha = 0.45; ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      const t = game.tools.tool;
      if (t === 'ball' || t === 'wheel' || t === 'bomb') { ctx.beginPath(); ctx.arc(x, y, t === 'bomb' ? 20 : 24, 0, Math.PI * 2); ctx.stroke(); }
      else if (t === 'plank') { ctx.save(); ctx.translate(x, y); ctx.rotate(game.tools.placeAngle); ctx.strokeRect(-85, -8, 170, 16); ctx.restore(); }
      else if (t === 'box') { ctx.save(); ctx.translate(x, y); ctx.rotate(game.tools.placeAngle); ctx.strokeRect(-28, -28, 56, 56); ctx.restore(); }
      ctx.restore();
    }
  }
  // mission banner
  if (game.mission && game.mission.active) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,248,236,0.92)';
    ctx.fillRect(300, 8, 680, 34);
    ctx.strokeStyle = PALETTE.panelEdge; ctx.strokeRect(300, 8, 680, 34);
    ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`Mission ${game.mission.active.n}: ${game.mission.active.title} — ${game.mission.active.goal}`, 640, 31);
    ctx.restore();
  }
}
