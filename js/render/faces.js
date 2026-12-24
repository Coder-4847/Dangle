// Faces: which expression a player wears and how it is drawn (live, on top of the head sprite, in head-local
// coordinates). choose() reads physics and never writes it.
window.Dangle = window.Dangle || {};

(function () {
  const INK = '#221c33';

  function newState() { return { airT: 0, spin: 0, ang: null, dizzyT: 0, joyT: 0, flew: false, yelled: false, heaved: false }; }

  // Someone hanging off p?
  function carrying(W, p) {
    for (const q of W.players) if (q !== p && !q.dead) for (const g of q.grab) if (g.pin && g.target.dg.owner === p) return true;
    return false;
  }

  // impact: how suddenly the fall stopped this frame (px/s).
  function choose(W, p, f, impact, dt) {
    const c = Dangle.config, P = Dangle.Player;
    const vy = P.velY(p.head);
    const pin = p.grab[0].pin ? 0 : p.grab[1].pin ? 1 : -1;
    const ground = Dangle.Hazards.grounded(W, p);
    f.airT = pin < 0 && !ground ? f.airT + dt : 0;
    f.dizzyT = Math.max(0, f.dizzyT - dt);
    f.joyT = Math.max(0, f.joyT - dt);

    // Dizzy: whirled round a grip more than twice, or a very hard landing.
    if (pin >= 0) {
      const h = p.hands[pin].position, H = p.head.position;
      const a = Math.atan2(H.y - h.y, H.x - h.x);
      if (f.ang !== null) { let d = a - f.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 1) f.spin += d; }
      f.ang = a;
      f.spin *= Math.exp(-0.25 * dt);
    } else { f.ang = null; f.spin *= Math.exp(-1.2 * dt); }
    if (Math.abs(f.spin) > 14 || (ground && impact > 1050)) { f.dizzyT = 2.2; f.spin = 0; }

    // Landed a fling: pleased with yourself.
    if (p.flingT > 0) f.flew = true;
    if (f.flew && (ground || pin >= 0)) { f.flew = false; f.joyT = 1.1; }

    if (W.level && W.level.complete) return 'joy';
    if (p.popT > 0) return 'pop';
    if (p.tauntT > 0) return 'taunt';
    if (p.spicy) return 'panic';
    if (p.poopT > c.POOP_COOLDOWN - 0.22) return 'strain';                 // hnng...
    if (p.poopT > c.POOP_COOLDOWN - 0.85) return 'smug';                   // ...ahh
    if (f.airT > 0.3 && vy > 480) {
      if (!f.yelled) { f.yelled = true; if (Dangle.Audio) Dangle.Audio.yelp(p.index); }
      return 'panic';
    }
    f.yelled = false;
    if (f.dizzyT > 0) return 'dizzy';
    if (p.flingT > 0 && f.airT > 0) return 'whee';
    if (p.heaving !== f.heaved) { f.heaved = p.heaving; if (p.heaving && Dangle.Audio) Dangle.Audio.hup(p.index); }
    const load = carrying(W, p);
    if (pin >= 0 && p.aim.m > 0.6 && (p.heaving || load || p.aim.dy < -0.5)) return 'strain';
    if (load && pin >= 0) return 'smug';
    if (f.joyT > 0) return 'joy';
    if (pin >= 0) return 'grab';
    return 'idle';
  }

  function eyeWhite(ctx, x, y, w, h) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2); ctx.fill();
  }
  function dot(ctx, x, y, r) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  // s: cosmetic state ({lookX, lookY, blink, t}); r: head radius. The features slide toward where the player is
  // looking, which turns a flat circle into a head that turns.
  function draw(ctx, face, s, tilt, r, ch) {
    const cs = Math.cos(-tilt), sn = Math.sin(-tilt);
    const lx = s.lookX * cs - s.lookY * sn, ly = s.lookX * sn + s.lookY * cs;
    const u = r / 22, t = s.t || 0;
    const shake = face === 'strain' ? Math.sin(t * 55) * 0.7 * u : face === 'panic' ? Math.sin(t * 40) * 0.8 * u : 0;
    ctx.save();
    ctx.translate(lx * r * 0.2 + shake, ly * r * 0.16);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK;

    // Cheeks (redder under strain).
    ctx.globalAlpha = face === 'strain' ? 0.9 : 0.55; ctx.fillStyle = face === 'strain' ? '#ff4b3e' : ch.cheek;
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 13.5 * u, 6 * u, 3.6 * u, 2.4 * u, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;

    const ex = 6.9 * u, ey = -4.5 * u;
    const blink = s.blink > 0;
    ctx.lineWidth = 2.5 * u;
    for (const k of [-1, 1]) {
      const x = k * ex;
      if (face === 'taunt') {                                        // cross-eyed, one eye bigger than the other
        const q = k < 0 ? 1.25 : 0.9; eyeWhite(ctx, x, ey, 6.4 * u * q, 7.6 * u * q); dot(ctx, x - k * 2.8 * u, ey + 1.5 * u, 3 * u);
      } else if (face === 'joy') {
        ctx.beginPath(); ctx.moveTo(x - 4.6 * u, ey + 2 * u); ctx.quadraticCurveTo(x, ey - 6.5 * u, x + 4.6 * u, ey + 2 * u); ctx.stroke();
      } else if (face === 'strain') {                               // screwed shut: > <
        ctx.beginPath(); ctx.moveTo(x + k * 4.5 * u, ey - 4 * u); ctx.lineTo(x - k * 3.5 * u, ey); ctx.lineTo(x + k * 4.5 * u, ey + 4 * u); ctx.stroke();
      } else if (face === 'dizzy') {
        eyeWhite(ctx, x, ey, 6.6 * u, 7.4 * u);
        ctx.lineWidth = 1.5 * u; ctx.beginPath();
        for (let i = 0; i <= 22; i++) { const a = i * 0.62 + t * 7 * k, rr = i * 0.25 * u; ctx.lineTo(x + Math.cos(a) * rr, ey + Math.sin(a) * rr); }
        ctx.stroke(); ctx.lineWidth = 2.5 * u;
      } else if (blink && face !== 'panic') {
        ctx.beginPath(); ctx.moveTo(x - 4.5 * u, ey + 1 * u); ctx.lineTo(x + 4.5 * u, ey + 1 * u); ctx.stroke();
      } else {
        const big = face === 'panic' ? 1.25 : face === 'pop' || face === 'whee' ? 1.12 : 1;
        eyeWhite(ctx, x, ey, 6.4 * u * big, 7.6 * u * big);
        dot(ctx, x + lx * 2.7 * u, ey + ly * 3.1 * u, (face === 'panic' ? 1.9 : face === 'whee' ? 4 : 3.3) * u);
        if (face === 'smug') {                                       // heavy eyelids in the head's own colour
          ctx.fillStyle = Dangle.Kit.shade(ch.body, -0.12);
          ctx.beginPath(); ctx.ellipse(x, ey, 7 * u, 8.2 * u, 0, Math.PI, 0); ctx.fill();
          ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(x - 6.4 * u, ey); ctx.lineTo(x + 6.4 * u, ey); ctx.stroke(); ctx.lineWidth = 2.5 * u;
        }
      }
      // Brows only when they say something.
      if (face === 'panic') { ctx.beginPath(); ctx.moveTo(x - k * 4 * u, ey - 13.5 * u); ctx.lineTo(x + k * 4 * u, ey - 11 * u); ctx.stroke(); }
      if (face === 'grab') { ctx.beginPath(); ctx.moveTo(x - k * 4.5 * u, ey - 8.5 * u); ctx.lineTo(x + k * 4 * u, ey - 10.5 * u); ctx.stroke(); }
      if (face === 'smug' && k === 1) { ctx.beginPath(); ctx.moveTo(x - 4.5 * u, ey - 9 * u); ctx.quadraticCurveTo(x, ey - 14 * u, x + 5 * u, ey - 10 * u); ctx.stroke(); }
    }

    // Mouth.
    const my = 7.5 * u;
    ctx.beginPath();
    if (face === 'joy' || face === 'whee') {
      const h = (face === 'whee' ? 13 : 10) * u;
      ctx.moveTo(-7 * u, my - 2.5 * u); ctx.lineTo(7 * u, my - 2.5 * u);
      ctx.bezierCurveTo(7 * u, my - 2.5 * u + h, -7 * u, my - 2.5 * u + h, -7 * u, my - 2.5 * u);
      ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ff6b7d'; ctx.beginPath(); ctx.ellipse(0, my + h * 0.62, 5 * u, 3.6 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (face === 'taunt') {                                  // tongue out, wagging
      const q = Math.sin(t * 24) * 3 * u;
      ctx.moveTo(-7 * u, my - 2 * u); ctx.quadraticCurveTo(0, my + 3 * u, 7 * u, my - 2 * u); ctx.quadraticCurveTo(0, my + 9 * u, -7 * u, my - 2 * u); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-3.4 * u, my + 1 * u); ctx.quadraticCurveTo(-4 * u + q, my + 13 * u, q, my + 13 * u); ctx.quadraticCurveTo(4.5 * u + q, my + 13 * u, 3.4 * u, my + 1 * u); ctx.closePath(); ctx.fillStyle = '#ff6b7d'; ctx.fill(); ctx.lineWidth = 1.4 * u; ctx.strokeStyle = '#a5253f'; ctx.stroke(); ctx.strokeStyle = INK;
    } else if (face === 'panic') {
      const w = (6 + Math.sin(t * 31) * 1.1) * u, h = (6.4 + Math.sin(t * 27) * 1.1) * u;
      ctx.ellipse(0, my + 1.5 * u, w, h, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ff6b7d'; ctx.beginPath(); ctx.ellipse(0, my + 6 * u, 4.6 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (face === 'pop') {
      ctx.ellipse(0, my + 1 * u, 3 * u, 3.8 * u, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    } else if (face === 'strain') {                                  // gritted teeth
      ctx.roundRect(-7 * u, my - 3 * u, 14 * u, 7 * u, 3 * u); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.lineWidth = 1.8 * u; ctx.stroke();
      ctx.lineWidth = 1.1 * u; ctx.beginPath(); ctx.moveTo(-7 * u, my + 0.5 * u); ctx.lineTo(7 * u, my + 0.5 * u);
      for (const x of [-3.4, 0, 3.4]) { ctx.moveTo(x * u, my - 3 * u); ctx.lineTo(x * u, my + 4 * u); }
      ctx.stroke();
    } else if (face === 'dizzy') {
      ctx.moveTo(-6.5 * u, my + 1 * u);
      for (let i = 1; i <= 12; i++) ctx.lineTo((-6.5 + i * 1.08) * u, my + (1 + Math.sin(i * 1.5 + t * 6) * 1.7) * u);
      ctx.stroke();
    } else if (face === 'smug') {
      ctx.moveTo(-5 * u, my + 2 * u); ctx.quadraticCurveTo(2 * u, my + 4.5 * u, 7 * u, my - 2.5 * u); ctx.stroke();
    } else if (face === 'grab') {
      ctx.moveTo(-4 * u, my + 1 * u); ctx.lineTo(4 * u, my + 0.4 * u); ctx.stroke();
    } else {
      ctx.moveTo(-5.5 * u, my - 0.5 * u); ctx.quadraticCurveTo(0, my + 5.5 * u, 5.5 * u, my - 0.5 * u); ctx.stroke();
    }
    ctx.restore();
    if (ch.outfit) Dangle.Outfits.overFace(ctx, ch.outfit, r, lx * r * 0.2 + shake, ly * r * 0.16);

    // Extras outside the head: flying sweat, or stars circling a dizzy one.
    if (face === 'strain' || face === 'panic') {
      ctx.fillStyle = '#bfeaff';
      for (let i = 0; i < 3; i++) {
        const q = (t * 1.9 + i / 3) % 1, k = i % 2 ? 1 : -1;
        ctx.globalAlpha = 1 - q;
        ctx.beginPath(); ctx.ellipse(k * (r * 0.8 + q * r * 0.8), -r * (0.7 + q * 0.9) + q * q * r, 2 * u, 3.4 * u, k * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (face === 'dizzy') {
      ctx.fillStyle = '#ffd22e';
      for (let i = 0; i < 3; i++) {
        const a = t * 4 + i * 2.09, x = Math.cos(a) * r * 1.15, y = -r * 1.35 + Math.sin(a) * r * 0.3;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) { const b = a + k * Math.PI / 5, q = (k % 2 ? 2 : 4.6) * u; ctx.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); }
        ctx.closePath(); ctx.fill();
      }
    }
  }

  Dangle.Faces = { newState, choose, draw };
})();
