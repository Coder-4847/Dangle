// Screens over the game: pause, results, "are you sure".
window.Dangle = window.Dangle || {};

(function () {
  const M = Dangle.Menu, U = Dangle.Ui, C = U.C;
  const T = () => Dangle.Type;
  const S = () => Dangle.Session;
  const St = () => Dangle.Storage;
  const sfx = (n) => { if (Dangle.Audio) Dangle.Audio[n](); };
  const pop = (ctx, cx, cy, u, fn) => { const e = U.ease.outBack(U.clamp01(u * 2.4)); ctx.save(); ctx.translate(cx, cy); ctx.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e); ctx.translate(-cx, -cy); fn(); ctx.restore(); };

  // ---- pause ----
  const pause = M.list('y');
  M.register('pause', {
    enter() {
      const b = (i, label, color, run) => ({ x: 460, y: 208 + i * 110, w: 360, h: 78, label, color, size: 38, run }), lv = Dangle.Worlds.parse(S().state.levelId);
      pause.set([b(0, 'Keep going', C.teal, () => S().resume()), b(1, 'Start over', C.yellow, () => S().restart()), b(2, 'Settings', C.blue, () => M.go('settings')),
        b(3, lv ? 'Levels' : /^party/.test(S().state.levelId) ? 'Games' : 'Main menu', C.coral, () => S().leave())], pause.sel < 3 && M.state.trans ? pause.sel : 0);
    },
    update(dt, a) { if (a.indexOf('pause') >= 0 || a.indexOf('back') >= 0) { S().resume(); return; } pause.update(dt, a); },
    onMove: (x, y) => pause.move(x, y), onClick: (x, y) => pause.click(x, y),
    draw(ctx, t, u) { T().text(ctx, 'Hang on', 640, 146, 88, { align: 'center' }); pause.draw(ctx, t, u); },
  });

  // ---- results ----
  const res = M.list('x');
  let R = null, age = 0;
  M.register('results', {
    enter(p) {
      R = p; age = 0;
      const next = Dangle.Worlds.next(p.id), open = next && St().levelUnlocked(next), b = (label, color, run) => ({ y: 552, h: 74, label, color, size: 36, run });
      const items = [b('Again', C.yellow, () => S().restart()), b('Levels', C.blue, () => S().leave())];
      if (open) items.unshift(b('Next level', C.teal, () => S().play(next)));
      const W = open ? [300, 210, 210] : [260, 260]; let x = 640 - (W.reduce((s, w) => s + w, 0) + 56 * (W.length - 1)) / 2;
      items.forEach((it, i) => { it.x = x; it.w = W[i]; x += W[i] + 56; });
      res.set(items);
    },
    update(dt, a) { age += dt; if (age < 0.35) return; res.update(dt, a); },
    onMove: (x, y) => res.move(x, y), onClick: (x, y) => { if (age > 0.35) res.click(x, y); },
    draw(ctx, t, u) {
      const all = St().totals(), last = !Dangle.Worlds.next(R.id), title = last && all.done === all.total ? 'You did it all!' : R.clean ? 'Flawless!' : 'Made it!';
      pop(ctx, 640, 330, u, () => {
        U.panel(ctx, 300, 170, 680, 350, C.cream, { radius: 36, lip: 12 });
        // The coin: dropped in with a clink, or the empty slot you left behind.
        const cu = U.ease.outBack(U.clamp01((age - 0.5) * 3));
        if (R.coin) { if (cu > 0) { Dangle.DrawSilly.glow(ctx, 880, 306, 62 * cu, t); Dangle.DrawSilly.coin(ctx, 880, 306, 36 * cu, R.newCoin ? t * 3 : 0); } }
        else { ctx.strokeStyle = 'rgba(42,41,80,0.25)'; ctx.lineWidth = 5; ctx.setLineDash([10, 9]); ctx.beginPath(); ctx.arc(880, 306, 32, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        T().plain(ctx, R.coin ? 'Got the coin!' : 'No coin', 880, 370, 20, C.soft, 'center');
        T().plain(ctx, R.name, 640, 250, 30, C.soft, 'center', null, true);
        const shown = R.time * U.ease.outCubic(U.clamp01(age / 0.7));
        T().plain(ctx, Dangle.Hud.fmtTime(shown), 640, 330, 82, C.ink, 'center', null, true);
        if (age > 0.7) { const s = R.newBest && !R.first ? 'New best!' : `Best  ${Dangle.Hud.fmtTime(R.best)}`; T().plain(ctx, s, 640, 370, 26, R.newBest && !R.first ? C.coral : C.soft, 'center'); }
        const n = R.players.length;
        R.players.forEach((p, i) => {
          const x = 640 + (i - (n - 1) / 2) * 164, hop = Math.abs(Math.sin(t * 5 + i * 0.8)) * 12;
          Dangle.Scene.head(ctx, p.char, x - 18, 446 - hop, 1.15, p.deaths > 5 ? 'dizzy' : 'joy', 'res' + i);
          T().plain(ctx, p.deaths ? '\u00d7' + p.deaths : '', x + 14, 458, 28, C.ink, 'left', null, true);
          if (!p.deaths) U.star(ctx, x + 30, 446, 13, true);
          const e = U.ease.outBack(U.clamp01((age - 0.8 - i * 0.15) * 4)), fs = Math.min(19, 19 * 156 / T().measure(p.award, 19)); if (e > 0) { ctx.save(); ctx.translate(x, 502); ctx.scale(e, e); T().plain(ctx, p.award, 0, 0, fs, C.ink, 'center'); ctx.restore(); }
        });
      });
      ctx.save(); ctx.translate(640, 150); ctx.rotate(-0.03 + Math.sin(t * 2) * 0.012); const k = U.ease.outBack(U.clamp01(u * 2)); ctx.scale(k, k); T().text(ctx, title, 0, 0, 104, { align: 'center', fill: R.clean ? C.yellow : '#ffffff' }); ctx.restore();
      res.draw(ctx, t, u);
      if (R.opened.length && age > 1) opened(ctx, t, R.opened);
    },
  });
  // "You can wear this now": a ribbon along the bottom.
  function opened(ctx, t, list) {
    const e = U.ease.outBack(U.clamp01((age - 1) * 2.5)), o = list[0], s = `New ${{ hat: 'hat', glasses: 'glasses', face: 'face', poop: 'poop' }[o.slot]}: ${o.name}!`, w = T().measure(s, 30, true) + 130;
    ctx.save(); ctx.translate(640, 684 + (1 - e) * 90); U.panel(ctx, -w / 2, -24, w, 44, C.coral, { radius: 22, lip: 5 }); T().text(ctx, s, 34, 9, 28, { align: 'center' });
    const fit = Dangle.Wardrobe.clean({ [o.slot]: o.id });
    if (o.slot === 'poop') Dangle.Outfits.poop(ctx, o.id, -w / 2 + 42, 14 - Math.abs(Math.sin(t * 5)) * 8, 0, 24, 0, 0);
    else { const st = Dangle.Scene.puppet('new'); st.face = 'joy'; Dangle.DrawPlayer.drawPuppet(ctx, Object.assign({}, Dangle.Characters.get(R.players[0].char), { outfit: fit }), st, -w / 2 + 42, -6 - Math.abs(Math.sin(t * 5)) * 8, null, { scale: 1.45 }); }
    ctx.restore();
  }

  // ---- erase progress ----
  const yes = M.list('x');
  M.register('confirm', {
    theme: () => 'ice',
    enter() { yes.set([{ x: 350, y: 440, w: 260, h: 80, label: 'Keep it', color: C.teal, run: () => M.back() }, { x: 690, y: 440, w: 260, h: 80, label: 'Erase', color: C.coral, run: () => { St().reset(); M.back(); } }]); },
    update(dt, a) { if (a.indexOf('back') >= 0) { M.back(); return; } yes.update(dt, a); },
    onMove: (x, y) => yes.move(x, y), onClick: (x, y) => yes.click(x, y),
    draw(ctx, t, u) { pop(ctx, 640, 340, u, () => U.panel(ctx, 270, 180, 740, 390, C.cream, { radius: 36 })); T().text(ctx, 'Erase everything?', 640, 288, 62, { align: 'center' }); T().plain(ctx, 'Every finished level, best time and coin will be gone.', 640, 354, 26, C.soft, 'center'); yes.draw(ctx, t, u); },
  });
})();
