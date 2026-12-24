// Input layer. Gameplay: three keyboard layouts, gamepads and optional mouse all reduce to an aim vector
// (length 0..1) and two grab booleans per player. Menus: the same devices produce discrete actions
// (up/down/left/right/confirm/back/pause) with key-repeat, plus mouse pointer/click, plus one event list that says
// WHICH device did it (the lobby, where everybody joins on their own controls).
window.Dangle = window.Dangle || {};

(function () {
  // Physical key codes, so it works on any keyboard layout.
  const KEYS = {
    k1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', grabL: 'KeyQ', grabR: 'KeyE', poop: 'Space', taunt: 'KeyF' },
    k2: { up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL', grabL: 'KeyU', grabR: 'KeyO', poop: 'Semicolon', taunt: 'KeyH' },
    k3: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', grabL: 'Comma', grabR: 'Period', poop: 'Slash', taunt: 'KeyM' },
  };
  const KB = Object.keys(KEYS), MAX = 4;
  const GAME_KEYS = new Set(['Enter', 'Space', 'Escape', 'Backspace', 'Tab']);
  for (const k of KB) for (const a in KEYS[k]) GAME_KEYS.add(KEYS[k][a]);

  const CONFIRM = ['Enter', 'NumpadEnter', 'Space', 'KeyE', 'KeyO', 'Period'];
  const BACK = ['Escape', 'Backspace', 'KeyQ', 'KeyU', 'Comma'];
  const DIRS = ['up', 'down', 'left', 'right'];
  const REPEAT_DELAY = 0.4, REPEAT_RATE = 0.11;

  const down = new Set();       // keys currently held
  const latched = new Set();    // pressed since the last poll (a tap shorter than a frame still counts)
  const edges = new Set();      // one-shot keys for UI toggles (takePressed)
  const menuEdges = new Set();  // keys pressed since the last menu poll
  const padOrder = [];          // gamepad indices in the order they connected -> pad slot 0, 1, ...
  const mouse = { x: 0, y: 0, buttons: [false, false], latch: [false, false], moved: false, click: null };
  const toggled = [], prevRaw = [];                    // toggle-grab state per player/hand
  for (let i = 0; i < MAX; i++) { toggled.push([false, false]); prevRaw.push([false, false]); }
  const state = { mouseEnabled: false, last: 'k1' };   // last: the device that was touched most recently
  let roster = null;            // device id per player ('k1'..'k3', 'p0'..'p3'), or null = work it out
  let headScreen = null;        // (player, out) => screen position of the head; set by game.js
  const tmp = { x: 0, y: 0 };

  function kbOf(code) { for (const k of KB) for (const a in KEYS[k]) if (KEYS[k][a] === code) return k; return null; }

  function init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault();   // keeps focused sliders/scroll from reacting
      if (!e.repeat) { down.add(e.code); latched.add(e.code); edges.add(e.code); menuEdges.add(e.code); state.last = kbOf(e.code) || (state.last[0] === 'k' ? state.last : 'k1'); }
    });
    window.addEventListener('keyup', (e) => { down.delete(e.code); });
    window.addEventListener('blur', () => { down.clear(); latched.clear(); mouse.buttons[0] = mouse.buttons[1] = false; });
    window.addEventListener('gamepadconnected', (e) => { if (e.gamepad && padOrder.indexOf(e.gamepad.index) < 0) padOrder.push(e.gamepad.index); });
    window.addEventListener('gamepaddisconnected', (e) => { const i = e.gamepad ? padOrder.indexOf(e.gamepad.index) : -1; if (i >= 0) padOrder.splice(i, 1, -1); });
    canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true; });
    canvas.addEventListener('pointerdown', (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      const b = e.button === 2 ? 1 : e.button === 0 ? 0 : -1;
      if (b >= 0) { mouse.buttons[b] = true; mouse.latch[b] = true; }
      if (e.button === 0) mouse.click = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', (e) => { const b = e.button === 2 ? 1 : e.button === 0 ? 0 : -1; if (b >= 0) mouse.buttons[b] = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  const pressed = (code) => down.has(code) || latched.has(code);
  const pads = () => (navigator.getGamepads ? navigator.getGamepads() : []);
  function getPad(slot) { const i = padOrder[slot]; return i === undefined || i < 0 ? null : pads()[i] || null; }

  // ---- gameplay ----
  const out = { x: 0, y: 0, l: false, r: false, poop: false, taunt: false };
  // Fold one device into `out`: the strongest stick wins, grabs add up.
  function push(x, y, l, r) { if (Math.hypot(x, y) > Math.hypot(out.x, out.y)) { out.x = x; out.y = y; } out.l = out.l || l; out.r = out.r || r; }
  function readKeys(s, grabs) {
    let x = (pressed(s.right) ? 1 : 0) - (pressed(s.left) ? 1 : 0), y = (pressed(s.down) ? 1 : 0) - (pressed(s.up) ? 1 : 0);
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    push(x, y, grabs && pressed(s.grabL), grabs && pressed(s.grabR));
    if (grabs) { out.poop = out.poop || pressed(s.poop); out.taunt = out.taunt || pressed(s.taunt); }
  }
  function readPad(gp) {
    if (!gp) return;
    let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
    const m = Math.hypot(x, y), dz = 0.2;
    if (m < dz) { x = 0; y = 0; } else { const s = Math.min(1, (m - dz) / (1 - dz)) / m; x *= s; y *= s; }
    const b = gp.buttons;
    push(x, y, !!(b[4] && b[4].pressed) || !!(b[6] && b[6].value > 0.4), !!(b[5] && b[5].pressed) || !!(b[7] && b[7].value > 0.4));
    const on = (i) => !!(b[i] && b[i].pressed);
    out.poop = out.poop || on(0) || on(2); out.taunt = out.taunt || on(3);
  }
  const taken = (dev) => !!roster && roster.indexOf(dev) >= 0;

  function readPlayer(i, total) {
    out.x = out.y = 0; out.l = out.r = out.poop = out.taunt = false;
    if (total === 1) {                                              // on your own: every device works
      for (const k of KB) readKeys(KEYS[k], true);
      for (let s = 0; s < padOrder.length; s++) readPad(getPad(s));
      return;
    }
    const dev = roster && roster[i];
    if (dev) {
      if (dev[0] === 'p') readPad(getPad(+dev[1])); else readKeys(KEYS[dev], true);
      if (dev === 'k1' && !taken('k3')) readKeys(KEYS.k3, false);   // spare arrows double as WASD
    } else { if (i < KB.length) readKeys(KEYS[KB[i]], true); readPad(getPad(i)); }
  }

  function poll(players) {
    const c = Dangle.config;
    let any = false;
    for (const p of players) {
      const i = p.index;
      readPlayer(i, players.length);
      if (state.mouseEnabled && i === 0 && headScreen) {
        headScreen(p, tmp);
        const dx = mouse.x - tmp.x, dy = mouse.y - tmp.y, m = Math.hypot(dx, dy), k = Math.min(1, m / 140);   // 140 screen px = full stretch
        push(m > 24 ? dx / m * k : 0, m > 24 ? dy / m * k : 0, mouse.buttons[0] || mouse.latch[0], mouse.buttons[1] || mouse.latch[1]);
      }
      // Toggle-grab: each press flips the hand between gripping and free.
      for (let h = 0; h < 2; h++) {
        let raw = h ? out.r : out.l;
        if (c.TOGGLE_GRAB) { if (raw && !prevRaw[i][h]) toggled[i][h] = !toggled[i][h]; prevRaw[i][h] = raw; raw = toggled[i][h]; } else toggled[i][h] = prevRaw[i][h] = false;
        p.input.grab[h] = raw;
      }
      p.input.aimX = out.x; p.input.aimY = out.y; p.input.poop = out.poop && !holdSilly; p.input.taunt = out.taunt; any = any || out.poop;
    }
    if (!any) holdSilly = false;
    latched.clear();
    mouse.latch[0] = mouse.latch[1] = false;
  }

  // Clear per-player toggle memory (a new level must not start with a hand already "gripping").
  function resetToggles() { for (let i = 0; i < MAX; i++) toggled[i][0] = toggled[i][1] = prevRaw[i][0] = prevRaw[i][1] = false; }

  // One-shot key check for UI toggles (backquote, R, ...).
  function takePressed(code) { return edges.delete(code); }

  // ---- menus ----
  const held = { up: 0, down: 0, left: 0, right: 0 };          // seconds each direction has been held
  const nextRepeat = { up: 0, down: 0, left: 0, right: 0 };
  const padPrev = {};                                            // per gamepad index: previous button and stick states
  const actions = [];
  const deviceEvents = [];                                       // {dev, act}: up/down/left/right/grabL/grabR/poop/taunt/start

  // Fills and returns a reused array of action names since the last call, e.g. ['down', 'confirm'].
  function menuActions(dt) {
    actions.length = 0; deviceEvents.length = 0;
    const now = { up: false, down: false, left: false, right: false }, tapped = { up: false, down: false, left: false, right: false };
    let confirm = false, back = false, pause = false, any = menuEdges.size > 0;
    for (const kb of KB) for (const a in KEYS[kb]) {
      const code = KEYS[kb][a];
      if (menuEdges.has(code)) deviceEvents.push({ dev: kb, act: a });
      if (a in now) { if (down.has(code)) now[a] = true; if (menuEdges.has(code)) tapped[a] = true; }   // a tap between two polls still counts
    }
    for (const k of menuEdges) {
      if (CONFIRM.indexOf(k) >= 0) confirm = true;
      if (BACK.indexOf(k) >= 0) back = true;
      if (k === 'Escape' || k === 'KeyP') pause = true;
      if (k === 'Enter' || k === 'NumpadEnter') deviceEvents.push({ dev: 'key', act: 'start' });
      if (k === 'Escape' || k === 'Backspace') deviceEvents.push({ dev: 'key', act: 'exit' });
    }
    menuEdges.clear();

    for (const gp of pads()) {
      if (!gp) continue;
      if (padOrder.indexOf(gp.index) < 0) padOrder.push(gp.index);
      const dev = 'p' + padOrder.indexOf(gp.index), prev = padPrev[gp.index] || (padPrev[gp.index] = {}), b = gp.buttons;
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, on = (i) => !!(b[i] && b[i].pressed);
      const cur = { up: on(12) || ay < -0.55, down: on(13) || ay > 0.55, left: on(14) || ax < -0.55, right: on(15) || ax > 0.55,
        a: on(0), b: on(1) || on(8), start: on(9), grabL: on(4) || on(6), grabR: on(5) || on(7), poop: on(2), taunt: on(3) };
      const edge = (k) => cur[k] && !prev[k];
      for (const d of DIRS) { if (cur[d]) now[d] = true; if (edge(d)) deviceEvents.push({ dev, act: d }); }
      if (edge('a')) { confirm = true; deviceEvents.push({ dev, act: 'a' }); }
      if (edge('b')) { back = true; deviceEvents.push({ dev, act: 'b' }); }
      if (edge('start')) { pause = true; deviceEvents.push({ dev, act: 'start' }); }
      for (const g of ['grabL', 'grabR', 'poop', 'taunt']) if (edge(g)) deviceEvents.push({ dev, act: g });
      for (const k in cur) if (edge(k)) { state.last = dev; if (DIRS.indexOf(k) < 0) any = true; }
      padPrev[gp.index] = cur;
    }

    for (const d of DIRS) {
      if (now[d]) {
        if (held[d] === 0) { actions.push(d); nextRepeat[d] = REPEAT_DELAY; }
        else if (held[d] >= nextRepeat[d]) { actions.push(d); nextRepeat[d] += REPEAT_RATE; }
        held[d] += Math.max(dt, 1e-6);
      } else { held[d] = 0; if (tapped[d]) actions.push(d); }
    }
    if (confirm) actions.push('confirm');
    if (back) actions.push('back');
    if (pause) actions.push('pause');
    if (any) actions.push('any');
    return actions;
  }

  // Forget queued presses (used when a screen change should not swallow the key that caused it twice).
  let holdSilly = false;        // the button that closed a menu is also the poop button: wait until it has been let go
  function clearMenuInput() { menuEdges.clear(); deviceEvents.length = 0; for (const k in held) held[k] = 1e-3; }

  function takeClick() { const c = mouse.click; mouse.click = null; return c; }
  function takeMoved() { const m = mouse.moved; mouse.moved = false; return m; }

  // What to call a device's controls on screen.
  const LABEL = { k1: ['W A S D', 'Q', 'E', 'Space', 'F'], k2: ['I J K L', 'U', 'O', ';', 'H'], k3: ['Arrows', ',', '.', '/', 'M'] };
  function labels(dev) { return LABEL[dev] || ['Stick', 'LB', 'RB', 'A', 'Y']; }

  Dangle.Input = {
    init, poll, holdSilly() { holdSilly = true; }, takePressed, state, menuActions, deviceEvents, clearMenuInput, takeClick, takeMoved, resetToggles, labels, KEYS,
    isDown: (code) => down.has(code),
    setRoster(r) { roster = r && r.length ? r.slice() : null; },
    get pointer() { return mouse; },
    padCount: () => padOrder.filter((i) => i >= 0).length,
    setHeadScreen(fn) { headScreen = fn; },
  };
})();
