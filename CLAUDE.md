# Dangle

2D physics co-op platformer (browser, Canvas 2D, Matter.js). A blobby head with two stretchy arms: grab, swing, heave, fling. Inspired by the *formula* of Heave Ho; **no reuse** of its name, art, audio or characters.
Modes: Solo + local Co-op (2 players). 10 campaigns per mode: campaigns 1-5 = 5 levels, 6-10 = 10 levels (75/mode, 150 total). Fully offline static site, no build step.

**THE REMAKE (current work, overrides older notes below):** the user is having the game rebuilt in 3 phases: 1 feel + characters (done),
2 new flat art, new UI, ~40 handmade one-screen levels in 8 worlds replacing all 150, 1-4 players, 3 silly features (poop button, coins,
pest bird, minigames), audio, launch. Plan and status: top of `PROGRESS.md`. Stop after each phase and wait. Work on the session's branch;
`main` (= the live site) is only updated in remake Phase 3.

**Fresh session? Read `memory.md` first** (full handoff: state, decisions, gotchas, what's next), then this file.
Full spec: `docs/MASTER_PROMPT.md` (read only the section for the current phase; grep/offset, never the whole file).
Progress log: `PROGRESS.md`. Reference art (mood only, gitignored): `reference/`.

## Folder map
```
index.html  css/style.css
js/lib/matter.min.js      vendored physics (offline)
js/config.js              ALL tuning constants (Dangle.config)
js/core/    loop input(gameplay + menu actions, device assignment) camera characters storage(saves+unlocks) audio(synth SFX)
js/physics/ world player grab surfaces hazards(rules: death/respawn, tides, goal, wind, trampolines) devices(co-op)
js/levels/  builder segments segments-coop levels(registry+compile) themes campaigns(table) solo-campaigns + solo-campaigns-2 coop-campaigns + coop-campaigns-2 (all 150 real, 1-10)
            loader test-levels sandbox
js/render/  crayon(wobble, grain, sprites) level-layer(pre-rendered static tiles, far layer) scenery characters(head/glove sprites)
            faces(expressions: choose + draw) splat(paint drops baked into tiles)
            draw-world(movers, crates, ropes) draw-level(flags, liquids, darkness) draw-player particles(Fx + shake)
js/ui/      type widgets scene menus(manager) screens screens-play(all menu screens) hud; tuning+debug (dev)
js/dev/     stress (physics stress scenarios) stress-ui (?stress=1 table, ?stress=<name> live)
js/game.js                entry point
tools/sim-test.js         headless stress run [scenario] (must stay all-PASS); energy-probe.js: which step part adds energy
tools/check-all.js        runs ALL checks below; must stay green (run before every commit)
tools/playground-test.js  scripted player beats js/levels/playground.js (also drives the page for screenshots)
tools/lint-levels.js      level linter (--selftest guards the linter)   tools/level-smoke.js  load/finish/respawn/unload/20 restarts
(gap-bots, segment-bots, level-bot, coop-bots script the OLD inverted stick: retired from check-all, go with the old levels in Phase 2)
tools/bots.js             scripted one-player policies (crawl, climb, drop, ropes, beams, ice, crates); segment-bots.js (obstacles at
                          their limits, --probe beyond), coop-bots.js (two-player policies) and level-bot.js (every
                          obstacle of every authored level)
tools/gap-bots.js         scripted players prove the lint gap limits    tools/camera-test.js  camera maths
tools/progress-test.js    saves + unlock rules   tools/serve.py  no-cache dev server (preview uses it)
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
- Levels are data: segments (js/levels/segments.js) -> spec (plain JSON) -> loader -> world. New segment = add fn + lint rule + smoke coverage. Distances in REACH units.
- Editing files with python on this machine: always `io.open(..., encoding='utf-8')` (default is cp1252).

## Quality bar
Physics feel is the product: reliable grabs, weighty but predictable swings, no jitter/NaN/tunneling. Fixed timestep (1/120) + accumulator + render interpolation, identical at 60/120/144 Hz. Stable 60 fps, zero console errors, clean level load/unload, crisp on high-DPI, correct on resize, auto-pause on blur. Restrained flat visuals.

## Working protocol
- Start of phase: read CLAUDE.md + PROGRESS.md + only the current phase section. Check the model matches the phase tag; if not, stop and tell the user: "This phase needs <model>. Please run /model, switch, and say 'Start Phase N' again."
- End of phase: verify Definition of Done, update PROGRESS.md, local commit `Phase N: <name>`, print the PHASE COMPLETE block (format in MASTER_PROMPT section 3), then STOP and wait. Never start the next phase unprompted. Fix reported bugs within the current phase.
- NEVER push to GitHub before Phase 11 and explicit user confirmation.
- Token discipline: short messages, targeted edits, no re-reading files just written, stay in scope, verify with small scripts / debug overlay.

## Phases (model)
0 Setup (Sonnet 5) · 1 Physics sandbox (Sonnet 5) · 2 Physics hardening (**Opus 5.5**) · 3 Level engine (Sonnet 5) · 4 Art + characters (**Opus 5.5**, user override) · 5 Menus/saves/HUD · 6 Solo camp. 1-5 · 7 Solo camp. 6-10 · 8 Co-op + camp. 1-5 (**Opus 5.5**, user override) · 9 Co-op camp. 6-10 · 10 Audio/juice/QA (5,6,7,9,10: Sonnet 5) · gate: user confirms · 11 Final refine + GitHub (**Opus 5.5**)
