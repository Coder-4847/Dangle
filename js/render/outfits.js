// Everything the wardrobe sells, drawn in head-local coordinates (centre 0,0; r = head radius; top of head at y = -r).
// Hats are baked into the head sprite, glasses and face extras are drawn over the live face, poops are cached sprites.
window.Dangle = window.Dangle || {};

(function () {
  const INK = '#221c33', K = () => Dangle.Kit;
  const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  function put(g, fill, edge, w) { g.fillStyle = fill; g.fill(); g.strokeStyle = edge || K().shade(fill, -0.4); g.lineWidth = w || 1.6; g.lineJoin = 'round'; g.stroke(); }

  const HATS = {
    party(g, r) {
      g.save(); g.rotate(0.12); path(g, [[-r * 0.55, -r * 0.78], [0, -r * 2.05], [r * 0.55, -r * 0.78]]); put(g, '#ff5d8f');
      g.clip(); g.strokeStyle = '#ffe08a'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { const y = -r * (0.75 + i * 0.4); g.beginPath(); g.moveTo(-r, y + 6); g.lineTo(r, y - 8); g.stroke(); }
      g.restore(); g.fillStyle = '#ffc93c'; K().circle(g, r * 0.25, -r * 2.0, 5); g.fill();
    },
    cap(g, r) {
      g.beginPath(); g.moveTo(-r * 0.88, -r * 0.42); g.bezierCurveTo(-r * 0.9, -r * 1.35, r * 0.9, -r * 1.35, r * 0.88, -r * 0.42); g.closePath(); put(g, '#e8483f');
      g.beginPath(); g.roundRect(r * 0.2, -r * 0.62, r * 1.25, r * 0.24, 5); put(g, '#b92f2a');
      g.fillStyle = '#ffffff'; K().circle(g, -r * 0.05, -r * 0.8, 5); g.fill();
    },
    chef(g, r) {
      for (const [x, y, q] of [[-r * 0.5, -r * 1.45, 9.5], [r * 0.5, -r * 1.45, 9.5], [0, -r * 1.65, 11]]) { K().circle(g, x, y, q); put(g, '#ffffff', '#b9b7cf'); }
      g.beginPath(); g.roundRect(-r * 0.7, -r * 1.4, r * 1.4, r * 0.7, 3); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#b9b7cf'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-r * 0.7, -r * 1.3); g.lineTo(-r * 0.7, -r * 0.72); g.lineTo(r * 0.7, -r * 0.72); g.lineTo(r * 0.7, -r * 1.3); g.moveTo(-r * 0.25, -r * 1.2); g.lineTo(-r * 0.25, -r * 0.95); g.moveTo(r * 0.25, -r * 1.2); g.lineTo(r * 0.25, -r * 0.95); g.stroke();
    },
    cowboy(g, r) {
      g.beginPath(); g.moveTo(-r * 0.62, -r * 0.8); g.bezierCurveTo(-r * 0.6, -r * 2.0, -r * 0.2, -r * 1.75, 0, -r * 1.6); g.bezierCurveTo(r * 0.2, -r * 1.75, r * 0.6, -r * 2.0, r * 0.62, -r * 0.8); g.closePath(); put(g, '#a9683a');
      g.fillStyle = '#5b3018'; g.fillRect(-r * 0.62, -r * 1.05, r * 1.24, r * 0.2);
      g.beginPath(); g.moveTo(-r * 1.4, -r * 1.05); g.quadraticCurveTo(-r * 0.9, -r * 0.55, 0, -r * 0.62); g.quadraticCurveTo(r * 0.9, -r * 0.55, r * 1.4, -r * 1.05); g.quadraticCurveTo(r * 0.9, -r * 0.82, 0, -r * 0.88); g.quadraticCurveTo(-r * 0.9, -r * 0.82, -r * 1.4, -r * 1.05); g.closePath(); put(g, '#c07a45');
    },
    tophat(g, r) {
      g.save(); g.rotate(-0.1); g.beginPath(); g.moveTo(-r * 0.55, -r * 0.8); g.lineTo(-r * 0.65, -r * 2.05); g.lineTo(r * 0.65, -r * 2.05); g.lineTo(r * 0.55, -r * 0.8); g.closePath(); put(g, '#3b3664', INK);
      g.fillStyle = '#ff6f61'; g.fillRect(-r * 0.57, -r * 1.15, r * 1.14, r * 0.25); g.beginPath(); g.roundRect(-r, -r * 0.92, r * 2, r * 0.22, 4); put(g, '#3b3664', INK); g.restore();
    },
    pirate(g, r) {
      g.beginPath(); g.moveTo(-r * 1.25, -r * 0.55); g.quadraticCurveTo(-r * 0.75, -r * 1.2, -r * 0.55, -r * 1.35); g.quadraticCurveTo(0, -r * 2.05, r * 0.55, -r * 1.35); g.quadraticCurveTo(r * 0.75, -r * 1.2, r * 1.25, -r * 0.55); g.quadraticCurveTo(0, -r * 1.05, -r * 1.25, -r * 0.55); put(g, '#2f2b52', INK);
      g.fillStyle = '#ffffff'; K().circle(g, 0, -r * 1.35, 5); g.fill(); g.fillRect(-2.6, -r * 1.35 + 3, 5.2, 4); g.fillStyle = '#2f2b52'; K().circle(g, -1.9, -r * 1.36, 1.3); g.fill(); K().circle(g, 1.9, -r * 1.36, 1.3); g.fill();
    },
    viking(g, r) {
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.75, -r * 0.7); g.quadraticCurveTo(s * r * 1.5, -r * 0.8, s * r * 1.3, -r * 1.7); g.quadraticCurveTo(s * r * 1.05, -r * 1.2, s * r * 0.6, -r * 1.1); g.closePath(); put(g, '#fff3d6', '#b59a6a'); }
      g.beginPath(); g.moveTo(-r * 0.92, -r * 0.4); g.bezierCurveTo(-r * 0.95, -r * 1.45, r * 0.95, -r * 1.45, r * 0.92, -r * 0.4); g.closePath(); put(g, '#aab4c8', '#5f6a85');
      g.fillStyle = '#e0a63a'; g.fillRect(-r * 0.93, -r * 0.6, r * 1.86, r * 0.22); g.fillRect(-r * 0.1, -r * 1.2, r * 0.2, r * 0.65);
    },
    wizard(g, r) {
      g.beginPath(); g.moveTo(-r * 0.75, -r * 0.7); g.quadraticCurveTo(-r * 0.3, -r * 1.5, r * 0.45, -r * 2.15); g.quadraticCurveTo(r * 0.35, -r * 1.4, r * 0.75, -r * 0.7); g.closePath(); put(g, '#5b45c9', '#2c1f78');
      g.beginPath(); g.ellipse(0, -r * 0.72, r * 1.2, r * 0.2, 0, 0, 7); put(g, '#6c55dd', '#2c1f78'); g.fillStyle = '#ffd22e'; Dangle.DrawToys.star(g, -r * 0.12, -r * 1.12, 5, 0.3); Dangle.DrawToys.star(g, r * 0.25, -r * 1.55, 3.6, 0);
    },
    halo(g, r) { g.lineWidth = 6.5; g.strokeStyle = '#c98f12'; g.beginPath(); g.ellipse(0, -r * 1.42, r * 0.68, r * 0.2, 0, 0, 7); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffe26b'; g.stroke(); },
    crown(g, r) {
      path(g, [[-r * 0.72, -r * 0.66], [-r * 0.86, -r * 1.55], [-r * 0.4, -r * 1.12], [0, -r * 1.75], [r * 0.4, -r * 1.12], [r * 0.86, -r * 1.55], [r * 0.72, -r * 0.66]]); put(g, '#ffc93c', '#a8720b');
      g.fillStyle = '#e8483f'; K().circle(g, 0, -r * 0.94, 3.6); g.fill(); g.fillStyle = '#3d8bff'; for (const s of [-1, 1]) { K().circle(g, s * r * 0.45, -r * 0.9, 2.7); g.fill(); }
    },
  };

  // Both eyes sit at (+-6.9, -4.5) on a 22 px head. u scales with the head.
  const EX = 6.9, EY = -4.5;
  function bar(g) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-1.5, EY); g.lineTo(1.5, EY); g.moveTo(-14.5, EY); g.lineTo(-21, EY - 2); g.moveTo(14.5, EY); g.lineTo(21, EY - 2); g.stroke(); }
  function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.8, y - s * 1.3, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.7, y - s * 0.2, x, y + s); g.closePath(); }
  const lens = (g, tint, edge, w) => { g.fillStyle = tint; g.fill(); g.strokeStyle = edge; g.lineWidth = w || 2; g.lineJoin = 'round'; g.stroke(); };
  const GLASSES = {
    round(g) { bar(g); for (const s of [-1, 1]) { K().circle(g, s * EX * 1.15, EY, 7.6); lens(g, 'rgba(190,230,255,0.22)', INK, 2.2); } },
    shades(g) { bar(g); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1, EY - 6); g.lineTo(s * 16, EY - 6); g.quadraticCurveTo(s * 16, EY + 7, s * 8.5, EY + 7); g.quadraticCurveTo(s * 2, EY + 6, s * 1, EY - 6); g.closePath(); lens(g, '#26223f', INK); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(s * 8 - 3, EY - 4.5); g.lineTo(s * 8 + 1, EY - 4.5); g.lineTo(s * 8 - 2, EY + 3); g.lineTo(s * 8 - 5, EY + 3); g.fill(); } },
    star(g) { bar(g); for (const s of [-1, 1]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 6 : 11; g.lineTo(s * 8 + Math.cos(a) * q, EY + Math.sin(a) * q); } g.closePath(); lens(g, 'rgba(255,201,60,0.55)', '#e08a00', 2.2); } },
    heart(g) { bar(g); for (const s of [-1, 1]) { heart(g, s * 8, EY, 8.4); lens(g, 'rgba(255,93,143,0.5)', '#d12d63', 2.2); } },
    threed(g) { bar(g); g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.roundRect(-17, EY - 8.5, 34, 16, 3); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,60,60,0.85)'; g.fillRect(-14, EY - 5.5, 12, 10); g.fillStyle = 'rgba(40,150,255,0.85)'; g.fillRect(2, EY - 5.5, 12, 10); },
    monocle(g) { K().circle(g, EX, EY, 8.6); lens(g, 'rgba(255,255,255,0.2)', '#c98f12', 2.6); g.strokeStyle = '#c98f12'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(EX + 8, EY + 3); g.quadraticCurveTo(EX + 14, EY + 14, EX + 9, EY + 24); g.stroke(); },
    goggles(g) { g.strokeStyle = '#4a3b2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-21, EY - 1); g.lineTo(21, EY - 1); g.stroke(); for (const s of [-1, 1]) { K().circle(g, s * 7.8, EY, 8.4); lens(g, 'rgba(255,160,60,0.45)', '#7a5a34', 3); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.6; g.beginPath(); g.arc(s * 7.8, EY, 5.2, 3.6, 4.6); g.stroke(); } },
  };
  // under: drawn before the mouth would look odd, so these all go on top.
  const FACE = {
    tash(g) { g.fillStyle = '#4a2c1a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 2.6); g.bezierCurveTo(s * 5, 0, s * 10, 3, s * 14, 0); g.bezierCurveTo(s * 13, 7.5, s * 5, 8, 0, 5.4); g.fill(); } },
    nose(g) { K().circle(g, 0, 2, 5); put(g, '#ff3b3b', '#a51717', 1.4); g.fillStyle = 'rgba(255,255,255,0.7)'; K().circle(g, -1.6, 0.4, 1.4); g.fill(); },
    beard(g) { g.beginPath(); g.moveTo(-19.5, 2); g.quadraticCurveTo(-17, 19, -7, 24); g.quadraticCurveTo(0, 33, 7, 24); g.quadraticCurveTo(17, 19, 19.5, 2); g.quadraticCurveTo(12, 6.5, 9.5, 4); g.quadraticCurveTo(9, 13.5, 0, 14); g.quadraticCurveTo(-9, 13.5, -9.5, 4); g.quadraticCurveTo(-12, 6.5, -19.5, 2); put(g, '#c9622a', '#7e3510'); },
    lashes(g) { g.strokeStyle = INK; g.lineWidth = 1.9; g.lineCap = 'round'; for (const s of [-1, 1]) for (const [a, l] of [[-0.35, 5], [-0.85, 5.6], [-1.35, 5]]) { const x = s * (EX + Math.cos(a) * 5.8), y = EY + Math.sin(a) * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } },
    teeth(g) { g.beginPath(); g.roundRect(-4.4, 9.5, 4.2, 6.5, 1.4); g.roundRect(0.2, 9.5, 4.2, 6.5, 1.4); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); },
    brows(g) { g.fillStyle = '#3a2a20'; for (const s of [-1, 1]) { g.save(); g.translate(s * 7.6, -14.5); g.rotate(s * -0.14); g.beginPath(); g.roundRect(-6.4, -2.6, 12.8, 5.2, 2.6); g.fill(); g.restore(); } },
  };

  // Over the live face. ctx is at the head's centre, already tilted; dx, dy: how far the features have slid.
  function overFace(ctx, outfit, r, dx, dy) {
    if (!outfit || (!outfit.glasses && !outfit.face)) return;
    const u = r / 22;
    ctx.save(); ctx.translate(dx, dy); ctx.scale(u, u); ctx.lineCap = 'round';
    if (FACE[outfit.face]) FACE[outfit.face](ctx);
    if (GLASSES[outfit.glasses]) GLASSES[outfit.glasses](ctx);
    ctx.restore();
  }

  // ---- poop ---- a soft-serve swirl with a face, sitting on (0, 0) and about 2.6 r wide.
  const POOP = { '': ['#8a5a34', '#6b4223', '#4a2b14'], mint: ['#7fe3bd', '#4fc79b', '#1f7d5c'], pink: ['#ff9cc4', '#f573a8', '#ad2f66'], toxic: ['#b6f03c', '#86cc12', '#3f6b00'], bolt: ['#b9c2d6', '#8d98b3', '#454e68'], galaxy: ['#4b3aa8', '#33257f', '#181043'], rainbow: ['#ffcf3f', '#ff6f61', '#6b3fb5'], gold: ['#ffd84a', '#f0b018', '#96650a'], bird: ['#ffffff', '#dfe4ee', '#8d93a8'] };
  const RAINBOW = ['#ff6f61', '#ffc93c', '#19b99a', '#3d8bff'];
  const cache = new Map();
  function poopSprite(style, res) {
    if (!POOP[style]) style = '';
    const key = style + ':' + res;
    let s = cache.get(key);
    if (s) return s;
    const R = 16, w = 56, h = 52, [c, d, e] = POOP[style];
    s = K().sprite(w, h, res, (g) => {
      g.translate(w / 2, h - 5);
      if (style === 'bird') {
        g.beginPath(); g.ellipse(0, -5, 19, 7.5, 0, 0, 7); put(g, d, e, 2); g.beginPath(); g.ellipse(-1, -9, 11, 6.5, 0, 0, 7); g.fillStyle = c; g.fill(); g.fillStyle = '#6d7488'; for (const [x, y] of [[-5, -9], [3, -7], [0, -12]]) { K().circle(g, x, y, 1.7); g.fill(); }
        return;
      }
      const tiers = [[0, -7, 22, 9.5], [1, -18, 16.5, 8.5], [-1, -27.5, 10.5, 7]];
      const body = new Path2D();
      for (const [x, y, a, b] of tiers) body.ellipse(x, y, a, b, 0, 0, 7), body.closePath();
      const tip = new Path2D('M -8 -30 C -4 -38 -2 -42 6 -43 C 3 -38 7 -35 7 -29 Z');
      g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = e; g.stroke(body); g.stroke(tip);
      tiers.concat().forEach(([x, y, a, b], i) => {
        g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = style === 'rainbow' ? RAINBOW[i] : c; g.fill();
        g.save(); g.clip(); g.fillStyle = style === 'rainbow' ? K().shade(RAINBOW[i], -0.18) : d; g.beginPath(); g.rect(-30, y - 20, 60, 40); g.ellipse(x - 2, y - b * 0.45, a * 1.02, b * 1.05, 0, 0, 7, true); g.fill('evenodd'); g.restore();
      });
      g.fillStyle = style === 'rainbow' ? RAINBOW[3] : c; g.fill(tip);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.6; g.lineCap = 'round'; for (const [x, y, a] of tiers) { g.beginPath(); g.moveTo(x - a * 0.62, y - 3); g.quadraticCurveTo(x - a * 0.5, y - 5.5, x - a * 0.25, y - 6); g.stroke(); }
      if (style === 'galaxy') { g.fillStyle = '#ffffff'; for (const [x, y, q] of [[-14, -5, 1.4], [13, -9, 1.8], [10, -20, 1.2], [-9, -21, 1.6], [3, -31, 1.3], [16, -4, 1]]) { K().circle(g, x, y, q); g.fill(); } g.fillStyle = '#ff8fd0'; K().circle(g, -3, -26, 1.8); g.fill(); }
      if (style === 'bolt') { g.fillStyle = e; for (const [x, y] of [[-17, -8], [17, -8], [-12, -19], [13, -19]]) { K().circle(g, x, y, 1.7); g.fill(); } }
      if (style === 'gold') { g.fillStyle = '#ffffff'; Dangle.DrawToys.star(g, 13, -23, 5, 0.2); }
      if (style === 'toxic') { g.fillStyle = 'rgba(255,255,255,0.6)'; for (const [x, y, q] of [[14, -30, 2.6], [-16, -24, 2], [19, -20, 1.6]]) { K().circle(g, x, y, q); g.fill(); } }
      for (const q of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(q * 5.6 + 0.5, -15.5, 4, 4.8, 0, 0, 7); g.fill(); g.fillStyle = INK; K().circle(g, q * 5.2 + 0.8, -14.8, 2); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(0.5, -9, 4.2, 0.35, Math.PI - 0.35); g.stroke();
    });
    s.ox = w / 2; s.oy = h - 5; s.color = c; s.dark = d; s.R = R;
    cache.set(key, s);
    return s;
  }
  // Sits on (x, y), up along angle a (0 = upright). wob 1..0: how freshly it landed.
  function poop(ctx, style, x, y, a, size, wob, t) {
    const s = poopSprite(style, 3), k = size / s.R, j = wob ? Math.sin(t * 26) * wob * 0.28 : 0;
    ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); ctx.scale(k * (1 + j), k * (1 - j)); ctx.drawImage(s.canvas, -s.ox, -s.oy, s.w, s.h); ctx.restore();
  }

  Dangle.Outfits = { HATS, GLASSES, FACE, POOP, overFace, poop, poopSprite };
})();
