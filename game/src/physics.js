// Gravity Atelier physics — original 2D rigid-body engine, circles + convex polygons.
// SAT collision tests, impulse solver with friction + restitution, weld/spring/rope/pin
// constraints, fixed substeps, sleeping bodies.
import { GRAVITY_BASE, MAX_BODIES } from './config.js';

let nextId = 1;
export function resetIds() { nextId = 1; }

function polyInertia(mass, w, h) { return mass * (w * w + h * h) / 12; }

export function makeBody(opts) {
  const mat = opts.material || { density: 1, friction: 0.5, bounce: 0.3 };
  const b = {
    id: nextId++, kind: opts.kind || 'poly',
    x: opts.x || 0, y: opts.y || 0, vx: 0, vy: 0,
    angle: opts.angle || 0, angVel: 0,
    radius: opts.radius || 0, w: opts.w || 0, h: opts.h || 0,
    verts: opts.verts || null, // local-space vertices for polygons
    static: !!opts.static, label: opts.label || '',
    material: opts.materialName || 'wood',
    friction: mat.friction, restitution: mat.bounce,
    density: mat.density, color: opts.color || '#c99a5b', edge: opts.edge || '#8a6132',
    isBomb: !!opts.isBomb, isWell: !!opts.isWell, isSand: !!opts.isSand,
    isSpringPad: !!opts.isSpringPad, isBasket: !!opts.isBasket, isFlag: !!opts.isFlag,
    isTarget: !!opts.isTarget, sensor: !!opts.sensor,
    sleep: 0, sleeping: false, trail: [],
  };
  let area;
  if (b.kind === 'circle') area = Math.PI * b.radius * b.radius;
  else if (b.verts) { let s = 0; for (let i = 0; i < b.verts.length; i++) { const a = b.verts[i], c = b.verts[(i + 1) % b.verts.length]; s += a[0] * c[1] - c[0] * a[1]; } area = Math.abs(s) / 2; }
  else area = b.w * b.h;
  b.mass = b.static ? Infinity : Math.max(0.05, area * mat.density / 900);
  b.invMass = b.static ? 0 : 1 / b.mass;
  const iner = b.kind === 'circle' ? 0.5 * b.mass * b.radius * b.radius
    : (b.verts ? b.mass * (b.w * b.w + b.h * b.h) / 12 : polyInertia(b.mass, b.w, b.h));
  b.inertia = b.static ? Infinity : Math.max(0.1, iner);
  b.invInertia = b.static ? 0 : 1 / b.inertia;
  return b;
}

export function rectVerts(w, h) { return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; }
export function wedgeVerts(w, h) { return [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2]]; }

export function worldVerts(b) {
  if (b.kind === 'circle') return null;
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const src = b.verts || rectVerts(b.w, b.h);
  return src.map(([lx, ly]) => [b.x + lx * c - ly * s, b.y + lx * s + ly * c]);
}

function project(verts, ax, ay) {
  let mn = Infinity, mx = -Infinity;
  for (const [x, y] of verts) { const d = x * ax + y * ay; if (d < mn) mn = d; if (d > mx) mx = d; }
  return [mn, mx];
}

function closestOnPoly(px, py, verts) {
  let best = null, bd = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i], c = verts[(i + 1) % verts.length];
    const ex = c[0] - a[0], ey = c[1] - a[1];
    const len2 = ex * ex + ey * ey || 1;
    let t = ((px - a[0]) * ex + (py - a[1]) * ey) / len2;
    t = Math.max(0, Math.min(1, t));
    const qx = a[0] + ex * t, qy = a[1] + ey * t;
    const d2 = (px - qx) ** 2 + (py - qy) ** 2;
    if (d2 < bd) { bd = d2; best = [qx, qy]; }
  }
  return best;
}

function pointInPoly(px, py, verts) {
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i][0], yi = verts[i][1], xj = verts[j][0], yj = verts[j][1];
    if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

