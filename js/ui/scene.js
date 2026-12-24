// Shared menu art: the DANGLE lettering, chains of friends dangling from it, head portraits, and the little
// pictures of each level on its card. All drawn, no physics.
window.Dangle = window.Dangle || {};

(function () {
  const U = () => Dangle.Ui;
  const puppets = {};                 // cosmetic state per key (blinking, gaze)
  const thumbs = new Map();

  function puppet(key) { return puppets[key] || (puppets[key] = Dangle.DrawPlayer.newPuppet(Object.keys(puppets).length * 1.7)); }
  function tick(dt) { for (const k in puppets) Dangle.DrawPlayer.puppetUpdate(puppets[k], dt); }

  // ---- logo ---- each letter bobs a little on its own.
  const LETTERS = [['D', '#ff6f61'], ['A', '#ffc93c'], ['N', '#19b99a'], ['G', '#3d8bff'], ['L', '#ff5d8f'], ['E', '#a97bff']];
  function letterX(i, cx, size) { let x = cx - LETTERS.reduce((s, [c]) => s + Dangle.Type.measure(c, size, true) + size * 0.06, 0) / 2; for (let k = 0; k < i; k++) x += Dangle.Type.measure(LETTERS[k][0], size, true) + size * 0.06; return x + Dangle.Type.measure(LETTERS[i][0], size, true) / 2; }
  function letterY(i, t, y) { return y + Math.sin(t * 1.8 + i * 0.9) * 5; }
  function logo(ctx, t, cx, y, size, u) {
    for (let pass = 0; pass < 2; pass++) LETTERS.forEach(([c, col], i) => {
      const e = U().ease.outBack(U().clamp01((u === undefined ? 1 : u) * 2.4 - i * 0.2));
      if (e <= 0) return;
      ctx.save(); ctx.translate(letterX(i, cx, size), letterY(i, t, y) - (1 - e) * 260); ctx.rotate(Math.sin(t * 1.3 + i * 1.4) * 0.03);
      // First every outline, then every face, so no letter's outline covers its neighbour.
      if (pass === 0) Dangle.Type.text(ctx, c, 0, 0, size, { align: 'center', fill: '#2a2950', weight: 0.25 });
      else { Dangle.Type.text(ctx, c, 0, 0, size, { align: 'center', fill: col, weight: 0 }); }
      ctx.restore();
    });
  }

  // A chain of friends: the first holds on at (x, y), everybody else holds the hand above. Each link swings a bit later.
  function chain(ctx, t, x, y, chars, scale, phase) {
    let gx = x, gy = y, prevA = 0;
    const links = [];
    chars.forEach((c, i) => {
      const a = Math.sin(t * 1.5 + phase - i * 0.55) * (0.16 + i * 0.09), arm = 92 * scale;
      const hx = gx + Math.sin(a) * arm, hy = gy + Math.cos(a) * arm, last = i === chars.length - 1;
      const b = Math.sin(t * 1.5 + phase - (i + 1) * 0.55) * (0.16 + (i + 1) * 0.09), lx = hx + Math.sin(b) * arm * 0.92, ly = hy + Math.cos(b) * arm * 0.92;
      const wave = last ? { x: hx + Math.cos(t * 6) * 16 * scale + 66 * scale, y: hy - 40 * scale + Math.sin(t * 6) * 12 * scale } : { x: lx, y: ly };
      links.push({ c, hx, hy, up: { x: gx, y: gy }, dn: wave, a: (a + prevA) / 2, last }); gx = lx; gy = ly; prevA = a;
    });
    for (let i = links.length - 1; i >= 0; i--) {
      const l = links[i], st = puppet('chain' + phase + i);
      st.face = l.last ? 'joy' : i === 0 ? 'strain' : 'grab'; st.lookX = Math.sin(t * 0.6 + i * 2) * 0.7; st.lookY = i === 0 ? -0.5 : 0.2;
      const rel = (p) => ({ x: (p.x - l.hx) / scale, y: (p.y - l.hy) / scale });
      Dangle.DrawPlayer.drawPuppet(ctx, Dangle.Characters.get(l.c), st, l.hx, l.hy, [rel(l.up), rel(l.dn)], { scale, tilt: -l.a * 0.8, stretch: 0.7, closed: [true, !l.last] });
    }
  }

  // Just a head (portraits, results, off-screen bubbles).
  function head(ctx, charIndex, x, y, scale, face, key) {
    const st = puppet(key || 'head' + charIndex); st.face = face || 'idle'; st.lookX = 0.2; st.lookY = 0.1;
    Dangle.DrawPlayer.drawPuppet(ctx, Dangle.Characters.get(charIndex), st, x, y, null, { scale });
  }

  // ---- level pictures ---- the real level, drawn small once.
  const TW = 432, TH = 243;
  function thumb(id) {
    let c = thumbs.get(id);
    if (c) return c;
    c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d'), W = Dangle.Level.load(Dangle.Levels.spec(id), 0), th = Dangle.Themes.get(W.themeId), k = TW / W.level.spec.w;
    Dangle.Backdrop.draw(g, W.themeId, TW, TH, 1, 0, 0, 3);
    const world = () => g.setTransform(k, 0, 0, k, 0, 0), L = Dangle.LevelLayer.build(W, W.themeId, k, true);
    world(); Dangle.DrawLevel.back(g, W); Dangle.DrawToys.back(g, W, 1, th);
    Dangle.LevelLayer.draw(g, L, 0, 0, W.level.spec.w, W.level.spec.h);
    if (W.level.party && W.level.party.coins) W.level.party.coins.forEach((q, i) => { q.on = true; q.t = 1; q.big = i % 5 === 2; });
    Dangle.DrawToys.front(g, W, 1, th); Dangle.DrawWorld.draw(g, W, 1, L); Dangle.DrawLevel.middle(g, W, 0); Dangle.DrawSilly.back(g, W, 1);
    Dangle.DrawLevel.front(g, W, 0, 0, W.level.spec.w, W.level.spec.h);
    Dangle.LevelLayer.dispose(L); Dangle.Level.unload(W); Dangle.DrawLevel.reset();
    thumbs.set(id, c);
    return c;
  }

  Dangle.Scene = { tick, logo, letterX, letterY, chain, head, puppet, thumb };
})();
