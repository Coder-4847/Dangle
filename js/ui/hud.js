// In-game HUD: title card, clock, hints, player tags, bubbles for anyone off screen, the pause button and the hold-R
// ring. Menus are separate (js/ui/menus.js).
window.Dangle = window.Dangle || {};

(function () {
  const U = () => Dangle.Ui;
  const sc = { x: 0, y: 0 };

  function fmtTime(t) {
    const d = Math.floor(t * 10 + 1e-6), m = Math.floor(d / 600), s = (d - m * 600) / 10;
    return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
  }

  // ---- hints ---- short, on the first levels that need them. {move} etc. become the player's own keys.
  const HINTS = {
    move: [['Reach with', '@move'], ['Hold', '@l', 'or', '@r', 'to grab on']],
    grab: null,                                                     // (part of 'move')
    swing: [['Hold on and steer to swing.', 'One hand, then the other']],
    letgo: [['Swing, then let go on the way up to fly']],
    wheel: [['Grab a knob, ride it round, hop off']],
    crumble: [["These don't last. Keep moving"]],
    ice: [['Ice only holds for a second']],
    belt: [['Belts carry your hands along too']],
    balloon: [['Grab the balloon and steer']],
    cannon: [['Jump in!']],
    aim: [['Jump in, wait for it, press a grab key to fire']],
    train: [['Catch a ride']],
    coin: [['Carry the gold coin to the finish to keep it']],
    silly: [['@p', 'to poop,', '@t', 'to be rude']],
    chili: [['Eat the chilli, then press', '@p']],
  };
  function drawHints(ctx, L, viewW, s) {
    const lines = []; for (const h of L.spec.hints) if (HINTS[h]) lines.push(...HINTS[h]);
    if (!lines.length) return;
    const a = Math.min(1, Math.max(0, (L.t - 1.5) / 0.3)) * (L.complete ? Math.max(0, 1 - (L.t - L.completeT) * 4) : 1);
    if (a <= 0) return;
    const single = Dangle.Session.state.players === 1, dev = single ? Dangle.Input.state.last : Dangle.Session.state.roster ? Dangle.Session.state.roster[0] : 'k1', lb = Dangle.Input.labels(dev), K = Dangle.Input.KEYS[dev];
    const T = Dangle.Type, fs = 27, sz = 38;
    const w1 = (p) => (p[0] === '@' ? Math.max(sz, T.measure(sub(p), sz * 0.5, true) + sz * 0.56) : T.measure(p, fs));
    const sub = (p) => (p === '@move' ? lb[0] : p === '@l' ? lb[1] : p === '@r' ? lb[2] : p === '@p' ? lb[3] : lb[4]);
    ctx.save(); ctx.translate(viewW / 2, 74 * s); ctx.scale(s, s); ctx.globalAlpha = a;
    lines.forEach((parts, i) => {
      const w = parts.reduce((q, p) => q + w1(p) + 12, -12), y = i * 66;
      U().round(ctx, -w / 2 - 28, y, w + 56, 56, 28, 'rgba(42,41,80,0.88)');
      let x = -w / 2;
      for (const p of parts) {
        if (p[0] === '@') U().key(ctx, x, y + 8, sub(p), dev === 'm' ? !!Dangle.Input.pointer.buttons[p === '@l' ? 0 : p === '@r' ? 1 : 2] : !!K && (p === '@l' ? Dangle.Input.isDown(K.grabL) : p === '@r' ? Dangle.Input.isDown(K.grabR) : p === '@p' ? Dangle.Input.isDown(K.poop) : p === '@t' ? Dangle.Input.isDown(K.taunt) : ['up', 'down', 'left', 'right'].some((q) => Dangle.Input.isDown(K[q]))), sz);
        else T.plain(ctx, p, x, y + 38, fs, '#ffffff');
        x += w1(p) + 12;
      }
    });
    ctx.restore();
  }

  function bubbles(ctx, W, s) {
    for (const a of Dangle.Camera.arrows) {
      const p = W.players[a.index];
      if (!p) continue;
      ctx.save(); ctx.translate(a.x, a.y); ctx.scale(s, s);
      ctx.fillStyle = p.look.dark; ctx.beginPath(); ctx.arc(0, 0, 36, 0, 7); ctx.fill();
      ctx.save(); ctx.rotate(a.angle); ctx.beginPath(); ctx.moveTo(56, 0); ctx.lineTo(28, -19); ctx.lineTo(28, 19); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 31, 0, 7); ctx.fill();
      Dangle.DrawPlayer.drawPuppet(ctx, p.look, Object.assign(Dangle.Scene.puppet('off' + a.index), { face: 'panic', lookX: 0, lookY: 0.2 }), 0, 3, null, { scale: 0.92 });
      ctx.restore();
    }
  }

  // Little numbered pointers, so four friends can tell who is who. They fade once everyone has settled in.
  function tags(ctx, W, viewW, viewH, s) {
    if (W.players.length < 2) return;
    for (const p of W.players) {
      if (p.dead || p.captive) continue;
      const a = Math.max(0.55, Math.min(1, 4 - W.level.t));
      Dangle.Camera.worldToScreen(p.head.position.x, p.head.position.y - 58, viewW, viewH, sc);
      ctx.save(); ctx.translate(sc.x, sc.y); ctx.scale(s, s); ctx.globalAlpha = a;
      U().round(ctx, -17, -26, 34, 24, 12, p.look.dark); ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(7, -4); ctx.lineTo(0, 5); ctx.fill();
      Dangle.Type.plain(ctx, 'P' + (p.index + 1), 0, -8, 17, '#ffffff', 'center', null, true);
      ctx.restore();
    }
  }

  function holdRing(ctx, x, y, s, k) {
    if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
    ctx.fillStyle = '#2a2950'; ctx.beginPath(); ctx.arc(0, 0, 58, 0, 7); ctx.fill();
    ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.arc(0, 0, 42, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
    Dangle.Type.plain(ctx, 'R', 0, 14, 40, '#ffffff', 'center', null, true);
    Dangle.Type.text(ctx, 'Starting over...', 0, 102, 30, { align: 'center' });
    ctx.restore();
  }

  // The level's name swings in and out at the start.
  function card(ctx, L, viewW, viewH, s) {
    const t = L.t, IN = 0.35, STAY = 1.35, OUT = 0.3;
    if (t > IN + STAY + OUT || L.party) return;
    const e = t < IN ? U().ease.outBack(t / IN) : t < IN + STAY ? 1 : 1 - U().ease.outCubic((t - IN - STAY) / OUT);
    const p = Dangle.Worlds.parse(L.id);
    ctx.save(); ctx.translate(viewW / 2, viewH * 0.3 - (1 - e) * viewH * 0.55); ctx.scale(s, s); ctx.rotate((1 - e) * -0.12 - 0.02);
    if (p) Dangle.Type.text(ctx, `${p.w}-${p.n}`, 0, -62, 46, { align: 'center', fill: '#ffc93c' });
    Dangle.Type.text(ctx, L.spec.name, 0, 24, 96, { align: 'center' });
    ctx.restore();
  }

  // Next to the clock: an empty slot until somebody carries the coin.
  function coinSlot(ctx, L) {
    const k = L.silly && L.silly.coin;
    if (!k) return;
    U().round(ctx, 150, 18, 44, 44, 22, 'rgba(42,41,80,0.85)');
    if (L.complete ? L.gotCoin : k.who >= 0) Dangle.DrawSilly.coin(ctx, 172, 40, 17, 0);
    else if (k.who === Dangle.Silly.BIRD && Math.sin(L.t * 12) > 0) Dangle.Type.plain(ctx, '!', 172, 51, 32, '#ff6f61', 'center', null, true);
    else { ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(172, 40, 13, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  }

  // opts: { restartHold (0..1), playing }
  function draw(ctx, W, viewW, viewH, opts) {
    const L = W.level;
    if (!L) return;
    const s = Math.min(viewW / 1280, viewH / 720), t = L.complete ? L.time : L.started ? L.t - L.startT : 0;
    tags(ctx, W, viewW, viewH, s);
    bubbles(ctx, W, s);
    if (opts.playing) {
      if (L.party) Dangle.HudParty.draw(ctx, W, viewW, viewH, s, opts.dt || 0);
      else {
        ctx.save(); ctx.scale(s, s);
        U().round(ctx, 18, 18, 122, 44, 22, 'rgba(42,41,80,0.85)'); Dangle.Type.plain(ctx, fmtTime(t), 79, 50, 28, '#ffffff', 'center', null, true);
        coinSlot(ctx, L);
        ctx.restore();
      }
      ctx.save(); ctx.translate(viewW - 44 * s, 40 * s); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(42,41,80,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); U().round(ctx, -9, -10, 6.5, 20, 3, '#ffffff'); U().round(ctx, 2.5, -10, 6.5, 20, 3, '#ffffff');
      ctx.restore();
      drawHints(ctx, L, viewW, s);
      card(ctx, L, viewW, viewH, s);
      holdRing(ctx, viewW / 2, viewH * 0.42, s, opts.restartHold || 0);
    }
  }
  // The mouse player's pointer: each half fills in its glove's colour while that hand is holding on.
  function pointer(ctx, x, y, s, look, buttons) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
    for (const [c, w] of [['#2a2950', 10], ['#ffffff', 5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.stroke(); }
    [Math.PI / 2, -Math.PI / 2].forEach((a, i) => { if (!buttons[i]) return; ctx.strokeStyle = Dangle.Characters.GLOVES[i].fill; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 14, a + 0.25, a + Math.PI - 0.25); ctx.stroke(); });
    ctx.fillStyle = '#2a2950'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = look.body; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 7); ctx.fill();
    ctx.restore();
  }

  // Is this click on the pause button?
  function onPause(x, y, viewW, viewH) { const s = Math.min(viewW / 1280, viewH / 720); return Math.hypot(x - (viewW - 44 * s), y - 40 * s) < 34 * s; }

  Dangle.Hud = { draw, pointer, onPause, fmtTime };
})();
