// The playground: one open-air course over a deadly drop, for judging how the game feels. Hand-placed (def.build)
// like every level. Distances in REACH units.
window.Dangle = window.Dangle || {};

(function () {
  // Laid out around its own origin, then shifted onto the stage.
  const X = 2.4, Y = 6.4;
  Dangle.Levels.register({
    id: 'playground', name: 'Playground', theme: 'dunes', w: 25.4, h: 8.4,
    build(s) {
      const box = (x, y, w, h) => s.box(x + X, y + Y, w, h);
      // 1. Start island (with a crate to throw about), then a row of pegs: hand over hand, or swing and let go.
      box(-2.2, 0, 3.4, 0.5);
      for (const [x, y] of [[1.75, -0.8], [3.0, -1.15], [4.25, -0.95], [5.5, -1.2]]) s.peg(x + X, y + Y);
      s.crate(-1.75 + X, Y);
      // 2. Small island under a wall to climb.
      box(6.6, 0, 2.2, 0.5); box(8.4, -3, 0.8, 3.5);
      // 3. A long rope over spikes.
      s.rope(10.2 + X, -5.6 + Y, 2.42);
      box(9.9, 0.2, 1.5, 0.4); s.spikes(9.95 + X, 0.2 + Y, 1.4);
      box(11.7, -2.7, 2.3, 0.5);
      // 4. The big fling: pump the bar, let go, land far away.
      s.bar(14.65 + X, -3.41 + Y, 0.4);
      // 5. Landing pad: a bouncer, a tower to climb (or bounce up) to the finish.
      box(17.4, -1.6, 5.2, 0.5);
      s.bouncer(19.7 + X, -1.6 + Y, 0.8);
      box(20.9, -3.7, 1.7, 2.15);
      s.spawn(-0.9 + X, Y);
      for (const [x, y] of [[7.3, 0], [12.8, -2.7], [18.1, -1.6]]) s.checkpoint(x + X, y + Y);
      s.zone(20.9 + X, -3.7 + Y, 1.7);
    },
  });
})();