// Returns {nx, ny, depth} or null.
export function collide(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy, r = a.radius + b.radius;
    if (d2 >= r * r || d2 === 0) return null;
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, depth: r - d };
  }
  if (a.kind === 'circle' || b.kind === 'circle') {
    const circ = a.kind === 'circle' ? a : b;
    const poly = a.kind === 'circle' ? b : a;
    const verts = worldVerts(poly);
    const q = closestOnPoly(circ.x, circ.y, verts);
    let dx = circ.x - q[0], dy = circ.y - q[1];
    let d = Math.hypot(dx, dy);
    const inside = pointInPoly(circ.x, circ.y, verts);
    if (d === 0) { dx = circ.x - poly.x; dy = circ.y - poly.y; d = Math.hypot(dx, dy) || 1; }
    if (inside) {
      const depth = circ.radius + d;
      const nx = -dx / d, ny = -dy / d;
      return a.kind === 'circle' ? { nx, ny, depth } : { nx: -nx, ny: -ny, depth };
    }
    if (d >= circ.radius) return null;
    const depth = circ.radius - d;
    const nx = dx / d, ny = dy / d;
    return a.kind === 'circle' ? { nx: -nx, ny: -ny, depth } : { nx, ny, depth };
  }
  // poly-poly SAT
  const va = worldVerts(a), vb = worldVerts(b);
  let minOverlap = Infinity, axis = null;
  const axes = [];
  for (const vs of [va, vb]) for (let i = 0; i < vs.length; i++) {
    const p = vs[i], q = vs[(i + 1) % vs.length];
    const ex = q[0] - p[0], ey = q[1] - p[1];
    const len = Math.hypot(ex, ey) || 1;
    axes.push([-ey / len, ex / len]);
  }
  for (const [ax, ay] of axes) {
    const [mnA, mxA] = project(va, ax, ay);
    const [mnB, mxB] = project(vb, ax, ay);
    const ov = Math.min(mxA, mxB) - Math.max(mnA, mnB);
    if (ov <= 0) return null;
    if (ov < minOverlap) { minOverlap = ov; axis = [ax, ay]; }
  }
  const dx = b.x - a.x, dy = b.y - a.y;
  if (axis[0] * dx + axis[1] * dy < 0) axis = [-axis[0], -axis[1]];
  return { nx: axis[0], ny: axis[1], depth: minOverlap };
}

function applyImpulse(b, jx, jy, rx, ry) {
  if (b.invMass === 0) return;
  b.vx += jx * b.invMass; b.vy += jy * b.invMass;
  b.angVel += b.invInertia * (rx * jy - ry * jx);
}

export function resolveCollision(a, b, hit, onImpact) {
  const { nx, ny, depth } = hit;
  // contact point: midpoint-ish between centres, biased toward the overlap
  const px = (a.x + b.x) / 2, py = (a.y + b.y) / 2;
  const rax = px - a.x, ray = py - a.y, rbx = px - b.x, rby = py - b.y;
  const vaX = a.vx - a.angVel * ray, vaY = a.vy + a.angVel * rax;
  const vbX = b.vx - b.angVel * rby, vbY = b.vy + b.angVel * rbx;
  const rvx = vbX - vaX, rvy = vbY - vaY;
  const vn = rvx * nx + rvy * ny;
  const rnA = rax * ny - ray * nx, rnB = rbx * ny - rby * nx;
  const kn = a.invMass + b.invMass + a.invInertia * rnA * rnA + b.invInertia * rnB * rnB;
  if (kn === 0) return;
  const rest = Math.min(a.restitution, b.restitution);
  let jn = 0;
  if (vn < 0) {
    jn = -(1 + rest) * vn / kn;
    applyImpulse(a, -jn * nx, -jn * ny, rax, ray);
    applyImpulse(b, jn * nx, jn * ny, rbx, rby);
    const impact = Math.abs(vn);
    if (impact > 60 && onImpact) onImpact(a, b, px, py, impact);
  }
  // friction
  const tx = -ny, ty = nx;
  const vt = rvx * tx + rvy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = -vt / kn;
  const maxF = Math.abs(jn) * mu + 0.02;
  jt = Math.max(-maxF, Math.min(maxF, jt));
  applyImpulse(a, -jt * tx, -jt * ty, rax, ray);
  applyImpulse(b, jt * tx, jt * ty, rbx, rby);
  // positional correction (split by inverse mass)
  const totalInv = a.invMass + b.invMass;
  if (totalInv > 0) {
    const corr = Math.max(0, depth - 0.5) * 0.6 / totalInv;
    a.x -= nx * corr * a.invMass; a.y -= ny * corr * a.invMass;
    b.x += nx * corr * b.invMass; b.y += ny * corr * b.invMass;
  }
  if (a.sleeping) a.sleeping = false;
  if (b.sleeping) b.sleeping = false;
}

export function makeJoint(type, a, b, opts = {}) {
  return {
    type, a, b,
    ax: opts.ax ?? 0, ay: opts.ay ?? 0, bx: opts.bx ?? 0, by: opts.by ?? 0,
    rest: opts.rest ?? 0, stiff: opts.stiff ?? 0.5, damp: opts.damp ?? 0.05,
    wx: opts.wx ?? 0, wy: opts.wy ?? 0, // pin anchor in world
    broken: false,
  };
}

function worldPoint(b, lx, ly) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [b.x + lx * c - ly * s, b.y + lx * s + ly * c];
}

