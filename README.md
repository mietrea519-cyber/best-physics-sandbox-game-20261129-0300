# Gravity Atelier — Physics Sandbox

![competition](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/mietrea519-cyber/best-physics-sandbox-game-20261129-0300/rank.svg)
![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/mietrea519-cyber/best-physics-sandbox-game-20261129-0300/reward.svg)

An original 2D physics sandbox in a warm workshop, built for [Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300) on make.fun.
from balls, boxes, planks, wheels, ramps, springs, ropes, pins, bombs, sand and
gravity wells, then watch gravity, collisions and joints do their work. The physics
engine is written from scratch in plain JavaScript: circles and convex polygons,
separating-axis collision tests, impulse solving with friction and bounciness, weld /
spring / rope / pin constraints, fixed substeps and sleeping bodies.

## How to play

- Pick a tool from the left toolbar and click the bench to place a part.
- **Grab** — drag bodies while the simulation runs and fling them.
- **Weld / Rope / Spring** — click two bodies to join them.
- **Pin** — click a body to anchor it to the world.
- **Bomb** — click to plant a bomb that explodes after a beat.
- **Sand** — drag to pour grains. **Eraser / right-click** — delete a body.
- Materials (wood, metal, rubber, stone, ice) change weight, grip and bounce.
- Top bar: play/pause, single step, speed, gravity slider, flip gravity, slow-mo,
  preset scenes, save/load your build, clear.
- **Missions** (right panel): five challenges — span the chasm, topple the tower,
  launch a ball into the basket, build a vehicle that reaches the flag, and set off
  a chain reaction. Stars reward few parts and fast finishes; finishing one unlocks
  the next. Or just play in the sandbox with no goal at all.

## Controls

| Key | Action |
| --- | --- |
| Space | Pause / resume |
| S | Single step |
| C | Clear all |
| Ctrl+Z | Undo last spawn |
| R / scroll | Rotate while placing |
| G | Flip gravity |
| 1–5 | Grab / Ball / Box / Plank / Wheel |
| Esc | Close panels |

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

No build step, no network requests — everything is static files under `game/`.
Sounds are synthesized with WebAudio in code; there are no sound files.

## License

MIT
