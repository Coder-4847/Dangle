// A scripted player finishes the playground with nothing but the stick and the two grab buttons:
//   node tools/playground-test.js [-v]
// Also usable in the page (tools drive the real game with it): the policy only reads the world and sets p.input.
(function () {
  const D = typeof window !== 'undefined' && window.Dangle ? window.Dangle : null;

  function makeBot(Dangle) {
    const R = Dangle.config.REACH;
    const set = (p, x, y, l, r) => { p.input.aimX = x; p.input.aimY = y; p.input.grab[0] = !!l; p.input.grab[1] = !!r; };
    const aim = (p, tx, ty, l, r) => {
      const dx = tx - p.head.position.x, dy = ty - p.head.position.y, d = Math.hypot(dx, dy) || 1;
      const m = Math.max(0.5, Math.min(1, 0.18 + 0.82 * d / R));        // a stick can also be pushed part way
      set(p, m * dx / d, m * dy / d, l, r);
    };
    // Which hand holds something at (x, y) +- tol?
    const holds = (p, x, y, tol) => [0, 1].find((i) => p.grab[i].pin && Math.hypot(p.grab[i].target.position.x - x, p.grab[i].target.position.y - y) < tol);
    const s = { step: 0, t: 0 };
    const next = () => { s.step++; s.t = 0; s.h = undefined; };

    // Hand over hand along the ground until x.
    function crawl(p, x) {
      const X = p.head.position.x, ahead = (i) => p.hands[i].position.x - X;
      const w = [0, 1].map((i) => (p.grab[i].pin ? ahead(i) > -25 : ahead(i) > (s.t > 2.5 ? 25 : 90) && !(p.grab[1 - i].pin && ahead(1 - i) > 0)));
      set(p, 1, 0.15, w[0], w[1]);
      return X > x;
    }
    // Reach for a hold and keep whatever we already have until the new one is caught.
    function hold(p, x, y, tol) {
      const got = holds(p, x, y, tol || 45);
      if (got !== undefined) { set(p, 0, 0, got === 0, got === 1); return true; }
      const old = p.grab[0].pin ? 0 : p.grab[1].pin ? 1 : -1;
      const near = (i) => Math.hypot(p.hands[i].position.x - x, p.hands[i].position.y - y) < 110;
      aim(p, x, y, old === 0 || near(0), old === 1 || near(1));
      return false;
    }
    // Hand over hand up a wall on our right, then over its top.
    function climb(p, topY, wallX) {
      const g = p.grab, H = p.head.position;
      if (H.y < topY - 5 && H.x > wallX + 10) return true;
      const top = Math.min(...[0, 1].map((i) => (g[i].pin ? p.hands[i].position.y : 1e9)));
      if (top < topY + 15) { const over = H.y < topY - 22; set(p, over ? 1 : 0, over ? -0.3 : -1, g[0].pin, g[1].pin); return false; }
      if (s.h === undefined || !g[s.h].pin) { set(p, 0.55, -1, p.hands[0].position.y < H.y - 60, p.hands[1].position.y < H.y - 60); s.h = g[0].pin ? 0 : g[1].pin ? 1 : undefined; return false; }
      const h = s.h, r = 1 - h, higher = p.hands[r].position.y < p.hands[h].position.y - 45, w = [false, false];
      w[h] = true; w[r] = higher;
      set(p, 0.55, -1, w[0], w[1]);
      if (g[r].pin && higher) s.h = r;
      return false;
    }
    // Pump a swing and let go on the way up as soon as the flight would come down between x0 and x1 at height y.
    function fling(p, x0, x1, y) {
      const c = Dangle.config, vx = Dangle.Player.velX(p.head), vy = Dangle.Player.velY(p.head), H = p.head.position;
      const k = Math.hypot(vx, vy) > c.FLING_MIN_SPEED && vy < 0 ? c.FLING_BOOST : 1;
      const drop = y - c.HEAD_RADIUS - H.y, disc = (vy * k) ** 2 + 2 * c.GRAVITY * drop;
      if (vx > 80 && vy < 0 && disc > 0) {
        const at = H.x + vx * k * (-vy * k + Math.sqrt(disc)) / c.GRAVITY;
        if (at > x0 && at < x1) { set(p, 1, 0, false, false); return true; }
      }
      set(p, Math.abs(vx) < 12 ? (p.input.aimX || 1) : Math.sign(vx), 0, p.grab[0].pin, p.grab[1].pin);
      return false;
    }
    const x = (u) => (u + 2.4) * R, y = (u) => (u + 6.4) * R;           // the playground's own origin (see its file)
    const land = (p, minX, y) => { set(p, 1, 0, false, false); return p.head.position.x > minX && Dangle.Player.velY(p.head) < 5 && p.head.position.y > y - 40 && p.head.position.y < y; };
    const steps = [
      (p) => crawl(p, x(1.2) - 60),
      (p) => hold(p, x(1.75), y(-0.8)), (p) => hold(p, x(3.0), y(-1.15)), (p) => hold(p, x(4.25), y(-0.95)), (p) => hold(p, x(5.5), y(-1.2)),
      (p) => fling(p, x(6.9), x(8), y(0)),
      (p) => land(p, x(6.6), y(0)),
      (p) => crawl(p, x(8.4) - 60),
      (p) => climb(p, y(-3), x(8.4)),
      (p) => { set(p, 0, 0); return s.t > 0.5; },
      (p) => { const rope = s.W.ropes[0].bodies; const b = rope[rope.length - 2].position; return hold(p, b.x, b.y, 60) && s.t > 0.3; },
      (p) => fling(p, x(12.1), x(13.3), y(-2.7)),
      (p) => land(p, x(11.7), y(-2.7)),
      (p) => { set(p, 0, 0); return s.t > 0.6; },
      (p) => crawl(p, x(14) - 60),
      (p) => hold(p, x(14.85), y(-3.5) + 13, 60),
      (p) => fling(p, x(17.9), x(19.2), y(-1.6)),
      (p) => land(p, x(17.4), y(-1.6)),
      (p) => crawl(p, x(19.45)),
      (p) => climb(p, y(-3.7), x(20.9)),
      (p) => { crawl(p, 1e9); return false; },
    ];
    return {
      s,
      update(W, p, dt) { s.W = W; s.t += dt; if (p.dead) { set(p, 0, 0); s.back = true; return; }
        if (s.back) { s.back = false; s.step = [0, 7, 14, 18][W.level.checkpoint + 1]; s.t = 0; s.h = undefined; }   // try again from the flag
        if (s.step < steps.length && steps[s.step](p)) next(); },
    };
  }

  if (D) { window.playgroundBot = makeBot; return; }

  const path = require('path');
  global.window = global;
  global.Matter = require('../js/lib/matter.min.js');
  for (const f of ['config', 'core/characters', 'physics/world', 'physics/grab', 'physics/player', 'physics/surfaces', 'physics/hazards', 'physics/toys', 'physics/silly',
    'levels/builder', 'levels/levels', 'levels/playground', 'levels/loader']) require(path.join('..', 'js', f + '.js'));
  const G = global.Dangle, verbose = process.argv.includes('-v');
  const W = G.Level.load(G.Levels.spec('playground'), 1);
  const bot = makeBot(G), p = W.players[0];
  let last = -1;
  for (let i = 0; i < 75 * 120 && !W.level.complete; i++) {
    bot.update(W, p, G.config.STEP);
    G.World.step(W);
    if (verbose && (bot.s.step !== last || i % 120 === 0)) { last = bot.s.step; console.log(`${W.level.t.toFixed(1)}s step ${last} head ${(p.head.position.x / G.config.REACH).toFixed(2)},${(p.head.position.y / G.config.REACH).toFixed(2)}R ${p.grab.map((g) => (g.pin ? '*' : '.')).join('')} L ${p.hands.map((h, k) => `${(h.position.x / 150).toFixed(2)},${(h.position.y / 150).toFixed(2)}${p.grab[k].pin ? "*" + p.grab[k].target.dg.kind : ""}`).join(" R ")} deaths ${p.deaths}`); }
  }
  const ok = W.level.complete && p.deaths <= 4;
  console.log(`${ok ? 'PASS' : 'FAIL'}  playground ${ok ? `finished in ${W.level.time.toFixed(1)} s, ${p.deaths} deaths` : `stuck at step ${bot.s.step}, x ${(p.head.position.x / G.config.REACH).toFixed(1)}R, deaths ${p.deaths}`}`);
  process.exitCode = ok ? 0 : 1;
})();
