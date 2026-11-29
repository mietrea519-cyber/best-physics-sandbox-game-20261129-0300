// Missions: five challenges with setup, win detection, stars, results.
import { MISSIONS, FLOOR_Y, GAP_LEFT, GAP_RIGHT, MATERIALS } from './config.js';
import { makeBody, rectVerts, wedgeVerts, makeJoint } from './physics.js';
import { loadPreset, clearDynamic } from './world.js';

export class MissionManager {
  constructor(game) {
    this.game = game;
    this.active = null; // mission def
    this.startedAt = 0; this.won = false; this.result = null;
    this.unlocked = 1;
    this.basket = null; this.flagX = 0; this.dominoes = [];
    this.ballsUsed = 0;
  }
  start(id) {
    const def = MISSIONS.find((m) => m.id === id);
    if (!def) return;
    const g = this.game, w = g.world;
    clearDynamic(w);
    this.active = def; this.won = false; this.result = null;
    this.startedAt = performance.now();
    this.ballsUsed = 0;
    g.fx.parts = []; g.fx.confetti = [];
    const wood = MATERIALS.wood, metal = MATERIALS.metal;
    const box = (x, y, ww = 54, hh = 54, mat = wood, name = 'wood') =>
      makeBody({ kind: 'poly', x, y, w: ww, h: hh, verts: rectVerts(ww, hh), material: mat, materialName: name, color: mat.fill, edge: mat.edge });
    const ball = (x, y, r = 22, mat = MATERIALS.rubber, name = 'rubber') =>
      makeBody({ kind: 'circle', x, y, radius: r, material: mat, materialName: name, color: mat.fill, edge: mat.edge });
    if (id === 'bridge') {
      // a ball waiting on the left cliff; player bridges the gap
      w.bodies.push(ball(300, FLOOR_Y - 24, 22));
      w.bodies.push(box(120, FLOOR_Y - 27));
    } else if (id === 'topple') {
      loadPreset(w, 'tower');
      this.towerTop = 300;
    } else if (id === 'basket') {
      this.basket = { x: 1020, y: FLOOR_Y - 60 };
      // basket walls: two thin boxes + floor, static sensors drawn by render
      const wall = (x, y, ww, hh) => makeBody({ kind: 'poly', x, y, w: ww, h: hh, verts: rectVerts(ww, hh), static: true, material: wood, materialName: 'wood', color: '#2e7d6b', edge: '#1d5247', isBasket: true });
      w.bodies.push(wall(960, FLOOR_Y - 30, 12, 90), wall(1080, FLOOR_Y - 30, 12, 90), wall(1020, FLOOR_Y + 6, 132, 12));
      w.bodies.push(ball(240, FLOOR_Y - 24, 22));
      const ramp = makeBody({ kind: 'poly', x: 420, y: FLOOR_Y - 35, w: 200, h: 80, verts: wedgeVerts(200, 80), material: wood, materialName: 'wood', color: wood.fill, edge: wood.edge });
      w.bodies.push(ramp);
    } else if (id === 'vehicle') {
      this.flagX = 1150;
      w.bodies.push(box(200, FLOOR_Y - 27));
    } else if (id === 'chain') {
      loadPreset(w, 'dominoes');
      this.dominoes = w.bodies.filter((b) => b.w === 14);
    }
    w.partsUsed = 0;
    g.updateMissionPanel();
    g.sfx.click();
  }
  onSpawn() { if (this.active && this.active.id === 'topple') this.ballsUsed++; }
  quit() { this.active = null; this.result = null; this.game.updateMissionPanel(); }
  elapsed() { return (performance.now() - this.startedAt) / 1000; }
  check() {
    if (!this.active || this.won) return;
    const g = this.game, w = g.world;
    let done = false;
    if (this.active.id === 'bridge') {
      done = w.bodies.some((b) => b.kind === 'circle' && !b.static && b.x > GAP_RIGHT + 60 && b.y < FLOOR_Y - 10 && Math.abs(b.vy) < 400);
    } else if (this.active.id === 'topple') {
      const tower = w.bodies.filter((b) => !b.static && b.kind === 'poly' && b.w === 56);
      const fallen = tower.filter((b) => Math.abs(b.angle) > 0.5 || b.y > FLOOR_Y - 10 || Math.abs(b.x - 300) > 160);
      done = tower.length > 0 && fallen.length >= Math.max(4, tower.length * 0.6) && this.ballsUsed <= 3;
      if (tower.length > 0 && fallen.length >= tower.length * 0.6 && this.ballsUsed > 3) { /* too many balls: keep playing, no win */ }
    } else if (this.active.id === 'basket') {
      done = w.bodies.some((b) => b.kind === 'circle' && !b.static && b.x > 975 && b.x < 1065 && b.y > FLOOR_Y - 90 && b.y < FLOOR_Y);
    } else if (this.active.id === 'vehicle') {
      done = w.bodies.some((b) => !b.static && b.x > this.flagX - 20);
    } else if (this.active.id === 'chain') {
      const fallen = this.dominoes.filter((b) => Math.abs(b.angle) > 0.6);
      done = this.dominoes.length >= 4 && fallen.length >= 4;
    }
    if (done) this.finish();
  }
  finish() {
    this.won = true;
    const t = this.elapsed();
    const parts = this.game.world.partsUsed;
    const def = this.active;
    let stars = 1;
    if (parts <= def.par) stars = 3;
    else if (parts <= def.par + 3) stars = 2;
    if (t > def.limit) stars = Math.max(1, stars - 1);
    this.result = { stars, parts, time: t, title: def.title };
    this.unlocked = Math.max(this.unlocked, Math.min(MISSIONS.length, def.n + 1));
    this.game.fx.confettiBurst(this.game.rng);
    this.game.sfx.win();
    this.game.showResult(this.result);
  }
}
