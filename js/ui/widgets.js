// Menu drawing toolkit, in virtual 1280x720 coordinates: chunky rounded panels and buttons with a darker bottom lip,
// icons, keycaps, easing helpers. Screens compose these; nothing here knows about game state.
window.Dangle = window.Dangle || {};

(function () {
  const VW = 1280, VH = 720;
  const C = { ink: '#2a2950', cream: '#fff8ea', coral: '#ff6f61', yellow: '#ffc93c', teal: '#19b99a', blue: '#3d8bff', pink: '#ff5d8f', grey: '#a9a7c8', soft: '#6d6b99' };
  const shade = (c, a) => Dangle.Kit.shade(c, a);

  const ease = {
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  };
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  function approach(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }
  function round(g, x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill(); }

  // A card with an ink rim and a lip along the bottom.
  function panel(g, x, y, w, h, fill, opts) {
    const o = opts || {}, r = o.radius === undefined ? 26 : o.radius, lip = o.lip === undefined ? 9 : o.lip, rim = o.rim === undefined ? 5 : o.rim;
    if (rim) round(g, x - rim, y - rim, w + 2 * rim, h + 2 * rim + lip, r + rim, o.edge || C.ink);
    round(g, x, y, w, h + lip, r, o.under || shade(fill, -0.2));
    round(g, x, y, w, h, r, fill);
  }

  // ---- icons (centre x, y; size s) ----
  function lock(g, x, y, s, color) {
    g.save(); g.translate(x, y); g.scale(s / 30, s / 30);
    g.strokeStyle = g.fillStyle = color || C.ink; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -6, 8, Math.PI, 0); g.lineTo(8, 0); g.moveTo(-8, -6); g.lineTo(-8, 0); g.stroke();
    g.beginPath(); g.roundRect(-13, -4, 26, 20, 5); g.fill();
    g.restore();
  }
  function star(g, x, y, s, on, color) {
    const path = (r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
    path(s); g.lineJoin = 'round'; g.lineWidth = s * 0.55; g.strokeStyle = on ? C.ink : 'rgba(42,41,80,0.25)'; g.stroke();
    g.fillStyle = on ? color || C.yellow : 'rgba(255,255,255,0.35)'; g.lineWidth = s * 0.18; g.strokeStyle = g.fillStyle; g.stroke(); g.fill();
  }
  function check(g, x, y, s, color) {
    g.strokeStyle = color || C.teal; g.lineWidth = s * 0.42; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - s * 0.7, y); g.lineTo(x - s * 0.15, y + s * 0.5); g.lineTo(x + s * 0.8, y - s * 0.6); g.stroke();
  }
  function arrow(g, x, y, s, dir, color) {
    g.save(); g.translate(x, y); g.rotate(dir === 'left' ? Math.PI : dir === 'up' ? -Math.PI / 2 : dir === 'down' ? Math.PI / 2 : 0);
    g.fillStyle = g.strokeStyle = color || C.ink; g.lineJoin = 'round'; g.lineWidth = s * 0.4;
    g.beginPath(); g.moveTo(s * 0.7, 0); g.lineTo(-s * 0.5, -s * 0.75); g.lineTo(-s * 0.5, s * 0.75); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  function roundButton(g, x, y, r, color, f) {
    const s = 1 + 0.08 * (f || 0);
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = C.ink; g.beginPath(); g.arc(0, 3, r + 5, 0, 7); g.fill(); g.fillStyle = shade(color, -0.22); g.beginPath(); g.arc(0, 5, r, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.restore();
  }
  // Blue glove pointing right: the menu cursor.
  function cursor(g, x, y, t) {
    const s = Dangle.CharArt.gloveSprite(0, false, 3);
    g.save(); g.translate(x + Math.sin(t * 7) * 5, y); g.scale(1.9, 1.9); g.drawImage(s.canvas, -s.ox, -s.oy, s.w, s.h); g.restore();
  }
  // A key: a cream cap (or wider for words). Returns its width.
  function key(g, x, y, label, lit, size) {
    const s = size || 40, w = Math.max(s, Dangle.Type.measure(label, s * 0.5, true) + s * 0.56), dy = lit ? s * 0.08 : 0;
    round(g, x, y + s * 0.13, w, s, s * 0.26, C.ink); round(g, x, y + dy, w, s, s * 0.26, C.ink); round(g, x + 3, y + 3 + dy, w - 6, s - 6, s * 0.2, lit ? C.yellow : '#ffffff');
    const dot = label === ',' || label === '.';                       // a comma on its own is easy to miss
    Dangle.Type.plain(g, label, x + w / 2, y + s * (dot ? 0.7 : 0.68) + dy, s * (dot ? 1 : 0.5), C.ink, 'center', null, true);
    return w;
  }

  // A focusable button. it: { x, y, w, h, label, color, f (focus 0..1), size, locked }
  function button(g, it, t, opts) {
    const f = it.f || 0, col = it.locked ? '#b9b7cf' : it.color || C.yellow, s = 1 + 0.055 * f + 0.008 * f * Math.sin(t * 6), fs = it.size || 36;
    g.save(); g.translate(it.x + it.w / 2, it.y + it.h / 2); g.scale(s, s); g.translate(-it.w / 2, -it.h / 2);
    if (f > 0.02) { g.globalAlpha *= f; round(g, -11, -11, it.w + 22, it.h + 31, 36, '#ffffff'); g.globalAlpha /= f; }
    panel(g, 0, 0, it.w, it.h, col, { radius: 24 });
    g.globalAlpha *= 0.3; round(g, 12, 7, it.w - 24, 8, 4, '#ffffff'); g.globalAlpha /= 0.3;
    Dangle.Type.text(g, it.label, it.w / 2, it.h / 2 + fs * 0.33, fs, { align: 'center' });
    g.restore();
    if (f > 0.4 && !(opts && opts.noCursor)) cursor(g, it.x - 46, it.y + it.h / 2 + 3, t);
  }

  function slider(g, x, y, w, v, f, color) {
    round(g, x - 14, y - 14, w + 28, 28, 14, C.ink); round(g, x - 9, y - 9, w + 18, 18, 9, '#ffffff'); round(g, x - 9, y - 9, 18 + w * v, 18, 9, color || C.teal);
    g.fillStyle = C.ink; g.beginPath(); g.arc(x + w * v, y, 21 + 2 * f, 0, 7); g.fill(); g.fillStyle = C.yellow; g.beginPath(); g.arc(x + w * v, y, 15 + 2 * f, 0, 7); g.fill();
  }
  // on01: 0..1, eased by the caller.
  function toggle(g, x, y, on01, f) {
    const w = 92, h = 44;
    round(g, x, y - h / 2, w, h, h / 2, C.ink); round(g, x + 5, y - h / 2 + 5, w - 10, h - 10, h / 2, Dangle.Kit.mix('#cfcde0', C.teal, on01));
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + h / 2 + (w - h) * on01, y, h / 2 - 7 + f * 1.5, 0, 7); g.fill();
  }

  // Virtual-space transform for a canvas of viewW x viewH CSS px (letterboxed to 16:9): {s, ox, oy}.
  function fit(viewW, viewH, out) {
    const s = Math.min(viewW / VW, viewH / VH);
    out.s = s; out.ox = (viewW - VW * s) / 2; out.oy = (viewH - VH * s) / 2;
    return out;
  }

  Dangle.Ui = { VW, VH, C, ease, clamp01, approach, round, panel, lock, star, check, arrow, roundButton, cursor, key, button, slider, toggle, fit, shade };
})();
