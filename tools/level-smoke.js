// Level smoke test: node tools/level-smoke.js [levelId]
// Every level with 1, 2, 3 and 4 players: stand still, die on spikes and in the drop, come back, only finish once
// EVERYBODY is in the zone, unload without leaks. Also hammers random input at every level (nothing may explode),
// then 20 rapid restarts must not slow down or grow memory.
if (!global.gc) {   // a forced GC is needed for the memory check: re-run ourselves with the flag
  const r = require('child_process').spawnSync(process.execPath, ['--expose-gc', __filename, ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status === null ? 1 : r.status);
}
const D = require('./load-game.js');
const cfg = D.config, STEP = cfg.STEP;
const run = (W, sec, fn) => { for (let i = 0, n = Math.round(sec / STEP); i < n; i++) { if (fn) fn(i); D.World.step(W); } };
const place = (W, p, x, y) => { p.spawn = { x, y }; D.Player.respawn(W, p); };
const finite = (W) => W.players.every((p) => p.dead || p.bodies.every((b) => isFinite(b.position.x + b.position.y)));
const prng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

function test(id, n) {
  const errs = [], check = (ok, m) => { if (!ok) errs.push(`${n}P: ${m}`); };
  const spec = D.Levels.spec(id), before = JSON.stringify(spec);
  let W = D.Level.load(spec, n), L = W.level;
  const base = JSON.stringify(D.Level.census(W)), wait = Math.max(cfg.RESPAWN_DELAY_SOLO, cfg.RESPAWN_DELAY_COOP) + 1.2;
  run(W, 1.5);
  const rest = W.players.map((p) => p.head.position.x + p.head.position.y); run(W, 0.25);
  check(W.players.every((p) => !p.dead && !p.deaths), 'died standing at the start');
  check(W.players.every((p) => Math.abs(p.head.position.x + p.head.position.y - rest[p.index]) < 4), 'still moving after standing 1.5 s');
  check(W.players.every((p) => !p.captive), 'someone starts inside a cannon');
  check(!L.complete, 'finished without doing anything');
  const h = spec.hazards[0], p0 = W.players[0], home = Object.assign({}, p0.spawn);
  if (h) { place(W, p0, h.x + h.w / 2, h.y + h.h / 2); run(W, 0.05); check(p0.dead, 'survived the spikes'); p0.spawn = home; run(W, wait); check(!p0.dead, 'did not come back from the spikes'); }
  const d0 = p0.deaths; place(W, p0, spec.w / 2, spec.killY + 30); run(W, 0.05); check(p0.dead && p0.deaths === d0 + 1, 'survived the drop'); p0.spawn = home; run(W, wait); check(!p0.dead, 'did not come back from the drop');
  // The finish needs everybody.
  const g = spec.goal, spot = (i) => g.x + g.w * (i + 0.5) / n;
  for (let i = 0; i < n; i++) {
    if (i === n - 1 && n > 1) { run(W, 1); check(!L.complete, 'finished with a player missing'); }
    place(W, W.players[i], spot(i), g.y + g.h - cfg.HEAD_RADIUS - 4);
  }
  run(W, 1.6);
  check(L.complete, 'everybody in the zone but not finished');
  check(finite(W), 'NaN');
  check(JSON.stringify(D.Level.census(W)) === base, 'bodies or constraints were left behind while playing');
  D.Level.unload(W);
  const c = D.Level.census(W);
  check(Object.values(c).every((v) => !v), 'something is left after unloading: ' + JSON.stringify(c));
  // Button mashing.
  W = D.Level.load(spec, n); const rnd = prng(n * 7919 + id.charCodeAt(1) * 31 + id.charCodeAt(3));
  let top = 0;
  run(W, 8, (i) => { if (i % 24 === 0) for (const p of W.players) { const a = rnd() * 6.283; p.input.aimX = Math.cos(a); p.input.aimY = Math.sin(a); p.input.grab[0] = rnd() < 0.6; p.input.grab[1] = rnd() < 0.6; } for (const p of W.players) if (!p.dead) top = Math.max(top, Math.hypot(D.Player.velX(p.head), D.Player.velY(p.head))); });
  check(finite(W), 'NaN while mashing'); check(top < 3500, `silly speed while mashing (${top.toFixed(0)} px/s)`);
  D.Level.unload(W);
  check(JSON.stringify(spec) === before, 'playing changed the level data');
  return errs;
}

const only = process.argv[2], ids = D.Levels.list().map((d) => d.id).filter((i) => (only ? i === only : !/^party/.test(i)));   // party games: silly-test.js
let bad = 0;
for (const id of ids) { const e = [1, 2, 3, 4].flatMap((n) => test(id, n)); if (e.length) { bad++; console.log(`FAIL  ${id}\n      ${e.join('\n      ')}`); } }
const round = () => { const t = performance.now(); for (let i = 0; i < 20; i++) { const W = D.Level.load(D.Levels.spec('w8-5'), 4); run(W, 0.1); D.Level.unload(W); } return performance.now() - t; };
round(); global.gc(); const m0 = process.memoryUsage().heapUsed, t1 = round(); round(); const t2 = round(); global.gc(); const grow = (process.memoryUsage().heapUsed - m0) / 1e6;
const ok = grow < 2 && t2 < t1 * 2.5 + 20; if (!ok) bad++;
console.log(`${ok ? 'ok  ' : 'FAIL'}  60 restarts: ${t1.toFixed(0)} -> ${t2.toFixed(0)} ms, heap ${grow.toFixed(2)} MB`);
console.log(bad ? `${bad} failed` : `${ids.length} levels x 1-4 players ok`);
process.exit(bad ? 1 : 0);
