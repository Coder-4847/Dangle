// Title, main menu, lobby (everybody joins on their own controls), world and level select.
window.Dangle = window.Dangle || {};

(function () {
  const M = Dangle.Menu, U = Dangle.Ui, C = U.C;
  const T = () => Dangle.Type;
  const S = () => Dangle.Session;
  const Sc = () => Dangle.Scene;
  const St = () => Dangle.Storage;
  const sfx = (n) => { if (Dangle.Audio) Dangle.Audio[n](); };

  // ---- title ----
  M.register('title', {
    theme: () => 'dunes',
    update(dt, a) { if (a.indexOf('any') >= 0) M.go('main'); },
    onClick() { sfx('uiConfirm'); M.go('main'); },
    draw(ctx, t, u) {
      const y = 268, e = U.ease.outBack(U.clamp01(u * 1.6 - 0.6));
      const at = (i) => [Sc().letterX(i, 640, 236), Sc().letterY(i, t, y) + 6 - (1 - e) * 700];
      Sc().chain(ctx, t, ...at(1), [0, 1], 1.3, 0);
      Sc().chain(ctx, t, ...at(4), [2], 1.3, 2.4);
      Sc().logo(ctx, t, 640, y, 236, u);
      const s = 1 + Math.sin(t * 4) * 0.03;
      ctx.save(); ctx.translate(640, 676); ctx.scale(s, s); ctx.globalAlpha *= U.clamp01(u * 4 - 3); T().text(ctx, 'Press anything', 0, 0, 40, { align: 'center' }); ctx.restore();
    },
  });

  // ---- main menu ----
  const main = M.list('y');
  M.register('main', {
    theme: () => 'dunes',
    enter() {
      const b = (i, label, color, run) => ({ x: 110, y: 272 + i * 106, w: 400, h: 78, label, color, size: 42, run });
      main.set([b(0, 'Play', C.coral, () => M.go('lobby')), b(1, 'Party games', C.pink, () => M.go('lobby', { to: 'party' })), b(2, 'Playground', C.teal, () => S().startPlayground()), b(3, 'Settings', C.blue, () => M.go('settings'))], main.sel);
    },
    update(dt, a) { main.update(dt, a); if (a.indexOf('back') >= 0 && M.state.curName === 'main') M.back() || M.open('title'); },
    onMove: (x, y) => main.move(x, y),
    onClick: (x, y) => main.click(x, y),
    draw(ctx, t, u) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(905, -40); ctx.lineTo(905, 66); ctx.stroke();
      Sc().chain(ctx, t, 905, 70, [3, 1, 4], 1.22, 1);
      ctx.save(); ctx.translate(905, 70); Dangle.LevelLayer.knob(ctx, 0, 0, 24); ctx.restore();
      Sc().logo(ctx, t, 330, 194, 148);
      main.draw(ctx, t, u);
      const q = St().totals();
      if (q.done) { U.check(ctx, 1130, 676, 13, '#ffffff'); T().text(ctx, `${q.done}/${q.total}`, 1156, 688, 34); Dangle.DrawSilly.coin(ctx, 1000, 676, 19, t * 2); T().text(ctx, String(St().coins()), 1028, 688, 34); }
    },
  });

  // ---- lobby ---- slots: [{ dev, char, hop }]
  // Each slot also dresses its character: up / down picks what to change, left / right changes it.
  let slots = [], arrive = 0;
  const Wd = () => Dangle.Wardrobe, ROWS = 1 + Dangle.Wardrobe.SLOTS.length;
  const dressed = (s) => { s.fit = Object.assign(Wd().clean(), Dangle.Characters.get(s.char).outfit); };
  function change(s, d) {
    if (!s.row) { const old = s.char; s.char = -1; s.char = freeChar(old + d, d); dressed(s); }
    else {
      const w = Wd().SLOTS[s.row - 1], n = w.items.length, i = w.items.findIndex((q) => q[0] === s.fit[w.id]), v = w.items[(i + d + n) % n][0], ch = Dangle.Characters.get(s.char);
      s.fit[w.id] = v;
      if (Wd().unlocked(w.id, v, St().coins())) { ch.outfit = Object.assign(Wd().clean(ch.outfit), { [w.id]: v }); St().getSettings().outfits[ch.id] = ch.outfit; St().saveSettings(); }   // locked things can be tried on, not worn
    }
    s.hop = 0.6; sfx('uiMove');
  }
  const NAME = { k1: 'Keyboard', k2: 'Keyboard', k3: 'Keyboard', m: 'Mouse' };
  const freeChar = (from, dir) => { const n = Dangle.Characters.list.length; let c = (from % n + n) % n; for (let i = 0; i < n && slots.some((s) => s.char === c); i++) c = (c + dir + n) % n; return c; };
  // auto: nobody asked for this slot, it's just the mouse that clicked its way here. The first real device takes it over,
  // so clicking 'Play' and then picking up the keyboard doesn't leave a stranger standing at the start.
  function join(dev, auto) {
    if (slots.length === 1 && slots[0].auto && dev !== 'm') { slots[0].dev = dev; slots[0].auto = false; slots[0].hop = 1; sfx('uiConfirm'); return; }
    if (slots.length >= 4 || slots.some((s) => s.dev === dev)) return;
    slots.push({ dev, char: freeChar(St().getSettings().chars[slots.length], 1), hop: 1, row: 0, rude: 0, plop: 0, auto: !!auto && dev === 'm' }); dressed(slots[slots.length - 1]); sfx('uiConfirm');
  }
  function start() {
    if (!slots.length) return;
    const chars = St().getSettings().chars; slots.forEach((s, i) => { chars[i] = s.char; }); St().saveSettings();
    S().setRoster(slots.map((s) => s.dev)); sfx('uiConfirm'); M.go(M.state.params.to || 'worlds');
  }
  const SX = (i) => 78 + i * 288, SW = 260, goBtn = { x: 490, y: 604, w: 300, h: 76, label: "Let's go!", color: C.coral, size: 40, f: 0 };
  M.register('lobby', {
    quiet: true, theme: () => 'fair',
    enter() { arrive = 0; slots = []; const r = S().state.roster; if (r) r.forEach((d) => join(d, r.length === 1)); else join(Dangle.Input.state.last, true); },
    update(dt, a) {
      arrive += dt;
      for (const s of slots) { s.hop = Math.max(0, s.hop - dt * 2.6); s.rude = Math.max(0, s.rude - dt); s.plop = Math.max(0, s.plop - dt); }
      goBtn.f = U.approach(goBtn.f, slots.length ? 1 : 0, 14, dt);
      for (const { dev, act } of Dangle.Input.deviceEvents) {
        if (dev === 'key') { if (act === 'start') return start(); sfx('uiBack'); M.back(); return; }
        const s = slots.find((q) => q.dev === dev);
        if (!s) { if (act === 'b' && !slots.length) { M.back(); return; } if (act !== 'b' && dev !== 'm') join(dev); continue; }
        if (act === 'left' || act === 'right') change(s, act === 'left' ? -1 : 1);
        else if (act === 'up' || act === 'down') { s.row = (s.row + (act === 'up' ? -1 : 1) + ROWS) % ROWS; sfx('uiMove'); }
        else if (act === 'poop') { s.hop = 1; s.plop = 2.5; if (Dangle.Audio) Dangle.Audio.fart(); }
        else if (act === 'taunt') { s.rude = 1.2; if (Dangle.Audio) Dangle.Audio.sounds.taunt({ player: slots.indexOf(s) }); }
        else if (act === 'a' || act === 'start') return start();
        else if (act === 'grabL' || act === 'b') { slots.splice(slots.indexOf(s), 1); sfx('uiBack'); if (!slots.length && act === 'b') { M.back(); return; } }
        else s.hop = 1;
      }
    },
    onMove(x, y) { const i = M.hit([goBtn], x, y); goBtn.hot = i === 0; },
    onClick(x, y) {
      if (M.hit([goBtn], x, y) === 0) return start();
      const i = slots.findIndex((s, k) => x > SX(k) && x < SX(k) + SW && y > 200 && y < 560);
      if (i >= 0) { const s = slots[i]; if (y > 392 && y < 436) { s.row = (s.row + 1) % ROWS; sfx('uiMove'); } else change(s, x < SX(i) + SW / 2 ? -1 : 1); }
      else if (slots.length < 4 && x > SX(slots.length) && x < SX(slots.length) + SW && y > 172 && y < 564) join('m');
      else if (x < 120 && y < 110) { sfx('uiBack'); M.back(); }
    },
    draw(ctx, t, u) {
      backArrow(ctx);
      T().text(ctx, "Who's dangling?", 640, 112, 74, { align: 'center' });
      const free = ['k1', 'k2', 'k3'].filter((k) => !slots.some((s) => s.dev === k));
      for (let i = 0; i < 4; i++) {
        const s = slots[i], x = SX(i), e = U.ease.outBack(U.clamp01(u * 2 - i * 0.16)), y = 172 + (1 - e) * 500, cx = x + SW / 2;
        if (!s) {
          ctx.globalAlpha *= 0.55; U.round(ctx, x, y, SW, 392, 30, C.ink); ctx.globalAlpha /= 0.55;
          if (i !== slots.length) continue;
          T().text(ctx, 'Join in!', cx, y + 74, 40, { align: 'center' });
          let ky = y + 112; const bob = Math.sin(t * 4) * 3;
          for (const k of free) { const l = Dangle.Input.labels(k), sz = 38, w1 = Math.max(sz, T().measure(l[1], sz * 0.5, true) + sz * 0.56); U.key(ctx, cx - w1 - 24, ky + bob, l[1], false, sz); T().plain(ctx, 'or', cx, ky + 27 + bob, 20, '#ffffff', 'center'); U.key(ctx, cx + 24, ky + bob, l[2], false, sz); ky += 62; }
          T().plain(ctx, free.length ? 'or any gamepad' : 'Press a button', cx, ky + 24, 22, '#ffffff', 'center'); if (!free.length) T().plain(ctx, 'on a gamepad', cx, ky + 52, 22, '#ffffff', 'center');
          if (!slots.some((q) => q.dev === 'm')) T().plain(ctx, 'or click here for the mouse', cx, y + 366, 19, '#ffffff', 'center');
          continue;
        }
        const ch = Dangle.Characters.get(s.char), l = s.dev === 'm' ? ['Mouse', 'Left', 'Right'] : Dangle.Input.labels(s.dev), hop = Math.sin(s.hop * Math.PI) * 46;
        U.panel(ctx, x, y, SW, 392, ch.body, { radius: 30 });
        U.round(ctx, x + 14, y + 14, SW - 28, 214, 20, 'rgba(255,255,255,0.32)');
        ctx.fillStyle = 'rgba(42,41,80,0.18)'; ctx.beginPath(); ctx.ellipse(cx, y + 206, 54 - hop * 0.4, 10, 0, 0, 7); ctx.fill();
        const st = Sc().puppet('lobby' + i); st.face = s.rude > 0 ? 'taunt' : s.hop > 0 ? 'joy' : 'idle'; st.lookX = Math.sin(t * 0.9 + i) * 0.6; st.lookY = 0.1;
        const w = Math.sin(t * 3 + i) * 5;
        const row = s.row ? Wd().SLOTS[s.row - 1] : null, v = row ? s.fit[row.id] : '', need = row ? Wd().need(row.id, v) : 0, shut = row && !Wd().unlocked(row.id, v, St().coins());
        if (s.plop > 0 || (row && row.id === 'poop')) Dangle.Outfits.poop(ctx, s.fit.poop, cx + 66, y + 212, 0, 24, 0, 0);
        Dangle.DrawPlayer.drawPuppet(ctx, Object.assign({}, ch, { outfit: s.fit }), st, cx, y + 154 - hop, [{ x: -42, y: 14 + w - hop * 0.6 }, { x: 42, y: 14 - w - hop * 0.6 }], { scale: 2.1, tilt: s.rude > 0 ? Math.sin(t * 21) * 0.3 : 0 });
        T().text(ctx, 'P' + (i + 1), x + 32, y + 52, 30);
        // What's being changed: a little up / down switch, then the thing itself between two arrows.
        const lab = row ? row.name : 'Character', lw = T().measure(lab, 19, true) + 58, val = row ? row.items.find((q) => q[0] === v)[1] : ch.name, fs = Math.min(35, 35 * 168 / T().measure(val, 35, true));
        U.round(ctx, cx - lw / 2, y + 236, lw, 28, 14, C.ink); T().plain(ctx, lab, cx, y + 257, 19, '#ffffff', 'center', null, true); U.arrow(ctx, cx - lw / 2 + 15, y + 250, 6, 'up', C.yellow); U.arrow(ctx, cx + lw / 2 - 15, y + 250, 6, 'down', C.yellow);
        T().text(ctx, val, cx, y + 300, fs, { align: 'center', fill: shut ? '#c9c7dc' : '#ffffff' });
        U.arrow(ctx, x + 28, y + 288, 11, 'left', C.ink); U.arrow(ctx, x + SW - 28, y + 288, 11, 'right', C.ink);
        if (shut) { U.lock(ctx, x + SW - 42, y + 50, 40, '#ffffff'); U.round(ctx, cx - 62, y + 312, 124, 30, 15, C.ink); Dangle.DrawSilly.coin(ctx, cx - 42, y + 327, 11, 0); T().plain(ctx, need + (need === 1 ? ' coin' : ' coins'), cx + 10, y + 334, 19, '#ffffff', 'center'); }
        else T().plain(ctx, s.dev[0] === 'p' ? 'Gamepad ' + (+s.dev[1] + 1) : NAME[s.dev], cx, y + 332, 19, C.ink, 'center');
        const kw = [0, 1, 2].map((k) => Math.max(34, T().measure(l[k], 17, true) + 19)); let kx = cx - (kw[0] + kw[1] + kw[2] + 16) / 2;
        for (let k = 0; k < 3; k++) { U.key(ctx, kx, y + 342, l[k], false, 34); kx += kw[k] + 8; }
      }
      if (goBtn.f > 0.02) { ctx.globalAlpha *= goBtn.f; U.button(ctx, Object.assign({}, goBtn, { f: goBtn.hot ? 1 : 0.35 + 0.25 * Math.sin(t * 5) }), t, { noCursor: true }); ctx.globalAlpha /= goBtn.f; U.key(ctx, 816, 624, 'Enter', false, 40); }
      const nx = Wd().next(St().coins()); Dangle.DrawSilly.coin(ctx, 1088, 70, 20, t * 2); T().text(ctx, String(St().coins()), 1116, 84, 40);
      if (nx && !St().dev) T().plain(ctx, `Next: ${nx.name} at ${nx.at}`, 1160, 118, 19, '#ffffff', 'center', C.ink);
    },
  });
  function backArrow(ctx) { U.roundButton(ctx, 62, 62, 28, C.cream); U.arrow(ctx, 60, 61, 13, 'left', C.ink); }

  // ---- worlds and levels ---- one screen: the world is the background, its five levels are the cards.
  const sel = { w: 1, n: 1 };
  let slide = 1, dir = 1, shakeT = 0, f = [0, 0, 0, 0, 0];
  const CW = 212, CH = 206, CX = (i) => 78 + i * 228, CY = 262;
  const cards = [0, 1, 2, 3, 4].map((i) => ({ x: CX(i), y: CY, w: CW, h: CH }));
  const dots = Dangle.Worlds.list.map((w, i) => ({ x: 640 + (i - 3.5) * 74 - 32, y: 600, w: 64, h: 64 }));
  const world = () => Dangle.Worlds.get(sel.w), id = () => Dangle.Worlds.levelId(sel.w, sel.n);
  function toWorld(w, n) {
    if (w < 1 || w > Dangle.Worlds.list.length || w === sel.w) return;
    dir = w > sel.w ? 1 : -1; sel.w = w; sel.n = n; slide = 0; M.setTheme(world().theme, dir); sfx('uiMove');
  }
  function play() { if (St().levelUnlocked(id())) { sfx('uiConfirm'); S().play(id()); } else { shakeT = 0.4; sfx('uiBack'); } }
  M.register('worlds', {
    quiet: true, theme: () => world().theme,
    enter(p) { const at = Dangle.Worlds.parse(p.id || S().state.levelId) || Dangle.Worlds.parse(St().nextUp()); sel.w = at.w; sel.n = at.n; slide = 1; },
    update(dt, a) {
      slide = Math.min(1, slide + dt / 0.45); shakeT = Math.max(0, shakeT - dt);
      f = f.map((v, i) => U.approach(v, i === sel.n - 1 ? 1 : 0, 18, dt));
      for (const k of a) {
        if (k === 'left') { if (sel.n > 1) { sel.n--; sfx('uiMove'); } else toWorld(sel.w - 1, 5); }
        else if (k === 'right') { if (sel.n < 5) { sel.n++; sfx('uiMove'); } else toWorld(sel.w + 1, 1); }
        else if (k === 'up') toWorld(sel.w - 1, sel.n); else if (k === 'down') toWorld(sel.w + 1, sel.n);
        else if (k === 'confirm') { play(); return; } else if (k === 'back') { sfx('uiBack'); M.back(); return; }
      }
    },
    onMove(x, y) { const i = M.hit(cards, x, y); if (i >= 0 && i + 1 !== sel.n) { sel.n = i + 1; sfx('uiMove'); } },
    onClick(x, y) {
      const i = M.hit(cards, x, y), d = M.hit(dots, x, y);
      if (i >= 0) { sel.n = i + 1; play(); } else if (d >= 0) toWorld(d + 1, 1);
      else if (x < 120 && y < 110) { sfx('uiBack'); M.back(); }
    },
    draw(ctx, t, u) {
      const w = world(), open = St().worldUnlocked(sel.w), q = St().totals(), e = U.ease.outBack(slide);
      backArrow(ctx);
      ctx.save(); ctx.translate((1 - e) * dir * 200, 0); ctx.globalAlpha *= U.clamp01(slide * 2);
      T().text(ctx, 'World ' + sel.w, 640, 82, 34, { align: 'center', fill: C.yellow });
      T().text(ctx, w.name, 640, 158, 78, { align: 'center' });
      const line = open ? w.toy : `Finish ${St().OPEN_NEXT} levels in ${Dangle.Worlds.get(sel.w - 1).name} to open this world`, lw = T().measure(line, 24) + 52;
      U.round(ctx, 640 - lw / 2, 184, lw, 42, 21, C.ink); if (!open) U.lock(ctx, 640 - lw / 2 - 8, 202, 34, C.ink);
      T().plain(ctx, line, 640, 213, 24, '#ffffff', 'center');
      ctx.restore();
      for (let i = 0; i < 5; i++) card(ctx, t, i, U.ease.outBack(U.clamp01(Math.min(slide, u) * 2 - i * 0.16)));
      dots.forEach((d, i) => {
        const on = i + 1 === sel.w, ok = St().worldUnlocked(i + 1), th = Dangle.Themes.get(Dangle.Worlds.list[i].theme), p = St().worldProgress(i + 1), cx = d.x + 32, cy = d.y + 32;
        U.roundButton(ctx, cx, cy, on ? 29 : 22, ok ? th.sky[0] : C.grey, on ? 1 : 0);
        if (ok) T().text(ctx, String(i + 1), cx, cy + 10, on ? 32 : 26, { align: 'center' }); else U.lock(ctx, cx, cy - 1, 24, C.ink);
        if (p.done === p.total) U.star(ctx, cx + 20, cy - 20, 11, true);
      });
      U.check(ctx, 1126, 58, 13, '#ffffff'); T().text(ctx, `${q.done}/${q.total}`, 1152, 72, 36);
      Dangle.DrawSilly.coin(ctx, 1126, 104, 17, t * 2); T().text(ctx, `${St().coins()}/${q.total}`, 1152, 117, 36);
      if (!St().persistent) T().plain(ctx, "This browser won't save your progress", 640, 704, 18, '#ffffff', 'center', C.ink);
    },
  });
  function card(ctx, t, i, e) {
    const lid = Dangle.Worlds.levelId(sel.w, i + 1), ok = St().levelUnlocked(lid), r = St().record(lid), k = f[i], th = Dangle.Themes.get(world().theme);
    const wob = i === sel.n - 1 && shakeT > 0 ? Math.sin(shakeT * 50) * 9 * shakeT / 0.4 : 0, s = 1 + 0.1 * k;
    ctx.save(); ctx.translate(CX(i) + CW / 2 + wob, CY + CH / 2 + (1 - e) * 460 - 8 * k + Math.sin(t * 3) * 3 * k); ctx.rotate((1 - k) * (i % 2 ? 0.018 : -0.018)); ctx.scale(s, s); ctx.translate(-CW / 2, -CH / 2);
    if (k > 0.02) { ctx.globalAlpha *= k; U.round(ctx, -12, -12, CW + 24, CH + 33, 32, '#ffffff'); ctx.globalAlpha /= k; }
    U.panel(ctx, 0, 0, CW, CH, ok ? C.cream : '#c9c7dc', { radius: 22 });
    ctx.save(); ctx.beginPath(); ctx.roundRect(8, 8, CW - 16, 111, 15); ctx.clip();
    ctx.drawImage(Sc().thumb(lid), 8, 8, CW - 16, 111);
    if (!ok) { ctx.fillStyle = 'rgba(42,41,80,0.72)'; ctx.fillRect(8, 8, CW - 16, 111); U.lock(ctx, CW / 2, 60, 46, '#ffffff'); }
    ctx.restore();
    U.roundButton(ctx, 14, 12, 19, ok ? th.accent : C.grey); T().text(ctx, String(i + 1), 14, 21, 25, { align: 'center' });
    if (r && r.clean) U.star(ctx, CW - 14, 12, 15, true);
    if (ok) { if (r && r.coin) Dangle.DrawSilly.coin(ctx, CW - 26, 112, 17, 0); else { ctx.fillStyle = 'rgba(42,41,80,0.55)'; ctx.beginPath(); ctx.arc(CW - 26, 112, 16, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(CW - 26, 112, 11, 0, 7); ctx.stroke(); ctx.setLineDash([]); } }
    const name = Dangle.Levels.get(lid).name, fs = Math.min(25, 25 * (CW - 22) / T().measure(name, 25, true));
    T().plain(ctx, name, CW / 2, 154, fs, C.ink, 'center', null, true);
    if (r && r.done) { const s2 = Dangle.Hud.fmtTime(r.best), w = T().measure(s2, 21); U.check(ctx, CW / 2 - w / 2 - 12, 178, 9); T().plain(ctx, s2, CW / 2 + 12, 185, 21, C.soft, 'center'); }
    else T().plain(ctx, ok ? 'New!' : 'Locked', CW / 2, 185, 21, ok ? C.coral : C.soft, 'center');
    ctx.restore();
  }
})();
