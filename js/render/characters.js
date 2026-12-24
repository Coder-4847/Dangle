// Character art: head sprites (body, cheeks, head feature) and glove sprites, built once per
// character/resolution and cached. Hands and faces are drawn live on top in draw-player.js.
window.Dangle = window.Dangle || {};

(function () {
  const C = () => Dangle.Kit;
  const cache = new Map();
  const HEAD_PAD = 8;
  const HAT_ROOM = 34;

  function visualR() { return Dangle.config.HEAD_RADIUS + 2; }

  // Head feature, drawn in head-local coords (centre 0,0; top of head at y = -r).
  const HATS = {
    sprout(g, r, ch) {
      g.strokeStyle = C().shade(ch.hatColor, -0.3); g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -r + 2); g.quadraticCurveTo(2, -r - 8, 0, -r - 14); g.stroke();
      for (const s of [-1, 1]) {
        g.save(); g.translate(0, -r - 13); g.rotate(s * 0.7);
        g.beginPath(); g.ellipse(s * 8, 0, 9, 4.5, 0, 0, Math.PI * 2);
        g.fillStyle = ch.hatColor; g.fill(); g.strokeStyle = C().shade(ch.hatColor, -0.35); g.lineWidth = 2; g.stroke();
        g.restore();
      }
    },
    beanie(g, r, ch) {
      const p = new Path2D();
      p.moveTo(-r * 0.92, -r * 0.35);
      p.bezierCurveTo(-r * 0.95, -r * 1.35, r * 0.95, -r * 1.35, r * 0.92, -r * 0.35);
      p.closePath();
      g.fillStyle = ch.hatColor; g.fill(p);
      g.save(); g.clip(p);
      g.fillStyle = C().shade(ch.hatColor, -0.18); g.fillRect(-r, -r * 0.55, 2 * r, r * 0.25);
      g.strokeStyle = C().shade(ch.hatColor, 0.25); g.lineWidth = 2;
      for (let x = -r; x < r; x += 6) { g.beginPath(); g.moveTo(x, -r * 0.62); g.lineTo(x, -r * 1.3); g.stroke(); }
      g.restore();
      g.strokeStyle = C().shade(ch.hatColor, -0.4); g.lineWidth = 1.5; g.stroke(p);
      g.fillStyle = '#fff4e6'; C().circle(g, 0, -r * 1.14, 7); g.fill();
    },
    bow(g, r, ch) {
      g.save(); g.translate(r * 0.45, -r * 0.85); g.rotate(0.35);
      g.fillStyle = ch.hatColor; g.strokeStyle = C().shade(ch.hatColor, -0.4); g.lineWidth = 2;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 12, -8); g.quadraticCurveTo(s * 15, 0, s * 12, 8); g.closePath(); g.fill(); g.stroke();
      }
      g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
    },
    propeller(g, r, ch) {
      const p = new Path2D();
      p.moveTo(-r * 0.8, -r * 0.45); p.bezierCurveTo(-r * 0.8, -r * 1.2, r * 0.8, -r * 1.2, r * 0.8, -r * 0.45); p.closePath();
      g.fillStyle = ch.hatColor; g.fill(p);
      g.save(); g.clip(p); g.fillStyle = '#f2c94c'; g.fillRect(-r * 0.12, -r * 1.2, r * 0.24, r); g.restore();
      g.strokeStyle = C().shade(ch.hatColor, -0.4); g.lineWidth = 1.5; g.stroke(p);
      g.lineWidth = 3; g.beginPath(); g.moveTo(0, -r * 1.05); g.lineTo(0, -r * 1.3); g.stroke();
      g.fillStyle = '#e8544a';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 10, -r * 1.32, 10, 3.5, s * 0.12, 0, Math.PI * 2); g.fill(); }
    },
    daisy(g, r) {
      for (const [x, y, sz] of [[-r * 0.55, -r * 0.8, 1], [0, -r * 1.02, 1.15], [r * 0.55, -r * 0.8, 1]]) {
        g.fillStyle = '#ffffff';
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.ellipse(x + Math.cos(a) * 4.5 * sz, y + Math.sin(a) * 4.5 * sz, 3.4 * sz, 2.2 * sz, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(x, y, 2.8 * sz, 0, Math.PI * 2); g.fill();
      }
    },
    headband(g, r, ch, head) {
      g.save(); g.clip(head);
      g.fillStyle = ch.hatColor; g.fillRect(-r - 2, -r * 0.62, 2 * r + 4, 9);
      g.fillStyle = '#ffffff'; g.fillRect(-r - 2, -r * 0.62 + 3.5, 2 * r + 4, 2);
      g.restore();
      g.fillStyle = ch.hatColor;
      g.beginPath(); g.moveTo(r * 0.9, -r * 0.55); g.lineTo(r * 1.35, -r * 0.8); g.lineTo(r * 1.3, -r * 0.45); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(r * 0.9, -r * 0.5); g.lineTo(r * 1.3, -r * 0.25); g.lineTo(r * 1.1, -r * 0.15); g.closePath(); g.fill();
    },
  };

  function headSprite(ch, res) {
    const own = ch.outfit && ch.outfit.hat, key = 'h:' + ch.id + ':' + res + ':' + (own || '');
    let s = cache.get(key);
    if (s) return s;
    const r = visualR();
    const w = 2 * (r + HEAD_PAD + 12);
    const h = r + HEAD_PAD + r + HAT_ROOM + HEAD_PAD;
    s = C().sprite(w, h, res, (g) => {
      g.translate(w / 2, HAT_ROOM + r + HEAD_PAD);
      const head = new Path2D();
      head.arc(0, 0, r, 0, Math.PI * 2);
      g.fillStyle = ch.body; g.fill(head);
      g.save(); g.clip(head);
      // One crisp shadow crescent and one highlight: flat, but round.
      g.fillStyle = C().shade(ch.body, -0.14);
      g.beginPath(); g.arc(0, 0, r + 1, 0, Math.PI * 2); g.arc(-r * 0.16, -r * 0.2, r * 1.02, 0, Math.PI * 2, true); g.fill();
      g.fillStyle = C().shade(ch.body, 0.35);
      g.beginPath(); g.ellipse(-r * 0.5, -r * 0.62, r * 0.2, r * 0.1, -0.75, 0, Math.PI * 2); g.fill();
      g.restore();
      const wear = Dangle.Outfits.HATS[own] || HATS[ch.hat];
      if (wear) wear(g, r, ch, head);
    });
    s.ox = w / 2;                    // where the head centre sits inside the sprite
    s.oy = HAT_ROOM + r + HEAD_PAD;
    cache.set(key, s);
    return s;
  }

  // A hand, live-drawn at the origin pointing along +x. clench: 0 = open with fingers spread, 1 = fist.
  function drawHand(g, side, clench, R) {
    const col = Dangle.Characters.GLOVES[side];
    const k = clench;
    g.lineCap = 'round'; g.lineJoin = 'round';
    // Cuff.
    g.strokeStyle = '#ffffff'; g.lineWidth = R * 0.62;
    g.beginPath(); g.moveTo(-R * 0.95, -R * 0.42); g.lineTo(-R * 0.95, R * 0.42); g.stroke();
    // Two passes: a dark rim behind everything, then the glove, so fingers read as one shape.
    for (let pass = 0; pass < 2; pass++) {
      const rim = pass === 0 ? R * 0.26 : 0;
      g.strokeStyle = g.fillStyle = pass === 0 ? col.dark : col.fill;
      g.lineWidth = R * 0.46 + rim;
      for (let i = 0; i < 4; i++) {
        const u = (i - 1.5) / 1.5;                                  // -1..1 across the palm
        const a = u * 0.62 * (1 - k * 0.75);
        const len = R * (1.52 - 0.16 * Math.abs(u) - k * 0.72);
        const y0 = u * R * 0.5;
        g.beginPath(); g.moveTo(R * 0.2, y0); g.lineTo(R * 0.12 + Math.cos(a) * len, y0 * 0.7 + Math.sin(a) * len * 0.9); g.stroke();
      }
      g.beginPath(); g.moveTo(-R * 0.1, -R * 0.45);                  // thumb: out when open, folded over the fist
      g.quadraticCurveTo(R * 0.1, -R * (1.25 - 0.25 * k), R * (0.35 + 0.35 * k), -R * (1.35 - 0.7 * k)); g.stroke();
      g.beginPath(); g.arc(0, 0, R * 0.8 + rim / 2, 0, Math.PI * 2); g.fill();
    }
    if (k > 0.5) {                                                   // knuckle creases
      g.strokeStyle = col.dark; g.lineWidth = R * 0.13; g.globalAlpha = (k - 0.5) * 1.6;
      g.beginPath();
      for (const y of [-0.27, 0.05, 0.37]) { g.moveTo(R * 0.55, y * R); g.lineTo(R * 0.92, y * R); }
      g.stroke(); g.globalAlpha = 1;
    }
  }

  // Cached stills of the same hand, for menus and hints.
  function gloveSprite(side, closed, res) {
    const key = 'g:' + side + ':' + (closed ? 1 : 0) + ':' + res;
    let s = cache.get(key);
    if (s) return s;
    const R = Dangle.config.HAND_RADIUS;
    const W = 4.4 * R, H = 3.8 * R;
    s = C().sprite(W, H, res, (g) => { g.translate(W * 0.45, H / 2); drawHand(g, side, closed ? 1 : 0, R); });
    s.ox = W * 0.45; s.oy = H / 2;
    cache.set(key, s);
    return s;
  }

  Dangle.CharArt = { headSprite, gloveSprite, drawHand, visualR, hats: Object.keys(HATS) };
})();
