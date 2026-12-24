// Paint splats: a death bursts into drops of the player's colour. Drops fly, and wherever one lands it leaves a
// stain that is baked into the level's pre-rendered tiles, so the level fills up with your failures (for free: no
// per-frame cost). Stains are remembered per level id, so they survive a restart. Cosmetic only: reads physics.
window.Dangle = window.Dangle || {};

(function () {
  const MAX_DROPS = 160;
  const MAX_STAINS = 420;
  const GRAV = 1500;
  const drops = [];
  for (let i = 0; i < MAX_DROPS; i++) drops.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, r: 0, t: 0, color: '' });
  let next = 0;
  let levelId = null;
  let stains = [];
  const hit = { x: 0, y: 0, nx: 0, ny: 0, dist: 0 };

  // Called when a level is built. A different level starts clean; the same one keeps its paint.
  function begin(id) {
    if (id !== levelId) { levelId = id; stains = []; }
    for (const d of drops) d.on = false;
    return stains;
  }

  function burst(x, y, color, up) {
    for (let i = 0; i < 34; i++) {
      const d = drops[next];
      next = (next + 1) % MAX_DROPS;
      const a = up ? -Math.PI / 2 + (Math.random() - 0.5) * 1.1 : Math.random() * Math.PI * 2;
      const v = up ? 700 + Math.random() * 750 : 150 + Math.random() * 620;
      d.on = true; d.t = 0; d.x = x; d.y = y; d.color = color;
      d.vx = Math.cos(a) * v; d.vy = Math.sin(a) * v - (up ? 0 : 160);
      d.r = 3 + Math.random() * Math.random() * 11;
    }
  }

  function consume(W) {
    if (!W.level) return;
    for (const e of W.level.events) {
      if (e.type !== 'death') continue;
      const p = W.players[e.player];
      const color = p && p.look ? p.look.body : '#f2a03d';
      if (e.cause === 'fell') {                       // splash back up from the bottom edge of the view
        const v = Dangle.Camera.view;
        burst(e.x, Math.min(e.y, v.y1 + 10), color, true);
      } else burst(e.x, e.y, color, false);
    }
  }

  function update(W, layer, dt) {
    const solids = W.drawables;
    for (const d of drops) {
      if (!d.on) continue;
      d.t += dt;
      d.vy += GRAV * dt;
      const steps = Math.max(1, Math.ceil(Math.hypot(d.vx, d.vy) * dt / 14));    // never skip over a thin beam
      for (let s = 0; s < steps && d.on; s++) {
        d.x += d.vx * dt / steps; d.y += d.vy * dt / steps;
        for (let i = 0; i < solids.length; i++) {
          const b = solids[i];
          if (!b.isStatic || b.dg.mover) continue;
          const bb = b.bounds;
          if (d.x < bb.min.x - 2 || d.x > bb.max.x + 2 || d.y < bb.min.y - 2 || d.y > bb.max.y + 2) continue;
          Dangle.Grab.closest(b, d.x, d.y, hit);
          if (hit.dist > 2) continue;
          d.on = false;
          stain(layer, { x: hit.x, y: hit.y, r: d.r * 1.7 + 2, color: d.color, seed: Math.random() * 1000, drip: Math.random() < 0.45 ? d.r * (1.5 + Math.random() * 3) : 0 });
          break;
        }
      }
      if (d.t > 3) d.on = false;
    }
  }

  function stain(layer, s) {
    if (stains.length >= MAX_STAINS) stains.shift();
    stains.push(s);
    Dangle.LevelLayer.stain(layer, s);
  }

  // One stain: a blob, satellites and maybe a drip. The caller clips it to solid pixels ('source-atop').
  function paint(g, s) {
    g.fillStyle = s.color;
    g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 5; k++) {
      const a = s.seed + k * 1.26, d = s.r * (0.9 + 0.35 * Math.sin(s.seed * 3 + k * 7)), r = s.r * (0.28 + 0.2 * Math.sin(s.seed + k * 5));
      g.beginPath(); g.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, Math.abs(r), 0, Math.PI * 2); g.fill();
    }
    if (s.drip) {
      g.strokeStyle = s.color; g.lineCap = 'round'; g.lineWidth = Math.max(3, s.r * 0.45);
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y + s.r + s.drip); g.stroke();
    }
  }

  function draw(ctx) {
    for (const d of drops) {
      if (!d.on) continue;
      const v = Math.hypot(d.vx, d.vy), k = Math.min(0.03, 14 / (v + 1));
      ctx.strokeStyle = d.color; ctx.lineCap = 'round'; ctx.lineWidth = d.r * 2;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.vx * k, d.y - d.vy * k); ctx.stroke();
    }
  }

  function count() { return stains.length; }
  Dangle.Splat = { begin, consume, update, draw, paint, count };
})();
