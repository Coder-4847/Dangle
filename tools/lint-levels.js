// Level linter: node tools/lint-levels.js [--selftest]. Looks at the plain level data for mistakes that are easy to make
// by hand. Whether a level can actually be FINISHED is proven by tools/solver.js, not here.
const D = require('./load-game.js');
const cfg = D.config, R = cfg.REACH, HR = cfg.HEAD_RADIUS;

// Distance from a point to a rect (0 inside).
const gap = (px, py, r) => Math.hypot(Math.max(r.x - px, 0, px - r.x - r.w), Math.max(r.y - py, 0, py - r.y - r.h));
const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function lint(spec) {
  const errs = [], err = (m) => errs.push(m), upright = spec.blocks.filter((b) => !b.angle);
  const solids = upright.concat(spec.toys.filter((t) => t.kind === 'crumble' || t.kind === 'belt'));
  const ground = (x, y) => (spec.party ? solids : upright).some((b) => x > b.x + 4 && x < b.x + b.w - 4 && Math.abs(y - b.y) < 8);
  const one = spec.w === cfg.STAGE_W && spec.h === cfg.STAGE_H;
  if (/^w\d/.test(spec.id) && !one) err('is not one screen big');
  if (D.Themes.ids().indexOf(spec.theme) < 0) err('unknown theme ' + spec.theme);
  if (spec.spawns.length < 4) err('needs 4 spawn points');
  const spots = spec.spawns.map((s, i) => [`spawn ${i + 1}`, s]);
  spec.checkpoints.forEach((c, k) => { if (!ground(c.x, c.y)) err(`checkpoint ${k + 1} is not on ground`); c.spawns.forEach((s, i) => spots.push([`checkpoint ${k + 1} spawn ${i + 1}`, s])); });
  for (const [name, s] of spots) {
    if (s.x < HR || s.x > spec.w - HR) err(`${name} is off the side`);
    if (!ground(s.x, s.y + HR + 4) && !ground(s.x, s.y + HR + 54)) err(`${name} has no ground under it`);
    if (spec.toys.some((t) => t.kind === 'cannon' && Math.hypot(s.x - t.x, s.y - t.y) < cfg.CANNON_CATCH + HR)) err(`${name} is in a cannon`);
    if (solids.some((b) => gap(s.x, s.y, b) < HR)) err(`${name} is inside something`);
    if (spec.hazards.some((h) => gap(s.x, s.y, h) < HR + 40)) err(`${name} is too close to spikes`);
  }
  const g = spec.goal;
  if (spec.party) { if (g) err('a party game has no finish'); }
  else if (!g) err('has no finish');
  else {
    if (g.x < 0 || g.x + g.w > spec.w || g.y < 0) err('finish zone sticks out of the level');
    if (!ground(g.x + 6, g.y + g.h) || !ground(g.x + g.w - 6, g.y + g.h)) err('finish zone is not on ground');
    if (g.w < 4 * 2.2 * HR) err(`finish zone is too narrow for four (${(g.w / R).toFixed(2)})`);
    if (upright.some((b) => over(b, { x: g.x, y: g.y, w: g.w, h: g.h - 10 }))) err('something is inside the finish zone');
    if (spec.hazards.some((h) => over(h, g))) err('spikes in the finish zone');
  }
  for (const t of spec.toys) {
    const n = `${t.kind} at ${((t.x || 0) / R).toFixed(1)},${(t.y / R).toFixed(1)}`;
    if (t.kind === 'hook' && t.y + t.len * Math.cos(t.amp || 0) < 10) err(`${n}: the hook never comes on screen`);
    if (t.kind === 'wheel' && (t.x - t.r < -R || t.x + t.r > spec.w + R)) err(`${n}: mostly off screen`);
    if (t.kind === 'cannon' && !upright.some((b) => gap(t.x, t.y, b) < 70)) err(`${n}: floats in the air`);
    if (t.kind === 'balloon' && t.top >= t.y) err(`${n}: cannot rise`);
  }
  // Grab knobs hidden inside a wall can't be used.
  for (const p of upright.filter((b) => b.kind === 'helper')) if (upright.some((b) => b !== p && b.kind !== 'helper' && over(p, b))) err(`peg/bar at ${(p.x / R).toFixed(1)},${(p.y / R).toFixed(1)} is buried in a block`);
  // Treats: on screen, not inside anything, not in the spikes. One coin per level (the solver proves it can be fetched).
  if (/^w\d-\d$/.test(spec.id) && spec.id !== 'w9-9' && !spec.coin) err('has no gold coin');
  for (const [n, q, r] of (spec.coin ? [['coin', spec.coin, cfg.COIN_R]] : []).concat(spec.chilies.map((c) => ['chilli', c, 20]))) {
    if (q.x < r || q.x > spec.w - r || q.y < r || q.y > spec.h - 40) err(`${n} is off the screen`);
    if (solids.some((b) => gap(q.x, q.y, b) < r - 4)) err(`${n} is inside something`);
    if (spec.hazards.some((h) => gap(q.x, q.y, h) < r + 6)) err(`${n} is in the spikes`);
    if (n === 'coin' && g && q.x > g.x - r && q.x < g.x + g.w + r && q.y > g.y - r && q.y < g.y + g.h) err('coin is in the finish');
  }
  for (const h of spec.hints) if (!/^(move|grab|swing|letgo|wheel|crumble|ice|belt|balloon|cannon|aim|train|coin|silly|chili)$/.test(h)) err('unknown hint ' + h);
  return errs;
}

