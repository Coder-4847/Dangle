// Plays levels by itself, to prove each one can be finished by ONE player with nothing but the stick (8 directions)
// and the two grab buttons, each choice held for at least 0.15 s, bringing the gold coin along (no poop, no bird).
//   node tools/solver.js <id> [...more ids]     search for a solution and save it (tools/solutions.json)
//   node tools/solver.js --all [--missing]      every level, a few processes side by side
//   node tools/solver.js --check                replay every saved solution from a fresh load (what check-all runs)
// How: explore-and-return search. Remember one snapshot for every distinct situation (place, grips, rough speed);
// again and again pick a promising one, restore it, try a few random moves, keep whatever is new. Physics is
// deterministic, and the world is put into a canonical state (canon) at every decision both while searching and while
// replaying, so a found input list replays exactly.
const path = require('path');
const fs = require('fs');
global.window = global;
global.Matter = require('../js/lib/matter.min.js');
for (const f of ['config', 'core/characters', 'physics/world', 'physics/grab', 'physics/player', 'physics/surfaces', 'physics/hazards', 'physics/toys', 'physics/silly',
  'levels/builder', 'levels/levels', 'levels/worlds', 'levels/world-levels-1', 'levels/world-levels-2', 'levels/playground', 'levels/loader']) {
  require(path.join('..', 'js', f + '.js'));
}
const D = global.Dangle, M = global.Matter, cfg = D.config, R = cfg.REACH;
const FILE = path.join(__dirname, 'solutions.json');
const TICK = 6;                                 // steps per time unit of a move (0.05 s)
const DIRS = [[0, 0], [1, 0], [0.7071, -0.7071], [0, -1], [-0.7071, -0.7071], [-1, 0], [-0.7071, 0.7071], [0, 1], [0.7071, 0.7071]];

