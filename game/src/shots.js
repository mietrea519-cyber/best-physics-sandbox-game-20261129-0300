// Deterministic staged scenes for screenshots (?shot=name&seed=1).
// Each stages a fixed build, runs a fixed number of steps, then lets the game render.
import { FLOOR_Y, GAP_LEFT, GAP_RIGHT, MATERIALS } from './config.js';
import { makeBody, rectVerts, wedgeVerts, makeJoint } from './physics.js';
import { loadPreset } from './world.js';
import { makeRng } from './random.js';

export function applyShot(game, name, seed) {
  const w = game.world;
  const rng = makeRng(seed || 1);
  const wood = MATERIALS.wood, metal = MATERIALS.metal, rubber = MATERIALS.rubber;
  const box = (x, y, ww = 54, hh = 54, mat = wood, nm = 'wood', ang = 0) =>
    makeBody({ kind: 'poly', x, y, w: ww, h: hh, angle: ang, verts: rectVerts(ww, hh), material: mat, materialName: nm, color: mat.fill, edge: mat.edge });
  const ball = (x, y, r = 22, mat = rubber, nm = 'rubber') =>
    makeBody({ kind: 'circle', x, y, radius: r, material: mat, materialName: nm, color: mat.fill, edge: mat.edge });
  const plank = (x, y, ang = 0, mat = wood, nm = 'wood') =>
    makeBody({ kind: 'poly', x, y, w: 170, h: 16, angle: ang, verts: rectVerts(170, 16), material: mat, materialName: nm, color: mat.fill, edge: mat.edge });
  const wheel = (x, y) => makeBody({ kind: 'circle', x, y, radius: 30, material: wood, materialName: 'wood', color: '#7a5a34', edge: '#4a3319', friction: 0.12 });

  const stepN = (n) => { for (let i = 0; i < n; i++) game.stepSim(1 / 120); };

  if (name === 'start') {
    loadPreset(w, 'tower', rng);
    const ramp = makeBody({ kind: 'poly', x: 560, y: FLOOR_Y - 40, w: 200, h: 80, verts: wedgeVerts(200, 80), material: wood, materialName: 'wood', color: wood.fill, edge: wood.edge });
    w.bodies.push(ramp, ball(560, FLOOR_Y - 78, 24)); // rests on the ramp slope
    w.paused = true;
    game.shotLabel = 'Starter build — press play and watch it tumble';
  } else if (name === 'play') {
    loadPreset(w, 'tower', rng);
    w.bodies.push(ball(120, FLOOR_Y - 200, 26, metal, 'metal'));
    const b = w.bodies[w.bodies.length - 1]; b.vx = 520; b.vy = -60;
    stepN(55);
    game.fx.dust(300, FLOOR_Y - 20, 18, 300);
    game.fx.sparks(340, FLOOR_Y - 120, 10);
    w.shake = 6;
    w.paused = true;
    game.shotLabel = 'Mid-collapse — dust, sparks and a flying ball';
  } else if (name === 'build') {
    // bridge planks over the chasm, pinned to both cliff edges; vehicle mid-flight
    const p1 = plank((GAP_LEFT + GAP_RIGHT) / 2 - 40, FLOOR_Y - 8, 0.02);
    const p2 = plank((GAP_LEFT + GAP_RIGHT) / 2 + 60, FLOOR_Y - 8, -0.02);
    w.bodies.push(p1, p2);
    w.joints.push(makeJoint('weld', p1, p2, { ax: 50, ay: 0, bx: -50, by: 0 })); // anchors coincide at x=655
    w.joints.push(makeJoint('pin', p1, null, { ax: -80, ay: 0, wx: GAP_LEFT + 8, wy: FLOOR_Y - 8 }));
    w.joints.push(makeJoint('pin', p2, null, { ax: 80, ay: 0, wx: GAP_RIGHT - 8, wy: FLOOR_Y - 8 }));
    const body = box(880, 468, 120, 34, metal, 'metal');
    const w1 = wheel(840, 515), w2 = wheel(920, 515); // wheel tops touch the body bottom, no overlap
    w.bodies.push(body, w1, w2);
    // weld body-bottom points to wheel-top points (anchors coincide)
    w.joints.push(makeJoint('weld', body, w1, { ax: -40, ay: 17, bx: 0, by: -30 }));
    w.joints.push(makeJoint('weld', body, w2, { ax: 40, ay: 17, bx: 0, by: -30 }));
    body.vx = 240; body.vy = -120; w1.vx = 240; w1.vy = -120; w2.vx = 240; w2.vy = -120;
    const rolling = ball(980, FLOOR_Y - 24, 22); rolling.vx = 200;
    w.bodies.push(rolling);
    stepN(14);
    game.shotLabel = 'Bridge built, vehicle flying over the chasm';
  } else if (name === 'end') {
    loadPreset(w, 'dominoes', rng);
    // knock the dominoes over deterministically
    const first = w.bodies.find((b) => b.w === 14);
    if (first) first.angle = 0.9;
    stepN(70);
    game.fx.confettiBurst(rng);
    for (let i = 0; i < 24; i++) game.fx.confetti[i].y = 60 + rng() * 420;
    game.mission.result = { stars: 3, parts: 6, time: 24.5, title: 'Chain Reaction' };
    game.showResult(game.mission.result);
    w.paused = true;
    game.shotLabel = 'Mission complete — three stars!';
  }
  return true;
}
