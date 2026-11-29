// Gravity Atelier — boot, game loop, fixed-step scheduling, UI wiring.
import { WORLD_W, WORLD_H, STEP, TOOLS, MATERIALS, MISSIONS, PRESETS, GRAVITY_BASE } from './config.js';
import { newWorld, loadPreset, clearDynamic, saveBuild, loadBuild } from './world.js';
import { stepWorld, kineticEnergy } from './physics.js';
import { FX } from './effects.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { Tools } from './tools.js';
import { MissionManager } from './missions.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import { makeRng } from './random.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.world = newWorld();
    this.fx = new FX();
    this.sfx = new Sfx();
    this.rng = makeRng(20261129);
    this.input = new Input(this.canvas);
    this.tools = new Tools(this);
    this.mission = new MissionManager(this);
    this.acc = 0; this.last = performance.now();
    this.fps = 60; this.frames = 0; this.fpsT = 0;
    this.shotMode = false; this.shotLabel = '';
    this.buildToolbar();
    this.buildMissions();
    this.wireTopBar();
    this.input.onDown = (x, y) => this.tools.pointerDown(x, y);
    this.input.onMove = (x, y) => this.tools.pointerMove(x, y);
    this.input.onUp = (x, y) => this.tools.pointerUp(x, y);
    this.input.onWheel = (d) => this.tools.wheel(d);
    this.input.onRight = (x, y) => {
      const b = this.world.bodies.find((o) => !o.static && Math.hypot(o.x - x, o.y - y) < 60);
      if (b) { this.world.bodies = this.world.bodies.filter((o) => o !== b); this.sfx.tick(); }
    };
    this.input.onKey = (k, e) => this.tools.key(k, e);
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    if (shot) {
      this.shotMode = true;
      this.world.paused = false;
      applyShot(this, shot, Number(params.get('seed') || 1));
      document.getElementById('shot-caption').textContent = this.shotLabel;
      document.getElementById('shot-caption').style.display = 'block';
      this.updateStats();
    } else {
      loadPreset(this.world, 'tower');
      this.world.paused = true;
      document.getElementById('help').style.display = 'flex';
    }
    requestAnimationFrame((t) => this.loop(t));
  }

  stepSim(dt) {
    const w = this.world;
    const onImpact = (a, b, x, y, force) => {
      this.fx.dust(x, y, Math.min(10, Math.floor(force / 60)), force);
      if (force > 320) { this.fx.sparks(x, y, 4); w.shake = Math.min(10, force / 60); }
      this.sfx.thud(force);
    };
    const sub = 2;
    for (let i = 0; i < sub; i++) stepWorld(w, dt / sub, onImpact);
    w.time += dt;
    if (w.shake > 0) w.shake *= 0.88;
    // spring pads launch balls
    for (const b of w.bodies) {
      if (!b.isSpringPad) continue;
      for (const o of w.bodies) {
        if (o.static || o === b) continue;
        if (Math.abs(o.x - b.x) < 45 && o.y < b.y && o.y > b.y - 50 && o.vy > -50) {
          o.vy = -620; o.vx += (o.x - b.x) * 2; this.sfx.pop();
        }
      }
    }
    this.mission.check();
  }

  loop(t) {
    const dtReal = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    this.frames++;
    if (t - this.fpsT > 500) { this.fps = Math.round(this.frames * 1000 / (t - this.fpsT)); this.frames = 0; this.fpsT = t; this.updateStats(); }
    if (!this.world.paused) {
      const scale = (this.world.slowMo ? 0.35 : 1) * this.world.speed;
      this.acc += dtReal * scale;
      let n = 0;
      while (this.acc >= STEP && n < 8) { this.stepSim(STEP); this.acc -= STEP; n++; }
      if (n === 8) this.acc = 0;
    }
    this.fx.update(dtReal);
    this.draw();
    requestAnimationFrame((tt) => this.loop(tt));
  }

  draw() { this.ctx.clearRect(0, 0, WORLD_W, WORLD_H); drawScene(this.ctx, this); }

  togglePause() { this.world.paused = !this.world.paused; this.syncTopBar(); this.sfx.click(); }
  stepOnce() { this.world.paused = true; this.stepSim(STEP); this.syncTopBar(); }
  flipGravity() { this.world.gravityFlip = !this.world.gravityFlip; this.sfx.pop(); this.syncTopBar(); }
  clearAll() { clearDynamic(this.world); this.mission.quit(); this.fx.parts = []; this.sfx.click(); this.updateStats(); }
  closePanels() { document.getElementById('help').style.display = 'none'; document.getElementById('result').style.display = 'none'; }

  showResult(r) {
    const el = document.getElementById('result');
    document.getElementById('result-stars').textContent = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
    document.getElementById('result-title').textContent = `Mission complete: ${r.title}`;
    document.getElementById('result-detail').textContent = `Parts used: ${r.parts} · Time: ${r.time.toFixed(1)}s`;
    el.style.display = 'flex';
  }

  updateStats() {
    document.getElementById('stat-objects').textContent = `Objects: ${this.world.bodies.filter((b) => !b.static).length}`;
    document.getElementById('stat-fps').textContent = `FPS: ${this.fps}`;
    document.getElementById('stat-energy').textContent = `Energy: ${Math.round(kineticEnergy(this.world))}`;
    document.getElementById('stat-gravity').textContent = `Gravity: ${this.world.gravityFlip ? 'flipped' : Math.round(this.world.gravity)}`;
  }

  buildToolbar() {
    const bar = document.getElementById('toolbar');
    for (const t of TOOLS) {
      const b = document.createElement('button');
      b.className = 'tool-btn'; b.dataset.tool = t.id; b.title = `${t.label} — ${t.hint}`;
      b.innerHTML = `<span class="ico">${t.icon}</span><span>${t.label}</span>`;
      b.onclick = () => { this.tools.setTool(t.id); this.sfx.click(); };
      bar.appendChild(b);
    }
    const matSel = document.getElementById('material');
    for (const [k, m] of Object.entries(MATERIALS)) {
      const o = document.createElement('option'); o.value = k; o.textContent = m.label; matSel.appendChild(o);
    }
    matSel.onchange = () => this.tools.setMaterial(matSel.value);
    const grid = document.getElementById('grid-toggle');
    if (grid) grid.onchange = () => { document.body.classList.toggle('no-grid', !grid.checked); };
  }

  buildMissions() {
    const list = document.getElementById('mission-list');
    list.innerHTML = '';
    for (const m of MISSIONS) {
      const locked = m.n > this.mission.unlocked;
      const d = document.createElement('div');
      d.className = 'mission' + (locked ? ' locked' : '');
      d.innerHTML = `<b>${m.n}. ${m.title}</b><span>${m.goal}</span><em>Par ${m.par} parts · ${m.limit}s ${locked ? '· locked' : ''}</em>`;
      if (!locked) d.onclick = () => { this.mission.start(m.id); this.sfx.click(); };
      list.appendChild(d);
    }
    const free = document.createElement('div');
    free.className = 'mission free';
    free.innerHTML = `<b>🛠 Sandbox — free play</b><span>No goal. Build anything.</span>`;
    free.onclick = () => { this.mission.quit(); clearDynamic(this.world); loadPreset(this.world, 'tower'); this.sfx.click(); };
    list.appendChild(free);
  }

  updateMissionPanel() { this.buildMissions(); }

  syncTopBar() {
    document.getElementById('btn-play').textContent = this.world.paused ? '▶ Play' : '⏸ Pause';
    document.getElementById('btn-gravity').textContent = this.world.gravityFlip ? '⇅ Gravity: flipped' : '⇅ Flip gravity';
    document.getElementById('btn-slow').classList.toggle('active', this.world.slowMo);
  }

  wireTopBar() {
    const $ = (id) => document.getElementById(id);
    $('btn-play').onclick = () => this.togglePause();
    $('btn-step').onclick = () => this.stepOnce();
    $('btn-clear').onclick = () => this.clearAll();
    $('btn-gravity').onclick = () => this.flipGravity();
    $('btn-slow').onclick = () => { this.world.slowMo = !this.world.slowMo; this.syncTopBar(); };
    $('btn-save').onclick = () => { const n = saveBuild(this.world); this.fx.floatText(640, 200, `Saved ${n} parts`); };
    $('btn-load').onclick = () => { const n = loadBuild(this.world); this.fx.floatText(640, 200, `Loaded ${n} parts`); };
    $('btn-help').onclick = () => { $('help').style.display = 'flex'; };
    $('help-close').onclick = () => this.closePanels();
    $('result-close').onclick = () => this.closePanels();
    $('result-next').onclick = () => {
      this.closePanels();
      const next = MISSIONS.find((m) => m.n === (this.mission.active ? this.mission.active.n + 1 : 2));
      if (next && next.n <= this.mission.unlocked) this.mission.start(next.id);
    };
    $('speed').onchange = (e) => { this.world.speed = Number(e.target.value); };
    $('gravity').oninput = (e) => {
      this.world.gravity = Math.round(GRAVITY_BASE * Number(e.target.value));
      document.getElementById('gravity-val').textContent = `${Number(e.target.value).toFixed(2)}×`;
      this.updateStats();
    };
    const presetSel = $('preset');
    for (const p of PRESETS) { const o = document.createElement('option'); o.value = p.id; o.textContent = p.label; presetSel.appendChild(o); }
    presetSel.onchange = (e) => { if (e.target.value) { loadPreset(this.world, e.target.value); e.target.value = ''; } };
    this.syncTopBar();
  }
}

window.addEventListener('DOMContentLoaded', () => new Game());
