// The playground: one open-air course over a deadly drop, for judging how the game feels. Hand-placed (def.build)
// instead of assembled from segments, which is how the new levels will be made. Distances in REACH units (R).
window.Dangle = window.Dangle || {};

(function () {
  Dangle.Levels.register({
    id: 'playground', name: 'Playground', theme: 'play', direction: 'right', hidden: true, seed: 5,
    build(b) {
      const R = b.R, S = b.spec;
      const at = (x) => Math.round(x * R);
      const box = (x, y, w, h, kind, angle) => b.block(at(x), at(y), at(w), at(h), kind, angle);
      const peg = (x, y) => b.block(at(x) - 21, at(y) - 21, 42, 42, 'helper');

      // 1. Start island (with a crate to throw about), then a row of pegs: hand over hand, or swing and let go.
      box(-2.2, 0, 3.4, 0.5);
      peg(1.75, -0.8); peg(3.0, -1.15); peg(4.25, -0.95); peg(5.5, -1.2);
      // 2. Small island under a wall to climb.
      box(6.6, 0, 2.2, 0.5);
      box(8.4, -3, 0.8, 3.5);
      // 3. A long rope over spikes.
      b.rope(at(10.2), at(-5.6), 11, 33);
      box(9.9, 0.2, 1.5, 0.4);
      b.hazard('spikes', at(9.95), at(0.2) - 24, at(1.4), 24);
      box(11.7, -2.7, 2.3, 0.5);
      // 4. The big fling: pump the bar, let go, land far away.
      b.block(at(14.85) - 30, at(-3.5), 60, 26, 'helper');
      box(17.4, -1.6, 5.2, 0.5);
      // 5. Landing pad: a bouncer, a tower to climb (or bounce up) to the finish.
      b.crate(at(-1.75), -27, 52, 5);
      b.trampoline(at(19.7), at(-1.6) - 26, at(0.8), 26);
      box(20.9, -3.7, 1.7, 2.15);

      b.floor(at(0.5));
      const spawn = (x, y) => [0, 1, 2, 3].map((i) => ({ x: at(x) + (i - 1) * 56, y: at(y) - 26 }));
      S.spawns = spawn(-0.9, 0);
      const cp = (x, y) => { b.checkpoint(at(x), at(y)); S.checkpoints[S.checkpoints.length - 1].spawns = spawn(x, y); };
      cp(7.3, 0); cp(12.8, -2.7); cp(18.1, -1.6);
      S.goal = { x: at(21.35), y: at(-3.7) - at(1), w: at(0.9), h: at(1) };
    },
  });
})();
