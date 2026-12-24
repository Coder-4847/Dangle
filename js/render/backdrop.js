// Painted backdrops, one per world, for levels and menus alike: a sky, three silhouette layers and a few live touches
// (drifting clouds, a turning big wheel, stars, snow). Layers are painted once per window size into canvases, then
// slide past each other as the camera moves, so a frame costs a handful of image draws. Distant layers are painted at a
// lower resolution: cheaper, and slightly soft, which helps the playable ground stand out.
window.Dangle = window.Dangle || {};

(function () {
  const K = () => Dangle.Kit;
  const VW = 1600, VH = 900, OVER = 1.16;        // layers are a little wider than the view, for the parallax
  const cache = new Map();

  const hills = (g, r, base, h, step, c) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(-200, VH + 200);
    let x = -200; g.lineTo(x, base);
    while (x < VW * OVER + 200) { const w = step * (0.7 + r() * 0.7), k = h * (0.5 + r() * 0.7); g.bezierCurveTo(x + w * 0.3, base - k, x + w * 0.7, base - k, x + w, base - r() * h * 0.15); x += w; }
    g.lineTo(x, VH + 200); g.fill();
  };
  // One path, so it stays one shape when drawn see-through.
  const cloud = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); for (const [dx, dy, r] of [[0, 0, 34], [42, -20, 44], [92, -4, 36]]) { g.moveTo(x + (dx + r) * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); } g.roundRect(x - 34 * s, y + 2 * s, 162 * s, 33 * s, 16 * s); g.fill(); };
  const peaks = (g, r, base, h, step, c, cap) => {
    for (let x = -100; x < VW * OVER + 200; x += step * (0.7 + r() * 0.5)) {
      const k = h * (0.6 + r() * 0.5), w = k * 0.85;
      g.fillStyle = c; g.beginPath(); g.moveTo(x - w, VH + 100); g.lineTo(x - w, base); g.lineTo(x, base - k); g.lineTo(x + w, base); g.lineTo(x + w, VH + 100); g.fill();
      if (!cap) continue;
      g.fillStyle = cap; g.beginPath(); g.moveTo(x, base - k); g.lineTo(x + w * 0.3, base - k * 0.7); g.lineTo(x + w * 0.12, base - k * 0.76); g.lineTo(x, base - k * 0.66); g.lineTo(x - w * 0.14, base - k * 0.75); g.lineTo(x - w * 0.3, base - k * 0.7); g.fill();
    }
    g.fillStyle = c; g.fillRect(-100, base - 1, VW * 2, VH);
  };
  const mesas = (g, r, base, h, step, c, band) => {
    g.fillStyle = c; g.fillRect(-100, base, VW * 2, VH);
    for (let x = -150; x < VW * OVER + 100;) {
      const w = step * (0.45 + r() * 0.6), k = h * (0.45 + r() * 0.65), sl = 22 + r() * 20;
      g.fillStyle = c; g.beginPath(); g.moveTo(x - sl, base + 2); g.lineTo(x, base - k); g.lineTo(x + w, base - k); g.lineTo(x + w + sl, base + 2); g.fill();
      if (band) { g.fillStyle = band; g.fillRect(x + 4, base - k + 34, w - 8, 9); g.fillRect(x, base - k + 60, w, 5); }
      x += w + step * (0.35 + r() * 0.5);
    }
  };

  // Each world: [far, mid, near] painters. (g, rng, colours)
  const PAINT = {
    dunes: [(g, r, c) => hills(g, r, 640, 170, 560, c[0]), (g, r, c) => hills(g, r, 730, 170, 480, c[1]), (g, r, c) => {
      hills(g, r, 830, 130, 620, c[2]);
      g.strokeStyle = c[2]; g.lineCap = 'round';
      for (const x of [230, 1010, 1540]) { const h = 90 + r() * 70; g.lineWidth = 24; g.beginPath(); g.moveTo(x, 860); g.lineTo(x, 760 - h); g.stroke(); g.lineWidth = 17; g.beginPath(); g.moveTo(x, 745 - h * 0.2); g.lineTo(x + 44, 745 - h * 0.2); g.lineTo(x + 44, 700 - h * 0.4); g.moveTo(x, 765 - h * 0.1); g.lineTo(x - 40, 765 - h * 0.1); g.lineTo(x - 40, 735 - h * 0.3); g.stroke(); }
    }],
    fair: [(g, r, c) => hills(g, r, 700, 120, 600, c[0]), (g, r, c) => {
      g.fillStyle = c[1]; g.fillRect(-100, 770, VW * 2, 300);
      for (const [x, w, h] of [[60, 300, 200], [620, 220, 150], [1360, 340, 230]]) {              // big tops
        g.fillStyle = c[1]; g.fillRect(x, 780 - h * 0.45, w, h * 0.5);
        g.beginPath(); g.moveTo(x - 26, 780 - h * 0.42); g.quadraticCurveTo(x + w * 0.4, 780 - h * 0.6, x + w / 2, 780 - h); g.quadraticCurveTo(x + w * 0.6, 780 - h * 0.6, x + w + 26, 780 - h * 0.42); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.22)'; for (let k = 0; k < 3; k++) g.fillRect(x + w * (0.12 + k * 0.32), 780 - h * 0.42, w * 0.13, h * 0.5);
        g.strokeStyle = c[1]; g.lineWidth = 6; g.beginPath(); g.moveTo(x + w / 2, 784 - h); g.lineTo(x + w / 2, 740 - h); g.stroke(); g.fillStyle = c[1]; g.beginPath(); g.moveTo(x + w / 2, 740 - h); g.lineTo(x + w / 2 + 40, 752 - h); g.lineTo(x + w / 2, 766 - h); g.fill();
      }
    }, (g, r, c) => {
      hills(g, r, 860, 60, 700, c[2]);
      g.strokeStyle = c[2]; g.lineWidth = 5;                                                       // strings of flags
      for (const y of [96, 178]) for (let x = -60; x < VW * OVER; x += 480) {
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 240, y + 90, x + 480, y); g.stroke();
        for (let k = 1; k < 10; k++) { const u = k / 10, px = x + 480 * u, py = y + 180 * u * (1 - u); g.fillStyle = k % 2 ? 'rgba(255,255,255,0.65)' : c[2]; g.beginPath(); g.moveTo(px - 13, py); g.lineTo(px + 13, py); g.lineTo(px, py + 28); g.fill(); }
      }
    }],
    canyon: [(g, r, c) => mesas(g, r, 660, 330, 330, c[0], 'rgba(255,255,255,0.16)'), (g, r, c) => mesas(g, r, 770, 360, 420, c[1], 'rgba(120,30,30,0.12)'), (g, r, c) => mesas(g, r, 880, 200, 620, c[2], 'rgba(120,30,30,0.14)')],
    ice: [(g, r, c) => peaks(g, r, 700, 470, 360, c[0], '#ffffff'), (g, r, c) => peaks(g, r, 800, 400, 420, c[1], '#eefaff'), (g, r, c) => {
      hills(g, r, 850, 80, 560, c[2]);
      for (let x = 20; x < VW * OVER; x += 74 + r() * 150) { const h = 90 + r() * 80, y = 845; g.fillStyle = K().shade(c[2], -0.12); for (let k = 0; k < 3; k++) { const w = h * (0.42 - k * 0.09), t = y - h * (0.2 + k * 0.28); g.beginPath(); g.moveTo(x - w, t); g.lineTo(x, t - h * 0.42); g.lineTo(x + w, t); g.fill(); } g.fillRect(x - 5, y - h * 0.22, 10, 40); }
    }],
    factory: [(g, r, c) => {
      g.fillStyle = c[0]; g.fillRect(-100, 690, VW * 2, 400);
      for (let x = 0; x < VW * OVER; x += 190 + r() * 90) { const h = 230 + r() * 230; g.beginPath(); g.moveTo(x, 700); g.lineTo(x + 14, 690 - h); g.lineTo(x + 66, 690 - h); g.lineTo(x + 80, 700); g.fill(); g.fillRect(x + 6, 684 - h, 68, 20); }
    }, (g, r, c) => {
      g.fillStyle = c[1]; g.fillRect(-100, 780, VW * 2, 300);
      for (let x = -40; x < VW * OVER; x += 420) { for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 110, 790); g.lineTo(x + k * 110, 600); g.lineTo(x + k * 110 + 110, 665); g.lineTo(x + k * 110 + 110, 790); g.fill(); } g.save(); g.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 0; k < 6; k++) g.fillRect(x + 22 + k * 54, 706, 30, 40); g.restore(); g.fillStyle = c[1]; }
    }, (g, r, c) => {
      g.fillStyle = c[2]; g.fillRect(-100, 862, VW * 2, 200);
      g.strokeStyle = c[2]; g.lineWidth = 34; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-100, 70); g.lineTo(330, 70); g.lineTo(330, -60); g.moveTo(1900, 120); g.lineTo(1430, 120); g.lineTo(1430, -60); g.moveTo(1560, 120); g.lineTo(1560, 400); g.lineTo(1960, 400); g.stroke();
      g.fillStyle = K().shade(c[2], -0.1); for (const [x, y] of [[312, 24], [180, 52], [1412, 24], [1542, 230]]) g.fillRect(x - 4, y, 44, 18);
    }],
    sky: [(g, r, c) => { for (let i = 0; i < 9; i++) cloud(g, r() * VW * OVER, 180 + r() * 420, 1.1 + r() * 1.2, c[0]); }, (g, r, c) => {
      for (const [x, y, w] of [[240, 520, 190], [1180, 400, 240], [1640, 640, 170]]) {               // floating islands
        g.fillStyle = '#c4a8c9'; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.3, y + w * 0.35, x, y + w * 0.62); g.quadraticCurveTo(x + w * 0.35, y + w * 0.3, x + w / 2, y); g.fill();
        g.fillStyle = '#b5dfb2'; g.beginPath(); g.roundRect(x - w / 2 - 8, y - 16, w + 16, 32, 16); g.fill();
        g.beginPath(); g.arc(x - w * 0.18, y - 46, 28, 0, 7); g.arc(x - w * 0.02, y - 40, 22, 0, 7); g.fill(); g.fillStyle = '#c4a8c9'; g.fillRect(x - w * 0.14, y - 26, 8, 16);
      }
      for (let i = 0; i < 6; i++) cloud(g, r() * VW * OVER, 640 + r() * 120, 1.6 + r(), c[1]);
    }, (g, r, c) => { for (let x = -100; x < VW * OVER; x += 170) cloud(g, x, 850 + r() * 24, 2 + r() * 0.7, c[2]); }],
    cove: [(g, r, c) => { g.fillStyle = c[0]; for (const [x, w, h] of [[220, 420, 190], [1330, 520, 260]]) { g.beginPath(); g.moveTo(x - w / 2, 660); g.quadraticCurveTo(x - w * 0.2, 660 - h, x, 660 - h * 0.92); g.quadraticCurveTo(x + w * 0.22, 660 - h * 0.7, x + w / 2, 660); g.fill(); } g.fillRect(-100, 655, VW * 2, 500); }, (g, r, c) => {
      wave(g, 735, 13, 130, c[1]);
      const x = 760, y = 742; g.fillStyle = '#6bb7ba'; g.beginPath(); g.moveTo(x - 150, y - 56); g.lineTo(x + 170, y - 70); g.lineTo(x + 120, y + 26); g.lineTo(x - 110, y + 26); g.fill();   // a ship
      g.fillRect(x - 60, y - 280, 9, 230); g.fillRect(x + 50, y - 240, 9, 190);
      g.fillStyle = '#d9f3ea'; for (const [a, b, w, h] of [[-112, -262, 112, 84], [-122, -168, 132, 88], [6, -222, 98, 74], [0, -140, 112, 66]]) { g.beginPath(); g.moveTo(x + a, y + b); g.quadraticCurveTo(x + a + w / 2, y + b + 14, x + a + w, y + b); g.lineTo(x + a + w + 8, y + b + h); g.quadraticCurveTo(x + a + w / 2, y + b + h - 16, x + a - 8, y + b + h); g.fill(); }
      wave(g, 772, 11, 110, c[1]);
    }, (g, r, c) => {
      wave(g, 842, 15, 150, c[2]);
      for (const [x, d] of [[90, 1], [1610, -1]]) {                                                // palms leaning in
        g.strokeStyle = '#4aa3ad'; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 40 * d, 900); g.quadraticCurveTo(x, 700, x + 70 * d, 560); g.stroke();
        g.fillStyle = '#4aa3ad'; for (let k = 0; k < 6; k++) { g.save(); g.translate(x + 70 * d, 556); g.rotate(-2.9 + k * 0.62); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(80, -46, 158, 14); g.quadraticCurveTo(78, -4, 0, 0); g.fill(); g.restore(); }
      }
    }],
    night: [(g, r, c) => city(g, r, 640, 290, c[0], 0.35), (g, r, c) => city(g, r, 760, 350, c[1], 0.5), (g, r, c) => {
      hills(g, r, 880, 40, 700, c[2]);
      g.fillStyle = c[2]; g.fillRect(-100, 836, VW * 2, 14); for (let x = -60; x < VW * OVER; x += 130) { g.beginPath(); g.moveTo(x, 850); g.lineTo(x + 26, 850); g.lineTo(x + 40, 960); g.lineTo(x - 14, 960); g.fill(); }
    }],
  };
  function wave(g, y, a, l, c) { g.fillStyle = c; g.beginPath(); g.moveTo(-100, VH + 100); for (let x = -100; x < VW * OVER + 100; x += l) { g.lineTo(x, y); g.quadraticCurveTo(x + l / 2, y + a * 2, x + l, y); } g.lineTo(VW * OVER + 100, VH + 100); g.fill(); }
  function city(g, r, base, h, c, lit) {
    g.fillStyle = c; g.fillRect(-100, base, VW * 2, VH);
    for (let x = -60; x < VW * OVER + 60;) {
      const w = 70 + r() * 90, k = h * (0.35 + r() * 0.75);
      g.fillStyle = c; g.fillRect(x, base - k, w, k + 4);
      if (r() < 0.35) { g.fillRect(x + w / 2 - 3, base - k - 46, 6, 48); } else if (r() < 0.4) { g.beginPath(); g.moveTo(x, base - k); g.lineTo(x + w / 2, base - k - 36); g.lineTo(x + w, base - k); g.fill(); }
      for (let wy = base - k + 18; wy < base - 16; wy += 30) for (let wx = x + 13; wx < x + w - 18; wx += 24) if (r() < lit) { g.fillStyle = r() < 0.8 ? 'rgba(255,214,120,0.5)' : 'rgba(120,235,255,0.45)'; g.fillRect(wx, wy, 11, 15); }
      x += w + (r() < 0.3 ? 24 : 5);
    }
  }

  function build(id, viewW, viewH, dpr) {
    const t = Dangle.Themes.get(id), s = Math.max(viewW / VW, viewH / VH), res = s * Math.min(dpr, 1.5), rnd = K().rng(id.length * 911 + id.charCodeAt(0));
    const sky = K().sprite(8, VH, 0.5, (g) => { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, t.sky[0]); gr.addColorStop(0.85, t.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 8, VH); });
    const layers = PAINT[t.id].map((fn, i) => K().sprite(VW * OVER, VH + 40, res * [0.5, 0.7, 1][i], (g) => fn(g, rnd, t.layers))).map(measure);
    return { t, s, sky, layers };
  }
  function get(id, viewW, viewH, dpr) {
    const key = [Dangle.Themes.get(id).id, viewW, viewH, dpr].join();
    let b = cache.get(key);
    if (b) return b;
    b = build(id, viewW, viewH, dpr);
    if (cache.size >= 5) { const k = cache.keys().next().value, old = cache.get(k); for (const l of old.layers) l.canvas.width = l.canvas.height = 0; cache.delete(k); }
    cache.set(key, b);
    return b;
  }

  // px, py: how far the view has moved, roughly -1..1 (menus sway gently; levels follow the camera).
  // Where a layer starts (top) and from where it has no holes left (full), so covered pixels are never painted.
  // Looked up on a thumbnail of the layer.
  function measure(l) {
    const c = document.createElement('canvas'), w = 232, h = 118; c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(l.canvas, 0, 0, w, h);
    l.top = 0; l.full = l.h;
    let d; try { d = g.getImageData(0, 0, w, h).data; } catch (e) { return l; }                // never expected; just slower
    const row = (y, any) => { for (let x = 0; x < w; x++) { const a = d[(y * w + x) * 4 + 3]; if (any ? a > 0 : a < 250) return any; } return !any; };
    let y = 0; while (y < h && !row(y, true)) y++;
    l.top = Math.max(0, (y - 1) / h * l.h);
    y = h - 1; while (y >= 0 && row(y, false)) y--;
    l.full = Math.min(l.h, (y + 2) / h * l.h);
    return l;
  }
  function draw(ctx, id, viewW, viewH, dpr, px, py, time) {
    const b = get(id, viewW, viewH, dpr), t = b.t, s = b.s;
    const ox = (viewW - VW * s) / 2, oy = viewH - VH * s;                    // anchored to the bottom of the window
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cut = Math.min(1, Math.max(0, (oy + (b.layers[0].full + 60) * s) / viewH));       // the hills cover the rest
    ctx.drawImage(b.sky.canvas, 0, 0, b.sky.canvas.width, b.sky.canvas.height * cut, 0, 0, viewW, viewH * cut);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    live(ctx, t, time, px, 0);
    const spare = VW * (OVER - 1) / 2;
    b.layers.forEach((l, i) => {
      const k = [0.3, 0.6, 1][i];
      const y1 = i < 2 ? Math.min(l.h, b.layers[i + 1].full + 60) : l.h, q = l.canvas.height / l.h;       // hidden behind the next layer from there on
      ctx.drawImage(l.canvas, 0, l.top * q, l.canvas.width, (y1 - l.top) * q, -spare - px * spare * k, l.top - py * 26 * k, l.w, y1 - l.top);
      if (i < 2) live(ctx, t, time, px, i + 1);
    });
  }

  // For slow machines: the same picture, painted once and then simply copied (nothing in it moves any more).
  let still = null, stillKey = '';
  function drawStill(ctx, id, viewW, viewH, dpr) {
    const key = [id, viewW, viewH, dpr].join();
    if (key !== stillKey) {
      still = still || document.createElement('canvas'); still.width = ctx.canvas.width; still.height = ctx.canvas.height; stillKey = key;
      draw(still.getContext('2d', { alpha: false }), id, viewW, viewH, dpr, 0, 0, 3);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(still, 0, 0);
  }

  function live(g, t, time, px, slot) {
    if (slot === 0) {
      const sx = t.id === 'night' ? 1240 : 1130, sy = t.id === 'night' ? 190 : 250, sr = t.id === 'night' ? 84 : 128;
      if (t.id === 'night') {
        g.fillStyle = '#ffffff';
        for (let i = 0; i < 70; i++) { const x = (i * 397) % 1640, y = (i * 251) % 520; g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(time * 0.8 + i * 1.7)); g.fillRect(x, y, i % 5 ? 3 : 5, i % 5 ? 3 : 5); }
        g.globalAlpha = 1;
      }
      g.fillStyle = t.sun; g.globalAlpha = 0.28; K().circle(g, sx, sy, sr * 1.35 + Math.sin(time * 0.9) * 5); g.fill(); g.globalAlpha = 1; K().circle(g, sx, sy, sr); g.fill();
      if (t.id === 'night') { g.fillStyle = 'rgba(214,180,130,0.4)'; for (const [x, y, r] of [[-30, -18, 17], [24, 22, 22], [32, -36, 10]]) { K().circle(g, sx + x, sy + y, r); g.fill(); } }
      if (t.id !== 'sky' && t.id !== 'night') for (let i = 0; i < 4; i++) { const x = ((i * 470 + time * (7 + i * 3)) % 2000) - 220; g.globalAlpha = 0.5; cloud(g, x, 130 + (i % 2) * 110 + i * 14, 0.9 + (i % 3) * 0.25, '#ffffff'); g.globalAlpha = 1; }
    } else if (slot === 1) {
      if (t.id === 'fair') {                                                  // the big wheel
        const x = 1010 - px * 60, y = 520, r = 210, a = time * 0.12;
        g.strokeStyle = t.layers[1]; g.lineWidth = 16; g.beginPath(); g.moveTo(x - 100, 800); g.lineTo(x, y); g.lineTo(x + 100, 800); g.stroke();
        g.lineWidth = 11; K().circle(g, x, y, r); g.stroke(); g.lineWidth = 5; K().circle(g, x, y, r * 0.8); g.stroke();
        g.beginPath(); for (let k = 0; k < 10; k++) { const b = a + k * Math.PI / 5; g.moveTo(x, y); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.stroke();
        for (let k = 0; k < 10; k++) { const b = a + k * Math.PI / 5; g.fillStyle = k % 2 ? '#ff9db5' : '#ffe48a'; g.beginPath(); g.roundRect(x + Math.cos(b) * r - 18, y + Math.sin(b) * r, 36, 30, [4, 4, 14, 14]); g.fill(); }
      } else if (t.id === 'factory') for (let i = 0; i < 4; i++) { const u = (time * 0.09 + i * 0.27) % 1, x = 250 + i * 380; g.globalAlpha = 0.5 * (1 - u); g.fillStyle = '#ffffff'; K().circle(g, x + u * 90, 330 - u * 200, 26 + u * 60); g.fill(); g.globalAlpha = 1; }
    } else if (slot === 2) {
      if (t.id === 'factory') for (const [x, y, r, d] of [[180, 850, 120, 1], [1290, 860, 150, -1], [1080, 880, 90, 1.6]]) gear(g, x - px * 60, y, r, time * 0.3 * d, t.layers[2]);
      if (t.id === 'ice') { g.fillStyle = '#ffffff'; for (let i = 0; i < 46; i++) { const y = (i * 173 + time * (40 + (i % 5) * 14)) % 940 - 20, x = (i * 311 + Math.sin(time * 0.7 + i) * 30) % 1620; g.globalAlpha = 0.75; K().circle(g, x, y, 2.5 + (i % 3) * 1.6); g.fill(); } g.globalAlpha = 1; }
    }
  }
  function gear(g, x, y, r, a, c) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); for (let k = 0; k < 40; k++) { const q = k * Math.PI / 20, rr = k % 4 < 2 ? r : r * 0.84; g.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); } g.closePath(); g.arc(0, 0, r * 0.4, 0, Math.PI * 2, true); g.fill(); g.restore(); }

  Dangle.Backdrop = { draw, drawStill, cloud, gear };
})();
