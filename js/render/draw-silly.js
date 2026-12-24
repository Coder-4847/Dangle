// Poop, coins, chillies, the bird, and the props of the party games. Reads physics/silly.js and physics/party.js.
window.Dangle = window.Dangle || {};

(function () {
  const INK = '#2a2950', K = () => Dangle.Kit, TAU = Math.PI * 2;
  const pose = { x: 0, y: 0, a: 0 };
  let coinArt = null, ballArt = null;

  const styleOf = (W, by) => (by < 0 || !W.players[by] ? 'bird' : (W.players[by].look.outfit || {}).poop || '');

  // A spinning gold coin with a hand on it. spin: angle; r: radius.
  function coin(ctx, x, y, r, spin) {
    coinArt = coinArt || K().sprite(64, 64, 3, (g) => {
      g.translate(32, 32);
      K().circle(g, 0, 0, 29); g.fillStyle = '#8f5b06'; g.fill(); K().circle(g, 0, 0, 26); g.fillStyle = '#ffc526'; g.fill();
      K().circle(g, 0, 0, 20); g.fillStyle = '#ffdf6b'; g.fill(); g.strokeStyle = '#e09a10'; g.lineWidth = 2.5; g.stroke();
      g.save(); g.rotate(-Math.PI / 2); g.translate(-4, 0); g.fillStyle = g.strokeStyle = '#c47f08'; g.lineCap = 'round'; g.lineWidth = 4;
      K().circle(g, 0, 0, 6.5); g.fill(); for (const y of [-4.6, -1.6, 1.6, 4.6]) { g.beginPath(); g.moveTo(2, y); g.lineTo(13 - Math.abs(y) * 0.5, y * 1.7); g.stroke(); } g.beginPath(); g.moveTo(-1, -4); g.lineTo(3, -10.5); g.stroke(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 23, 3.5, 4.4); g.stroke();
    });
    const c = Math.cos(spin), w = Math.max(0.12, Math.abs(c));
    ctx.save(); ctx.translate(x, y);
    if (w < 0.96) { ctx.fillStyle = '#a86f0a'; ctx.beginPath(); ctx.ellipse(Math.sin(spin) * (c > 0 ? -1 : 1) * r * 0.13, 0, r * w * 0.92, r * 0.92, 0, 0, TAU); ctx.fill(); }
    ctx.scale(r / 29 * w, r / 29); ctx.drawImage(coinArt.canvas, -32, -32, 64, 64); ctx.restore();
  }
  function glow(ctx, x, y, r, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.5); ctx.fillStyle = 'rgba(255,226,107,0.32)';
    ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.17) * r, Math.sin(a - 0.17) * r); ctx.lineTo(Math.cos(a + 0.17) * r, Math.sin(a + 0.17) * r); } ctx.fill(); ctx.restore();
  }

  function chili(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 2.4) * 3); ctx.rotate(0.25 + Math.sin(t * 1.7) * 0.1); ctx.scale(s, s); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-9, -12); ctx.bezierCurveTo(-13, 4, -5, 18, 12, 22); ctx.bezierCurveTo(6, 12, 9, 2, 9, -12); ctx.quadraticCurveTo(0, -18, -9, -12); ctx.closePath();
    ctx.lineWidth = 6; ctx.strokeStyle = '#7d0f12'; ctx.stroke(); ctx.fillStyle = '#ff3b30'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-5, -7); ctx.quadraticCurveTo(-6, 2, -2, 9); ctx.stroke();
    ctx.fillStyle = '#2f9e4c'; ctx.beginPath(); ctx.ellipse(0, -13, 10, 4.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1d6e33'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(1, -23, 8, -24); ctx.stroke();
    ctx.restore();
  }

  // The coin thief: a round magpie in a burglar's mask, with ideas above its station.
  function bird(ctx, b, t, holding) {
    const hurt = b.st === 'hurt', face = b.vx < 0 ? -1 : 1, flap = hurt ? 0.9 : Math.sin(t * 17);
    ctx.save(); ctx.translate(b.x, b.y); if (hurt) ctx.rotate(t * 9); else ctx.rotate(Math.max(-0.3, Math.min(0.3, b.vy / 900)) * face);
    ctx.scale(face * 1.25, 1.25); ctx.lineCap = ctx.lineJoin = 'round';
    const wing = (dx, col) => { ctx.save(); ctx.translate(dx, -3); ctx.rotate(-0.4 - flap * 0.8); ctx.beginPath(); ctx.moveTo(4, 2); ctx.quadraticCurveTo(-10, -26, -29, -20); ctx.quadraticCurveTo(-24, -12, -25, -7); ctx.quadraticCurveTo(-18, -4, -15, 1); ctx.quadraticCurveTo(-7, 6, 4, 2); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); };
    wing(5, '#4a4685');
    ctx.fillStyle = '#4a4685'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-35, -5); ctx.lineTo(-33, 6); ctx.lineTo(-13, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ff9a2e'; ctx.lineWidth = 3; ctx.beginPath(); for (const x of [-3, 5]) { ctx.moveTo(x, 14); ctx.lineTo(x + (holding ? 1 : -4), 22); } ctx.stroke();
    ctx.fillStyle = '#5d58a3'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(3, 9, 11.5, 7.5, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(15, -6); ctx.lineTo(31, -1); ctx.lineTo(15, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(16, -1); ctx.lineTo(27, -1); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-8, -12, 27, 11, 5); ctx.fill(); ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(-18, -15); ctx.lineTo(-16, -5); ctx.closePath(); ctx.fill();
    for (const x of [2, 12]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, -6.5, 4.2, 0, TAU); ctx.fill(); if (hurt) { ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 2, -8.5); ctx.lineTo(x + 2, -4.5); ctx.moveTo(x + 2, -8.5); ctx.lineTo(x - 2, -4.5); ctx.stroke(); } else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 1.4, -6.2, 1.9, 0, TAU); ctx.fill(); } }
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -20); ctx.quadraticCurveTo(-4, -26, -9, -26); ctx.moveTo(1, -20); ctx.quadraticCurveTo(1, -28, -3, -31); ctx.stroke();
    wing(-3, '#6d67ba');
    ctx.restore();
  }

  function ball(ctx, b, alpha) {
    const r = b.dg.size.w / 2;
    ballArt = ballArt || K().sprite(64, 64, 3, (g) => {
      g.translate(32, 32); K().circle(g, 0, 0, 29); g.fillStyle = '#ff8b2e'; g.fill(); g.save(); g.clip(); g.fillStyle = '#e06b12'; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.arc(-6, -7, 30, 0, TAU, true); g.fill(); g.restore();
      g.strokeStyle = '#5a2608'; g.lineWidth = 3; g.beginPath(); g.moveTo(-29, 0); g.lineTo(29, 0); g.moveTo(0, -29); g.lineTo(0, 29); g.stroke(); for (const s of [-1, 1]) { g.save(); K().circle(g, 0, 0, 28); g.clip(); K().circle(g, s * 33, 0, 22); g.stroke(); g.restore(); }
      g.lineWidth = 4; K().circle(g, 0, 0, 28); g.stroke();
    });
    Dangle.World.pose(b, alpha, pose);
    ctx.save(); ctx.translate(pose.x, pose.y); ctx.rotate(pose.a); ctx.scale(r / 30, r / 30); ctx.drawImage(ballArt.canvas, -32, -32, 64, 64); ctx.restore();
  }
  function hoop(ctx, h, back, col, kick) {
    const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, y = h.y - 14, sag = 62 + kick * 16;
    ctx.lineCap = 'round';
    if (back) { ctx.strokeStyle = 'rgba(42,41,80,0.55)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x0, y - 6); ctx.lineTo(x1, y - 6); ctx.stroke(); return; }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3.2; ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const u = i / 6, a = x0 + (x1 - x0) * u; for (const d of [-1, 1]) { const v = Math.max(0, Math.min(1, u + d * 0.34)); ctx.moveTo(a, y); ctx.quadraticCurveTo(x0 + (x1 - x0) * (u + v) / 2, y + sag * 0.45, h.x + (v - 0.5) * h.w * 0.62, y + sag); } } ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.stroke();
  }

  const TEAM = ['#ff5d5d', '#3d8bff'];
  const kick = [0, 0];
  // Behind the players.
  function back(ctx, W, alpha) {
    const L = W.level;
    if (!L || !L.silly) return;
    const S = L.silly, t = L.t, G = L.party;
    for (const q of S.chilies) {
      if (q.gone > 0.4) { ctx.globalAlpha = 0.25; chili(ctx, q.x, q.y, 0.7, 0); ctx.globalAlpha = 1; } else chili(ctx, q.x, q.y, 1.05 * (1 - Math.max(0, q.gone)), t);
    }
    const k = S.coin;
    if (k && k.who === Dangle.Silly.HOME && !(L.complete && !L.gotCoin && L.t - L.completeT > 0.5)) { const y = k.y + Math.sin(t * 2.2) * 5; glow(ctx, k.x, y, 54 + Math.sin(t * 3) * 4, t); coin(ctx, k.x, y, Dangle.config.COIN_R, t * 2.4); }
    if (G) {
      if (G.coins) for (const c of G.coins) if (c.on) { const e = Dangle.Ui.ease.outBack(Math.min(1, c.t / 0.25)); if (c.big) glow(ctx, c.x, c.y, 62, t); coin(ctx, c.x, c.y + Math.sin(t * 3 + c.x) * 4, (c.big ? 32 : 21) * e, t * 3 + c.x); }
      if (G.ball) { for (const e of L.events) if (e.type === 'score') kick[e.x > L.spec.w / 2 ? 1 : 0] = 1; L.spec.party.hoops.forEach((h) => hoop(ctx, h, true)); }
    }
    for (const b of L.balls) ball(ctx, b, alpha);
    if (G && G.ball) L.spec.party.hoops.forEach((h, i) => { kick[i] *= 0.94; hoop(ctx, h, false, G.solo ? '#ff6f61' : TEAM[1 - i], kick[i] * Math.sin(kick[i] * 14)); });
    for (const q of S.poops) if (q.on && q.st === 1) {
      const life = Dangle.config.POOP_LIFE - q.t; ctx.globalAlpha = Math.min(1, life);
      Dangle.Outfits.poop(ctx, styleOf(W, q.by), q.x, q.y, Math.atan2(q.nx, -q.ny) + (q.body ? q.body.angle - q.a : 0), q.r, q.wob, q.t); ctx.globalAlpha = 1;
    }
  }
  // In front of them.
  function front(ctx, W) {
    const L = W.level;
    if (!L || !L.silly) return;
    const S = L.silly, t = L.t, k = S.coin;
    for (const q of S.poops) if (q.on && q.st === 0) Dangle.Outfits.poop(ctx, styleOf(W, q.by), q.x, q.y + 8, Math.max(-0.6, Math.min(0.6, q.vx / 700)), q.r * 0.92, 0, 0);
    if (S.bird && S.bird.st !== 'away') bird(ctx, S.bird, t, k && k.who === Dangle.Silly.BIRD);
    if (k && k.who !== Dangle.Silly.HOME) coin(ctx, k.x, k.y, 17, t * 4);
  }

  // ---- on a player's head: somebody's poop, a mouth on fire, rocket flames, a rude noise ----
  // ctx is at the head's centre, upright.
  function onHead(ctx, W, p, r, t) {
    if (p.pooped > 0) { ctx.globalAlpha = Math.min(1, p.pooped); Dangle.Outfits.poop(ctx, p.poopedBy || '', 0, -r * 0.72, 0, 13, 0, 0); ctx.globalAlpha = 1; }
    if (p.spicy) {
      const x = r * 0.75; ctx.save(); ctx.translate(0, r * 0.35); if (p.aim.dx < 0) ctx.scale(-1, 1);
      for (const [l, c] of [[34, '#ff5a2e'], [23, '#ffc93c'], [12, '#fff6d6']]) { const q = l * (1 + Math.sin(t * 31 + l) * 0.16); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 4, -q * 0.22); ctx.quadraticCurveTo(x + q * 0.5, -q * 0.5, x + q, Math.sin(t * 23) * 4); ctx.quadraticCurveTo(x + q * 0.5, q * 0.42, x - 4, q * 0.22); ctx.fill(); }
      ctx.restore();
    }
  }
  function flames(ctx, p, x, y, r, t) {
    if (p.rocketT <= 0) return;
    const a = Math.atan2(-Dangle.Player.velY(p.head), -Dangle.Player.velX(p.head)), k = Math.min(1, p.rocketT * 4);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    for (const [l, w, c] of [[104, 19, '#ff5a2e'], [72, 13, '#ffc93c'], [40, 8, '#fff6d6']]) { const q = l * k * (1 + Math.sin(t * 60 + l) * 0.15); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(r * 0.4, -w); ctx.quadraticCurveTo(r + q * 0.5, -w * 1.1, r + q, 0); ctx.quadraticCurveTo(r + q * 0.5, w * 1.1, r * 0.4, w); ctx.fill(); }
    ctx.restore();
  }
  const SAY = ['Nyeh!', 'Ha!', 'Na-na!', 'Bleh!'];
  function bubble(ctx, p, x, y, r) {
    if (p.tauntT <= 0) return;
    const a = Dangle.config.TAUNT_TIME - p.tauntT, e = Dangle.Ui.ease.outBack(Math.min(1, a / 0.18)) * Math.min(1, p.tauntT / 0.15), s = SAY[(p.stats.taunts + p.index) % 4], w = Dangle.Type.measure(s, 25, true) + 30;
    ctx.save(); ctx.translate(x + r * 1.1, y - r * 1.7); ctx.scale(e, e); ctx.rotate(0.08 + Math.sin(a * 22) * 0.05);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-6, -40, w + 8, 44, 20); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(-13, 18); ctx.lineTo(24, 0); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-2, -36, w, 36, 17); ctx.fill(); ctx.beginPath(); ctx.moveTo(7, -6); ctx.lineTo(-6, 11); ctx.lineTo(20, -2); ctx.fill();
    Dangle.Type.plain(ctx, s, w / 2 - 2, -9.5, 25, INK, 'center', null, true); ctx.restore();
  }

  Dangle.DrawSilly = { back, front, onHead, flames, bubble, coin, glow, chili, bird, TEAM };
})();
