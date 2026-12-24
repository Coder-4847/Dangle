// Design aid: a contact sheet of plain level diagrams, with the solver's route drawn in.
//   node tools/level-sheet.js out.png [world | level id ...] [--no-toys]   (--no-toys: how it can be done without the toys)
const T = require('./solver.js'), D = T.D, R = D.config.REACH;
const { chromium } = require('playwright');
const bare = process.argv.includes('--no-toys'), out = process.argv[2], want = process.argv.slice(3).filter((a) => a !== '--no-toys');
const ids = D.Worlds.allIds().filter((id) => !want.length || want.includes(id) || want.includes(String(D.Worlds.parse(id).w)));
const sols = bare ? {} : T.readAll();
if (bare) for (const id of ids) { D.Levels.spec(id).toys.length = 0; const r = T.solve(id, 4); if (r.ok) sols[id] = { time: r.time, tries: r.tries, moves: r.moves }; }
const COL = { ground: '#3b3a6b', ice: '#8fd0f0', noGrab: '#111', helper: '#e0a800' };
const cells = ids.map((id) => {
  const s = D.Levels.spec(id), pts = [], W0 = T.fresh(id);
  if (sols[id]) T.replay(id, sols[id].moves, (W) => pts.push(`${W.players[0].head.position.x | 0},${W.players[0].head.position.y | 0}`));
  const rect = (b, c, a) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${c}" ${a ? `transform="rotate(${a * 57.2958} ${b.x + b.w / 2} ${b.y + b.h / 2})"` : ''}/>`;
  let g = `<rect width="${s.w}" height="${s.h}" fill="#ffe9c9"/>` + rect(s.goal, '#7be0b0');
  for (const z of s.winds) g += rect(z, '#ffffff');
  for (const b of s.blocks) g += rect(b, COL[b.kind], b.angle);
  for (const h of s.hazards) g += rect(h, '#ff2f55');
  for (const t of s.trampolines) g += rect(t, '#19b99a');
  for (const r of s.ropes) g += `<line x1="${r.x}" y1="${r.y}" x2="${r.x}" y2="${r.y + r.n * r.spacing}" stroke="#6b4a2f" stroke-width="8"/>`;
  for (const t of s.toys) {
    if (t.kind === 'hook') g += `<path d="M${t.x + Math.sin(-t.amp) * t.len},${t.y + Math.cos(t.amp) * t.len} A${t.len},${t.len} 0 0 0 ${t.x + Math.sin(t.amp) * t.len},${t.y + Math.cos(t.amp) * t.len}" fill="none" stroke="#a66" stroke-width="6"/>`;
    if (t.kind === 'wheel') g += `<circle cx="${t.x}" cy="${t.y}" r="${t.r}" fill="none" stroke="#a66" stroke-width="6"/>`;
    if (t.kind === 'crumble') g += rect(t, '#c9824a');
    if (t.kind === 'belt') g += rect(t, '#777') + `<text x="${t.x + t.w / 2}" y="${t.y - 8}" font-size="40">${t.v > 0 ? '&gt;' : '&lt;'}</text>`;
    if (t.kind === 'balloon') g += `<circle cx="${t.x}" cy="${t.y}" r="30" fill="#f26b8a"/><line x1="${t.x}" y1="${t.y}" x2="${t.x}" y2="${t.top}" stroke="#f26b8a" stroke-dasharray="8"/>`;
    if (t.kind === 'cannon') g += `<circle cx="${t.x}" cy="${t.y}" r="34" fill="#222"/>` + [t.a0, t.a1].map((a) => `<line x1="${t.x}" y1="${t.y}" x2="${t.x + Math.cos(a) * 110}" y2="${t.y + Math.sin(a) * 110}" stroke="#222" stroke-width="12"/>`).join('');
    if (t.kind === 'train') for (let i = 0; i < t.n; i++) g += rect({ x: t.x0 + i * t.gap, y: t.y, w: t.w, h: t.h }, '#8a5cf0');
  }
  for (const b of W0.dynamic) if (b.dg.kind === 'helper') g += `<circle cx="${b.position.x}" cy="${b.position.y}" r="19" fill="#e0a800"/>`;
  const p = s.spawns[0];
  g += `<circle cx="${p.x + 78}" cy="${p.y}" r="20" fill="#ff7a00"/><polyline points="${pts.join(' ')}" fill="none" stroke="#ff3d00" stroke-width="5" opacity=".75"/>`;
  return `<div><b>${id} ${s.name} ${sols[id] ? sols[id].time + 's / ' + sols[id].tries : 'UNSOLVED'}</b><svg viewBox="0 0 ${s.w} ${s.h}" width="470">${g}</svg></div>`;
});
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1450, height: 400 } });
  await p.setContent(`<style>body{font:14px sans-serif;margin:6px;display:flex;flex-wrap:wrap;gap:8px}b{display:block}</style>${cells.join('')}`);
  await p.screenshot({ path: out, fullPage: true }); await b.close();
})();