// ---- snapshots -----------------------------------------------------------------------------------------
function prepare(W) {                           // remember every body's resting shape once
  W._ix = new Map(W.drawables.concat(W.dynamic.filter((b) => W.drawables.indexOf(b) < 0)).map((b, i) => [b, i]));
  W._all = [...W._ix.keys()];
  for (const b of W.dynamic) {
    b._shape = b.vertices.map((v) => [v.x - b.position.x, v.y - b.position.y]);
    b._ang0 = b.angle;
    b._axes = b.axes.map((a) => [a.x, a.y]);
  }
  W._links = W.ropes ? M.Composite.allConstraints(W.mworld).filter((c) => W.ropes.some((r) => r.bodies.indexOf(c.bodyA) >= 0)) : [];
  for (const c of W._links) { const u = (q, a) => [q.x * Math.cos(a) + q.y * Math.sin(a), q.y * Math.cos(a) - q.x * Math.sin(a)]; c._a = u(c.pointA, c.angleA); c._b = c.bodyB ? u(c.pointB, c.angleB) : null; }
}
const P_NUM = ['popT', 'respawns', 'deadT', 'deaths', 'tilt', 'tiltPrev', 'tiltVel', 'standT', 'footT', 'holdT', 'flingT', 'heaving', 'captive', 'moved'];
const G_NUM = ['held', 'wantT', 'coyoteT', 'lastLX', 'lastLY', 'iceT', 'numbT'];
const L_NUM = ['t', 'started', 'startT', 'complete', 'completeT', 'time', 'checkpoint', 'goalT', 'inGoal'];
const pick = (o, keys) => { const r = {}; for (const k of keys) r[k] = o[k]; return r; };
const coinOf = (W) => W.level.silly.coin, got = (W) => !coinOf(W) || coinOf(W).who >= 0;      // the coin has to come along to the finish
function save(W) {
  const ix = (b) => (b ? W._ix.get(b) : -1);
  return {
    time: W.time, L: pick(W.level, L_NUM), toys: W.level.toys.map((t) => JSON.stringify(t.s)), coin: coinOf(W) ? [coinOf(W).who, coinOf(W).x, coinOf(W).y, coinOf(W).t] : null,
    b: W.dynamic.map((b) => [b.position.x, b.position.y, b.positionPrev.x, b.positionPrev.y, b.angle, b.anglePrev, b.velocity.x, b.velocity.y, b.angularVelocity, b.speed, b.collisionFilter.mask, b.dg.mover ? b.dg.mover.vx : 0, b.dg.mover ? b.dg.mover.vy : 0, b._bounceAt]),
    off: W._all.map((b) => (b.dg.off ? 1 : 0)),
    p: W.players.map((p) => ({ n: pick(p, P_NUM), aim: Object.assign({}, p.aim), in: [p.input.aimX, p.input.aimY, p.input.grab[0], p.input.grab[1]],
      g: p.grab.map((g) => ({ n: pick(g, G_NUM), last: ix(g.lastBody), con: ix(g.contact), pin: g.pin ? [ix(g.target), g.pin.pointB.x, g.pin.pointB.y, g.pin.length] : null })) })),
  };
}
function load(W, s) {
  const at = (i) => (i < 0 ? null : W._all[i]);
  W.time = s.time; Object.assign(W.level, s.L); W.level.events.length = 0;
  W.level.toys.forEach((t, i) => { t.s = JSON.parse(s.toys[i]); });
  if (s.coin) { const k = coinOf(W); [k.who, k.x, k.y, k.t] = s.coin; }
  W.dynamic.forEach((b, i) => {
    const v = s.b[i];
    b.position.x = v[0]; b.position.y = v[1]; b.positionPrev.x = v[2]; b.positionPrev.y = v[3]; b.angle = v[4]; b.anglePrev = v[5];
    b.velocity.x = v[6]; b.velocity.y = v[7]; b.angularVelocity = v[8]; b.speed = v[9]; b.angularSpeed = Math.abs(v[8]); b.collisionFilter.mask = v[10];
    if (b.dg.mover) { b.dg.mover.vx = v[11]; b.dg.mover.vy = v[12]; }
    b._bounceAt = v[13];
    const c = Math.cos(b.angle - b._ang0), n = Math.sin(b.angle - b._ang0);
    b.vertices.forEach((q, k) => { const o = b._shape[k]; q.x = b.position.x + o[0] * c - o[1] * n; q.y = b.position.y + o[0] * n + o[1] * c; });
    b.axes.forEach((q, k) => { const o = b._axes[k]; q.x = o[0] * c - o[1] * n; q.y = o[0] * n + o[1] * c; });
    M.Bounds.update(b.bounds, b.vertices, b.velocity);
    b.constraintImpulse.x = b.constraintImpulse.y = b.constraintImpulse.angle = 0;
    b.positionImpulse.x = b.positionImpulse.y = 0; b.totalContacts = 0;
    b.force.x = b.force.y = b.torque = 0;
  });
  W._all.forEach((b, i) => { b.dg.off = !!s.off[i]; if (b.dg.kind === 'crumble') b.collisionFilter.mask = s.off[i] ? 0 : 0xFFFFFFFF; });
  // Matter turns a link's attachment points along with the bodies, a little each step: set them exactly.
  const turn = (q, o, a) => { q.x = o[0] * Math.cos(a) - o[1] * Math.sin(a); q.y = o[0] * Math.sin(a) + o[1] * Math.cos(a); };
  for (const c of W._links) { c.angleA = c.bodyA.angle; turn(c.pointA, c._a, c.angleA); if (c._b) { c.angleB = c.bodyB.angle; turn(c.pointB, c._b, c.angleB); } }
  M.Pairs.clear(W.engine.pairs);
  M.Composite.setModified(W.mworld, true, true, false);       // the detector keeps its bodies sorted from step to step: start over
  for (const p of W.players) for (const g of p.grab) if (g.pin) { M.Composite.remove(W.mworld, g.pin); g.pin = null; g.target = null; }
  s.p.forEach((q, i) => {                         // (snapshots are only ever taken of living players)
    const p = W.players[i];
    if (p.dead) { for (const b of p.bodies) M.Composite.add(W.mworld, b); for (const a of p.arms) M.Composite.add(W.mworld, a); p.dead = false; }
    Object.assign(p, q.n); Object.assign(p.aim, q.aim);
    p.input.aimX = q.in[0]; p.input.aimY = q.in[1]; p.input.grab[0] = q.in[2]; p.input.grab[1] = q.in[3];
    q.g.forEach((h, k) => {
      const g = p.grab[k];
      Object.assign(g, h.n); g.lastBody = at(h.last); g.contact = at(h.con);
      if (!h.pin) return;
      g.target = at(h.pin[0]);
      g.pin = M.Constraint.create({ bodyA: p.hands[k], pointA: { x: 0, y: 0 }, bodyB: g.target, pointB: { x: h.pin[1], y: h.pin[2] }, length: h.pin[3], stiffness: cfg.PIN_STIFFNESS, damping: 0 });
      g.pin.length = h.pin[3];                    // (Matter swaps a zero length for the current distance)
      D.World.addConstraint(W, g.pin);
    });
  });
}
const canon = (W) => load(W, save(W));

