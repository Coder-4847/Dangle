// Pre-rendered static level layer. Solid ground, pegs, ice and spikes are painted once into world-space tiles
// (all of them on the first frame of a one-screen level) and kept in an LRU cache with a memory cap. Also owns the
// sprites for moving platforms and crates. Paint splats are baked into the same tiles (splat.js).
window.Dangle = window.Dangle || {};

(function () {
  const K = () => Dangle.Kit;
  const TILE = 400;             // world units per tile
  const MARGIN = 2;             // tiles overlap by this much so no hairline seams show
  const MEM_CAP = 110e6;        // bytes of tile pixels kept
  const BEYOND = 700;           // ceilings and pillars are drawn this far past the stage, for tall windows

  // The one rule of the art: yellow rings are for grabbing. Used for pegs here and for hooks and wheels in draw-toys.js.
  function knob(g, x, y, r) {
    g.fillStyle = '#2a2950'; K().circle(g, x, y + 1.5, r + 2.5); g.fill();
    g.fillStyle = '#e08a00'; K().circle(g, x, y + 1, r - 1); g.fill();
    g.fillStyle = '#ffc93c'; K().circle(g, x, y - 1, r - 2); g.fill();
    g.fillStyle = '#2a2950'; K().circle(g, x, y, r * 0.42); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = r * 0.16; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 1, r * 0.68, Math.PI * 1.05, Math.PI * 1.5); g.stroke();
  }

  // ---- ground ---- everything below is drawn in block-local coordinates: (0, 0) is the top-left corner.
  const EDGE = {
    drip(g, w, c) { scallop(g, w, c, 15, 34, 9); },
    bunting(g, w, c) {
      g.fillStyle = c; g.fillRect(0, 0, w, 13);
      const n = Math.max(1, Math.round(w / 34)), k = w / n;
      for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff5d8f'; g.beginPath(); g.moveTo(i * k + 3, 12); g.lineTo((i + 1) * k - 3, 12); g.lineTo((i + 0.5) * k, 32); g.fill(); }
    },
    rock(g, w, c) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0);
      const n = Math.max(2, Math.round(w / 26));
      for (let i = n; i >= 0; i--) g.lineTo((i / n) * w, 13 + ((i * 7) % 5) * 2.6);
      g.closePath(); g.fill();
    },
    stripes(g, w, c) {
      g.fillStyle = c; g.fillRect(0, 0, w, 17);
      g.fillStyle = '#212c34'; for (let x = -20; x < w + 20; x += 36) { g.beginPath(); g.moveTo(x, 17); g.lineTo(x + 17, 0); g.lineTo(x + 35, 0); g.lineTo(x + 18, 17); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, w, 4);
    },
    planks(g, w, c) {
      g.fillStyle = c; g.fillRect(0, 0, w, 20);
      g.fillStyle = K().shade(c, 0.35); g.fillRect(0, 0, w, 5);
      g.fillStyle = K().shade(c, -0.32); for (let x = 74; x < w - 20; x += 74) g.fillRect(x, 0, 4, 20);
    },
    neon(g, w, c) { g.fillStyle = c; g.globalAlpha = 0.22; g.fillRect(0, 0, w, 24); g.globalAlpha = 1; g.fillRect(0, 0, w, 8); g.fillStyle = '#ffffff'; g.globalAlpha = 0.7; g.fillRect(0, 0, w, 3); g.globalAlpha = 1; },
  };
  function scallop(g, w, c, y, step, deep) {
    const n = Math.max(1, Math.round(w / step)), k = w / n;
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, y);
    for (let i = n - 1; i >= 0; i--) g.quadraticCurveTo((i + 0.5) * k, y + deep * (1.4 + ((i * 5) % 4) * 0.5), i * k, y);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(0, 0, w, 4);
  }

  // A quiet pattern inside the ground, so big pillars aren't dead flat areas.
  function filling(g, w, h, t, r) {
    const lite = K().shade(t.ground[0], t.dark ? 0.09 : 0.08), deep = K().shade(t.ground[0], -0.14);
    if (h < 90 || w < 90) return;
    if (t.edge === 'planks') { g.fillStyle = deep; for (let x = 46; x < w; x += 58) g.fillRect(x, 0, 5, h); g.fillStyle = lite; for (let x = 20; x < w; x += 58) for (let y = 60; y < h; y += 150) g.fillRect(x, y + ((x * 7) % 60), 6, 40); return; }
    if (t.edge === 'stripes') { g.strokeStyle = deep; g.lineWidth = 5; for (let y = 24; y < h; y += 118) g.strokeRect(16, y, w - 32, 100); g.fillStyle = lite; for (let y = 24; y < h; y += 118) for (const [x, q] of [[28, 12], [w - 28, 12], [28, 88], [w - 28, 88]]) { K().circle(g, x, y + q, 4.5); g.fill(); } return; }
    if (t.dark) { g.fillStyle = '#ffd670'; for (let y = 54; y < h; y += 48) for (let x = 26; x < w - 30; x += 42) if (r() < 0.32) { g.globalAlpha = 0.16 + r() * 0.3; g.fillRect(x, y, 17, 22); } g.globalAlpha = 1; return; }
    if (t.edge === 'rock') { g.fillStyle = lite; for (let y = 60; y < h; y += 74) { g.fillRect(0, y, w, 10); g.fillRect(0, y + 22, w, 4); } return; }
    for (let i = 0, n = Math.round(w * h / 15000); i < n; i++) {
      const x = 24 + r() * (w - 60), y = 56 + r() * (h - 70), s = 9 + r() * 17;
      g.fillStyle = i % 2 ? lite : deep; g.beginPath(); g.roundRect(x, y, s * 1.7, s, s / 2); g.fill();
    }
  }

  function paintBlock(g, s, t) {
    const { w, h } = s, r = K().rng(s.seed);
    g.save(); g.translate(s.cx, s.cy); g.rotate(s.angle); g.translate(-w / 2, -h / 2 );
    const R = Math.min(s.kind === 'helper' ? h / 2 : 13, w / 2, h / 2);
    const shape = (dy) => { g.beginPath(); g.roundRect(0, dy, w, h, R); };
    if (s.kind === 'helper' && Math.abs(w - h) < 2) { knob(g, w / 2, h / 2, w / 2); g.restore(); return; }
    if (s.kind === 'helper') {                                                     // a bar: a long yellow handle
      g.fillStyle = '#8a4a00'; shape(4); g.fill(); g.fillStyle = '#ffc21a'; shape(0); g.fill();
      g.fillStyle = '#ffe07a'; g.beginPath(); g.roundRect(8, 5, w - 16, h * 0.3, 6); g.fill(); g.restore(); return;
    }
    if (s.kind === 'ice') {
      g.fillStyle = t.ice[1]; shape(7); g.fill(); g.fillStyle = t.ice[0]; shape(0); g.fill();
      g.save(); shape(0); g.clip();
      g.fillStyle = K().mix(t.ice[0], t.ice[1], 0.45);
      const m = Math.max(w, h); for (let x = 26; x < m + h; x += 84) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x + 26 - h, h); g.lineTo(x - h, h); g.fill(); g.beginPath(); g.moveTo(x + 36, 0); g.lineTo(x + 43, 0); g.lineTo(x + 43 - h, h); g.lineTo(x + 36 - h, h); g.fill(); }
      if (w > h) scallop(g, w, '#ffffff', 9, 30, 6); else { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 9); }
      g.restore(); g.restore(); return;
    }
    if (s.kind === 'noGrab') {                                                    // greased metal: nothing to hold on to
      g.fillStyle = '#5c6472'; shape(7); g.fill(); g.fillStyle = '#aeb8c6'; shape(0); g.fill();
      g.save(); shape(0); g.clip(); g.fillStyle = '#c9d2de'; g.fillRect(w * 0.16, 0, w * 0.2, h); g.fillStyle = '#ffffff'; g.fillRect(w * 0.22, 0, w * 0.06, h);
      g.fillStyle = '#97a2b2'; g.fillRect(w * 0.8, 0, w * 0.2, h); g.restore(); g.restore(); return;
    }
    if (s.kind === 'trampoline') {
      g.fillStyle = '#2a2950'; for (const x of [w * 0.14, w * 0.5, w * 0.86]) { g.fillRect(x - 5, h * 0.4, 10, h * 0.6); }
      g.fillStyle = K().shade(t.accent, -0.3); g.beginPath(); g.roundRect(0, 5, w, h * 0.55, 8); g.fill();
      g.fillStyle = t.accent; g.beginPath(); g.roundRect(0, 0, w, h * 0.5, 8); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)'; for (let x = 12; x < w - 16; x += 30) { g.beginPath(); g.roundRect(x, 3, 16, 5, 2.5); g.fill(); }
      g.restore(); return;
    }
    if (!s.sunk) { g.fillStyle = t.ground[1]; shape(9); g.fill(); }                // underside lip on floating slabs
    g.fillStyle = t.ground[0]; shape(0); g.fill();
    g.save(); shape(0); g.clip();
    filling(g, w, h, t, r);
    g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(w - Math.min(14, w * 0.12), 0, 20, h);
    if (!s.hung) (EDGE[t.edge] || EDGE.drip)(g, w, t.top);
    g.restore(); g.restore();
  }

  // ---- spikes ---- a dark base strip with two-tone teeth, pointing out of whatever they grow on.
  function paintSpikes(g, h, t) {
    const up = h.dir === 'up' || !h.dir, down = h.dir === 'down', len = up || down ? h.w : h.h;
    g.save();
    if (up) g.translate(h.x, h.y + h.h); else if (down) { g.translate(h.x + h.w, h.y); g.rotate(Math.PI); } else if (h.dir === 'left') { g.translate(h.x + h.w, h.y + h.h); g.rotate(-Math.PI / 2); } else { g.translate(h.x, h.y); g.rotate(Math.PI / 2); }
    const n = Math.max(1, Math.round(len / 25)), k = len / n;
    const dk = K().shade(t.hazard, -0.3);
    for (let i = 0; i < n; i++) {
      const x = i * k, tip = -27 + ((i * 3) % 2) * 3;
      g.fillStyle = t.hazard; g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + k / 2, tip); g.lineTo(x + k - 1, 0); g.fill();
      g.fillStyle = dk; g.beginPath(); g.moveTo(x + k * 0.55, 0); g.lineTo(x + k / 2, tip); g.lineTo(x + k - 1, 0); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(x + k * 0.41, tip * 0.7); g.lineTo(x + k / 2, tip); g.lineTo(x + k * 0.56, tip * 0.7); g.fill();
    }
    g.fillStyle = dk; g.beginPath(); g.roundRect(0, -5, len, 9, 4); g.fill();
    g.restore();
  }

  // still: a picture of the level (no paint splats).
  // res: tile pixels per world unit (the camera's scale times the screen's pixel density).
  function build(W, themeId, res, still) {
    const theme = Dangle.Themes.get(themeId), H = W.level ? W.level.spec.h : Infinity, shapes = [], spikes = [];
    let seed = 7;
    for (const b of W.drawables) {
      if (!b.isStatic || b.dg.mover || b.dg.toy || b.dg.kind === 'wall') continue;
      let { w, h } = b.dg.size, cy = b.position.y;
      const s = { kind: b.dg.kind, seed: seed += 97, cx: b.position.x, angle: b.angle };
      const top = cy - h / 2, sunk = !b.angle && cy + h / 2 > H, hung = !b.angle && top <= 0 && !sunk && isFinite(H);
      if (sunk) { h += BEYOND; cy += BEYOND / 2; } else if (hung) { h += BEYOND; cy -= BEYOND / 2; }
      const rx = (Math.abs(Math.cos(b.angle)) * w + Math.abs(Math.sin(b.angle)) * h) / 2 + 6, ry = (Math.abs(Math.sin(b.angle)) * w + Math.abs(Math.cos(b.angle)) * h) / 2 + 12;
      shapes.push(Object.assign(s, { w, h, cy, sunk, hung, bbox: { x0: s.cx - rx, y0: cy - ry, x1: s.cx + rx, y1: cy + ry } }));
    }
    if (W.level) for (const h of W.level.hazards) if (h.type === 'spikes') {
      const d = h.dir === 'left' || h.dir === 'right', hh = d && h.y + h.h > H - 5 ? h.h + BEYOND : h.h;
      spikes.push({ h: Object.assign({}, h, { h: hh }), bbox: { x0: h.x - 8, y0: h.y - 8, x1: h.x + h.w + 8, y1: h.y + hh + 8 } });
    }
    return { theme, themeId, shapes, spikes, res: Math.min(2.6, Math.max(0.2, res)), tiles: new Map(), bytes: 0, rendered: 0, sprites: new Map(), stains: Dangle.Splat && !still ? Dangle.Splat.begin(W.level ? W.level.id : 'none') : [] };
  }

  const hits = (bb, x0, y0, x1, y1) => bb.x1 > x0 && bb.x0 < x1 && bb.y1 > y0 && bb.y0 < y1;
  function paint(g, L, x0, y0, x1, y1) {
    for (const s of L.spikes) if (hits(s.bbox, x0, y0, x1, y1)) paintSpikes(g, s.h, L.theme);
    for (const s of L.shapes) if (hits(s.bbox, x0, y0, x1, y1)) paintBlock(g, s, L.theme);
  }

  // Bake a paint splat into every tile it touches ('source-atop': it sticks to solid pixels only).
  function stain(L, s) {
    const reach = s.r * 2.4 + (s.drip || 0);
    for (const tile of L.tiles.values()) {
      if (!tile || s.x + reach < tile.x0 || s.x - reach > tile.x0 + tile.size || s.y + reach < tile.y0 || s.y - reach > tile.y0 + tile.size) continue;
      const g = tile.canvas.getContext('2d');
      g.globalCompositeOperation = 'source-atop'; Dangle.Splat.paint(g, s); g.globalCompositeOperation = 'source-over';
    }
  }

  function renderTile(L, i, j) {
    const x0 = i * TILE - MARGIN, y0 = j * TILE - MARGIN, size = TILE + 2 * MARGIN;
    if (![...L.shapes, ...L.spikes].some((s) => hits(s.bbox, x0, y0, x0 + size, y0 + size))) return null;
    const canvas = document.createElement('canvas'), px = Math.ceil(size * L.res);
    canvas.width = canvas.height = px;
    const g = canvas.getContext('2d'), k = px / size;
    g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    paint(g, L, x0, y0, x0 + size, y0 + size);
    g.globalCompositeOperation = 'source-atop';
    for (const s of L.stains) if (s.x > x0 - 90 && s.x < x0 + size + 90 && s.y > y0 - 90 && s.y < y0 + size + 90) Dangle.Splat.paint(g, s);
    L.rendered++;
    return { canvas, x0, y0, size, bytes: px * px * 4 };
  }

  // Draw the tiles covering the view (a world rect). Missing ones are painted on the spot; just outside the view, one
  // a frame is painted ahead of time so a scrolling level never has to paint many at once.
  function draw(ctx, L, vx0, vy0, vx1, vy1) {
    let ahead = 1;
    const i0 = Math.floor(vx0 / TILE), i1 = Math.floor(vx1 / TILE), j0 = Math.floor(vy0 / TILE), j1 = Math.floor(vy1 / TILE);
    for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) {
      const visible = i >= i0 && i <= i1 && j >= j0 && j <= j1, k = i * 4096 + j;
      let tile = L.tiles.get(k);
      if (tile === undefined) {
        if (!visible && ahead-- <= 0) continue;
        tile = renderTile(L, i, j);
        L.tiles.set(k, tile);
        if (tile) L.bytes += tile.bytes;
      }
      if (visible && tile) { tile.used = ++L.rendered; ctx.drawImage(tile.canvas, tile.x0, tile.y0, tile.size, tile.size); }
    }
    if (L.bytes > MEM_CAP) {
      const old = [...L.tiles].filter(([, t]) => t).sort((a, b) => (a[1].used || 0) - (b[1].used || 0));
      for (const [k, t] of old) { if (L.bytes <= MEM_CAP * 0.8) break; L.bytes -= t.bytes; t.canvas.width = t.canvas.height = 0; L.tiles.delete(k); }
    }
  }

  function dispose(L) {
    if (!L) return;
    for (const t of L.tiles.values()) if (t) t.canvas.width = t.canvas.height = 0;
    for (const s of L.sprites.values()) s.canvas.width = s.canvas.height = 0;
    L.tiles.clear(); L.sprites.clear(); L.bytes = 0;
  }

  // Sprite for a moving platform or crate (built once per body, drawn at its pose).
  function spriteFor(L, body) {
    let s = L.sprites.get(body.id);
    if (s) return s;
    const { w, h } = body.dg.size, pad = 14;
    s = K().sprite(w + 2 * pad, h + 2 * pad, L.res, (g) => {
      g.translate(pad, pad);
      if (body.dg.kind === 'crate') {
        g.fillStyle = '#9a5a22'; g.beginPath(); g.roundRect(0, 4, w, h, 8); g.fill(); g.fillStyle = '#e09a4a'; g.beginPath(); g.roundRect(0, 0, w, h, 8); g.fill();
        g.strokeStyle = '#b8712d'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(12, h - 12); g.lineTo(w - 12, 12); g.stroke(); g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      } else paintBlock(g, { kind: body.dg.kind, seed: 5, cx: w / 2, cy: h / 2, angle: 0, w, h }, L.theme);
    });
    s.pad = pad;
    L.sprites.set(body.id, s);
    return s;
  }

  Dangle.LevelLayer = { build, draw, stain, dispose, spriteFor, knob, TILE };
})();
