// Player drawing: long noodle arms that thin as they stretch and lag behind when they swing; a head sprite with
// squash-and-stretch and a live face; hands whose fingers open to reach and clench to grip.
// Faces (which one, and why) are chosen in js/render/faces.js.
// All cosmetic state lives here (a WeakMap keyed by player): nothing is written back to physics.
window.Dangle = window.Dangle || {};

(function () {
  const INK = '#2c2430';
  const fx = new WeakMap();
  const ph = { x: 0, y: 0, a: 0 };
  const hp = [{ x: 0, y: 0, a: 0 }, { x: 0, y: 0, a: 0 }];
  let res = 2;

  function charOf(p) { return p.look && p.look.id ? p.look : Dangle.Characters.get(p.index); }

  function state(p) {
    let s = fx.get(p);
    if (!s) {
      s = { q: 0, qv: 0, prevVy: 0, lookX: 0.4, lookY: 0.3, blinkT: 1 + (p.index * 1.7) % 3, blink: 0, face: 'idle', creakT: 0, t: p.index * 3,
        clench: [0, 0], punch: [0, 0], wasPinned: [false, false], lagX: [0, 0], lagY: [0, 0], lagVX: [0, 0], lagVY: [0, 0], f: Dangle.Faces.newState() };
      fx.set(p, s);
    }
    return s;
  }

  function setResolution(dpr) { res = Math.min(3, Math.max(2, Math.round(dpr * 1.6 * 2) / 2)); }

  // Once per rendered frame with the frame's dt: springs, blinking, gaze, expression, landings.
  function update(W, dt) {
    const c = Dangle.config;
    const P = Dangle.Player;
    for (const p of W.players) {
      if (p.dead) continue;
      const s = state(p);
      const vx = P.velX(p.head), vy = P.velY(p.head);
      // Landing: a sharp stop in falling speed while standing on something = squash + dust.
      const impact = s.prevVy - vy;
      if (s.prevVy > 380 && impact > 320 && Dangle.Hazards.grounded(W, p)) {
        s.qv += Math.min(4.2, impact / 240);
        if (Dangle.Fx) Dangle.Fx.land(p.head.position.x, p.head.position.y + c.HEAD_RADIUS, impact);
        if (Dangle.Audio) Dangle.Audio.land(impact);
      }
      s.prevVy = vy;
      // Squash spring (stable in small substeps whatever the frame rate).
      for (let t = dt; t > 0; t -= 1 / 240) {
        const h = Math.min(t, 1 / 240);
        s.qv += (-320 * s.q - 16 * s.qv) * h;
        s.q += s.qv * h;
      }
      s.q = Math.max(-0.25, Math.min(0.35, s.q));
      // Gaze: aim, else the gripping hand, else a nearby partner, else where we're going.
      let lx = 0.35, ly = 0.25;
      const sp = Math.hypot(vx, vy);
      if (p.aim.m > 0) { lx = p.aim.dx; ly = p.aim.dy; }
      else if (p.grab[0].pin || p.grab[1].pin) {
        const h = p.grab[0].pin ? p.hands[0] : p.hands[1];
        const dx = h.position.x - p.head.position.x, dy = h.position.y - p.head.position.y, d = Math.hypot(dx, dy) || 1;
        lx = dx / d; ly = dy / d;
      } else {
        const q = W.players.find((o) => o !== p && !o.dead);
        const dx = q ? q.head.position.x - p.head.position.x : 0, dy = q ? q.head.position.y - p.head.position.y : 0;
        const d = Math.hypot(dx, dy);
        if (q && d < 6 * c.REACH && d > 1) { lx = dx / d; ly = dy / d; }
        else if (sp > 150) { lx = vx / sp; ly = vy / sp; }
      }
      const k = 1 - Math.exp(-12 * dt);
      s.lookX += (lx - s.lookX) * k;
      s.lookY += (ly - s.lookY) * k;
      // Blink every few seconds.
      s.blinkT -= dt;
      if (s.blinkT <= 0) { s.blink = 0.14; s.blinkT = 2.2 + ((p.index * 7 + W.time * 13) % 3); }
      if (s.blink > 0) s.blink = Math.max(0, s.blink - dt);
      // A held, stretched grip creaks once in a while (not every frame it stays stretched).
      s.t += dt;
      s.creakT -= dt;
      const gripping = !!(p.grab[0].pin || p.grab[1].pin);
      if (p.rocketT > 0 && Dangle.Fx) Dangle.Fx.trail(p.head.position.x, p.head.position.y, '#ffc93c', dt);
      if (Dangle.Audio && gripping && Math.max(p.stretch[0], p.stretch[1]) > c.AUDIO_CREAK_STRETCH && s.creakT <= 0) {
        Dangle.Audio.creak();
        s.creakT = c.AUDIO_CREAK_COOLDOWN;
      }
      s.face = Dangle.Faces.choose(W, p, s.f, impact, dt);
      s.standing = Dangle.Hazards.grounded(W, p);
      hands(p, s, dt);
      // A well-timed fling leaves a trail while it's fast.
      if (p.flingT > 0 && sp > 420 && Dangle.Fx) Dangle.Fx.trail(p.head.position.x, p.head.position.y, charOf(p).body, dt);
    }
  }

  // Fingers: half closed while grab is held over nothing, a fist (with a little punch) on a grip. Arms: the slack
  // middle of each arm lags behind the motion like a noodle.
  function hands(p, s, dt) {
    const P = Dangle.Player;
    for (let i = 0; i < 2; i++) {
      const pinned = !!p.grab[i].pin;
      if (pinned && !s.wasPinned[i]) s.punch[i] = 1;
      s.wasPinned[i] = pinned;
      s.punch[i] *= Math.exp(-11 * dt);
      const want = pinned ? 1 : p.input.grab[i] ? 0.35 : 0;
      s.clench[i] += (want - s.clench[i]) * (1 - Math.exp(-28 * dt));
      const tx = -(P.velX(p.hands[i]) + P.velX(p.head)) * 0.022, ty = -(P.velY(p.hands[i]) + P.velY(p.head)) * 0.022;
      for (let t = Math.min(dt, 0.05); t > 0; t -= 1 / 240) {
        const h = Math.min(t, 1 / 240);
        s.lagVX[i] += ((tx - s.lagX[i]) * 260 - s.lagVX[i] * 13) * h; s.lagX[i] += s.lagVX[i] * h;
        s.lagVY[i] += ((ty - s.lagY[i]) * 260 - s.lagVY[i] * 13) * h; s.lagY[i] += s.lagVY[i] * h;
      }
    }
  }

  // One arm: a curved stroke from shoulder to wrist. Slack makes it sag; bx/by push the middle about.
  function drawArm(ctx, hx, hy, gx, gy, stretch, ch, r, bx, by, floorY) {
    let dx = gx - hx, dy = gy - hy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const sx = hx + dx * r * 0.5, sy = hy + dy * r * 0.5;           // shoulder: inside the head edge
    const ex = gx - dx * 7, ey = gy - dy * 7;                        // wrist: under the cuff
    const slack = Math.max(0, 1 - len / (Dangle.config.REACH * 0.95));
    const lim = 6 + slack * 40;
    const mx = Math.max(-lim, Math.min(lim, bx || 0)), my = Math.max(-lim, Math.min(lim, by || 0));
    const cx = (sx + ex) / 2 + mx, cy = (sy + ey) / 2 + Math.min(slack * 46 + my, floorY === undefined ? 1e9 : Math.max(0, floorY - (sy + ey) / 2));
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, ex, ey);
    const w = 8.4 - 3 * stretch;
    ctx.strokeStyle = ch.dark; ctx.lineWidth = w + 2.6; ctx.stroke();
    ctx.strokeStyle = ch.arm; ctx.lineWidth = w; ctx.stroke();
  }

  function drawPlayer(ctx, W, p, alpha) {
    const c = Dangle.config;
    const ch = charOf(p);
    const s = state(p);
    const r = Dangle.CharArt.visualR();
    Dangle.World.pose(p.head, alpha, ph);
    Dangle.World.pose(p.hands[0], alpha, hp[0]);
    Dangle.World.pose(p.hands[1], alpha, hp[1]);

    let pop = 1;
    if (p.popT > 0) { const t = 1 - p.popT / 0.4; pop = t < 0.6 ? 0.3 + t / 0.6 * 0.9 : 1.2 - (t - 0.6) / 0.4 * 0.2; }

    Dangle.DrawSilly.flames(ctx, p, ph.x, ph.y, r, s.t);
    for (let i = 0; i < 2; i++) drawArm(ctx, ph.x, ph.y, hp[i].x, hp[i].y, p.stretch[i], ch, r, s.lagX[i], s.lagY[i], s.standing ? ph.y + c.HEAD_RADIUS - 2 : undefined);

    // Head: landing squash (bottom stays put), stretch along the velocity, cosmetic tilt, respawn pop.
    const vx = Dangle.Player.velX(p.head), vy = Dangle.Player.velY(p.head);
    const sp = Math.hypot(vx, vy);
    const e = Math.min(0.2, sp / 5200);
    const tilt = p.tiltPrev + (p.tilt - p.tiltPrev) * alpha + (p.tauntT > 0 ? Math.sin(p.tauntT * 21) * 0.34 : 0);
    const hs = Dangle.CharArt.headSprite(ch, res);
    ctx.save();
    ctx.translate(ph.x, ph.y + s.q * r * 0.8);
    ctx.scale(pop * (1 + s.q * 0.8), pop * (1 - s.q));
    if (e > 0.01) {
      const a = Math.atan2(vy, vx);
      ctx.rotate(a); ctx.scale(1 + e, 1 - e * 0.7); ctx.rotate(-a);
    }
    ctx.rotate(tilt);
    ctx.drawImage(hs.canvas, -hs.ox, -hs.oy, hs.w, hs.h);
    if (p.spicy) { ctx.globalAlpha = 0.45 + 0.15 * Math.sin(s.t * 9); ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    Dangle.Faces.draw(ctx, s.face, s, tilt, r, ch);
    Dangle.DrawSilly.onHead(ctx, W, p, r, s.t);
    ctx.restore();

    // Hands, thumbs kept up whichever way the arm points. A fresh grip gives a quick squeeze and a ring.
    for (let i = 0; i < 2; i++) {
      const a = Math.atan2(hp[i].y - ph.y, hp[i].x - ph.x);
      const k = s.punch[i];
      if (k > 0.05) {
        ctx.globalAlpha = k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * k;
        ctx.beginPath(); ctx.arc(hp[i].x, hp[i].y, c.HAND_RADIUS + 5 + (1 - k) * 20, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(hp[i].x, hp[i].y);
      ctx.rotate(a);
      if (Math.cos(a) < 0) ctx.scale(1, -1);
      ctx.scale(pop * (1 + k * 0.35), pop * (1 + k * 0.35));
      Dangle.CharArt.drawHand(ctx, i, s.clench[i], c.HAND_RADIUS);
      ctx.restore();
    }
    Dangle.DrawSilly.bubble(ctx, p, ph.x, ph.y, r);
  }

  function draw(ctx, W, alpha) {
    for (const p of W.players) if (!p.dead && !p.captive) drawPlayer(ctx, W, p, alpha);
  }

  function faceOf(p) { const s = fx.get(p); return s ? s.face : 'idle'; }

  // ---- puppets: the same character art without physics (title, menus, character select) ----------
  function newPuppet(seed) { return { lookX: 0.4, lookY: 0.3, blinkT: 1 + (seed % 3), blink: 0, face: 'idle', q: 0, t: seed }; }
  function puppetUpdate(s, dt) {
    s.t += dt;
    s.blinkT -= dt;
    if (s.blinkT <= 0) { s.blink = 0.14; s.blinkT = 2 + Math.random() * 2.5; }
    if (s.blink > 0) s.blink = Math.max(0, s.blink - dt);
  }
  // opts: scale, tilt, stretch (0..1 arm tension), hands [{x,y},{x,y}] (world/screen coords like x,y).
  function drawPuppet(ctx, ch, s, x, y, hands, opts) {
    opts = opts || {};
    const r = Dangle.CharArt.visualR();
    const sc = opts.scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    if (hands) for (let i = 0; i < 2; i++) drawArm(ctx, 0, 0, hands[i].x, hands[i].y, opts.stretch || 0, ch, r);
    ctx.save();
    ctx.rotate(opts.tilt || 0);
    const hs = Dangle.CharArt.headSprite(ch, Math.max(res, 3));
    ctx.drawImage(hs.canvas, -hs.ox, -hs.oy, hs.w, hs.h);
    Dangle.Faces.draw(ctx, s.face, s, opts.tilt || 0, r, ch);
    ctx.restore();
    if (hands) {
      for (let i = 0; i < 2; i++) {
        const a = Math.atan2(hands[i].y, hands[i].x);
        ctx.save();
        ctx.translate(hands[i].x, hands[i].y);
        ctx.rotate(a);
        if (Math.cos(a) < 0) ctx.scale(1, -1);
        Dangle.CharArt.drawHand(ctx, i, (Array.isArray(opts.closed) ? opts.closed[i] : opts.closed) ? 1 : 0, Dangle.config.HAND_RADIUS);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  Dangle.DrawPlayer = { update, draw, setResolution, faceOf, newPuppet, puppetUpdate, drawPuppet };
})();
