// Cosmetic particles and screen shake, driven by the level's event queue (deaths, respawns,
// checkpoints, bounces, completion) and by landings seen in draw-player.js. A fixed pool: nothing is
// allocated while playing. Integrated with the frame's dt, so it looks the same at any refresh rate.
window.Dangle = window.Dangle || {};

(function () {
  const MAX = 600;
  const DUST = 0, SPARKLE = 1, CONFETTI = 2, RING = 3, PUFF = 4, TRAIL = 5, CHUNK = 6;
  const pool = [];
  for (let i = 0; i < MAX; i++) pool.push({ on: false, type: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, size: 1, rot: 0, vr: 0, color: '#fff' });
  let next = 0;
  let shakeAmt = 0;
  let shakeT = 0;
  const CONF_COLORS = ['#ff5d8f', '#ffc93c', '#3d8bff', '#19b99a', '#ff6f61', '#a97bff'];

  function spawn(type, x, y, vx, vy, life, size, color) {
    const p = pool[next];
    next = (next + 1) % MAX;              // oldest particle is recycled if the pool is full
    p.on = true; p.type = type; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.t = 0; p.life = life; p.size = size; p.color = color;
    p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 12;
  }

  function burst(type, x, y, n, speed, life, size, color, up) {
    for (let i = 0; i < n; i++) {
      const a = up ? -Math.PI / 2 + (Math.random() - 0.5) * 2.2 : Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      spawn(type, x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.7 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6),
        color || CONF_COLORS[i % CONF_COLORS.length]);
    }
  }

  function shake(amount) {
    if (!Dangle.config.SCREEN_SHAKE) return;
    shakeAmt = Math.max(shakeAmt, amount);
  }

  // Dust kicked up on landing; big landings also nudge the camera.
  function land(x, y, impact) {
    const n = Math.min(10, Math.round(impact / 140));
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      spawn(DUST, x + side * 10, y - 4, side * (60 + Math.random() * 90), -20 - Math.random() * 50, 0.5 + Math.random() * 0.3, 6 + Math.random() * 5, '#ffffff');
    }
    if (impact > 1100) shake(Math.min(9, (impact - 1100) / 90));
  }

  // Fading dots behind a fast fling, spaced by time so they look the same at any refresh rate.
  let trailT = 0;
  function trail(x, y, color, dt) {
    trailT += dt;
    if (trailT < 0.016) return;
    trailT = 0;
    spawn(TRAIL, x, y, 0, 0, 0.38, 15, color);
  }

  function consume(W) {
    const L = W.level;
    if (!L) return;
    const colorOf = (i) => { const p = W.players[i]; return p && p.look && p.look.body ? p.look.body : '#f2a03d'; };
    const poopOf = (i) => { const p = W.players[i]; return (p && p.look.outfit && p.look.outfit.poop) || ''; };
    for (const e of L.events) {
      if (e.type === 'death') { burst(PUFF, e.x, e.y, 14, 260, 0.55, 9, colorOf(e.player)); burst(DUST, e.x, e.y, 6, 120, 0.6, 8, '#ffffff'); shake(5); }
      else if (e.type === 'fling') { spawn(RING, e.x, e.y, 0, 0, 0.35, 8, '#ffffff'); burst(SPARKLE, e.x, e.y, 6, 260, 0.45, 6, colorOf(e.player)); shake(2); }
      else if (e.type === 'grab') burst(DUST, e.x, e.y, 3, 90, 0.3, 4, '#ffffff');
      else if (e.type === 'revive') { spawn(RING, e.x, e.y, 0, 0, 0.45, 8, colorOf(e.player)); burst(SPARKLE, e.x, e.y, 8, 160, 0.5, 5, '#ffffff'); }
      else if (e.type === 'checkpoint') { burst(SPARKLE, e.x + 20, e.y - 70, 16, 220, 0.8, 6, Dangle.Themes.get(W.themeId).accent); spawn(RING, e.x, e.y - 60, 0, 0, 0.5, 10, '#ffffff'); }
      else if (e.type === 'bounce') { burst(DUST, e.x, e.y - 2, 5, 110, 0.4, 6, '#ffffff', true); }
      else if (e.type === 'crack') burst(CHUNK, e.x, e.y + 14, 4, 90, 0.6, 6, '#c9794a');
      else if (e.type === 'crumble') { for (let i = 0, n = Math.round(6 + e.w / 14); i < n; i++) spawn(CHUNK, e.x + (Math.random() - 0.5) * e.w, e.y + (Math.random() - 0.5) * e.h, (Math.random() - 0.5) * 160, -60 - Math.random() * 120, 0.9 + Math.random() * 0.4, 9 + Math.random() * 11, i % 2 ? '#f0b878' : '#a4603a'); shake(1.5); }
      else if (e.type === 'pop') { burst(CHUNK, e.x, e.y, 12, 420, 0.7, 10, '#ff5d8f'); spawn(RING, e.x, e.y, 0, 0, 0.3, 8, '#ffffff'); }
      else if (e.type === 'inflate') spawn(RING, e.x, e.y, 0, 0, 0.35, 8, '#ff5d8f');
      else if (e.type === 'slip') burst(SPARKLE, e.x, e.y, 5, 150, 0.4, 6, '#ffffff');
      else if (e.type === 'load') burst(DUST, e.x, e.y, 6, 130, 0.4, 7, '#ffffff');
      else if (e.type === 'cannon') { for (let i = 0; i < 16; i++) { const a = e.a + (Math.random() - 0.5) * 0.9, v = 160 + Math.random() * 420; spawn(DUST, e.x, e.y, Math.cos(a) * v, Math.sin(a) * v, 0.5 + Math.random() * 0.4, 12 + Math.random() * 10, '#ffffff'); } burst(SPARKLE, e.x, e.y, 8, 420, 0.35, 9, '#ffc93c'); shake(9); }
      else if (e.type === 'poop') burst(PUFF, e.x, e.y, 5, 90, 0.5, 8, '#b7d65a');
      else if (e.type === 'rocket') { for (let i = 0; i < 18; i++) { const a = e.a + (Math.random() - 0.5) * 0.8, v = 200 + Math.random() * 500; spawn(i % 3 ? DUST : PUFF, e.x, e.y, Math.cos(a) * v, Math.sin(a) * v, 0.5 + Math.random() * 0.4, 12 + Math.random() * 9, i % 3 ? '#ffffff' : '#ffc93c'); } shake(9); }
      else if (e.type === 'splat' || e.type === 'plop') burst(CHUNK, e.x, e.y - 6, e.type === 'splat' ? 9 : 3, 200, 0.5, 7, e.by < 0 ? '#e6e9f2' : Dangle.Outfits.poopSprite(poopOf(e.by), 3).dark, true);
      else if (e.type === 'chili') burst(SPARKLE, e.x, e.y, 14, 260, 0.6, 7, '#ff5a2e');
      else if (e.type === 'coin') { burst(SPARKLE, e.x, e.y, 18, 300, 0.8, 8, '#ffd84a'); spawn(RING, e.x, e.y, 0, 0, 0.45, 8, '#ffe26b'); }
      else if (e.type === 'pickup') burst(SPARKLE, e.x, e.y, e.big ? 16 : 7, 230, 0.5, 6, '#ffd84a');
      else if (e.type === 'coinhome') burst(SPARKLE, e.x, e.y, 6, 140, 0.5, 5, '#ffd84a');
      else if (e.type === 'steal') burst(CHUNK, e.x, e.y, 6, 160, 0.9, 8, '#5d58a3');
      else if (e.type === 'bonk') { burst(CHUNK, e.x, e.y, 14, 330, 1, 9, '#5d58a3'); spawn(RING, e.x, e.y, 0, 0, 0.3, 8, '#ffffff'); shake(3); }
      else if (e.type === 'score') { burst(CONFETTI, e.x, e.y + 20, 46, 520, 1.8, 7, null, true); shake(5); }
      else if (e.type === 'round') burst(CONFETTI, e.x, e.y, 40, 520, 1.8, 7, null, true);
      else if (e.type === 'complete' && !L.spec.goal) { for (const k of [0.25, 0.5, 0.75]) burst(CONFETTI, L.spec.w * k, 330, 40, 640, 2.4, 7, null, true); }
      else if (e.type === 'complete') {
        const g = L.spec.goal;
        burst(CONFETTI, g.x + g.w / 2, g.y + g.h * 0.2, 70, 620, 2.2, 7, null, true);
        burst(SPARKLE, g.x + g.w / 2, g.y + g.h * 0.4, 18, 260, 0.9, 7, '#fff3c4');
      }
    }
  }

  function update(dt) {
    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; continue; }
      let drag = 3, grav = 0;
      if (p.type === CONFETTI) { drag = 2.2; grav = 700; }
      else if (p.type === CHUNK) { drag = 0.6; grav = 1100; }
      else if (p.type === DUST) { drag = 4; grav = -60; }
      else if (p.type === PUFF) { drag = 5; grav = 120; }
      else if (p.type === SPARKLE) { drag = 3.5; grav = 90; }
      const k = Math.exp(-drag * dt);
      p.vx *= k; p.vy = p.vy * k + grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    shakeT += dt;
    shakeAmt *= Math.exp(-9 * dt);
    if (shakeAmt < 0.05) shakeAmt = 0;
  }

  // Screen-space offset for the camera this frame.
  const off = { x: 0, y: 0 };
  function shakeOffset() {
    off.x = shakeAmt * Math.sin(shakeT * 61);
    off.y = shakeAmt * Math.cos(shakeT * 47);
    return off;
  }

  function star(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = rot + k * Math.PI / 4, rr = k % 2 ? r * 0.35 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  function draw(ctx) {
    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (!p.on) continue;
      const u = p.t / p.life;
      ctx.globalAlpha = p.type === CONFETTI ? Math.min(1, (1 - u) * 3) : 1 - u;
      ctx.fillStyle = p.color;
      if (p.type === DUST) { ctx.globalAlpha *= 0.45; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + u * 1.4), 0, Math.PI * 2); ctx.fill(); }
      else if (p.type === TRAIL) { ctx.globalAlpha = 0.45 * (1 - u); ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - u * 0.8), 0, Math.PI * 2); ctx.fill(); }
      else if (p.type === PUFF) { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - u * 0.6), 0, Math.PI * 2); ctx.fill(); }
      else if (p.type === SPARKLE) star(ctx, p.x, p.y, p.size * (1 - u * 0.5), p.rot);
      else if (p.type === CHUNK) { ctx.globalAlpha = Math.min(1, (1 - u) * 3); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7); ctx.restore(); }
      else if (p.type === CONFETTI) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size * 0.3 * Math.abs(Math.cos(p.rot * 1.7)) - 1, p.size, p.size * 0.6 * Math.abs(Math.cos(p.rot * 1.7)) + 2);
        ctx.restore();
      } else if (p.type === RING) {
        ctx.strokeStyle = p.color; ctx.lineWidth = 4 * (1 - u);
        ctx.beginPath(); ctx.arc(p.x, p.y, 18 + u * 50, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function reset() { for (const p of pool) p.on = false; shakeAmt = 0; }
  function count() { let n = 0; for (const p of pool) if (p.on) n++; return n; }

  Dangle.Fx = { consume, update, draw, land, trail, shake, shakeOffset, reset, count };
})();
