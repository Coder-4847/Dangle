// Party games: picking one, and who won.
window.Dangle = window.Dangle || {};

(function () {
  const M = Dangle.Menu, U = Dangle.Ui, C = U.C;
  const T = () => Dangle.Type, S = () => Dangle.Session, St = () => Dangle.Storage;
  const sfx = (n) => { if (Dangle.Audio) Dangle.Audio[n](); };
  const LIST = Dangle.PartyGames, W = 340, H = 330;
  const cards = LIST.map((g, i) => ({ x: 84 + i * 386, y: 196, w: W, h: H, f: 0 }));
  const score = (g, v) => `${g.unit === 'seconds' ? v.toFixed(1) : v} ${v === 1 ? g.unit.replace(/s$/, '') : g.unit}`;
  let sel = 0;
  const play = () => { sfx('uiConfirm'); S().play(LIST[sel].id); };
  M.register('party', {
    quiet: true, theme: () => 'night',
    enter(p) { const i = LIST.findIndex((g) => g.id === (p.id || S().state.levelId)); if (i >= 0) sel = i; },
    update(dt, a) {
      cards.forEach((c, i) => { c.f = U.approach(c.f, i === sel ? 1 : 0, 18, dt); });
      for (const k of a) {
        if (k === 'left' || k === 'right') { sel = (sel + (k === 'left' ? -1 : 1) + LIST.length) % LIST.length; sfx('uiMove'); }
        else if (k === 'confirm') { play(); return; } else if (k === 'back') { sfx('uiBack'); M.back(); return; }
      }
    },
    onMove(x, y) { const i = M.hit(cards, x, y); if (i >= 0 && i !== sel) { sel = i; sfx('uiMove'); } },
    onClick(x, y) { const i = M.hit(cards, x, y); if (i >= 0) { sel = i; play(); } else if (x < 120 && y < 110) { sfx('uiBack'); M.back(); } },
    draw(ctx, t, u) {
      U.roundButton(ctx, 62, 62, 28, C.cream); U.arrow(ctx, 60, 61, 13, 'left', C.ink);
      T().text(ctx, 'Party games', 640, 122, 84, { align: 'center' });
      const solo = (S().state.roster || [0]).length === 1;
      LIST.forEach((g, i) => {
        const c = cards[i], e = U.ease.outBack(U.clamp01(u * 2 - i * 0.18)), k = c.f, s = 1 + 0.07 * k, best = St().partyBest(g.id);
        ctx.save(); ctx.translate(c.x + W / 2, c.y + H / 2 + (1 - e) * 500 + Math.sin(t * 3) * 3 * k); ctx.rotate((1 - k) * (i - 1) * 0.02); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
        if (k > 0.02) { ctx.globalAlpha *= k; U.round(ctx, -12, -12, W + 24, H + 33, 36, '#ffffff'); ctx.globalAlpha /= k; }
        U.panel(ctx, 0, 0, W, H, C.cream, { radius: 26 });
        ctx.save(); ctx.beginPath(); ctx.roundRect(10, 10, W - 20, 180, 18); ctx.clip(); ctx.drawImage(Dangle.Scene.thumb(g.id), 10, 10, W - 20, 180); ctx.restore();
        T().text(ctx, g.name, W / 2, 240, 38, { align: 'center', fill: [C.yellow, '#ff9a4a', C.pink][i] });
        const [a, b] = split(g.line); T().plain(ctx, a, W / 2, 278, 21, C.ink, 'center'); T().plain(ctx, b, W / 2, 304, 21, C.ink, 'center');
        ctx.restore();
        if (solo && best) T().text(ctx, 'Your best: ' + score(g, best), c.x + W / 2, 596, 28, { align: 'center' });
      });
      T().plain(ctx, solo ? 'On your own you play for a high score. Better with friends!' : 'Pick one!', 640, 668, 26, '#ffffff', 'center', C.ink);
    },
  });
  function split(s) { const w = s.split(' '); let a = ''; while (w.length && T().measure(a + w[0], 21) < 260) a += w.shift() + ' '; return [a.trim(), w.join(' ')]; }

  // ---- who won ----
  const res = M.list('x');
  let R = null, age = 0;
  M.register('partyresults', {
    enter(p) {
      R = p; age = 0;
      res.set([{ x: 350, y: 580, w: 260, h: 80, label: p.players.length > 1 ? 'Rematch' : 'Again', color: C.teal, size: 36, run: () => S().restart() }, { x: 670, y: 580, w: 260, h: 80, label: 'Games', color: C.blue, size: 36, run: () => S().leave() }]);
    },
    update(dt, a) { age += dt; if (age > 0.5) res.update(dt, a); },
    onMove: (x, y) => res.move(x, y), onClick: (x, y) => { if (age > 0.5) res.click(x, y); },
    draw(ctx, t, u) {
      const g = LIST.find((q) => q.id === R.id), n = R.players.length, solo = n === 1, win = R.players.filter((p) => p.won);
      const title = solo ? (R.newBest ? 'New best!' : 'Nice going!') : !win.length ? "It's a draw!" : win.length === 1 ? Dangle.Characters.get(win[0].char).name + ' wins!' : R.teams ? (win[0].team ? 'Blue wins!' : 'Red wins!') : 'Shared win!';
      const step = 200, x0 = 640 - (n - 1) * step / 2;
      R.players.forEach((p, i) => {
        const x = x0 + i * step, h = p.won || solo ? 190 : 110, e = U.ease.outBack(U.clamp01(u * 2 - i * 0.12)), y = 530 - h * e, ch = Dangle.Characters.get(p.char), hop = p.won || solo ? Math.abs(Math.sin(t * 6 + i)) * 26 : 0;
        U.panel(ctx, x - 82, y, 164, 534 - y, R.teams ? Dangle.DrawSilly.TEAM[p.team] : ch.body, { radius: 20 });
        T().text(ctx, solo ? score(g, p.score) : g.unit === 'seconds' ? String(p.score) : String(p.score), x, y + 66, solo ? 29 : 56, { align: 'center' });
        const st = Dangle.Scene.puppet('win' + i); st.face = p.won || solo ? 'joy' : i % 2 ? 'dizzy' : 'strain'; st.lookY = 0; st.lookX = 0.2;
        const up = p.won || solo; Dangle.DrawPlayer.drawPuppet(ctx, ch, st, x, y - 40 - hop, up ? [{ x: -30, y: -38 + Math.sin(t * 9) * 5 }, { x: 30, y: -38 - Math.sin(t * 9) * 5 }] : [{ x: -30, y: 18 }, { x: 30, y: 18 }], { scale: 1.75, closed: up });
        if (solo && !R.newBest) { T().plain(ctx, 'Best', x, y + 112, 22, C.ink, 'center'); T().plain(ctx, score(g, R.best), x, y + 140, 22, C.ink, 'center'); }
        T().plain(ctx, p.award, x, 560, 19, '#ffffff', 'center', C.ink);
      });
      ctx.save(); ctx.translate(640, 150); ctx.rotate(-0.03 + Math.sin(t * 2) * 0.012); const k = U.ease.outBack(U.clamp01(u * 2)); ctx.scale(k, k); T().text(ctx, title, 0, 0, 108, { align: 'center', fill: R.teams && win.length ? Dangle.DrawSilly.TEAM[win[0].team] : win.length === 1 ? Dangle.Characters.get(win[0].char).body : C.yellow }); ctx.restore();
      res.draw(ctx, t, u);
    },
  });
})();
