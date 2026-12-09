# Pinball (rebuild) — Roadmap

A ground-up rebuild of Pinball, replacing the Matter.js version in
`src/experiences/Pinball` and `src/experiences/PinballEditor`. Spiritual target:
the classic Windows-era "3D Pinball" table, but straight-on (top-down) so tables
can be extra tall, with a camera that follows the ball.

## Decisions (from the product owner)

- **View:** straight-on top-down. Tall tables; camera follows the ball vertically.
- **Scope:** a functional table with the stereotypical pieces. No missions/ranks yet.
- **Physics:** custom, pinball-specific, inside the pure sim. No Matter.js, no Phaser physics.
- **Rendering:** Phaser, as a pure view + input layer.
- **Editor:** punted. Tables are authored in TypeScript from shape primitives.
- **Old code:** delete the old Pinball, PinballEditor and `matter-js` once the rebuild plays.
- **Platforms:** phones are first-class. Left half / right half tap = flippers; drag the plunger.
- **Assets:** placeholder pipeline; real images come later.
- **Code quality:** small single-responsibility files, reuse, tests.

## Architecture rules (non-negotiable)

Code lives in `src/pinball/`.

```
src/pinball/
  sim/       pure TS: geometry, physics, entities, rules. Deterministic, tick-based.
  content/   pure TS: tables, tuning (// TUNE), strings, asset manifest.
  render/    Phaser scenes. Reads sim state, never mutates it.
  input/     device input → one SimInput per tick.
  app/       wiring: mounts the game in a Doors 97 window / standalone route.
```

- `sim/` and `content/` never import `phaser`, `react`, or touch `window`, `document`,
  `Date.now()`, `performance.now()` or `Math.random()`. Enforced by
  `src/pinball/__tests__/purity.test.ts`.
- `sim/` never imports from `content/`. Content depends on sim types, not vice versa.
- Time is an integer tick count (60 ticks/s). Randomness, if ever needed, uses the
  seeded PRNG in `sim/core/rng.ts`.
- Same table + same inputs ⇒ identical state, tick for tick.
- Units are millimetres (a real ball is 27 mm across; a standard playfield is ~508 × 1066 mm).
  y points down (screen space). Velocities are mm/s.
- Gameplay numbers live in `content/tuning.ts` or the table definition, marked `// TUNE`.

## Phase 1 — Physics core ✅

- [x] Shapes: capsule (covers segments, posts, flippers; tapered ends) and arc.
      Splines are converted to segment chains at table-build time.
- [x] Ball physics: gravity, damping, restitution, friction, resting contact.
- [x] No tunneling: adaptive substeps so the ball moves ≤ ¼ radius per substep relative
      to any surface, kinematic bodies resolved before static ones.
- [x] Flippers: kinematic rotating tapered capsules that transfer surface velocity.
- [x] Plunger: variable pull (0–1), ball rests on a ledge, plunger face strikes it;
      re-plunging after a weak launch works.
- [x] Events: hits (collider id + impact speed), drains.
- [x] Test table definition.
- [x] Vitest: geometry, resting, tunneling stress, flippers, pinch, plunger,
      determinism, purity.
- [x] Headless CLI: `npm run pinball:sim -- --balls 500 --seed 1` plays balls with a seeded bot
      (`sim/autoplay.ts`) and reports drains, escapes, ball life, speeds, hits per part.
- Lesson: dead spots are table-geometry bugs. Inlane guides must end just above the
  flipper pivot so the ball flows onto the flipper; the CLI's timed-out balls find these.

## Phase 2 — Playable table in Phaser ✅

- [x] Phaser 4 scene draws the sim state with procedural placeholder art; lazy-loaded chunk.
- [x] Camera fits table width (with a minimum visible height on wide screens) and eases to follow the lowest ball.
- [x] Input: keyboard, touch halves for flippers (multi-touch), draggable plunger. Input lives in `input/`, not Phaser.
- [x] Game flow: 3 balls, serve delay, game over, plunger to restart.
- [x] Mounted in a Doors 97 window and the `/pinball` standalone route. Old Matter.js game, editor and `matter-js` deleted.

## Phase 3 — Standard table pieces

- [x] Pop bumpers, slingshots, drop targets, standup targets, spinners.
- [x] Rollover lanes that light; lane change with the flippers.
- [x] Inlanes/outlanes, kickback and ball save (safety catches).
- [x] Orbit lane, skill shot off the plunger, one-way shooter gate, upper flipper.
- [x] Scoring, multiplier, end-of-ball bonus, HUD and award messages.
- [x] Nebula: a tall table using all of the above.
- [x] Ramps (collision layers so a ramp passes over the playfield).
- [x] Multiball (ball-ball collisions; 3 ramps start it; jackpots).
- [ ] Optional: tilt / nudge.

## Phase 4 — Polish

- Sound hooks with placeholder audio (session.onEvents already reports everything).
- Hand-tune feel by playing: flipper power, bumper kick, plunger range, ramp steepness.
- High score table (persisted outside the sim).
- Real art via the asset manifest (`content/assets.ts`).

## Later

- Table editor (revisit once the table format has settled).
- Missions / modes.

## Related

- `specs/ns-doors-97.md`
