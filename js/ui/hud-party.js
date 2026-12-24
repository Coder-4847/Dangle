// The scoreboard of a party game: scores, the clock, the countdown and round calls.
window.Dangle = window.Dangle || {};

(function () {
  const U = () => Dangle.Ui, T = () => Dangle.Type;
  const pop = [];                       // per score: how recently it went up (1..0)
  const seen = [];
  let calls = { text: '', sub: '', t: 9 };

  function reset() { pop.length = seen.length = 0; calls.t = 9; }
  function clock(t) { const s = Math.ceil(t); return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`; }

  // Reads this frame's events (before game.js clears them).
  function consume(W) {
    for (const e of W.level.events) {
      if (e.type === 'round') { const p = W.players[e.player]; calls = { text: W.players.length < 2 ? 'Down you go!' : p ? 'P' + (e.player + 1) + ' hangs on!' : 'Nobody!', fill: p ? p.look.body : '#ffffff', t: 0 }; }
      else if (e.type === 'score') calls = { text: 'Swish!', fill: W.level.party.solo ? '#ffc93c' : Dangle.DrawSilly.TEAM[e.team], t: 0 };
      else if (e.type === 'count' && e.n === 0) calls = { text: 'Go!', fill: '#ffc93c', t: 0 };
    }
  }

  function draw(ctx, W, viewW, viewH, s, dt) {
    const L = W.level, G = L.party, n = G.scores.length, hoops = G.kind === 'hoops', hang = G.kind === 'hang';
    calls.t += dt;
    for (let i = 0; i < n; i++) { if (seen[i] !== undefined && G.scores[i] > seen[i] && !(hang && G.solo)) pop[i] = 1; seen[i] = G.scores[i]; pop[i] = Math.max(0, (pop[i] || 0) - dt * 2.5); }
    ctx.save(); ctx.translate(viewW / 2, 0); ctx.scale(s, s);
    const chips = hoops && !G.solo ? 2 : n && !G.solo ? n : 1, mid = !hang, W1 = 118, gap = 14, clockW = mid ? 132 : 0;
    // Chips left and right of the clock.
    const order = []; for (let i = 0; i < chips; i++) order.push(i);
    const half = Math.ceil(chips / 2), total = chips * (W1 + gap) + (mid ? clockW + gap : 0) - gap; let x = -total / 2;
    for (let i = 0; i <= chips; i++) {
      if (mid && i === half) {
        const low = G.t <= 10 && Math.sin(L.t * 9) > 0;
        U().round(ctx, x, 14, clockW, 56, 28, low ? '#ff5d5d' : '#2a2950'); T().plain(ctx, clock(G.t), x + clockW / 2, 54, 36, '#ffffff', 'center', null, true); x += clockW + gap;
      }
      if (i === chips) break;
      const team = hoops && !G.solo, p = W.players[i], k = 1 + 0.25 * Math.sin((pop[i] || 0) * Math.PI);
      ctx.save(); ctx.translate(x + W1 / 2, 42); ctx.scale(k, k);
      U().round(ctx, -W1 / 2 - 4, -32, W1 + 8, 64, 32, '#2a2950'); U().round(ctx, -W1 / 2, -28, W1, 56, 28, team ? Dangle.DrawSilly.TEAM[i] : p ? p.look.body : '#ffc93c');
      const v = hang && G.solo ? G.scores[0].toFixed(1) : String(G.scores[i] || 0);
      if (team) T().text(ctx, v, 0, 14, 42, { align: 'center' });
      else { Dangle.DrawPlayer.drawPuppet(ctx, p.look, Object.assign(Dangle.Scene.puppet('chip' + i), { face: pop[i] > 0 ? 'joy' : p.dead ? 'panic' : 'idle' }), -29, 3, null, { scale: 0.92 }); T().text(ctx, v, 24, 13, hang && G.solo ? 27 : 40, { align: 'center' }); }
      ctx.restore(); x += W1 + gap;
    }
    ctx.restore();

    const line = { coins: 'Grab the most coins!', hoops: G.solo ? 'Score as many as you can!' : 'Red shoots right, blue shoots left', hang: G.solo ? 'How long can you last?' : 'Be the last one hanging!' }[G.kind];
    if (G.ready > 0 && !L.complete) {
      const c = Math.ceil(G.ready), u = 1 - (G.ready - Math.floor(G.ready)), k = 1.5 - 0.5 * U().ease.outCubic(Math.min(1, u * 3));
      ctx.save(); ctx.translate(viewW / 2, viewH * 0.45); ctx.scale(s, s);
      if (hang && G.round > 1) T().text(ctx, 'Round ' + G.round, 0, 0, 92, { align: 'center' });
      else { T().text(ctx, line, 0, -112, 50, { align: 'center' }); ctx.scale(k, k); T().text(ctx, String(c), 0, 60, 170, { align: 'center', fill: '#ffc93c' }); }
      ctx.restore();
    } else if (calls.t < 1.3) {
      const e = calls.t < 0.25 ? U().ease.outBack(calls.t / 0.25) : calls.t > 1.05 ? Math.max(0, 1 - (calls.t - 1.05) * 4) : 1;
      ctx.save(); ctx.translate(viewW / 2, viewH * 0.4); ctx.scale(s * e, s * e); ctx.rotate(-0.05); T().text(ctx, calls.text, 0, 30, 112, { align: 'center', fill: calls.fill }); ctx.restore();
    }
    if (hoops && !G.solo) W.players.forEach((p) => {                    // team colours over everybody's head
      if (p.dead || p.captive) return;
      const q = { x: 0, y: 0 }; Dangle.Camera.worldToScreen(p.head.position.x, p.head.position.y + 34, viewW, viewH, q);
      ctx.save(); ctx.translate(q.x, q.y); ctx.scale(s, s); U().round(ctx, -17, -5, 34, 10, 5, '#2a2950'); U().round(ctx, -14, -2.5, 28, 5, 2.5, Dangle.DrawSilly.TEAM[Dangle.Party.team(p.index)]); ctx.restore();
    });
  }

  Dangle.HudParty = { draw, consume, reset };
})();
