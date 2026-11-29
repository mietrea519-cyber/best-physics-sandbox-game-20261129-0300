// Mouse + keyboard interaction: placement, dragging, resizing, rotation, joints.
import { spawnPart, spawnSand, removeBody, explode, bodyAt } from './world.js';
import { makeJoint } from './physics.js';
import { makeRng } from './random.js';

export class Tools {
  constructor(game) {
    this.game = game;
    this.tool = 'grab';
    this.material = 'wood';
    this.placeAngle = 0;
    this.grabbed = null; this.grabOff = { x: 0, y: 0 };
    this.dragging = false; this.lastX = 0; this.lastY = 0; this.lastT = 0;
    this.fling = { x: 0, y: 0 };
    this.jointFirst = null; this.jointKind = 'weld';
    this.sandRng = makeRng(99);
    this.resizeTarget = null;
    this.undoStack = [];
  }
  setTool(id) {
    this.tool = id; this.jointFirst = null; this.grabbed = null;
    document.querySelectorAll('.tool-btn').forEach((b) => b.classList.toggle('active', b.dataset.tool === id));
  }
  setMaterial(m) { this.material = m; }
  pointerDown(x, y) {
    const g = this.game, w = g.world;
    if (this.tool === 'eraser') {
      const b = bodyAt(w, x, y);
      if (b && !b.static) { removeBody(w, b); g.sfx.tick(); }
      return;
    }
    if (this.tool === 'joint' || this.tool === 'rope' || this.tool === 'spring') {
      const kind = this.tool === 'joint' ? 'weld' : this.tool;
      const b = bodyAt(w, x, y);
      if (!b || b.static) return;
      if (!this.jointFirst) { this.jointFirst = b; g.fx.floatText(x, y - 20, 'First body picked'); return; }
      if (b === this.jointFirst) return;
      const a = this.jointFirst;
      const rest = Math.hypot(b.x - a.x, b.y - a.y);
      w.joints.push(makeJoint(kind, a, b, { ax: 0, ay: 0, bx: 0, by: 0, rest: kind === 'spring' ? rest * 0.8 : rest }));
      g.fx.floatText((a.x + b.x) / 2, (a.y + b.y) / 2 - 20, kind === 'weld' ? 'Welded!' : kind);
      g.sfx.pop(); this.jointFirst = null;
      return;
    }
    if (this.tool === 'pin') {
      const b = bodyAt(w, x, y);
      if (b && !b.static) {
        w.joints.push(makeJoint('pin', b, null, { ax: 0, ay: 0, wx: b.x, wy: b.y }));
        g.fx.floatText(x, y - 20, 'Pinned'); g.sfx.pop();
      }
      return;
    }
    if (this.tool === 'grab') {
      const b = bodyAt(w, x, y);
      if (b && !b.static) {
        this.grabbed = b; this.grabOff = { x: b.x - x, y: b.y - y };
        b.sleeping = false; b.vx = 0; b.vy = 0; b.angVel = 0;
        this.dragging = true; this.lastX = x; this.lastY = y; this.lastT = performance.now();
        this.fling = { x: 0, y: 0 };
      }
      return;
    }
    if (this.tool === 'sand') { spawnSand(w, x, y, this.sandRng); return; }
    if (this.tool === 'bomb') {
      const b = spawnPart(w, 'bomb', x, y, 'metal');
      if (b) { setTimeout(() => { if (w.bodies.includes(b)) { explode(w, b, g.fx); g.sfx.boom(); } }, 650); }
      return;
    }
    // spawn tools
    const b = spawnPart(w, this.tool, x, y, this.material, this.placeAngle);
    if (b) {
      this.undoStack.push(b);
      g.sfx.pop();
      if (g.mission) g.mission.onSpawn();
    }
  }
  pointerMove(x, y) {
    const g = this.game;
    if (this.tool === 'sand' && g.input.down) spawnSand(g.world, x, y, this.sandRng);
    if (!this.grabbed) return;
    const now = performance.now();
    const dt = Math.max(1, now - this.lastT);
    const nx = x + this.grabOff.x, ny = y + this.grabOff.y;
    this.fling.x = (nx - this.grabbed.x) / dt * 16;
    this.fling.y = (ny - this.grabbed.y) / dt * 16;
    this.grabbed.x = nx; this.grabbed.y = ny;
    this.grabbed.vx = this.fling.x; this.grabbed.vy = this.fling.y;
    this.lastX = x; this.lastY = y; this.lastT = now;
  }
  pointerUp(x, y) {
    if (this.grabbed) {
      this.grabbed.vx = this.fling.x * 1.4;
      this.grabbed.vy = this.fling.y * 1.4;
      this.grabbed = null;
    }
    this.dragging = false;
  }
  wheel(delta) {
    if (this.tool === 'plank' || this.tool === 'ramp' || this.tool === 'spring' || this.tool === 'box') {
      this.placeAngle += (delta > 0 ? 1 : -1) * Math.PI / 12;
    }
  }
  undo() {
    const b = this.undoStack.pop();
    if (b && this.game.world.bodies.includes(b)) removeBody(this.game.world, b);
  }
  key(k, e) {
    if (k === ' ') { this.game.togglePause(); e.preventDefault(); }
    else if (k === 's' || k === '.') this.game.stepOnce();
    else if (k === 'c') this.game.clearAll();
    else if (k === 'z' && (e.ctrlKey || e.metaKey)) this.undo();
    else if (k === 'r') this.placeAngle += Math.PI / 12;
    else if (k === 'g') this.game.flipGravity();
    else if (k === '1') this.setTool('grab');
    else if (k === '2') this.setTool('ball');
    else if (k === '3') this.setTool('box');
    else if (k === '4') this.setTool('plank');
    else if (k === '5') this.setTool('wheel');
    else if (k === 'escape') { this.game.closePanels(); }
  }
}
