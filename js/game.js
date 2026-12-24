// Entry point and session orchestrator. Owns the phases (menu / play / pause / results), the world, the iris wipes
// between them, and result saving. Menus are in js/ui/*, gameplay in js/physics/*.
//   ?dev=1            unlock everything, debug overlay + tuning panel, L = next level, R = instant restart
//   ?level=<id>       skip the menus and play a level (w1-1 ... w8-5, playground, party-coins / -hoops / -hang); &players=1..4
//   ?theme=<id>       draw any level in another world's colours
//   ?stress=1         physics stress-test results; ?stress=<name> plays one scenario live
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const cfg = Dangle.config;
  const params = new URLSearchParams(location.search);
  const dev = params.get('dev') === '1';
  let viewW = 0, viewH = 0, dpr = 1;

  const stressParam = params.get('stress');
  if (stressParam === '1' || stressParam === 'all') { canvas.style.display = 'none'; Dangle.StressUI.showTable(); return; }
  const watchScenario = stressParam ? Dangle.Stress.find(stressParam) : null;
  let session = null;          // live stress scenario (drives inputs itself)
  let restartT = 0;

  Dangle.Storage.init({ dev });

  // ---- state ----
  const state = {
    levelId: '', themeId: 'dunes',
    phase: 'menu',             // 'menu' | 'play' | 'pause' | 'results'
    players: 1,
    roster: null,              // device per player, from the lobby (null: any device)
  };
  let W = null;
  let layer = null;            // pre-rendered static art for the current world
  let themeOverride = Dangle.Themes.ids().indexOf(params.get('theme')) >= 0 ? params.get('theme') : '';
  let debugOn = dev, blurred = false, loop = null, renderMs = 0;
  let restartHold = 0;         // seconds R has been held (non-dev restart needs a short hold)
  let saved = false, shown = false;   // this finish: result stored? results screen opened?
  let wipe = null;             // { t, dir: 'out'|'in', fn }
  let avgDt = 1 / 60, slow = false;     // struggling to keep up: the backdrop stops moving, which halves the work
  let slowT = 0, closeSeen = false;     // slow motion: real seconds left; this level's close finish already had its moment
  const targets = [];          // camera targets, reused every frame
  const tmp = { x: 0, y: 0, a: 0 };
  const RESTART_HOLD = 0.6, WIPE = 0.32;

  // ---- viewport ----
  function resize() {
    dpr = window.devicePixelRatio || 1;
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.max(1, Math.round(viewW * dpr)); canvas.height = Math.max(1, Math.round(viewH * dpr));
    Dangle.DrawPlayer.setResolution(dpr * Math.max(1, viewW / 1600));
    Dangle.Type.setResolution(dpr * Math.min(viewW / 1280, viewH / 720));
    if (W && layer && Math.abs(artRes() / layer.res - 1) > 0.04) buildArt();     // tiles are painted for one pixel density
  }
  function artRes() { return Math.min(2.6, Math.max(0.2, dpr * Math.min(viewW / cfg.STAGE_W, viewH / cfg.STAGE_H))); }
  function buildArt() {
    if (layer) Dangle.LevelLayer.dispose(layer);
    layer = Dangle.LevelLayer.build(W, W.themeId, artRes());
  }

  // ---- settings -> config ----
  function applySettings() {
    const s = Dangle.Storage.getSettings();
    cfg.TOGGLE_GRAB = s.toggleGrab;
    cfg.ASSIST = s.assist;
    cfg.SCREEN_SHAKE = !s.reduceShake;
    Dangle.Input.resetToggles();
    if (Dangle.Audio) Dangle.Audio.setVolume(s.volume);
    if (Dangle.Music) Dangle.Music.setVolume(s.music);
    Dangle.Wardrobe.dress(s.outfits);
  }

  // ---- world lifecycle ----
  function unloadWorld() {
    if (layer) { Dangle.LevelLayer.dispose(layer); layer = null; }
    if (W) { Dangle.Level.unload(W); W = null; }
    session = null;
  }
  function loadWorld(id, players) {
    unloadWorld();
    state.levelId = id; state.players = players;
    const spec = Dangle.Levels.spec(id);
    W = Dangle.Level.load(spec, players, Dangle.Storage.getSettings().chars, { bird: true });
    Dangle.Camera.setLevel({ bounds: spec.bounds, whole: spec.w <= cfg.STAGE_W && spec.h <= cfg.STAGE_H });
    Dangle.Input.setRoster(state.roster && state.roster.length === players ? state.roster : null);
    W.themeId = state.themeId = themeOverride || spec.theme;
    buildArt();
    Dangle.Fx.reset();
    Dangle.DrawLevel.reset(); Dangle.HudParty.reset();
    applySettings();
    if (dev) Dangle.Tuning.setLevel(id);
    restartHold = 0;
    saved = shown = false; slowT = 0; closeSeen = false;
  }
  function startStress() {
    unloadWorld();
    session = Dangle.Stress.session(watchScenario);
    W = session.W;
    restartT = 2.5;
    Dangle.Camera.setLevel(null);
    W.themeId = themeOverride || 'dunes';
    buildArt();
  }

  // Iris wipe: close on the action, run fn while covered, open up again.
  function doWipe(fn) { if (!wipe) wipe = { t: 0, dir: 'out', fn }; }
  function setPhase(p) { state.phase = p; if (loop) loop.setPaused(p !== 'play' || blurred); }
  function begin(id, players) { Dangle.Menu.close(); loadWorld(id, players); setPhase('play'); }

  // ---- what menus call ----
  const Session = {
    state, applySettings,
    setRoster(devs) { state.roster = devs; },
    play(id) { doWipe(() => begin(id, state.roster ? state.roster.length : 1)); },
    // Any level id (dev/testing): no unlock checks, any number of players.
    playId(id, players, instant) { if (instant) begin(id, players || 1); else doWipe(() => begin(id, players || 1)); },
    startPlayground() { Session.play('playground'); },
    restart() { doWipe(() => begin(state.levelId, state.players)); },
    resume() { Dangle.Menu.close(); setPhase('play'); },
    pause() {
      if (state.phase !== 'play' || Dangle.Menu.isOpen() || shown) return;
      setPhase('pause');
      Dangle.Menu.open('pause', {}, true);
    },
    // Back out to the level select (or the main menu, from the playground).
    leave() {
      doWipe(() => {
        const id = state.levelId;
        unloadWorld(); setPhase('menu');
        Dangle.Menu.openPath(/^party-/.test(id) ? [['main'], ['lobby', { to: 'party' }], ['party', { id }]] : Dangle.Worlds.parse(id) ? [['main'], ['lobby'], ['worlds', { id }]] : [['main']]);
      });
    },
  };
  Dangle.Session = Session;

  // ---- level completion ----
  function handleCompletion() {
    const L = W.level;
    if (!L || !L.complete) return;
    if (L.party) { partyOver(L); return; }
    const real = Dangle.Worlds.parse(state.levelId), deaths = W.players.reduce((s, p) => s + p.deaths, 0);
    if (!saved) { saved = true; L.result = real && Dangle.Storage.recordResult(state.levelId, L.time, deaths, L.gotCoin); }
    // Let the confetti and happy faces play for a moment first.
    if (shown || state.phase !== 'play' || L.t - L.completeT < (real ? 1.3 : 2.5)) return;
    shown = true;
    if (!real) { Session.restart(); return; }
    setPhase('results');
    const chars = Dangle.Storage.getSettings().chars, awards = Dangle.Awards.give(W.players);
    if (L.result.opened.length) Dangle.Audio.reward();
    Dangle.Menu.open('results', Object.assign({}, L.result, { id: state.levelId, name: L.spec.name, time: L.time, players: W.players.map((p, i) => ({ char: chars[p.index], deaths: p.deaths, award: awards[i] })) }), true);
  }
  function partyOver(L) {
    if (shown || state.phase !== 'play' || L.t - L.completeT < 1.8) return;
    shown = true;
    const G = L.party, chars = Dangle.Storage.getSettings().chars, awards = Dangle.Awards.give(W.players), teams = G.kind === 'hoops' && !G.solo;
    const rec = G.solo ? Dangle.Storage.recordParty(state.levelId, Math.round(G.scores[0] * 10) / 10) : null;
    setPhase('results');
    Dangle.Menu.open('partyresults', Object.assign({ id: state.levelId, teams, players: W.players.map((p, i) => { const team = Dangle.Party.team(i); return { char: chars[i], team, score: G.scores[teams ? team : i], won: G.winners.includes(i), award: awards[i] }; }) }, rec), true);
  }

  // ---- slow motion ---- when the last friend comes flying into the finish, on a basket, and when a round is decided.
  function slowMotion(dt) {
    const L = W && W.level;
    if (L && state.phase === 'play') {
      if (L.goalT > 0 && !closeSeen) {
        closeSeen = true;
        if (W.players.some((p) => !p.dead && p.standT <= 0 && Math.hypot(Dangle.Player.velX(p.head), Dangle.Player.velY(p.head)) > 380)) slowT = cfg.SLOWMO_TIME;
      }
      for (const e of L.events) if (e.type === 'score' || e.type === 'round') slowT = cfg.SLOWMO_TIME;
    }
    slowT = Math.max(0, slowT - dt);
    const k = slowT > 0 ? cfg.SLOWMO + (1 - cfg.SLOWMO) * Math.max(0, 1 - slowT / 0.25) : 1;
    if (loop) loop.setScale(k);
    return k;
  }
  function music() {
    const m = Dangle.Music;
    if (!m) return;
    m.play(state.phase === 'menu' || !W ? 'menu' : W.level && W.level.party ? 'party' : W.themeId);
    m.setQuiet(state.phase === 'pause'); m.update();
  }

  // ---- per frame ----
  function gameInput(dt, actions) {
    const I = Dangle.Input, A = Dangle.Audio, click = I.takeClick();
    if (actions.indexOf('pause') >= 0 || (click && Dangle.Hud.onPause(click.x, click.y, viewW, viewH))) { if (A) A.uiConfirm(); Session.pause(); }
    // Restart: hold R (dev: a tap). A pad has it in the pause menu.
    if (dev) { if (I.takePressed('KeyR')) Session.restart(); }
    else if (I.isDown('KeyR') && !W.level.complete) { restartHold += dt; if (restartHold >= RESTART_HOLD) { restartHold = 0; Session.restart(); } }
    else restartHold = 0;
    if (dev && I.takePressed('KeyL')) Session.playId(Dangle.Worlds.next(state.levelId) || 'w1-1', state.players);
    I.poll(W.players);
  }

  function frame(dt) {
    const I = Dangle.Input;
    if (state.phase === 'play') { avgDt += (Math.min(dt, 0.1) - avgDt) * 0.012; if (avgDt > 0.026) slow = true; }
    music();
    const actions = I.menuActions(dt);
    if (I.takePressed('Backquote')) { debugOn = !debugOn; if (dev) Dangle.Tuning.setVisible(debugOn); }

    if (wipe) {
      wipe.t += dt;
      if (wipe.dir === 'out' && wipe.t >= WIPE) { wipe.fn(); wipe.dir = 'in'; wipe.t = 0; actions.length = 0; }
      else if (wipe.dir === 'in' && wipe.t >= WIPE) wipe = null;
    }
    const locked = !!wipe && wipe.dir === 'out';
    if (Dangle.Menu.isOpen()) { if (locked) I.deviceEvents.length = actions.length = 0; Dangle.Menu.update(dt, actions); }
    else if (W && !locked && !session && state.phase === 'play') gameInput(dt, actions);

    if (W && state.phase !== 'pause') {
      const real = dt; dt *= slowMotion(real);
      Dangle.Debug.tick(real, W);
      Dangle.DrawPlayer.update(W, dt);
      Dangle.Fx.consume(W);
      Dangle.Splat.consume(W);
      Dangle.Splat.update(W, layer, dt);
      if (Dangle.Audio) Dangle.Audio.consume(W);
      if (W.level) { if (W.level.party) Dangle.HudParty.consume(W); W.level.events.length = 0; }
      Dangle.Fx.update(dt);
      if (!session) handleCompletion();
      else if (session.finished && (restartT -= dt) <= 0) startStress();
    }
  }

  function drawWorld(alpha, dt) {
    targets.length = 0;
    let anyInput = false;
    for (const p of W.players) {
      if (p.dead) continue;
      Dangle.World.pose(p.head, alpha, tmp);
      targets.push({ index: p.index, x: tmp.x, y: tmp.y, vx: Dangle.Player.velX(p.head), vy: Dangle.Player.velY(p.head) });
      if (Math.abs(p.input.aimX) + Math.abs(p.input.aimY) > 0.2 || p.input.grab[0] || p.input.grab[1]) anyInput = true;
    }
    Dangle.Camera.update(dt, targets, viewW, viewH, anyInput && state.phase === 'play');
    const { cam, view } = Dangle.Camera, sh = Dangle.Fx.shakeOffset(), t = W.level ? W.level.t : W.time, b = W.level ? W.level.spec : null;
    const px = b && b.w > cfg.STAGE_W ? (cam.x / b.w - 0.5) * 2 : Math.sin(t * 0.13) * 0.35, py = b && b.h > cfg.STAGE_H ? (cam.y / b.h - 0.5) * 2 : 0;
    if (slow) Dangle.Backdrop.drawStill(ctx, W.themeId, viewW, viewH, dpr); else Dangle.Backdrop.draw(ctx, W.themeId, viewW, viewH, dpr, px, py, t);
    Dangle.Camera.apply(ctx, viewW, viewH, dpr, sh.x, sh.y);
    const th = layer.theme;
    Dangle.DrawLevel.back(ctx, W);
    Dangle.DrawToys.back(ctx, W, alpha, th);
    Dangle.LevelLayer.draw(ctx, layer, view.x0, view.y0, view.x1, view.y1);
    Dangle.DrawToys.front(ctx, W, alpha, th);
    Dangle.DrawWorld.draw(ctx, W, alpha, layer);
    Dangle.DrawLevel.middle(ctx, W, dt);
    Dangle.DrawSilly.back(ctx, W, alpha);
    Dangle.DrawPlayer.draw(ctx, W, alpha);
    Dangle.DrawSilly.front(ctx, W);
    Dangle.Splat.draw(ctx);
    Dangle.Fx.draw(ctx);
    Dangle.DrawLevel.front(ctx, W, view.x0 - 12, view.y0 - 12, view.x1 + 12, view.y1 + 12);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render(alpha, dt) {
    const t0 = performance.now();
    if (viewW < 2 || viewH < 2) return;                    // hidden pane: nothing to draw into
    if (W) {
      drawWorld(alpha, dt);
      if (!session) Dangle.Hud.draw(ctx, W, viewW, viewH, { dt, restartHold: restartHold / RESTART_HOLD, playing: state.phase === 'play' });
    }
    pointer();
    Dangle.Menu.draw(ctx, viewW, viewH, dpr);
    renderMs += (performance.now() - t0 - renderMs) * 0.05;
    if (W && debugOn) Dangle.Debug.draw(ctx, W, 10, 70, [`render ${renderMs.toFixed(2)} ms   tiles ${layer.tiles.size} (${(layer.bytes / 1e6).toFixed(0)} MB)   particles ${Dangle.Fx.count()}${slow ? '   SLOW: still backdrop' : ''}`]);
    if (session) Dangle.StressUI.drawWatch(ctx, session, 10, viewH - 80);
    if (wipe) iris(Math.min(1, wipe.t / WIPE));
  }

  // Whoever plays with the mouse gets a ring in their own colour instead of the arrow.
  let hidden = false;
  function pointer() {
    const i = W && !session && state.phase === 'play' ? Dangle.Input.pointing(W.players.length) : -1, m = Dangle.Input.pointer;
    if ((i >= 0) !== hidden) { hidden = i >= 0; canvas.style.cursor = hidden ? 'none' : ''; }
    if (i >= 0) Dangle.Hud.pointer(ctx, m.x, m.y, Math.min(viewW / 1280, viewH / 720), W.players[i].look, m.buttons);
  }

  function iris(k) {
    const e = Dangle.Ui.ease.inOutCubic(wipe.dir === 'out' ? 1 - k : k), r = Math.hypot(viewW, viewH) * 0.55 * e;
    let x = viewW / 2, y = viewH / 2;
    if (W && W.players[0] && !W.players[0].dead) { Dangle.Camera.worldToScreen(W.players[0].head.position.x, W.players[0].head.position.y, viewW, viewH, tmp); x += (tmp.x - x) * (1 - e); y += (tmp.y - y) * (1 - e); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2a2950';
    ctx.beginPath(); ctx.rect(0, 0, viewW, viewH); ctx.arc(x, y, r, 0, Math.PI * 2, true); ctx.fill('evenodd');
  }

  // ---- boot ----
  // Losing focus mid-level opens the pause menu, so coming back never drops you into a running game.
  function away() { blurred = true; if (Dangle.Audio) Dangle.Audio.suspend(); if (state.phase === 'play' && !session) Session.pause(); if (loop) loop.setPaused(true); }
  function here() { blurred = false; if (Dangle.Audio) Dangle.Audio.resume(); if (loop) loop.setPaused(state.phase !== 'play'); }
  window.addEventListener('resize', resize);
  window.addEventListener('blur', away);
  window.addEventListener('focus', here);
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else here(); });

  resize();
  Dangle.Input.init(canvas);
  Dangle.Input.setHeadScreen((p, out) => { Dangle.Camera.worldToScreen(p.head.position.x, p.head.position.y, viewW, viewH, out); out.s = Dangle.Camera.cam.scale; });
  if (dev) {
    Dangle.Tuning.init({
      onChange: () => { if (W) Dangle.World.applyConfig(W); },
      onReset: () => Session.restart(),
      onPlayers: (n) => { if (state.levelId) Session.playId(state.levelId, n); },
      onLevel: (id) => Session.playId(id, state.players),
      levels: Dangle.Levels.list().map((d) => ({ id: d.id, name: `${d.id}  ${d.name}` })),
      themes: [{ id: '', name: 'Theme: level default' }].concat(Dangle.Themes.ids().map((id) => ({ id, name: 'Theme: ' + Dangle.Themes.get(id).name }))),
      theme: themeOverride,
      onTheme: (id) => { themeOverride = id; if (W) { W.themeId = id || W.level.spec.theme; buildArt(); } },
      characters: Dangle.Characters.list.map((c, i) => ({ id: i, name: c.name })),
      chars: Dangle.Storage.getSettings().chars,
      onChar: (pl, i) => { Dangle.Storage.getSettings().chars[pl] = i; Dangle.Storage.saveSettings(); if (W) Session.restart(); },
    });
    Dangle.Tuning.setVisible(debugOn);
  }
  applySettings();

  loop = Dangle.Loop.start({ frame, step() { if (session) session.step(); else if (W) Dangle.World.step(W); }, render });

  // Where to begin: a stress scenario, a specific level, or the title screen.
  const startLevel = params.get('level');
  if (watchScenario && !watchScenario.custom) { startStress(); setPhase('play'); }
  else if (startLevel && Dangle.Levels.find(startLevel)) Session.playId(startLevel, Math.min(4, Math.max(1, +params.get('players') || 1)), true);
  else Dangle.Menu.open('title');

  // Handy for console poking, tests and the headless tools.
  Dangle.debug = {
    get world() { return W; }, get layer() { return layer; }, get loop() { return loop; }, get state() { return state; },
    tick(dt) { loop.advance(dt); },
  };
})();