export function solveJoint(j, dt) {
  if (j.broken) return;
  if (j.type === 'pin') {
    const [px, py] = worldPoint(j.a, j.ax, j.ay);
    const dx = j.wx - px, dy = j.wy - py;
    // anchor firmly: move the body so its pin point meets the world anchor
    j.a.x += dx * 0.5; j.a.y += dy * 0.5;
    j.a.vx *= 0.85; j.a.vy *= 0.85; j.a.angVel *= 0.85;
    return;
  }
  const [ax, ay] = worldPoint(j.a, j.ax, j.ay);
  const [bx, by] = worldPoint(j.b, j.bx, j.by);
  let dx = bx - ax, dy = by - ay;
  const d = Math.hypot(dx, dy) || 0.001;
  const nx = dx / d, ny = dy / d;
  if (j.type === 'weld') {
    const err = d;
    const imp = err * j.stiff * 3;
    const tot = j.a.invMass + j.b.invMass || 1;
    j.a.vx += nx * imp * j.a.invMass / tot * 2;
    j.a.vy += ny * imp * j.a.invMass / tot * 2;
    j.b.vx -= nx * imp * j.b.invMass / tot * 2;
    j.b.vy -= ny * imp * j.b.invMass / tot * 2;
    // direct positional correction so welded parts stay glued
    const corr = err * 0.4;
    j.a.x += nx * corr * j.a.invMass / tot;
    j.a.y += ny * corr * j.a.invMass / tot;
    j.b.x -= nx * corr * j.b.invMass / tot;
    j.b.y -= ny * corr * j.b.invMass / tot;
    // blend spin so a welded assembly tumbles as one rigid piece
    const avgAng = (j.a.angVel + j.b.angVel) / 2;
    j.a.angVel += (avgAng - j.a.angVel) * 0.35;
    j.b.angVel += (avgAng - j.b.angVel) * 0.35;
    // damp relative angular velocity
    const rel = j.b.angVel - j.a.angVel;
    j.a.angVel += rel * 0.08; j.b.angVel -= rel * 0.08;
    return;
  }
  if (j.type === 'spring') {
    const stretch = d - j.rest;
    const f = -stretch * 0.9;
    const tot = j.a.invMass + j.b.invMass || 1;
    j.a.vx += nx * f * j.a.invMass / tot * dt * 60 * 0.35;
    j.a.vy += ny * f * j.a.invMass / tot * dt * 60 * 0.35;
    j.b.vx -= nx * f * j.b.invMass / tot * dt * 60 * 0.35;
    j.b.vy -= ny * f * j.b.invMass / tot * dt * 60 * 0.35;
    return;
  }
  if (j.type === 'rope') {
    if (d <= j.rest) return; // slack
    const err = d - j.rest;
    const imp = err * 0.5;
    const tot = j.a.invMass + j.b.invMass || 1;
    j.a.vx += nx * imp * j.a.invMass / tot;
    j.a.vy += ny * imp * j.a.invMass / tot;
    j.b.vx -= nx * imp * j.b.invMass / tot;
    j.b.vy -= ny * imp * j.b.invMass / tot;
  }
}

export function stepWorld(world, dt, onImpact) {
  const g = world.gravity * (world.gravityFlip ? -1 : 1);
  for (const b of world.bodies) {
    if (b.static || b.sleeping) continue;
    b.vy += g * dt;
    // gravity wells pull
    for (const w of world.bodies) {
      if (!w.isWell || w === b) continue;
      const dx = w.x - b.x, dy = w.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 90000 && d2 > 100) {
        const d = Math.sqrt(d2);
        const pull = 260000 / d2;
        b.vx += (dx / d) * pull * dt; b.vy += (dy / d) * pull * dt;
      }
    }
    b.vx *= 0.9995; b.vy *= 0.9995; b.angVel *= 0.998;
  }
  for (const j of world.joints) solveJoint(j, dt);
  for (const j of world.joints) solveJoint(j, dt);
  for (const b of world.bodies) {
    if (b.static || b.sleeping) continue;
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.angle += b.angVel * dt;
    if (Math.abs(b.vx) > 700) b.vx = Math.sign(b.vx) * 700;
    if (Math.abs(b.vy) > 1100) b.vy = Math.sign(b.vy) * 1100;
    // trail for fast balls
    if (b.kind === 'circle' && Math.hypot(b.vx, b.vy) > 260) {
      b.trail.push([b.x, b.y]);
      if (b.trail.length > 14) b.trail.shift();
    } else if (b.trail.length) b.trail.shift();
  }
  const list = world.bodies;
  for (let i = 0; i < list.length; i++) {
    for (let k = i + 1; k < list.length; k++) {
      const a = list[i], b = list[k];
      if (a.static && b.static) continue;
      if (a.sensor || b.sensor) continue;
      if (a.sleeping && b.sleeping) continue;
      const hit = collide(a, b);
      if (hit) resolveCollision(a, b, hit, onImpact);
    }
  }
  // sleep slow bodies resting low
  for (const b of world.bodies) {
    if (b.static) continue;
    const sp = Math.hypot(b.vx, b.vy) + Math.abs(b.angVel) * 20;
    if (sp < 4 && b.y > 300) { b.sleep++; if (b.sleep > 45) b.sleeping = true; }
    else { b.sleep = 0; b.sleeping = false; }
  }
  world.bodies = world.bodies.filter((b) => b.y < 1400);
  if (world.bodies.length > MAX_BODIES) world.bodies.splice(0, world.bodies.length - MAX_BODIES);
}

export function kineticEnergy(world) {
  let e = 0;
  for (const b of world.bodies) {
    if (b.static) continue;
    e += 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy) + 0.5 * b.inertia * b.angVel * b.angVel;
  }
  return e;
}