if (process.argv.includes('--selftest')) {
  const make = (fn) => { const s = D.Builder.create({ id: 'w9-9', name: 'x', theme: 'dunes' }); s.start(-0.3, 4, 3).goal(8, 4, 3); fn(s); return lint(s.spec); };
  const cases = [['a clean level passes', () => {}, null], ['spawn in the air', (s) => s.spawn(5, 3), /no ground/], ['spikes at the start', (s) => s.spikes(1, 4, 1), /too close to spikes/],
    ['finish in the air', (s) => s.zone(4, 2, 2), /not on ground/], ['spikes in the finish', (s) => s.spikes(9, 4, 1), /spikes in the finish/], ['narrow finish', (s) => s.zone(8, 4, 0.9), /too narrow/],
    ['buried peg', (s) => s.peg(1, 5), /buried/], ['floating cannon', (s) => s.cannon(5, 1, 1000, 45), /floats/], ['coin in a wall', (s) => s.coin(1, 5), /coin is inside/], ['coin in the finish', (s) => s.coin(9, 3.5), /coin is in the finish/], ['chilli in spikes', (s) => s.spikes(1.5, 4, 1).chili(2, 3.7), /chilli is in the spikes/], ['block in the finish', (s) => s.box(9, 3.3, 0.4, 0.4), /inside the finish/]];
  let bad = 0;
  for (const [name, fn, want] of cases) { const e = make(fn), ok = want ? e.some((m) => want.test(m)) : !e.length; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${ok ? '' : ': ' + e.join('; ')}`); }
  process.exit(bad ? 1 : 0);
}
let bad = 0;
const defs = D.Levels.list();
for (const d of defs) for (const m of lint(D.Levels.spec(d.id))) { bad++; console.log(`FAIL  ${d.id} ${d.name}: ${m}`); }
for (const id of D.Worlds.allIds()) if (!D.Levels.get(id)) { bad++; console.log('FAIL  missing level ' + id); }
if (new Set(defs.map((d) => d.name)).size !== defs.length) { bad++; console.log('FAIL  two levels share a name'); }
console.log(bad ? `${bad} problem(s)` : `${defs.length} levels ok`);
process.exit(bad ? 1 : 0);
