// Stage builder: hand-placed levels call these helpers to fill a plain-data spec. No Matter, no DOM, no randomness,
// so tools can inspect specs under node. All distances are in REACH units (one full arm). A stage is one screen:
// x runs 0..W (10.67 on a normal screen), y runs 0 (top) .. H (6, the bottom edge; below that you're gone).
window.Dangle = window.Dangle || {};

(function () {
  const cfg = () => Dangle.config;

  // Corner points of a block spec (handles the optional rotation about its centre).
  function blockPoly(bl) {
    const cx = bl.x + bl.w / 2, cy = bl.y + bl.h / 2;
    const pts = [[-bl.w / 2, -bl.h / 2], [bl.w / 2, -bl.h / 2], [bl.w / 2, bl.h / 2], [-bl.w / 2, bl.h / 2]];
    const cos = Math.cos(bl.angle || 0), sin = Math.sin(bl.angle || 0);
    return pts.map(([px, py]) => ({ x: cx + px * cos - py * sin, y: cy + px * sin + py * cos }));
  }

  function create(def) {
    const c = cfg(), R = c.REACH;
    const at = (u) => Math.round(u * R);
    const W = def.w ? at(def.w) : c.STAGE_W, H = def.h ? at(def.h) : c.STAGE_H;
    const spec = {
      id: def.id, name: def.name, theme: def.theme, w: W, h: H,
      blocks: [], movers: [], ropes: [], crates: [], hazards: [], trampolines: [], winds: [], toys: [], coin: null, chilies: [], balls: [], bird: def.bird !== false, party: null, hints: def.hints || [],
      checkpoints: [], spawns: [], goal: null, bounds: { minX: 0, maxX: W, minY: 0, maxY: H }, killY: H + 45,
    };
    const spawnsAt = (x, y, n) => Array.from({ length: n || 4 }, (_, i) => ({ x: at(x) + (i - 1.5) * 52, y: at(y) - c.HEAD_RADIUS - 4 }));
    const toy = (kind, d) => { spec.toys.push(Object.assign({ kind }, d)); };
    const s = {
      R, spec, W: W / R, H: H / R,
      // ---- solid things ----
      box(x, y, w, h, kind, angle) {
        const bl = { x: at(x), y: at(y), w: at(w), h: at(h), kind: kind || 'ground' };
        if (angle) bl.angle = angle;
        spec.blocks.push(bl);
        return s;
      },
      // An island or pillar that runs down off the bottom of the screen.
      land(x, y, w, kind) { return s.box(x, y, w, s.H + 0.6 - y, kind); },
      ice(x, y, w, h, angle) { return s.box(x, y, w, h, 'ice', angle); },
      slick(x, y, w, h) { return s.box(x, y, w, h, 'noGrab'); },
      peg(x, y, size) { const z = size || 42; spec.blocks.push({ x: at(x) - z / 2, y: at(y) - z / 2, w: z, h: z, kind: 'helper' }); return s; },
      bar(x, y, w) { spec.blocks.push({ x: at(x), y: at(y) - 14, w: at(w), h: 28, kind: 'helper' }); return s; },
      mover(x, y, w, h, dx, dy, period, phase, dwell) {
        spec.movers.push({ x: at(x), y: at(y), w: at(w), h: at(h), dx: at(dx), dy: at(dy), period, phase: phase || 0, dwell: dwell || 0.1, kind: 'ground' }); return s;
      },
      rope(x, y, len) { const n = Math.max(3, Math.round(at(len) / 33)); spec.ropes.push({ x: at(x), y: at(y), n, spacing: 33, mass: 1.2 }); return s; },
      crate(x, y, size, mass) { const z = size || 52; spec.crates.push({ x: at(x), y: at(y) - z / 2 - 1, size: z, mass: mass || 5 }); return s; },
      bouncer(x, y, w) { spec.trampolines.push({ x: at(x), y: at(y) - 26, w: at(w), h: 26 }); return s; },
      wind(x, y, w, h, ax, ay) { spec.winds.push({ x: at(x), y: at(y), w: at(w), h: at(h), ax: ax || 0, ay: ay === undefined ? -c.WIND_LIFT * c.GRAVITY : ay }); return s; },
      // ---- deadly things ---- side: which way the points face
      spikes(x, y, w, side) {
        const t = 24, d = side || 'up';
        const r = d === 'up' ? { x: at(x), y: at(y) - t, w: at(w), h: t } : d === 'down' ? { x: at(x), y: at(y), w: at(w), h: t }
          : d === 'left' ? { x: at(x) - t, y: at(y), w: t, h: at(w) } : { x: at(x), y: at(y), w: t, h: at(w) };
        spec.hazards.push(Object.assign({ type: 'spikes', dir: d }, r)); return s;
      },
      // A prickly pillar rising from below: deadly on top and on both sides.
      pit(x, y, w) {
        s.land(x, y, w).spikes(x + 0.03, y, w - 0.06);
        return s.spikes(x, y + 0.05, s.H - y, 'left').spikes(x + w, y + 0.05, s.H - y, 'right');
      },
      // Thorns on the inner sides of the start and finish pillars, out of reach of anyone hanging from the edge.
      thorns() {
        const [a, b] = [spec.blocks[0], spec.blocks[1]].sort((u, v) => u.x - v.x), low = 1.4 * R;
        for (const [bl, d] of [[a, 'right'], [b, 'left']]) {
          const h = H + 30 - bl.y - low;
          if (h > 20 && bl.y + bl.h > H) spec.hazards.push({ type: 'spikes', dir: d, x: d === 'right' ? bl.x + bl.w : bl.x - 24, y: bl.y + low, w: 24, h });
        }
        return s;
      },
      // ---- toys (physics/toys.js) ----
      hook(x, y, len, amp, period, phase) { toy('hook', { x: at(x), y: at(y), len: at(len), amp, period, phase }); return s; },
      wheel(x, y, r, n, speed, phase) { toy('wheel', { x: at(x), y: at(y), r: at(r), n, speed, phase }); return s; },
      crumble(x, y, w, h) { toy('crumble', { x: at(x), y: at(y), w: at(w), h: at(h || 0.3) }); return s; },
      belt(x, y, w, v, h) { toy('belt', { x: at(x), y: at(y), w: at(w), h: at(h || 0.34), v }); return s; },
      balloon(x, y, top) { toy('balloon', { x: at(x), y: at(y), top: at(top === undefined ? 0.4 : top) }); return s; },
      // angles in degrees: 0 = right, 90 = straight up. a1 makes it sweep between the two.
      cannon(x, y, power, a0, a1, period) {
        const rad = (a) => -a * Math.PI / 180;
        toy('cannon', { x: at(x), y: at(y), power, a0: rad(a0), a1: a1 === undefined ? rad(a0) : rad(a1), period }); return s;
      },
      train(y, w, n, gap, speed, phase) { toy('train', { x0: at(-1.4 - w), x1: W + at(1.4 + w), y: at(y), w: at(w), h: at(0.42), n, gap: at(gap), speed, phase }); return s; },
      // ---- people ----
      spawn(x, y) { spec.spawns = spawnsAt(x, y); return s; },
      // ---- treats ----
      coin(x, y) { spec.coin = { x: at(x), y: at(y) }; return s; },
      chili(x, y) { spec.chilies.push({ x: at(x), y: at(y) }); return s; },
      ball(x, y, r, mass) { spec.balls.push({ x: at(x), y: at(y), r, mass }); return s; },
      // A cannon on the start pillar: everybody waits to its left (in two rows if it's tight), not inside it.
      settle() {
        const sp = spec.spawns, gun = spec.toys.find((t) => t.kind === 'cannon' && sp.some((q) => Math.abs(q.x - t.x) < 110 && Math.abs(q.y - t.y) < 110));
        if (!gun) return s;
        const x0 = c.HEAD_RADIUS + 10, room = gun.x - 72 - x0, two = room < 132, y = sp[0].y;
        sp.forEach((q, i) => { q.x = Math.round(x0 + (two ? (i % 2) * Math.min(52, room) : i * Math.min(52, room / 3))); q.y = y - (two && i > 1 ? 50 : 0); });
        return s;
      },
      // Start and finish: a pillar each by default (h: a floating slab that thick instead).
      start(x, y, w, h) { if (h) s.box(x, y, w, h); else s.land(x, y, w); return s.spawn(Math.max(x, 0) + (x + w - Math.max(x, 0)) / 2, y); },
      goal(x, y, w, h) { if (h) s.box(x, y, w, h); else s.land(x, y, w); return s.zone(x, y, w); },
      zone(x, y, w) {
        const x0 = Math.max(0.05, x + 0.12), x1 = Math.min(s.W - 0.05, x + w - 0.12);
        spec.goal = { x: at(x0), y: at(y) - at(1.15), w: at(x1) - at(x0), h: at(1.15) }; return s;
      },
      checkpoint(x, y) { spec.checkpoints.push({ x: at(x), y: at(y), w: at(0.7), h: at(1.8), spawns: spawnsAt(x, y) }); return s; },
    };
    return s;
  }

  Dangle.Builder = { create, blockPoly };
})();