// One move: [direction, grab bits, length in TICKs]. Returns false if the player died.
function move(W, m, each) {
  canon(W);
  const p = W.players[0], d = DIRS[m[0]];
  for (let i = 0; i < m[2] * TICK; i++) {
    p.input.aimX = d[0]; p.input.aimY = d[1]; p.input.grab[0] = !!(m[1] & 1); p.input.grab[1] = !!(m[1] & 2);
    D.World.step(W);
    if (each) each(W);
    W.level.events.length = 0;
    if (p.dead) return false;
    if (W.level.complete) return true;
  }
  return true;
}
function fresh(id) { const W = D.Level.load(D.Levels.spec(id), 1); prepare(W); for (let i = 0; i < 60; i++) D.World.step(W); return W; }
function replay(id, moves, each) {
  const W = fresh(id);
  for (const m of moves) { if (!move(W, m, each)) break; if (W.level.complete) break; }
  return { ok: W.level.complete && W.players[0].deaths === 0 && got(W), time: W.level.time };
}

// ---- search ---------------------------------------------------------------------------------------------
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function key(W) {
  const p = W.players[0], h = p.head.position, q = (v, s) => Math.round(v / s);
  const pin = p.grab.map((g) => (g.pin ? W._ix.get(g.target) : '')).join('.');
  const busy = W.level.toys.map((t) => (t.s.st !== undefined ? t.s.st : t.s.gone > 0 ? 9 : '')).join('');
  return `${q(h.x, 0.3 * R)},${q(h.y, 0.3 * R)},${pin},${q(D.Player.velX(p.head), 300)},${q(D.Player.velY(p.head), 350)},${p.captive ? 1 : 0},${got(W) ? 1 : 0},${busy}`;
}
function solve(id, seconds, seed) {
  const rnd = rng(seed || 1), W = fresh(id), g = W.level.spec.goal, gx = g.x + g.w / 2, gy = g.y + g.h / 2;
  const cells = new Map(), list = [];
  const add = (parent, m, cost) => {
    const k = key(W), old = cells.get(k), H = W.players[0].head.position;
    if (old && old.node.cost <= cost) return null;
    const k0 = coinOf(W), dist = !got(W) ? 6 + Math.hypot(H.x - k0.x, H.y - k0.y) / R : Math.hypot(Math.max(0, Math.abs(H.x - gx) - g.w / 2), Math.max(0, Math.abs(H.y - gy) - g.h / 2)) / R;
    const node = { parent, m, cost, s: save(W), dist };                // never changed again: later moves were built on it
    if (old) old.node = node; else { const c = { n: 0, node }; cells.set(k, c); list.push(c); }
    return node;
  };
  add(null, null, 0);
  const t0 = Date.now();
  let best = null, tries = 0, closest = Infinity, where = null;
  while (Date.now() - t0 < seconds * 1000 && !best) {
    tries++;
    // Tournament: of a few random cells take the one that looks best (close to the goal, seldom tried).
    let c = null, sc = Infinity;
    const greedy = rnd() < 0.5;
    for (let k = 0; k < (greedy ? 24 : 5); k++) {
      const d = list[Math.floor(rnd() * list.length)], v = (greedy ? d.node.dist * 0.6 : 0) + Math.sqrt(d.n) * 0.9 + d.node.cost * 0.004 + rnd() * 0.3;
      if (v < sc) { sc = v; c = d; }
    }
    c.n++;
    let from = c.node;
    load(W, from.s);
    let dir = from.m ? from.m[0] : 1, bits = from.m ? from.m[1] : 0;
    const n = 1 + Math.floor(rnd() * 6);
    for (let i = 0; i < n; i++) {
      if (rnd() < 0.6) dir = Math.floor(rnd() * 9);
      const p = W.players[0];
      for (let h = 0; h < 2; h++) {
        const on = p.grab[h].pin ? rnd() < 0.72 : rnd() < 0.7;
        bits = on ? bits | (1 << h) : bits & ~(1 << h);
      }
      const m = [dir, bits, 3 + Math.floor(rnd() * rnd() * 9)];
      if (!move(W, m)) break;
      const cost = from.cost + m[2] * TICK * cfg.STEP;
      const node = add(from, m, cost);
      if (!node && !W.level.complete) break;                           // a faster way here is known: go on from that one later
      from = node || { parent: from, m, cost, dist: 0 };
      if (from.dist < closest) { closest = from.dist; where = W.players[0].head.position; where = [(where.x / R).toFixed(1), (where.y / R).toFixed(1)]; }
      if (W.level.complete) { if (got(W)) best = from; break; }
    }
  }
  if (!best) return { ok: false, tries, cells: list.length, closest, where };
  const moves = [];
  for (let c = best; c.parent; c = c.parent) moves.unshift(c.m);
  // Prove the final list from a fresh load.
  const r = replay(id, moves);
  return { ok: r.ok, bad: !r.ok, moves, time: r.time, tries, cells: list.length, secs: (Date.now() - t0) / 1000 };
}

