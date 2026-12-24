# Dangle

2D physics co-op platformer (browser, Canvas 2D, Matter.js). A blobby head with two stretchy arms: grab, swing, heave, fling. Inspired by the *formula* of Heave Ho; **no reuse** of its name, art, audio or characters.
1-4 players on one screen (3 keyboard sets + 4 pads), 40 handmade levels in 8 worlds, every level soloable. Fully offline static site, no build step.

**THE REMAKE (current work, overrides `docs/MASTER_PROMPT.md`):** 3 phases: 1 feel + characters (done), 2 new art, UI and levels (done),
3 silly features (poop button, coins, pest bird, minigames), audio, launch. Plan and status: top of `PROGRESS.md`. Stop after each phase and
wait. Work on the session's branch; `main` (= the live site) is only updated in remake Phase 3.

**Fresh session? Read `memory.md` first** (full handoff: state, decisions, gotchas, what's next), then this file.
Original spec (mostly superseded): `docs/MASTER_PROMPT.md`.
Progress log: `PROGRESS.md`. Reference art (mood only, gitignored): `reference/`.

## Folder map
```
index.html  css/style.css  fonts/ (Lilita One, Fredoka; OFL)
js/config.js     ALL tuning constants (Dangle.config)
js/core/         loop input(devices k1-k3, p0-p3; roster; menu actions) camera(whole stage or follow) characters storage(saves+unlocks) audio(synth)
js/physics/      world player grab surfaces hazards(death/respawn, finish, wind) toys(hook wheel crumble belt balloon cannon train)
js/levels/       builder(s.box, s.peg, s.hook ...) levels(registry) worlds(the 8 worlds) world-levels-1/-2 themes(colours) playground loader
js/render/       kit(shapes, sprites) backdrop level-layer(ground tiles) draw-toys draw-level(finish, drop) draw-world(movers, crates, ropes)
                 characters faces draw-player particles(Fx) splat
js/ui/           type widgets scene(logo, chains, thumbnails) menus(manager) screens(title, main, lobby, worlds) screens-game(pause, results,
                 settings, controls) hud; tuning+debug (dev)
js/dev/          stress scenarios + ?stress=1 page
js/game.js       entry point: phases, wipes, results
tools/check-all.js    runs ALL checks; must stay green (run before every commit)
tools/solver.js       proves levels beatable alone; after changing a level or physics: `node tools/solver.js <id>`, then `--check`
tools/                sim-test lint-levels level-smoke(1-4P) playground-test progress-test camera-test level-sheet(pictures) energy-probe serve.py
```

## Conventions
- Vanilla JS, classic `<script>` tags in order, one global namespace `Dangle` (NO ES modules: must work by double-clicking index.html).
- Files small (~400 lines max), clear names, short comments explaining *why*. No frameworks, no npm runtime deps.
- Tunable numbers only in `js/config.js`. Level distances relative to `config.REACH`.
- Deterministic levels: seeded PRNG only. No per-frame allocations in hot loops. localStorage always in try/catch.
- Dev flags: `?dev=1` (unlock all, debug overlay, `L` next level, `R` restart), backtick toggles debug overlay.

## Physics rules (Phase 2, see PROGRESS.md for why)
- **The stick means "go this way".** Free hand: reaches there. Gripping hand: drives the BODY there (`gripForce`: per-axis, sideways too weak
  to hold you out level, so you must swing). Anchored/standing and holding an unanchored friend or crate: heaves THEM there.
- Free hands never carry weight: past `SLIP_STRETCH` they stop colliding (`slipHands`). A well-timed release gets `FLING_BOOST`.
- Matter friction is OFF for players (warm-started = viscous). Heads/hands use `Player.floorFriction` (floors only).
- Head body never rotates (infinite inertia); face tilt is cosmetic (`p.tilt`).
- Arm length limit = one-sided `maxOnly` constraint inside Matter's solver (patched in world.js).
- Every arm force has a reaction: on the head, on the other hand if it has an anchor grip (brace), or on the floor when standing. The only
  deliberate exceptions are small and airborne: `AIR_STEER`, `AIR_REACTION`, `FLING_BOOST`.
- Art is read-only: render code never writes physics state (cosmetic state lives in render-side WeakMaps).
- Levels are data: `build(s)` -> spec (plain JSON) -> loader -> world. One screen = 10.67 x 6 REACH units, y down.
- Toy state lives only in `toy.s` (the solver snapshots it). New toy = toys.js + draw-toys.js + lint rule + events for Fx/Audio.
- Editing files with python on this machine: always `io.open(..., encoding='utf-8')` (default is cp1252).

## Quality bar
Physics feel is the product: reliable grabs, weighty but predictable swings, no jitter/NaN/tunneling. Fixed timestep (1/120) + accumulator + render interpolation, identical at 60/120/144 Hz. Stable 60 fps, zero console errors, clean level load/unload, crisp on high-DPI, correct on resize, auto-pause on blur. Restrained flat visuals.

## Working protocol
- Start of phase: read this file and the top of PROGRESS.md. End of phase: run all checks, look at the real page, update PROGRESS.md, commit and
  push the session's branch, say what is unverified, then STOP and wait. Never start the next phase unprompted.
- Token discipline: short messages, targeted edits, no re-reading files just written, stay in scope.
