// Draws the toys (physics/toys.js). Two passes: back() before the solid ground (trains pass behind pillars, rods and
// wheels sit behind everything), front() after it. Reads physics, never writes it.
window.Dangle = window.Dangle || {};

(function () {
  const TAU = Math.PI * 2;
  const pose = { x: 0, y: 0, a: 0 };
  const K = () => Dangle.Kit;
  const at = (b, alpha) => { Dangle.World.pose(b, alpha, pose); return pose; };
  const pill = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

  function mount(g, x, y, t) { g.fillStyle = K().shade(t.post, t.dark ? -0.35 : 0.25); K().circle(g, x, y, 15); g.fill(); g.fillStyle = t.post; K().circle(g, x, y, 8); g.fill(); }

  const BACK = {
    hook(g, k, W, alpha, t) {
      const d = k.d, p = at(k.body, alpha);
      if (d.y <= 40) line(g, d.x, d.y, d.x, -700, 11, t.post);
      line(g, d.x, d.y, p.x, p.y, 9, t.post);
      line(g, d.x - 1.5, d.y, p.x - 1.5, p.y, 2.5, 'rgba(255,255,255,0.3)');
      mount(g, d.x, d.y, t);
    },
    wheel(g, k, W, alpha, t) {
      const d = k.d, n = k.bodies.length;
      g.strokeStyle = t.post; g.lineWidth = 13; K().circle(g, d.x, d.y, d.r); g.stroke();
      g.strokeStyle = t.accent; g.lineWidth = 6; K().circle(g, d.x, d.y, d.r); g.stroke();
      for (let i = 0; i < n; i++) { const p = at(k.bodies[i], alpha); line(g, d.x, d.y, p.x, p.y, 9, t.post); }
      const a0 = Math.atan2(pose.y - d.y, pose.x - d.x);
      for (let i = 0; i < 16; i++) { const a = a0 + (i + 0.5) * TAU / 16; g.fillStyle = (i + Math.floor(W.time * 3)) % 2 ? '#fff6c8' : t.top; K().circle(g, d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, 5); g.fill(); }
      g.fillStyle = t.post; K().circle(g, d.x, d.y, 27); g.fill(); g.fillStyle = t.accent; K().circle(g, d.x, d.y, 19); g.fill(); g.fillStyle = '#ffffff'; star(g, d.x, d.y, 11, a0);
    },
    train(g, k, W, alpha, t) {
      const d = k.d, y = d.y + d.h + 17;
      line(g, -400, y, W.level.spec.w + 400, y, 4, 'rgba(255,255,255,0.28)');
      g.fillStyle = 'rgba(255,255,255,0.16)'; for (let x = -390; x < W.level.spec.w + 400; x += 44) g.fillRect(x, y + 2, 20, 6);
      const dir = d.speed > 0 ? 1 : -1;
      for (const b of k.bodies) {
        const p = at(b, alpha), w = d.w, h = d.h, x = p.x - w / 2, y0 = p.y - h / 2;
        const beam = g.createLinearGradient(p.x + dir * w / 2, 0, p.x + dir * (w / 2 + 170), 0);
        beam.addColorStop(0, 'rgba(255,238,170,0.55)'); beam.addColorStop(1, 'rgba(255,238,170,0)');
        g.fillStyle = beam; g.beginPath(); g.moveTo(p.x + dir * w / 2, p.y - 4); g.lineTo(p.x + dir * (w / 2 + 170), p.y - 34); g.lineTo(p.x + dir * (w / 2 + 170), p.y + 46); g.lineTo(p.x + dir * w / 2, p.y + 14); g.fill();
        g.fillStyle = '#e9e2ff'; for (const u of [0.2, 0.8]) { K().circle(g, x + w * u, y0 + h + 6, 11); g.fill(); }
        g.fillStyle = '#6b5a9e'; for (const u of [0.2, 0.8]) { K().circle(g, x + w * u, y0 + h + 6, 5); g.fill(); }
        pill(g, x, y0 + 5, w, h, 12, '#a81f4e'); pill(g, x, y0, w, h, 12, '#ff4f7e');
        pill(g, x + 5, y0, w - 10, 11, 5, '#ffd23f');
        for (let q = x + 20; q < x + w - 34; q += 44) pill(g, q, y0 + 20, 30, h - 36, 6, '#fff0b3');
        g.fillStyle = '#ffffff'; K().circle(g, p.x + dir * (w / 2 - 6), p.y + 6, 7); g.fill();
      }
    },
  };

  const FRONT = {
    hook(g, k, W, alpha) { const p = at(k.body, alpha); Dangle.LevelLayer.knob(g, p.x, p.y, 21); },
    wheel(g, k, W, alpha) { for (const b of k.bodies) { const p = at(b, alpha); Dangle.LevelLayer.knob(g, p.x, p.y, 21); } },
    crumble(g, k, W, alpha, t) {
      const { x, y, w, h } = k.d, s = k.s, c = Dangle.config;
      if (s.st === 2) {                                                   // gone: a dotted ghost that fills up as it grows back
        g.strokeStyle = t.dark ? 'rgba(255,255,255,0.4)' : 'rgba(80,30,40,0.35)'; g.lineWidth = 4; g.setLineDash([9, 11]); g.lineCap = 'round';
        g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, h - 6, 10); g.stroke(); g.setLineDash([]);
        const u = Math.max(0, (s.t - c.CRUMBLE_BACK + 0.5) / 0.5);
        if (u > 0) { g.globalAlpha = Math.min(1, u) * 0.6; pill(g, x + w * (1 - u) / 2, y + h * (1 - u) / 2, w * u, h * u, 10, '#f0b878'); g.globalAlpha = 1; }
        return;
      }
      const u = s.st === 1 ? s.t / c.CRUMBLE_TIME : 0, jx = u ? Math.sin(s.t * 90) * (1 + 3 * u) : 0, jy = u ? Math.cos(s.t * 77) * (1 + 2 * u) : 0;
      const col = K().mix('#f0b878', '#ff7a5c', u);
      g.save(); g.translate(x + jx, y + jy);
      pill(g, 0, 7, w, h, 10, '#a4603a'); pill(g, 0, 0, w, h, 10, col);
      pill(g, 6, 4, w - 12, 7, 3.5, 'rgba(255,255,255,0.4)');
      g.strokeStyle = '#8d4a2c'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.lineCap = 'round';
      const n = Math.max(1, Math.round(Math.max(w, h) / 62)), wide = w >= h;
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n, cx = wide ? w * a : w / 2, cy = wide ? h * 0.5 : h * a, q = 0.55 + u * 0.8;
        g.beginPath(); g.moveTo(cx - 13 * q, cy - 14 * q); g.lineTo(cx - 2, cy - 3); g.lineTo(cx - 7 * q, cy + 7 * q); g.lineTo(cx + 3 * q, cy + 16 * q); g.moveTo(cx - 2, cy - 3); g.lineTo(cx + 13 * q, cy - 6 * q); g.stroke();
      }
      g.restore();
    },
    belt(g, k, W, alpha, t) {
      const { x, y, w, h, v } = k.d, r = Math.min(w, h) / 2, wide = w >= h, off = ((W.time * v) % 30 + 30) % 30;
      pill(g, x, y + 6, w, h, r, '#161d23'); pill(g, x, y, w, h, r, '#3d4d59');
      g.strokeStyle = '#ffb300'; g.lineWidth = 8; g.lineCap = 'butt'; g.setLineDash([15, 15]); g.lineDashOffset = -off;
      g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, r - 4); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
      pill(g, x + 11, y + 11, w - 22, h - 22, Math.max(4, r - 11), '#212c34');
      const n = Math.max(2, Math.round((wide ? w : h) / 90)), d = v > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {                                         // little rollers turning the right way
        const u = (i + 0.5) / n, cx = wide ? x + w * u : x + w / 2, cy = wide ? y + h / 2 : y + h * u, rr = r * 0.42, a = W.time * v / (r || 1);
        g.fillStyle = '#7d8f9c'; K().circle(g, cx, cy, rr); g.fill(); line(g, cx - Math.cos(a) * rr * 0.7, cy - Math.sin(a) * rr * 0.7, cx + Math.cos(a) * rr * 0.7, cy + Math.sin(a) * rr * 0.7, 3.5, '#212c34');
      }
      g.fillStyle = '#ffb300';                                              // an arrow: which way it carries you
      g.save(); if (wide) { g.translate(x + w / 2, y - 20); g.scale(d, 1); } else { g.translate(x - 20, y + h / 2); g.rotate(-Math.PI / 2 * d); }
      g.globalAlpha = 0.75 + 0.25 * Math.sin(W.time * 5); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 15 - 5, -8); g.lineTo(i * 15 + 6, 0); g.lineTo(i * 15 - 5, 8); g.fill(); } g.globalAlpha = 1; g.restore();
    },
    balloon(g, k, W, alpha) {
      const s = k.s, c = Dangle.config, r = c.BALLOON_R, d = k.d;
      if (s.gone > 0) { g.globalAlpha = 0.45; g.strokeStyle = '#ff5d8f'; g.lineWidth = 4; g.setLineDash([7, 10]); g.lineCap = 'round'; K().circle(g, d.x, d.y, r * (1 - s.gone / c.BALLOON_BACK * 0.7)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; return; }
      const p = at(k.body, alpha), u = s.t / c.BALLOON_LIFE, bob = s.t ? 0 : Math.sin(W.time * 2 + d.x) * 3;
      const puff = 1.28 + u * 0.3 + (u > 0.6 ? Math.sin(W.time * 38) * 0.035 * (u - 0.5) * 2 : 0), R = r * puff;
      g.save(); g.translate(p.x, p.y + bob); g.rotate(s.sway * 0.28);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, R); g.quadraticCurveTo(9 * Math.sin(W.time * 3), R + 24, 0, R + 44); g.stroke();
      const col = K().mix('#ff5d8f', '#ff2a2a', u);
      g.fillStyle = K().shade(col, -0.22); g.beginPath(); g.moveTo(-8, R + 9); g.lineTo(8, R + 9); g.lineTo(0, R - 6); g.fill(); g.beginPath(); g.ellipse(0, 0, R * 0.95, R * 1.05, 0, 0, TAU); g.fill();
      g.fillStyle = col; g.beginPath(); g.ellipse(-R * 0.06, -R * 0.07, R * 0.87, R * 0.96, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.ellipse(-R * 0.42, -R * 0.48, R * 0.2, R * 0.12, -0.8, 0, TAU); g.fill();
      g.restore();
    },
    cannon(g, k, W, alpha, t) {
      const s = k.s, d = k.d, len = Dangle.config.CANNON_LEN, loaded = s.who >= 0, kick = s.kick * 13;
      const swell = loaded ? 1 + 0.06 * Math.sin(s.t * 26) * Math.min(1, s.t * 2) : 1;
      if (loaded || d.a1 === undefined || d.a1 === d.a0) {                     // where the shot goes, for a little way
        g.fillStyle = loaded ? '#ffffff' : 'rgba(255,255,255,0.55)';
        for (let i = 1; i <= 7; i++) { const q = i * 0.045 + ((W.time * 0.6) % 1) * 0.045; K().circle(g, d.x + Math.cos(s.a) * (len + d.power * q), d.y + Math.sin(s.a) * (len + d.power * q) + 0.5 * Dangle.config.GRAVITY * q * q, 6 - i * 0.55); g.fill(); }
      }
      g.save(); g.translate(d.x, d.y); g.rotate(s.a); g.translate(-kick, 0); g.scale(swell, 1 / swell);
      if (loaded) { const p = W.players[s.who]; if (p) { const hs = Dangle.CharArt.headSprite(p.look, 2); g.save(); g.translate(len - 4, 0); g.rotate(-s.a); g.drawImage(hs.canvas, -hs.ox, -hs.oy, hs.w, hs.h); Dangle.Faces.draw(g, 'panic', { lookX: Math.cos(s.a), lookY: Math.sin(s.a), blink: 0, t: W.time }, 0, Dangle.CharArt.visualR(), p.look); g.restore(); } }
      g.fillStyle = '#1b2233'; g.beginPath(); g.moveTo(-20, -30); g.lineTo(len - 8, -27); g.lineTo(len - 8, 27); g.lineTo(-20, 30); g.arc(-20, 0, 30, Math.PI / 2, -Math.PI / 2); g.fill();
      pill(g, len - 20, -34, 21, 68, 8, '#1b2233'); pill(g, len - 17, -34, 6, 68, 3, '#ffc21a');
      pill(g, -22, -21, len - 2, 11, 5.5, '#46557a'); pill(g, 6, -29, 7, 58, 3, '#ffc21a');
      g.restore();
      g.fillStyle = K().shade(t.accent, -0.3); K().circle(g, d.x, d.y + 17, 25); g.fill(); g.fillStyle = t.accent; K().circle(g, d.x, d.y + 14, 25); g.fill();
      for (let i = 0; i < 3; i++) line(g, d.x - Math.cos(i * TAU / 6) * 17, d.y + 14 - Math.sin(i * TAU / 6) * 17, d.x + Math.cos(i * TAU / 6) * 17, d.y + 14 + Math.sin(i * TAU / 6) * 17, 5, '#ffffff');
      g.fillStyle = '#ffffff'; K().circle(g, d.x, d.y + 14, 7); g.fill();
      if (!loaded && s.cool <= 0) { const b = Math.sin(W.time * 5) * 5; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(d.x - 13, d.y - 82 + b); g.lineTo(d.x + 13, d.y - 82 + b); g.lineTo(d.x, d.y - 62 + b); g.fill(); }
    },
  };
  function star(g, x, y, r, a) { g.beginPath(); for (let k = 0; k < 10; k++) { const q = a + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } g.closePath(); g.fill(); }

  function pass(set) {
    return (ctx, W, alpha, theme) => { if (W.level) for (const k of W.level.toys) if (set[k.kind]) set[k.kind](ctx, k, W, alpha, theme); };
  }
  Dangle.DrawToys = { back: pass(BACK), front: pass(FRONT), star };
})();