// A line per level so diffs stay readable. Merged on write: several processes may save.
function readAll() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return {}; } }
function store(id, sol) {
  const all = readAll();
  all[id] = sol;
  const ids = Object.keys(all).sort();
  fs.writeFileSync(FILE, '{\n' + ids.map((k) => JSON.stringify(k) + ':' + JSON.stringify(all[k])).join(',\n') + '\n}\n');
}

if (require.main === module) {
  const args = process.argv.slice(2), num = (f, d) => { const i = args.indexOf(f); return i >= 0 ? +args.splice(i, 2)[1] : d; };
  const secs = num('--secs', 25), seed = num('--seed', 1);
  const bare = args.indexOf('--no-toys') >= 0;       // design check: should NOT be solvable without the world's toy
  if (bare) { args.splice(args.indexOf('--no-toys'), 1); for (const id of args) D.Levels.spec(id).toys.length = 0; }
  if (args[0] === '--check') {
    const all = readAll();
    let bad = 0;
    for (const id of D.Worlds.allIds()) {
      const r = all[id] ? replay(id, all[id].moves) : { ok: false, missing: true };
      if (!r.ok) { bad++; console.log(`FAIL  ${id} ${r.missing ? 'has no solution' : 'solution no longer works: node tools/solver.js ' + id}`); }
    }
    console.log(bad ? `${bad} level(s) not proven` : `all ${D.Worlds.total} levels can be finished solo`);
    process.exitCode = bad ? 1 : 0;
  } else if (args[0] === '--all') {
    const have = readAll(), todo = D.Worlds.allIds().filter((id) => !args.includes('--missing') || !have[id] || !replay(id, have[id].moves).ok);
    const { spawn } = require('child_process');
    let i = 0;
    const go = () => { if (i >= todo.length) return; const p = spawn(process.execPath, [__filename, todo[i++], '--secs', secs, '--seed', seed], { stdio: 'inherit' }); p.on('close', go); };
    for (let k = 0; k < 4; k++) go();
  } else {
    for (const id of args) {
      const r = solve(id, secs, seed);
      if (r.ok && !bare) store(id, { time: +r.time.toFixed(1), tries: r.tries, moves: r.moves });
      console.log(r.ok ? `PASS  ${id}  finished in ${r.time.toFixed(1)} s of play, ${r.moves.length} moves (searched ${r.secs.toFixed(1)} s, ${r.tries} tries, ${r.cells} cells)`
        : r.bad ? `BAD   ${id}  found a way but the replay differs` : `FAIL  ${id}  no way found (${r.tries} tries, ${r.cells} cells, closest ${r.closest.toFixed(1)}R at ${r.where})`);
      if (!r.ok) process.exitCode = 1;
    }
  }
}
module.exports = { D, solve, replay, fresh, move, readAll, prepare, save, load };
