// World state: bodies, joints, spawning, presets, save/load, static scenery.
import { FLOOR_Y, GAP_LEFT, GAP_RIGHT, WORLD_W, MATERIALS } from './config.js';
import { makeBody, rectVerts, wedgeVerts, makeJoint, resetIds } from './physics.js';
import { makeRng, range } from './random.js';

export function newWorld() {
  resetIds();
  const world = {
    bodies: [], joints: [], gravity: 980, gravityFlip: false,
    speed: 1, paused: false, slowMo: false,
    partsUsed: 0, spawnCount: 0, missionStart: 0,
    shake: 0, time: 0,
  };
  addStatics(world);
  return world;
}

function addStatics(world) {
  const floorMat = MATERIALS.wood;
  const mk = (x, y, w, h) => makeBody({ kind: 'poly', x, y, w, h, static: true, material: floorMat, materialName: 'wood', color: '#b98a56', edge: '#7d5730', label: 'floor' });
  world.bodies.push(mk((GAP_LEFT) / 2, FLOOR_Y + 40, GAP_LEFT, 80));
  world.bodies.push(mk((GAP_RIGHT + WORLD_W) / 2, FLOOR_Y + 40, WORLD_W - GAP_RIGHT, 80));
  world.bodies.push(mk(GAP_LEFT + (GAP_RIGHT - GAP_LEFT) / 2, 712, GAP_RIGHT - GAP_LEFT, 24)); // pit floor
  world.bodies.push(mk(-10, 360, 20, 720)); // left wall
  world.bodies.push(mk(WORLD_W + 10, 360, 20, 720)); // right wall
  world.bodies.push(mk(WORLD_W / 2, -30, WORLD_W, 20)); // ceiling guard
}

export function spawnPart(world, tool, x, y, materialName = 'wood', angle = 0) {
  const mat = MATERIALS[materialName] || MATERIALS.wood;
  const base = { material: mat, materialName, color: mat.fill, edge: mat.edge };
  let b = null;
  switch (tool) {
    case 'ball': b = makeBody({ ...base, kind: 'circle', x, y, radius: 24 }); break;
    case 'box': b = makeBody({ ...base, kind: 'poly', x, y, w: 56, h: 56, verts: rectVerts(56, 56) }); break;
    case 'plank': b = makeBody({ ...base, kind: 'poly', x, y, w: 170, h: 16, angle, verts: rectVerts(170, 16) }); break;
    case 'wheel': b = makeBody({ ...base, kind: 'circle', x, y, radius: 30, friction: 0.12, restitution: 0.3 }); break;
    case 'ramp': b = makeBody({ ...base, kind: 'poly', x, y, w: 150, h: 70, angle, verts: wedgeVerts(150, 70) }); break;
    case 'spring': b = makeBody({ ...base, kind: 'poly', x, y, w: 70, h: 18, angle, verts: rectVerts(70, 18), isSpringPad: true, color: '#2e7d6b', edge: '#1d5247' }); break;
    case 'bomb': b = makeBody({ ...base, kind: 'circle', x, y, radius: 20, isBomb: true, color: '#3a3a3a', edge: '#111' }); break;
    case 'well': b = makeBody({ ...base, kind: 'circle', x, y, radius: 26, isWell: true, sensor: true, color: '#7b5fd6', edge: '#4a2f9e' }); break;
    case 'pin': b = makeBody({ ...base, kind: 'circle', x, y, radius: 10, static: true, color: '#e8a91c', edge: '#8a5f00' }); break;
    default: return null;
  }
  world.bodies.push(b);
  world.partsUsed++; world.spawnCount++;
  return b;
}

export function spawnSand(world, x, y, rng) {
  const mat = MATERIALS.stone;
  for (let i = 0; i < 5; i++) {
    const b = makeBody({ kind: 'circle', x: x + range(rng, -8, 8), y: y + range(rng, -6, 6), radius: 4.5, material: mat, materialName: 'stone', color: '#d9b96a', edge: '#a8873a', isSand: true });
    world.bodies.push(b);
  }
  world.partsUsed++;
}

export function explode(world, bomb, fx) {
  const R = 190;
  for (const b of world.bodies) {
    if (b === bomb || b.static) continue;
    const dx = b.x - bomb.x, dy = b.y - bomb.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < R) {
      const f = (1 - d / R) * 900;
      b.vx += (dx / d) * f; b.vy += (dy / d) * f - 120;
      b.angVel += (Math.random() - 0.5) * 8;
      b.sleeping = false;
    }
  }
  if (fx) fx.burst(bomb.x, bomb.y, 26, '#ff9a3c', 260);
  world.shake = 14;
  world.bodies = world.bodies.filter((b) => b !== bomb);
}

