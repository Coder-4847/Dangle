# Dangle

2D physics co-op platformer (browser, Canvas 2D, Matter.js). A blobby head with two stretchy arms: grab, swing, heave, fling. Inspired by the *formula* of Heave Ho; **no reuse** of its name, art, audio or characters.
1-4 players on one screen (3 keyboard sets + mouse + 4 pads), 40 handmade levels in 8 worlds, every level soloable. Fully offline static site, no build step.

**THE REMAKE (done and launched, overrides `docs/MASTER_PROMPT.md`):** 1 feel + characters, 2 new art, UI and levels, 3 silly features (poop
button, coins, pest bird, party games), music, launch. Log: top of `PROGRESS.md`. Work on the session's branch; pushing `main` updates the live
site, so only do that when the user asks.

**Fresh session? Read `memory.md` first** (full handoff: state, decisions, gotchas, what's next), then this file.
Original spec (mostly superseded): `docs/MASTER_PROMPT.md`.
Progress log: `PROGRESS.md`. Reference art (mood only, gitignored): `reference/`.

## Folder map
```
index.html  css/style.css  fonts/ (Lilita One, Fredoka; OFL)
js/config.js     ALL tuning constants (Dangle.config)
js/core/         loop input(devices k1-k3, m, p0-p3; roster; menu actions) camera(whole stage or follow) characters wardrobe(what coins buy) awards storage(saves+unlocks) audio(synth)
                 audio-silly music(step sequencer, one track per world)
js/physics/      world player grab surfaces hazards(death/respawn, finish, wind) toys(hook wheel crumble belt balloon cannon train)
                 silly(poop chilli taunt coin bird) party(rules of the 3 party games)
js/levels/       builder(s.box, s.peg, s.hook ...) levels(registry) worlds(the 8 worlds) world-levels-1/-2 themes(colours) playground party-levels loader
js/render/       kit(shapes, sprites) backdrop level-layer(ground tiles) draw-toys draw-level(finish, drop) draw-world(movers, crates, ropes)
                 characters outfits(hats, glasses, faces, poops) faces draw-player draw-silly particles(Fx) splat
js/ui/           type widgets scene(logo, chains, thumbnails) menus(manager) screens(title, main, lobby, worlds) screens-game(pause, results)
                 screens-settings(+ controls) screens-party hud hud-party; tuning+debug (dev)
js/dev/          stress scenarios + ?stress=1 page
js/game.js       entry point: phases, wipes, results
tools/check-all.js    runs ALL checks; must stay green (run before every commit)
tools/solver.js       proves levels beatable alone; after changing a level or physics: `node tools/solver.js <id>`, then `--check`
tools/                sim-test silly-test lint-levels level-smoke(1-4P) playground-test progress-test camera-test level-sheet(pictures) energy-probe serve.py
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
- Silly things (`silly.js`) are not Matter bodies and do nothing unless used, so solved levels stay solved. The solver has to bring the coin along;
  the bird only comes when the loader gets `{ bird: true }` (the game does, tools don't).
- Toy state lives only in `toy.s` (the solver snapshots it). New toy = toys.js + draw-toys.js + lint rule + events for Fx/Audio.
- Editing files with python on this machine: always `io.open(..., encoding='utf-8')` (default is cp1252).

## Quality bar
Physics feel is the product: reliable grabs, weighty but predictable swings, no jitter/NaN/tunneling. Fixed timestep (1/120) + accumulator + render interpolation, identical at 60/120/144 Hz. Stable 60 fps, zero console errors, clean level load/unload, crisp on high-DPI, correct on resize, auto-pause on blur. Restrained flat visuals.

## Working protocol
- Start of phase: read this file and the top of PROGRESS.md. End of phase: run all checks, look at the real page, update PROGRESS.md, commit and
  push the session's branch, say what is unverified, then STOP and wait. Never start the next phase unprompted.
- Token discipline: short messages, targeted edits, no re-reading files just written, stay in scope.
