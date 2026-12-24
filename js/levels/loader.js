// Turns a compiled level spec (plain data, see builder.js) into a running physics world,
// and takes it apart again. load() / unload() are the only way levels enter or leave memory.
window.Dangle = window.Dangle || {};

(function () {
  const S = () => Dangle.Surfaces;

  // chars: character index per player (Dangle.Characters); defaults to 0, 1.
  // opts.bird: the coin thief may turn up
  function load(spec, playerCount, chars, opts) {
    const c = Dangle.config;
    const W = Dangle.World.create();
    W.killY = spec.killY;
    // Out-of-bounds guard, far outside the walls: only a glitch could reach it.
    W.limits = { minX: -1500, maxX: spec.w + 1500, minY: -3000 };
    W.themeId = spec.theme;

    // Invisible walls just outside the screen edges: nobody wanders off sideways.
    for (const x of [-60, spec.w]) S().block(W, x, -3000, 60, 3000 + spec.h, 'wall', { hidden: true });
    for (const b of spec.blocks) S().block(W, b.x, b.y, b.w, b.h, b.kind, { angle: b.angle });
    for (const m of spec.movers) S().mover(W, m.x, m.y, m.w, m.h, { dx: m.dx, dy: m.dy, period: m.period, phase: m.phase, kind: m.kind, dwell: m.dwell });
    for (const r of spec.ropes) S().rope(W, r.x, r.y, r.n, r.spacing, r.mass);
    const crates = spec.crates.map((k) => S().crate(W, k.x, k.y, k.size, k.mass));
    const balls = (spec.balls || []).map((k) => S().ball(W, k.x, k.y, k.r, k.mass));
    const tramps = spec.trampolines.map((t) => S().block(W, t.x, t.y, t.w, t.h, 'trampoline'));
    W.level = {
      spec,
      id: spec.id,
      t: 0,                 // seconds since load
      started: false,       // set on the first player input; the clock starts there
      startT: 0,
      time: 0,              // final time once complete
      complete: false,
      completeT: 0,
      checkpoint: -1,       // index of the last checkpoint reached (-1 = the start)
      goalT: 0, inGoal: 0,  // how long everybody has been in the finish zone; how many are in it now
      hazards: spec.hazards,
      winds: spec.winds,
      crates: crates.concat(balls),
      balls,
      trampolines: tramps,
      toys: [],
      events: [],           // {type: death|revive|checkpoint|complete|bounce, ...}: drained by effects/audio
    };

    W.level.toys = spec.toys.map((d) => Dangle.Toys.create(W, d));
    Dangle.Toys.preStep(W, 0);                         // everything starts where the timetable says
    for (const b of W.dynamic) { b._px = b.position.x; b._py = b.position.y; }

    for (let i = 0; i < playerCount; i++) {
      const sp = spec.spawns[i % spec.spawns.length];
      Dangle.Player.create(W, i, sp.x, sp.y, Dangle.Characters.get(chars ? chars[i] : i));
    }
    W.level.silly = Dangle.Silly.create(W, opts);
    W.level.party = spec.party ? Dangle.Party.create(W, playerCount) : null;
    return W;
  }

  // Remove everything so nothing lingers: bodies, constraints, lists and the level state.
  function unload(W) {
    if (!W) return;
    for (const p of W.players) Dangle.Grab.releaseAll(W, p);
    Matter.Composite.clear(W.mworld, false, true);
    Matter.Engine.clear(W.engine);
    W.dynamic.length = 0;
    W.drawables.length = 0;
    W.grabbables.length = 0;
    W.players.length = 0;
    if (W.ropes) W.ropes.length = 0;
    if (W.movers) W.movers.length = 0;
    W.level = null;
    W.dead = true;
  }

  // Cheap leak check: what a freshly loaded and a long-lived world should both hold.
  function census(W) {
    return {
      bodies: Matter.Composite.allBodies(W.mworld).length,
      constraints: Matter.Composite.allConstraints(W.mworld).length,
      dynamic: W.dynamic.length,
      grabbables: W.grabbables.length,
    };
  }

  Dangle.Level = { load, unload, census };
})();
