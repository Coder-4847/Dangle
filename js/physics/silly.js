// The silly half of the game: poop (with a small boost, or a rocket after a chilli), taunts, each level's gold coin
// and the bird that steals it. Nothing here is a Matter body: poops, the coin and the bird are small hand-made movers,
// so they can never disturb the solver, and levels play exactly the same when nobody is being silly.
window.Dangle = window.Dangle || {};

(function () {
  const cfg = () => Dangle.config;
  const P = () => Dangle.Player;
  const MAX_POOPS = 28;
  const HOME = -1, BIRD = -2;                     // coin.who: where it belongs, or in the bird's feet (0+: a player)
  const hit = { x: 0, y: 0, nx: 0, ny: 0, dist: 0 };
  const emit = (W, type, x, y, extra) => { W.level.events.push(Object.assign({ type, x, y }, extra)); };

  // opts.bird: let the pest in (the game does; the solver doesn't)
  function create(W, opts) {
    const sp = W.level.spec, c = cfg();
    const seed = [...sp.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
    return {
      poops: Array.from({ length: MAX_POOPS }, () => ({ on: false, st: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, r: c.POOP_R, body: null, lx: 0, ly: 0, nx: 0, ny: -1, a: 0, by: -1, wob: 0 })),
      next: 0,
      coin: sp.coin ? { who: HOME, x: sp.coin.x, y: sp.coin.y, t: 0 } : null,
      chilies: sp.chilies.map((q) => ({ x: q.x, y: q.y, gone: 0 })),
      bird: opts && opts.bird && sp.coin && sp.bird ? { st: 'away', t: c.BIRD_FIRST, x: -100, y: 200, vx: 0, vy: 0, drop: 2, side: 1 } : null,
      seed,
    };
  }
  function rnd(S) { S.seed = (S.seed + 0x6D2B79F5) >>> 0; let t = Math.imul(S.seed ^ (S.seed >>> 15), 1 | S.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  // ---- poop ----
  function drop(W, x, y, vx, vy, by) {
    const S = W.level.silly, q = S.poops[S.next];
    S.next = (S.next + 1) % MAX_POOPS;              // the oldest one makes room
    q.on = true; q.st = 0; q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.t = 0; q.by = by; q.body = null; q.wob = 1; q.a = 0;
    return q;
  }
  function poop(W, p) {
    const c = cfg(), h = p.head, H = h.position, st = p.stats;
    p.poopT = c.POOP_COOLDOWN; st.poops++;
    if (p.spicy) {                                                       // chilli: a rocket, wherever the stick points
      const m = p.aim.m > 0.3, dx = m ? p.aim.dx : 0, dy = m ? p.aim.dy : -1;
      p.spicy = false; p.rocketT = c.ROCKET_TIME; p.flingT = 1.2; p.tauntT = 0;
      Dangle.Grab.releaseAll(W, p); Dangle.Grab.releaseTargeting(W, p.bodies);
      for (const g of p.grab) g.numbT = 0.25;                            // or held buttons would grab straight back on
      for (const b of p.bodies) P().setVel(b, dx * c.ROCKET_SPEED, dy * c.ROCKET_SPEED);
      emit(W, 'rocket', H.x, H.y, { player: p.index, a: Math.atan2(-dy, -dx) });
      return;
    }
    const vx = P().velX(h), vy = P().velY(h);
    drop(W, H.x, H.y + c.HEAD_RADIUS * 0.6, vx * 0.4, Math.max(120, vy + 160), p.index);
    // A little hop. Cooldown and size make sure nobody flies on it.
    for (const b of p.bodies) {
      const i = p.hands.indexOf(b);
      if (i >= 0 && p.grab[i].pin) continue;
      P().setVel(b, P().velX(b), P().velY(b) - c.POOP_BOOST);
    }
    emit(W, 'poop', H.x, H.y + c.HEAD_RADIUS, { player: p.index });
  }

  function stick(q, b, nx, ny) {
    q.st = 1; q.t = 0; q.wob = 1; q.body = b; q.nx = nx; q.ny = ny; q.a = b.angle;
    const cs = Math.cos(-b.angle), sn = Math.sin(-b.angle), dx = q.x - b.position.x, dy = q.y - b.position.y;
    q.lx = cs * dx - sn * dy; q.ly = sn * dx + cs * dy;
  }
  function stepPoops(W, dt) {
    const c = cfg(), S = W.level.silly;
    for (const q of S.poops) {
      if (!q.on) continue;
      q.t += dt; q.wob = Math.max(0, q.wob - dt * 1.8);
      if (q.st === 1) {
        const b = q.body;
        if (b.dg.off) { q.st = 0; q.body = null; q.vx = q.vy = 0; q.t = 0.3; continue; }
        const cs = Math.cos(b.angle), sn = Math.sin(b.angle);              // rides along on trains, belts of crates, balls
        q.x = b.position.x + cs * q.lx - sn * q.ly; q.y = b.position.y + sn * q.lx + cs * q.ly;
        if (q.t > c.POOP_LIFE) q.on = false;
        continue;
      }
      q.vy = Math.min(1500, q.vy + c.GRAVITY * dt);
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.y > W.killY + 60 || q.t > 6) { q.on = false; continue; }
      if (S.bird && flying(S.bird) && Math.hypot(S.bird.x - q.x, S.bird.y - q.y) < 34 && q.by >= 0) { bonk(W, W.players[q.by], true); splat(W, q, -1); continue; }
      let done = false;
      for (const p of W.players) {
        if (p.dead || p.captive || (p.index === q.by && q.t < 0.6)) continue;
        const H = p.head.position;
        if (Math.hypot(H.x - q.x, H.y - q.y) > c.HEAD_RADIUS + q.r * 0.7) continue;
        p.pooped = c.POOP_HAT; p.poopedBy = q.by < 0 ? 'bird' : (W.players[q.by].look.outfit || {}).poop || ''; p.stats.hit++;
        if (q.by >= 0 && q.by !== p.index) W.players[q.by].stats.hits++;
        P().setVel(p.head, P().velX(p.head) + q.vx * 0.15, P().velY(p.head) + 60);
        splat(W, q, p.index); done = true; break;
      }
      if (done) continue;
      for (const b of W.drawables) {
        if (b.dg.off || b.dg.owner || b.dg.kind === 'balloon' || b.dg.kind === 'ropeSeg') continue;
        const bb = b.bounds;
        if (q.x < bb.min.x - q.r || q.x > bb.max.x + q.r || q.y < bb.min.y - q.r || q.y > bb.max.y + q.r) continue;
        Dangle.Grab.closest(b, q.x, q.y, hit);
        if (hit.dist > q.r * 0.6) continue;
        q.x = hit.x; q.y = hit.y;
        stick(q, b, hit.nx, hit.ny);
        for (const p of W.players) p.grab.forEach((g, i) => { if (g.target === b && !g.slimy && slimy(W, p.hands[i].position.x, p.hands[i].position.y, 12, b)) { g.slimy = true; g.iceT = 0; } });   // right on somebody's fingers
        emit(W, 'plop', q.x, q.y, { by: q.by });
        break;
      }
    }
  }
  function splat(W, q, player) { q.on = false; emit(W, 'splat', q.x, q.y, { player, by: q.by }); }
  // Is there poop on the surface around here? (grips slip on it, feet slide on it) A small knob is slimy all over.
  function slimy(W, x, y, r, body) {
    const S = W.level && W.level.silly;
    if (!S) return false;
    for (const q of S.poops) if (q.on && q.st === 1 && (Math.hypot(q.x - x, q.y - y) < q.r + r || (body && body === q.body && body.dg.size && body.dg.size.w < 60 && body.dg.size.h < 60))) return true;
    return false;
  }

  // ---- the gold coin ---- touch it and it follows you; bring it to the finish. Fall, and it goes back.
  function touching(p, x, y, r) {
    const c = cfg(), H = p.head.position;
    if (Math.hypot(H.x - x, H.y - y) < c.HEAD_RADIUS + r) return true;
    for (const h of p.hands) if (Math.hypot(h.position.x - x, h.position.y - y) < c.HAND_RADIUS + r) return true;
    return false;
  }
  function give(W, p) { const k = W.level.silly.coin; k.who = p.index; k.t = 0; p.stats.coin++; emit(W, 'coin', k.x, k.y, { player: p.index }); }
  function sendHome(W) { const k = W.level.silly.coin, h = W.level.spec.coin; emit(W, 'coinhome', k.x, k.y); k.who = HOME; k.x = h.x; k.y = h.y; k.t = 0; }
  function stepCoin(W, dt) {
    const S = W.level.silly, k = S.coin;
    k.t += dt;
    if (k.who >= 0) {
      const p = W.players[k.who];
      if (p.dead) { sendHome(W); return; }
      const e = 1 - Math.exp(-9 * dt), H = p.head.position, side = P().velX(p.head) > 60 ? -1 : P().velX(p.head) < -60 ? 1 : k.x < H.x ? -1 : 1;
      k.x += (H.x + side * 38 - k.x) * e; k.y += (H.y - 34 - k.y) * e;
    } else if (k.who === BIRD) { k.x = S.bird.x; k.y = S.bird.y + 34; }
    else if (k.t > 0.4) for (const p of W.players) if (!p.dead && !p.captive && touching(p, k.x, k.y, cfg().COIN_R)) { give(W, p); break; }
  }

  // ---- chillies ----
  function stepChilies(W, dt) {
    for (const q of W.level.silly.chilies) {
      if (q.gone > 0) { q.gone -= dt; continue; }
      for (const p of W.players) if (!p.dead && !p.captive && !p.spicy && touching(p, q.x, q.y, 20)) { p.spicy = true; p.poopT = 0; q.gone = cfg().CHILI_BACK; emit(W, 'chili', q.x, q.y, { player: p.index }); break; }
    }
  }

  // ---- the bird ---- comes for the coin, flies round with it, leaves. Touch it (or hit it with poop) and it drops the
  // coin into your hands; a taunt nearby scares it off.
  const flying = (b) => b.st === 'come' || b.st === 'flee' || b.st === 'leave';
  function bonk(W, p, mine) {
    const S = W.level.silly, b = S.bird;
    emit(W, 'bonk', b.x, b.y, { player: p.index });
    p.stats.bird++;
    if (S.coin.who === BIRD) { if (mine && !p.dead) give(W, p); else sendHome(W); }
    b.st = 'hurt'; b.t = 1.4; b.vy = -260; b.vx = (b.x < W.level.spec.w / 2 ? -1 : 1) * 160;
  }
  function fly(b, tx, ty, v, dt) {
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, k = 1 - Math.exp(-3.2 * dt);
    b.vx += (dx / d * v - b.vx) * k; b.vy += (dy / d * v - b.vy) * k;
    b.x += b.vx * dt; b.y += b.vy * dt;
    return d;
  }
  function stepBird(W, dt) {
    const c = cfg(), L = W.level, S = L.silly, b = S.bird, k = S.coin, w = L.spec.w, h = L.spec.h;
    b.t -= dt;
    if (b.st === 'away') {
      if (!L.started) b.t = Math.max(b.t, c.BIRD_FIRST);
      if (b.t > 0 || L.complete) return;
      b.side = rnd(S) < 0.5 ? -1 : 1; b.x = b.side < 0 ? -80 : w + 80; b.y = h * (0.12 + rnd(S) * 0.25); b.vx = b.vy = 0; b.st = 'come'; b.t = 14; b.drop = 1.2;
      emit(W, 'squawk', b.x, b.y);
      return;
    }
    if (b.st === 'hurt') { b.vy += c.GRAVITY * 0.7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > h + 80 || b.t < -1) { b.st = 'away'; b.t = c.BIRD_AGAIN; } return; }
    if (b.st === 'come') {
      if (fly(b, k.x, k.y - 34, c.BIRD_SPEED, dt) < 26 && !L.complete) { k.who = BIRD; b.st = 'flee'; b.t = c.BIRD_KEEP; emit(W, 'steal', b.x, b.y); }
      else if (b.t < 0 || L.complete) b.st = 'leave';
    } else if (b.st === 'flee') {
      const a = (c.BIRD_KEEP - b.t) * 0.9;                                  // lazy figures of eight, in reach of a good swing
      fly(b, w / 2 + Math.sin(a) * w * 0.34 * b.side, h * 0.4 + Math.sin(a * 2) * h * 0.18, c.BIRD_SPEED * 0.9, dt);
      if (b.t < 0 || L.complete) b.st = 'leave';
    } else if (b.st === 'leave') {
      fly(b, b.side < 0 ? -200 : w + 200, h * 0.1, c.BIRD_SPEED * 1.4, dt);
      if (b.x < -90 || b.x > w + 90) { if (k.who === BIRD) sendHome(W); b.st = 'away'; b.t = c.BIRD_AGAIN; return; }
    }
    b.drop -= dt;
    for (const p of W.players) {
      if (p.dead || p.captive) continue;
      const H = p.head.position;
      if (touching(p, b.x, b.y, 24)) { bonk(W, p, true); return; }
      if (p.tauntT > cfg().TAUNT_TIME - 0.2 && Math.hypot(H.x - b.x, H.y - b.y) < c.TAUNT_SCARE) { bonk(W, p, false); return; }
      if (b.drop < 0 && Math.abs(H.x - b.x) < 50 && H.y > b.y + 60) { b.drop = 3; drop(W, b.x, b.y + 16, b.vx * 0.5, 60, -1); emit(W, 'birdpoop', b.x, b.y); }
    }
  }

  // ---- once per physics step, before the engine moves anything ----
  function step(W, dt) {
    const c = cfg(), S = W.level.silly;
    for (const p of W.players) {
      p.poopT = Math.max(0, p.poopT - dt); p.tauntT = Math.max(0, p.tauntT - dt); p.pooped = Math.max(0, p.pooped - dt); p.rocketT = Math.max(0, p.rocketT - dt);
      const poopNow = p.input.poop && !p.wasPoop, tauntNow = p.input.taunt && !p.wasTaunt;
      p.wasPoop = !!p.input.poop; p.wasTaunt = !!p.input.taunt;
      if (p.dead || p.captive) continue;
      if (poopNow && p.poopT <= 0) poop(W, p);
      if (tauntNow && p.tauntT <= 0) { p.tauntT = c.TAUNT_TIME; p.stats.taunts++; emit(W, 'taunt', p.head.position.x, p.head.position.y, { player: p.index }); }
      track(p, dt);
    }
    stepPoops(W, dt);
    if (S.chilies.length) stepChilies(W, dt);
    if (S.coin) stepCoin(W, dt);
    if (S.bird) stepBird(W, dt);
  }

  // Numbers for the awards at the end of a level (core/awards.js).
  function newStats() { return { poops: 0, hits: 0, hit: 0, taunts: 0, flings: 0, coin: 0, bird: 0, hang: 0, friend: 0, dist: 0, top: 1e9, still: 0 }; }
  function track(p, dt) {
    const s = p.stats, v = Math.hypot(P().velX(p.head), P().velY(p.head)), a = p.grab[0].target, b = p.grab[1].target;
    s.dist += v * dt; if (v < 12) s.still += dt;
    if (p.standT <= 0 && (a || b)) s.hang += dt;
    if ((a && a.dg.owner) || (b && b.dg.owner)) s.friend += dt;
    s.top = Math.min(s.top, p.head.position.y);
  }

  Dangle.Silly = { create, step, slimy, newStats, drop, flying, HOME, BIRD };
})();
