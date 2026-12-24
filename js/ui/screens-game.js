// Screens over the game and settings: pause, results, settings, controls, "are you sure".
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
        b(3, lv ? 'Levels' : 'Main menu', C.coral, () => S().leave())], pause.sel < 3 && M.state.trans ? pause.sel : 0);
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
      const next = Dangle.Worlds.next(p.id), open = next && St().levelUnlocked(next), b = (label, color, run) => ({ y: 566, h: 80, label, color, size: 36, run });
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
        U.panel(ctx, 340, 170, 600, 340, C.cream, { radius: 36, lip: 12 });
        T().plain(ctx, R.name, 640, 250, 30, C.soft, 'center', null, true);
        const shown = R.time * U.ease.outCubic(U.clamp01(age / 0.7));
        T().plain(ctx, Dangle.Hud.fmtTime(shown), 640, 330, 82, C.ink, 'center', null, true);
        if (age > 0.7) { const s = R.newBest && !R.first ? 'New best!' : `Best  ${Dangle.Hud.fmtTime(R.best)}`; T().plain(ctx, s, 640, 370, 26, R.newBest && !R.first ? C.coral : C.soft, 'center'); }
        const n = R.players.length;
        R.players.forEach((p, i) => {
          const x = 640 + (i - (n - 1) / 2) * 128, hop = Math.abs(Math.sin(t * 5 + i * 0.8)) * 12;
          Dangle.Scene.head(ctx, p.char, x - 18, 446 - hop, 1.15, p.deaths > 5 ? 'dizzy' : 'joy', 'res' + i);
          T().plain(ctx, p.deaths ? '\u00d7' + p.deaths : '', x + 14, 458, 28, C.ink, 'left', null, true);
          if (!p.deaths) U.star(ctx, x + 30, 446, 13, true);
        });
        if (R.players.some((p) => p.deaths)) T().plain(ctx, 'falls', 640, 498, 18, C.soft, 'center');
      });
      ctx.save(); ctx.translate(640, 150); ctx.rotate(-0.03 + Math.sin(t * 2) * 0.012); const k = U.ease.outBack(U.clamp01(u * 2)); ctx.scale(k, k); T().text(ctx, title, 0, 0, 104, { align: 'center', fill: R.clean ? C.yellow : '#ffffff' }); ctx.restore();
      res.draw(ctx, t, u);
    },
  });

  // ---- settings ----
  let rows = [], sel = 0;
  const full = () => !!document.fullscreenElement;
  const flip = (k, inv) => ({ on: () => St().getSettings()[k] !== !!inv, set() { const s = St().getSettings(); s[k] = !s[k]; } });
  const changed = () => { St().saveSettings(); S().applySettings(); };
  M.register('settings', {
    theme: () => 'ice',
    enter(p) {
      sel = M.state.over ? Math.min(sel, 6) : sel;
      rows = [
        { label: 'Sound', slider: true },
        Object.assign({ label: 'Tap to grab', note: 'Tap once to hold on, tap again to let go' }, flip('toggleGrab')),
        Object.assign({ label: 'Helping hand', note: 'Easier grabs, and you come back next to a friend' }, flip('assist')),
        Object.assign({ label: 'Screen shake' }, flip('reduceShake', true)),
        Object.assign({ label: 'Mouse aiming', note: 'Player 1 reaches for the pointer and grabs with the buttons' }, flip('mouseAim')),
        { label: 'Full screen', on: full, set() { const q = full() ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (q && q.catch) q.catch(() => {}); } },
        { label: 'Controls', go: () => M.go('controls') },
      ];
      if (!M.state.over) rows.push({ label: 'Erase progress', danger: true, go: () => M.go('confirm') });
      rows.forEach((r, i) => { Object.assign(r, { x: 300, y: 142 + i * 66, w: 680, h: 58, f: 0, v: r.on && r.on() ? 1 : 0 }); });
      sel = Math.min(sel, rows.length - 1);
    },
    update(dt, a) {
      rows.forEach((r, i) => { r.f = U.approach(r.f, i === sel ? 1 : 0, 18, dt); if (r.on) r.v = U.approach(r.v, r.on() ? 1 : 0, 20, dt); });
      for (const k of a) {
        const r = rows[sel];
        if (k === 'up' || k === 'down') { sel = (sel + (k === 'up' ? -1 : 1) + rows.length) % rows.length; sfx('uiMove'); }
        else if (k === 'back') { M.back(); return; }
        else if (r.slider && (k === 'left' || k === 'right')) volume(St().getSettings().volume + (k === 'left' ? -0.1 : 0.1));
        else if (r.go && k === 'confirm') { r.go(); return; }
        else if (r.set && (k === 'confirm' || k === 'left' || k === 'right')) { r.set(); changed(); }
      }
    },
    onMove(x, y) { const i = M.hit(rows, x, y); if (i >= 0) sel = i; if (i === 0 && Dangle.Input.pointer.buttons[0] && x > 640) volume((x - 700) / 230); },
    onClick(x, y) {
      const r = rows[M.hit(rows, x, y)];
      if (x < 120 && y < 110) { sfx('uiBack'); M.back(); } else if (!r) return;
      else if (r.slider) volume((x - 700) / 230); else { sfx('uiConfirm'); if (r.go) r.go(); else { r.set(); changed(); } }
    },
    draw(ctx, t, u) {
      U.roundButton(ctx, 62, 62, 28, C.cream); U.arrow(ctx, 60, 61, 13, 'left', C.ink);
      T().text(ctx, 'Settings', 640, 100, 76, { align: 'center' });
      rows.forEach((r, i) => {
        const e = U.ease.outCubic(U.clamp01(u * 2.4 - i * 0.1)), x = r.x + (1 - e) * 120, cy = r.y + r.h / 2;
        ctx.save(); ctx.globalAlpha *= e;
        if (r.f > 0.02) { ctx.globalAlpha *= r.f; U.round(ctx, x - 8, r.y - 8, r.w + 16, r.h + 16, 28, '#ffffff'); ctx.globalAlpha /= r.f; }
        U.round(ctx, x - 4, r.y - 4, r.w + 8, r.h + 8, 24, C.ink); U.round(ctx, x, r.y, r.w, r.h, 20, r.danger ? '#ffd9d5' : C.cream);
        T().plain(ctx, r.label, x + 28, cy + 10, 29, r.danger ? '#c62f3f' : C.ink, 'left', null, true);
        if (r.slider) U.slider(ctx, x + 400, cy, 230, St().getSettings().volume, r.f);
        else if (r.on) U.toggle(ctx, x + r.w - 116, cy, r.v, r.f);
        else U.arrow(ctx, x + r.w - 44, cy, 12, 'right', r.danger ? '#c62f3f' : C.ink);
        ctx.restore();
      });
      const n = rows[sel].note; if (n) { const w = T().measure(n, 22) + 44; U.round(ctx, 640 - w / 2, 672, w, 38, 19, C.ink); T().plain(ctx, n, 640, 698, 22, '#ffffff', 'center'); }
    },
  });
  function volume(v) { St().getSettings().volume = Math.round(U.clamp01(v) * 20) / 20; changed(); sfx('uiMove'); }

  // ---- controls ----
  M.register('controls', {
    theme: () => 'ice',
    update(dt, a) { if (a.indexOf('back') >= 0 || a.indexOf('confirm') >= 0) M.back(); },
    onClick() { sfx('uiBack'); M.back(); },
    draw(ctx, t) {
      U.roundButton(ctx, 62, 62, 28, C.cream); U.arrow(ctx, 60, 61, 13, 'left', C.ink);
      T().text(ctx, 'Controls', 640, 100, 76, { align: 'center' });
      U.panel(ctx, 170, 146, 940, 440, C.cream, { radius: 34 });
      const col = [300, 560, 720, 920];
      ['Reach / swing', 'Left hand', 'Right hand'].forEach((s, i) => T().plain(ctx, s, [col[1] - 60, col[2] + 20, col[3] + 40][i], 196, 24, C.soft, 'center'));
      ['k1', 'k2', 'k3', 'p0'].forEach((d, i) => {
        const y = 224 + i * 88, l = Dangle.Input.labels(d), pad = d === 'p0', K = Dangle.Input.KEYS[d], down = (c) => !!K && Dangle.Input.isDown(c);
        if (i) { ctx.fillStyle = 'rgba(42,41,80,0.1)'; ctx.fillRect(200, y - 14, 880, 3); }
        T().plain(ctx, pad ? 'Gamepad' : 'Keys ' + (i + 1), 210, y + 42, 28, C.ink, 'left', null, true);
        if (pad) { T().plain(ctx, 'Left stick', col[1] - 60, y + 42, 26, C.ink, 'center', null, true); U.key(ctx, col[2] - 12, y + 10, 'LB', false, 44); U.key(ctx, col[3] + 10, y + 10, 'RB', false, 44); return; }
        const arrows = d === 'k3', L = arrows ? ['', '', '', ''] : l[0].split(' '), order = [['up', 1, 0, L[0]], ['left', 0, 1, L[1]], ['down', 1, 1, L[2]], ['right', 2, 1, L[3]]];
        for (const [a, gx, gy, s] of order) { const kx = col[1] - 112 + gx * 36, ky = y - 5 + gy * 36; U.key(ctx, kx, ky, s, down(K[a]), 33); if (arrows) U.arrow(ctx, kx + 16.5, ky + 16.5, 7, a); }
        U.key(ctx, col[2] - 2, y + 10, l[1], down(K.grabL), 44); U.key(ctx, col[3] + 18, y + 10, l[2], down(K.grabR), 44);
      });
      T().plain(ctx, 'On your own? Use any of these. Hold R to start over, Esc to pause.', 640, 640, 26, '#ffffff', 'center', C.ink);
    },
  });

  // ---- erase progress ----
  const yes = M.list('x');
  M.register('confirm', {
    theme: () => 'ice',
    enter() { yes.set([{ x: 350, y: 440, w: 260, h: 80, label: 'Keep it', color: C.teal, run: () => M.back() }, { x: 690, y: 440, w: 260, h: 80, label: 'Erase', color: C.coral, run: () => { St().reset(); M.back(); } }]); },
    update(dt, a) { if (a.indexOf('back') >= 0) { M.back(); return; } yes.update(dt, a); },
    onMove: (x, y) => yes.move(x, y), onClick: (x, y) => yes.click(x, y),
    draw(ctx, t, u) { pop(ctx, 640, 340, u, () => U.panel(ctx, 270, 180, 740, 390, C.cream, { radius: 36 })); T().text(ctx, 'Erase everything?', 640, 288, 62, { align: 'center' }); T().plain(ctx, 'Every finished level and best time will be gone.', 640, 354, 26, C.soft, 'center'); yes.draw(ctx, t, u); },
  });
})();