export function removeBody(world, b) {
  world.bodies = world.bodies.filter((o) => o !== b);
  world.joints = world.joints.filter((j) => j.a !== b && j.b !== b);
}

export function clearDynamic(world) {
  world.bodies = world.bodies.filter((b) => b.static);
  world.joints = [];
  world.partsUsed = 0;
}

export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.static && b.label === 'floor') continue;
    if (b.kind === 'circle') { if (Math.hypot(x - b.x, y - b.y) <= b.radius + 4) return b; }
    else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const lx = (x - b.x) * c - (y - b.y) * s, ly = (x - b.x) * s + (y - b.y) * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}

// Preset scenes (also used by missions to stage their start).
export function loadPreset(world, id, rng = makeRng(7)) {
  clearDynamic(world);
  const F = FLOOR_Y;
  const wood = MATERIALS.wood, metal = MATERIALS.metal;
  const box = (x, y, w = 54, h = 54, mat = wood, name = 'wood') =>
    makeBody({ kind: 'poly', x, y, w, h, verts: rectVerts(w, h), material: mat, materialName: name, color: mat.fill, edge: mat.edge });
  const ball = (x, y, r = 22, mat = MATERIALS.rubber, name = 'rubber') =>
    makeBody({ kind: 'circle', x, y, radius: r, material: mat, materialName: name, color: mat.fill, edge: mat.edge });
  if (id === 'tower') {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5 - r; c++)
      world.bodies.push(box(300 + c * 56 + r * 28, F - 27 - r * 56));
    world.bodies.push(ball(412, F - 302, 24)); // rests on the peak box (centre 412, top edge F-278)
  } else if (id === 'dominoes') {
    for (let i = 0; i < 9; i++) world.bodies.push(box(180 + i * 62, F - 40, 14, 80));
    world.bodies.push(ball(120, F - 24, 24));
  } else if (id === 'pyramid') {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - r; c++)
      world.bodies.push(box(640 + c * 58 + r * 29, F - 29 - r * 58, 54, 54, MATERIALS.stone, 'stone'));
  } else if (id === 'pendulum') {
    const anchor = makeBody({ kind: 'circle', x: 640, y: 150, radius: 10, static: true, color: '#e8a91c', edge: '#8a5f00' });
    const bob = ball(820, 330, 30, metal, 'metal');
    world.bodies.push(anchor, bob);
    world.joints.push(makeJoint('rope', anchor, bob, { ax: 0, ay: 0, bx: 0, by: 0, rest: 250 }));
  } else if (id === 'ramp-run') {
    const ramp = makeBody({ kind: 'poly', x: 300, y: F - 35, w: 220, h: 90, verts: wedgeVerts(220, 90), material: wood, materialName: 'wood', color: wood.fill, edge: wood.edge });
    world.bodies.push(ramp, ball(300, F - 160, 24));
    world.bodies.push(box(900, F - 27));
  }
  world.partsUsed = 0;
}

export function saveBuild(world) {
  try {
    const data = world.bodies.filter((b) => !b.static).map((b) => ({
      kind: b.kind, x: Math.round(b.x), y: Math.round(b.y), angle: b.angle,
      radius: b.radius, w: b.w, h: b.h, materialName: b.materialName,
      isBomb: b.isBomb, isWell: b.isWell,
    }));
    localStorage.setItem('gravity-atelier-build', JSON.stringify(data));
    return data.length;
  } catch { return 0; }
}

export function loadBuild(world) {
  try {
    const raw = localStorage.getItem('gravity-atelier-build');
    if (!raw) return 0;
    const items = JSON.parse(raw);
    clearDynamic(world);
    for (const it of items) {
      const mat = MATERIALS[it.materialName] || MATERIALS.wood;
      const b = makeBody({ kind: it.kind, x: it.x, y: it.y, angle: it.angle, radius: it.radius, w: it.w, h: it.h, verts: it.kind === 'poly' ? rectVerts(it.w, it.h) : null, material: mat, materialName: it.materialName, color: mat.fill, edge: mat.edge, isBomb: it.isBomb, isWell: it.isWell });
      world.bodies.push(b);
    }
    return items.length;
  } catch { return 0; }
}
