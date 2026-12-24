// Settings and the controls overview.
window.Dangle = window.Dangle || {};

(function () {
  const M = Dangle.Menu, U = Dangle.Ui, C = U.C;
  const T = () => Dangle.Type;
  const S = () => Dangle.Session;
  const St = () => Dangle.Storage;
  const sfx = (n) => { if (Dangle.Audio) Dangle.Audio[n](); };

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
        { label: 'Sounds', slider: 'volume' }, { label: 'Music', slider: 'music' },
        Object.assign({ label: 'Tap to grab', note: 'Tap once to hold on, tap again to let go' }, flip('toggleGrab')),
        Object.assign({ label: 'Helping hand', note: 'Easier grabs, and you come back next to a friend' }, flip('assist')),
        Object.assign({ label: 'Screen shake' }, flip('reduceShake', true)),
        { label: 'Full screen', on: full, set() { const q = full() ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (q && q.catch) q.catch(() => {}); } },
        { label: 'Controls', go: () => M.go('controls') },
      ];
      if (!M.state.over) rows.push({ label: 'Erase progress', danger: true, go: () => M.go('confirm') });
      rows.forEach((r, i) => { Object.assign(r, { x: 300, y: 134 + i * 59, w: 680, h: 51, f: 0, v: r.on && r.on() ? 1 : 0 }); });
      sel = Math.min(sel, rows.length - 1);
    },
    update(dt, a) {
      rows.forEach((r, i) => { r.f = U.approach(r.f, i === sel ? 1 : 0, 18, dt); if (r.on) r.v = U.approach(r.v, r.on() ? 1 : 0, 20, dt); });
      for (const k of a) {
        const r = rows[sel];
        if (k === 'up' || k === 'down') { sel = (sel + (k === 'up' ? -1 : 1) + rows.length) % rows.length; sfx('uiMove'); }
        else if (k === 'back') { M.back(); return; }
        else if (r.slider && (k === 'left' || k === 'right')) volume(r.slider, St().getSettings()[r.slider] + (k === 'left' ? -0.1 : 0.1));
        else if (r.go && k === 'confirm') { r.go(); return; }
        else if (r.set && (k === 'confirm' || k === 'left' || k === 'right')) { r.set(); changed(); }
      }
    },
    onMove(x, y) { const i = M.hit(rows, x, y); if (i >= 0) sel = i; if (i >= 0 && rows[i].slider && Dangle.Input.pointer.buttons[0] && x > 640) volume(rows[i].slider, (x - 700) / 230); },
    onClick(x, y) {
      const r = rows[M.hit(rows, x, y)];
      if (x < 120 && y < 110) { sfx('uiBack'); M.back(); } else if (!r) return;
      else if (r.slider) volume(r.slider, (x - 700) / 230); else { sfx('uiConfirm'); if (r.go) r.go(); else { r.set(); changed(); } }
    },
    draw(ctx, t, u) {
      U.roundButton(ctx, 62, 62, 28, C.cream); U.arrow(ctx, 60, 61, 13, 'left', C.ink);
      T().text(ctx, 'Settings', 640, 100, 76, { align: 'center' });
      rows.forEach((r, i) => {
        const e = U.ease.outCubic(U.clamp01(u * 2.4 - i * 0.1)), x = r.x + (1 - e) * 120, cy = r.y + r.h / 2;
        ctx.save(); ctx.globalAlpha *= e;
        if (r.f > 0.02) { ctx.globalAlpha *= r.f; U.round(ctx, x - 8, r.y - 8, r.w + 16, r.h + 16, 28, '#ffffff'); ctx.globalAlpha /= r.f; }
        U.round(ctx, x - 4, r.y - 4, r.w + 8, r.h + 8, 24, C.ink); U.round(ctx, x, r.y, r.w, r.h, 20, r.danger ? '#ffd9d5' : C.cream);
        T().plain(ctx, r.label, x + 28, cy + 10, 28, r.danger ? '#c62f3f' : C.ink, 'left', null, true);
        if (r.slider) U.slider(ctx, x + 400, cy, 230, St().getSettings()[r.slider], r.f);
        else if (r.on) U.toggle(ctx, x + r.w - 116, cy, r.v, r.f);
        else U.arrow(ctx, x + r.w - 44, cy, 12, 'right', r.danger ? '#c62f3f' : C.ink);
        ctx.restore();
      });
      const n = rows[sel].note; if (n) { const w = T().measure(n, 22) + 44; U.round(ctx, 640 - w / 2, 672, w, 38, 19, C.ink); T().plain(ctx, n, 640, 698, 22, '#ffffff', 'center'); }
    },
  });
  function volume(k, v) { St().getSettings()[k] = Math.round(U.clamp01(v) * 20) / 20; changed(); sfx('uiMove'); }

  // ---- controls ----
  M.register('controls', {
    theme: () => 'ice',
    update(dt, a) { if (a.indexOf('back') >= 0 || a.indexOf('confirm') >= 0) M.back(); },
    onClick() { sfx('uiBack'); M.back(); },
    draw(ctx, t) {
      U.roundButton(ctx, 62, 62, 28, C.cream); U.arrow(ctx, 60, 61, 13, 'left', C.ink);
      T().text(ctx, 'Controls', 640, 100, 76, { align: 'center' });
      U.panel(ctx, 60, 146, 1160, 456, C.cream, { radius: 34 });
      const col = [300, 440, 520, 670];
      ['Reach / swing', 'Left hand', 'Right hand', 'Poop', 'Be rude'].forEach((s, i) => T().plain(ctx, s, [col[1] - 60, col[2] + 20, col[3] + 40, 890, 1080][i], 196, 24, C.soft, 'center'));
      ['m', 'k1', 'k2', 'k3', 'p0'].forEach((d, i) => {
        const y = 217 + i * 77, l = Dangle.Input.labels(d), pad = d === 'p0', K = Dangle.Input.KEYS[d], down = (c) => !!K && Dangle.Input.isDown(c);
        if (i) { ctx.fillStyle = 'rgba(42,41,80,0.1)'; ctx.fillRect(90, y - 9.5, 1100, 2.5); }
        const click = Dangle.Input.pointer.buttons;
        const cap = (x, s, on) => U.key(ctx, x - Math.max(44, T().measure(s, 22, true) + 24.6) / 2, y + 10, s, on, 44);
        cap(890, pad ? 'A' : K ? l[3] : 'Wheel click', !!K && down(K.poop)); cap(1080, K || pad ? l[4] : 'Scroll', !!K && down(K.taunt));
        T().plain(ctx, pad ? 'Gamepad' : K ? 'Keys ' + i : 'Mouse', 96, y + 42, 28, C.ink, 'left', null, true);
        if (!K && !pad) { T().plain(ctx, 'Point', col[1] - 60, y + 42, 26, C.ink, 'center', null, true); cap(col[2] + 20, 'Left click', click[0]); cap(col[3] + 40, 'Right click', click[1]); return; }
        if (pad) { T().plain(ctx, 'Left stick', col[1] - 60, y + 42, 26, C.ink, 'center', null, true); U.key(ctx, col[2] - 12, y + 10, 'LB', false, 44); U.key(ctx, col[3] + 10, y + 10, 'RB', false, 44); return; }
        const arrows = d === 'k3', L = arrows ? ['', '', '', ''] : l[0].split(' '), order = [['up', 1, 0, L[0]], ['left', 0, 1, L[1]], ['down', 1, 1, L[2]], ['right', 2, 1, L[3]]];
        for (const [a, gx, gy, s] of order) { const kx = col[1] - 112 + gx * 36, ky = y - 5 + gy * 36; U.key(ctx, kx, ky, s, down(K[a]), 33); if (arrows) U.arrow(ctx, kx + 16.5, ky + 16.5, 7, a); }
        U.key(ctx, col[2] - 2, y + 10, l[1], down(K.grabL), 44); U.key(ctx, col[3] + 18, y + 10, l[2], down(K.grabR), 44);
      });
      T().plain(ctx, 'On your own? Use any of these. Hold R to start over, Esc to pause.', 640, 656, 26, '#ffffff', 'center', C.ink);
    },
  });
})();
