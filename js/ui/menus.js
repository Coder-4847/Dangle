// Menu manager: screen registry, back-stack navigation, eased transitions, and input routing (keyboard, gamepad and
// mouse all become the same actions). This file knows nothing about what the screens show.
//
// Screen: { enter(params), leave?(), update(dt, actions), draw(ctx, t, u), theme?(): theme id for the backdrop,
//           onMove?(x, y), onClick?(x, y) }      u: 0..1, how far the screen has arrived (for staggered entrances)
// Draw callbacks work in 1280x720 virtual coordinates; the manager applies the letterbox transform.
window.Dangle = window.Dangle || {};

Dangle.Menu = (function () {
  const screens = {}, history = [];
  const M = {
    cur: null, curName: '', params: null, age: 0,
    trans: null,                  // { from, dir, t }
    t: 0,                         // seconds since the manager started (drives idle animation)
    theme: 'dunes', prevTheme: null, themeT: 1, themeDir: 1,
    fit: { s: 1, ox: 0, oy: 0 },
    over: false,                  // true while the game is running behind the menu (pause, results)
  };
  const DUR = 0.26, SWEEP = 0.5;

  function register(name, screen) { screens[name] = screen; screen.name = name; }

  function setTheme(id, dir) { if (id === M.theme) return; M.prevTheme = M.theme; M.theme = id; M.themeT = 0; M.themeDir = dir || 1; }
  function enterScreen(name, params) {
    const s = screens[name];
    if (!s) throw new Error('no menu screen ' + name);
    M.cur = s; M.curName = name; M.params = params || {}; M.age = 0;
    if (s.enter) s.enter(M.params);
    if (s.theme && !M.over) setTheme(s.theme(), 1);
    Dangle.Input.clearMenuInput();
  }
  function leave() { if (M.cur && M.cur.leave) M.cur.leave(); }
  function transition(name, params, dir) {
    const from = M.cur;
    leave();
    enterScreen(name, params);
    M.trans = from ? { from, dir, t: 0 } : null;
  }

  // Forward: remember where we came from so back() can return.
  function go(name, params) { if (M.cur) history.push({ name: M.curName, params: M.params }); transition(name, params, 1); }
  function back() {
    const h = history.pop();
    if (!h) return false;
    transition(h.name, h.params, -1);
    return true;
  }
  // Open a list of screens, the last one showing and the others already behind it. over: drawn on top of the game.
  function openPath(path, over) {
    history.length = 0; M.over = !!over; M.trans = null; leave(); M.cur = null;
    for (const [name, params] of path.slice(0, -1)) history.push({ name, params: params || {} });
    const [name, params] = path[path.length - 1];
    enterScreen(name, params);
    M.themeT = 1;
  }
  function open(name, params, over) { openPath([[name, params]], over); }
  function close() { leave(); if (M.cur) Dangle.Input.holdSilly(); M.cur = null; M.curName = ''; M.trans = null; M.over = false; history.length = 0; }

  const toVirtual = (p) => ({ x: (p.x - M.fit.ox) / M.fit.s, y: (p.y - M.fit.oy) / M.fit.s });

  function update(dt, actions) {
    M.t += dt; M.age += dt;
    M.themeT = Math.min(1, M.themeT + dt / SWEEP);
    Dangle.Scene.tick(dt);
    if (M.trans && (M.trans.t += dt / DUR) >= 1) M.trans = null;
    if (!M.cur) return;
    const click = Dangle.Input.takeClick(), moved = Dangle.Input.takeMoved(), A = Dangle.Audio;
    if (M.trans && M.trans.t < 0.5) return;
    if (moved && M.cur.onMove) { const p = toVirtual(Dangle.Input.pointer); M.cur.onMove(p.x, p.y); }
    if (click && M.cur.onClick) { const p = toVirtual(click); M.cur.onClick(p.x, p.y); return; }
    if (A && !M.cur.quiet) { if (actions.indexOf('confirm') >= 0) A.uiConfirm(); else if (actions.indexOf('back') >= 0) A.uiBack(); }
    M.cur.update(dt, actions);
  }

  function drawScreen(ctx, dpr, s, offX, alpha, u) {
    ctx.save();
    const k = dpr * M.fit.s;
    ctx.setTransform(k, 0, 0, k, dpr * M.fit.ox + offX * k, dpr * M.fit.oy);
    ctx.globalAlpha = alpha;
    s.draw(ctx, M.t, u);
    ctx.restore();
  }

  function draw(ctx, viewW, viewH, dpr) {
    if (!M.cur) return;
    Dangle.Ui.fit(viewW, viewH, M.fit);
    if (M.over) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = `rgba(30,28,66,${0.62 * Math.min(1, M.age / 0.2)})`;
      if (!M.trans && M.age >= 0.2) ctx.fillStyle = 'rgba(30,28,66,0.62)';
      ctx.fillRect(0, 0, viewW, viewH);
    } else backdrop(ctx, viewW, viewH, dpr);
    const tr = M.trans, u = Math.min(1, M.age / 0.7);
    if (tr) {
      const e = Dangle.Ui.ease.inOutCubic(Math.min(1, tr.t));
      drawScreen(ctx, dpr, tr.from, -tr.dir * e * 160, 1 - e, 1);
      drawScreen(ctx, dpr, M.cur, tr.dir * (1 - e) * 160, e, u);
    } else drawScreen(ctx, dpr, M.cur, 0, 1, u);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // The painted world behind the menus. Changing world sweeps the new one in along a slanted edge.
  function backdrop(ctx, viewW, viewH, dpr) {
    const px = Math.sin(M.t * 0.13) * 0.6, py = Math.sin(M.t * 0.21) * 0.5;
    const scene = (id) => Dangle.Backdrop.draw(ctx, id, viewW, viewH, dpr, px, py, M.t);
    if (M.themeT >= 1 || !M.prevTheme) { scene(M.theme); return; }
    scene(M.prevTheme);
    const e = Dangle.Ui.ease.inOutCubic(M.themeT), slant = viewH * 0.3, w = viewW + slant, d = M.themeDir;
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.beginPath();
    if (d > 0) { const x = viewW - e * w; ctx.moveTo(x + slant, 0); ctx.lineTo(viewW + 5, 0); ctx.lineTo(viewW + 5, viewH); ctx.lineTo(x, viewH); }
    else { const x = e * w; ctx.moveTo(x, 0); ctx.lineTo(-5, 0); ctx.lineTo(-5, viewH); ctx.lineTo(x - slant, viewH); }
    ctx.closePath(); ctx.clip(); scene(M.theme); ctx.restore();
  }

  // ---- helpers for screens ----
  // Which of these rects contains the virtual point? (items have x, y, w, h)
  function hit(items, x, y) { return items.findIndex((it) => x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h); }

  // A column (or row) of buttons: focus, movement, mouse. items: Ui.button objects with a run() each.
  function list(axis) {
    const back1 = axis === 'x' ? 'left' : 'up', fwd = axis === 'x' ? 'right' : 'down';
    const L = {
      items: [], sel: 0,
      set(items, sel) { L.items = items; L.sel = sel || 0; for (const it of items) it.f = 0; },
      tick(dt) { L.items.forEach((it, i) => { it.f = Dangle.Ui.approach(it.f || 0, i === L.sel ? 1 : 0, 18, dt); }); },
      update(dt, actions) {
        L.tick(dt);
        for (const a of actions) {
          const n = L.sel + (a === fwd ? 1 : a === back1 ? -1 : 0);
          if (n !== L.sel) { L.sel = (n + L.items.length) % L.items.length; if (Dangle.Audio) Dangle.Audio.uiMove(); }
          else if (a === 'confirm') { L.items[L.sel].run(); return; }
        }
      },
      move(x, y) { const i = hit(L.items, x, y); if (i >= 0 && i !== L.sel) { L.sel = i; if (Dangle.Audio) Dangle.Audio.uiMove(); } },
      click(x, y) { const i = hit(L.items, x, y); if (i < 0) return false; L.sel = i; if (Dangle.Audio) Dangle.Audio.uiConfirm(); L.items[i].run(); return true; },
      // Buttons drop in one after another.
      draw(ctx, t, u) { L.items.forEach((it, i) => { const e = Dangle.Ui.ease.outBack(Dangle.Ui.clamp01(u * 2.2 - i * 0.18)); ctx.save(); ctx.translate(0, (1 - e) * 60); ctx.globalAlpha *= Dangle.Ui.clamp01(e); Dangle.Ui.button(ctx, it, t); ctx.restore(); }); },
    };
    return L;
  }

  return { register, go, back, open, openPath, close, isOpen: () => !!M.cur, update, draw, hit, list, setTheme, state: M, screens };
})();
