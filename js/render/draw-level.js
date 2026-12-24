// Live-drawn parts of a level: wind, the finish, checkpoint flags, what waits at the bottom, and the curtains at the
// sides of windows wider than the stage. (Solid ground and spikes are in the pre-rendered level layer.)
window.Dangle = window.Dangle || {};

(function () {
  const INK = '#2a2950';
  const flagAge = [];    // per checkpoint: seconds since it was reached (drives the flourish)
  let cheer = 0;         // 0..1: how full the finish zone is, eased

  function wind(ctx, z, t) {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.roundRect(z.x, z.y, z.w, z.h + 200, 24); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineCap = 'round';
    const dir = z.ay < 0 ? -1 : 1;
    for (let i = 0, n = Math.round(z.w / 26); i < n; i++) {
      const x = z.x + (i + 0.5) * z.w / n, u = ((t * (0.35 + (i % 3) * 0.09) + i * 0.37) % 1), y = dir < 0 ? z.y + z.h - u * z.h : z.y + u * z.h, l = 46 + (i % 3) * 18;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.lineWidth = 3 + (i % 2) * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(t * 3 + i) * 8, y - dir * l / 2, x, y - dir * l); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Pennant: waves gently; just after it is reached it pops up and flutters harder.
  function flag(ctx, x, y, h, color, t, lift) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x - 3.5, y - h, 7, h, 3.5); ctx.fill();
    const w = h * 0.55, top = y - h + 4 - lift * 8, amp = 3 + lift * 6;
    ctx.beginPath(); ctx.moveTo(x + 3, top);
    ctx.quadraticCurveTo(x + w * 0.5, top + Math.sin(t * 5) * amp, x + w, top + h * 0.17 + Math.sin(t * 5 + 1) * amp);
    ctx.quadraticCurveTo(x + w * 0.5, top + h * 0.32 + Math.sin(t * 5 + 2) * amp * 0.5, x + 3, top + h * 0.36);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }

  // The finish: a gate with a chequered banner over a glowing patch of ground. Its counter fills up as friends arrive.
  function finish(ctx, W, theme) {
    const L = W.level, g = L.spec.goal, t = L.t, x0 = g.x + 4, x1 = g.x + g.w - 4, y = g.y + g.h, h = Math.max(128, g.h * 0.86), n = W.players.length;
    const on = L.complete || (L.inGoal === n && n > 0);
    ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 3) + cheer * 0.2; ctx.fillRect(x0, y - h, x1 - x0, h);
    ctx.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { const u = (t * 0.32 + i * 0.21) % 1; ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = '#ffffff'; Dangle.DrawToys.star(ctx, x0 + (x1 - x0) * ((i * 0.37 + 0.14) % 1), y - 10 - u * h * 0.8, 7, t + i); }
    ctx.globalAlpha = 1;
    for (const x of [x0, x1]) { ctx.fillStyle = theme.dark ? '#d9c8ff' : INK; ctx.beginPath(); ctx.roundRect(x - 5, y - h - 14, 10, h + 14, 5); ctx.fill(); ctx.fillStyle = theme.accent; ctx.beginPath(); ctx.arc(x, y - h - 18, 9, 0, 7); ctx.fill(); }
    const cw = (x1 - x0) / Math.max(6, Math.round((x1 - x0) / 17)), rows = 2, cols = Math.round((x1 - x0) / cw);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols, sag = Math.sin(u * Math.PI) * 10 + Math.sin(t * 3 + u * 7) * 2.5;
      ctx.fillStyle = (r + c) % 2 ? '#ffffff' : INK; ctx.fillRect(x0 + c * cw, y - h - 6 + r * 17 + sag, cw + 0.6, 17.6);
    }
    if (n > 1 && !L.complete) {
      const cx = (x0 + x1) / 2, by = y - h * 0.5, w = 86, s = 1 + cheer * 0.12;
      ctx.save(); ctx.translate(cx, by); ctx.scale(s, s);
      ctx.fillStyle = on ? theme.accent : INK; ctx.beginPath(); ctx.roundRect(-w / 2, -21, w, 42, 21); ctx.fill();
      Dangle.Type.plain(ctx, `${L.inGoal}/${n}`, 0, 11, 30, '#ffffff', 'center', false, true);
      ctx.restore();
    }
  }

  // What waits below: rolling dust, water, green goo or soft cloud, always moving. Drawn over the players, who sink in.
  function deep(ctx, W, theme, x0, x1, bottom) {
    const H = W.level.spec.h, t = W.level.t, d = theme.deep, c = d.c;
    for (let k = 0; k < 2; k++) {
      const top = H - 34 + k * 17, l = d.kind === 'water' ? 120 : 88, v = (k ? 26 : -18) * (d.kind === 'goo' ? 0.5 : 1), off = (((t * v) % l) + l) % l, a = d.kind === 'water' ? 9 : 17;
      ctx.fillStyle = k ? c : Dangle.Kit.shade(c, theme.dark ? 0.12 : 0.24);
      ctx.beginPath(); ctx.moveTo(x0 - l, bottom); ctx.lineTo(x0 - l, top);
      for (let x = Math.floor(x0 / l) * l - l + off; x < x1 + l; x += l) {
        if (d.kind === 'water') { ctx.quadraticCurveTo(x + l * 0.25, top - a, x + l / 2, top); ctx.quadraticCurveTo(x + l * 0.75, top + a, x + l, top); }
        else { ctx.lineTo(x, top); ctx.quadraticCurveTo(x + l / 2, top - a * 1.9, x + l, top); }
      }
      ctx.lineTo(x1 + l, bottom); ctx.closePath(); ctx.fill();
    }
    if (d.kind === 'goo') { ctx.fillStyle = Dangle.Kit.shade(c, 0.4); for (let i = 0; i < 12; i++) { const u = (t * 0.4 + i * 0.29) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(60 + i * 137 % W.level.spec.w, H - 14 - u * 26, 5 + u * 6, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  }

  function curtains(ctx, W, theme, x0, x1, y0, y1) {
    const w = W.level.spec.w;
    ctx.fillStyle = theme.ground[1];
    if (x0 < -1) { ctx.fillRect(x0 - 5, y0, -x0 + 1, y1 - y0); }
    if (x1 > w + 1) { ctx.fillRect(w + 4, y0, x1 - w + 5, y1 - y0); }
  }

  function back(ctx, W) { if (W.level) for (const z of W.level.winds) wind(ctx, z, W.level.t); }

  // Behind the players.
  function middle(ctx, W, dt) {
    const L = W.level;
    if (!L) return;
    const theme = Dangle.Themes.get(W.themeId);
    cheer += ((L.complete ? 1 : L.inGoal / Math.max(1, W.players.length)) - cheer) * (1 - Math.exp(-9 * dt));
    L.spec.checkpoints.forEach((c, i) => {
      const on = i <= L.checkpoint;
      flagAge[i] = on ? (flagAge[i] || 0) + dt : 0;
      flag(ctx, c.x, c.y, 92, on ? theme.accent : 'rgba(255,255,255,0.75)', L.t, on ? Math.max(0, 1 - flagAge[i] / 0.6) : 0);
    });
    if (L.spec.goal) finish(ctx, W, theme);
  }

  // In front of them. The view is a world rect.
  function front(ctx, W, x0, y0, x1, y1) {
    if (!W.level) return;
    const theme = Dangle.Themes.get(W.themeId);
    deep(ctx, W, theme, x0, x1, Math.max(y1, W.level.spec.h) + 20);
    curtains(ctx, W, theme, x0, x1, y0, y1 + 20);
  }

  function reset() { flagAge.length = 0; cheer = 0; }
  Dangle.DrawLevel = { back, middle, front, reset };
})();
