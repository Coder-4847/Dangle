// Dynamic world objects: moving platforms and crates (cached sprites drawn at their interpolated pose) and ropes
// (a smooth line through the segments). Static geometry is in level-layer.js, toys in draw-toys.js.
window.Dangle = window.Dangle || {};

(function () {
  const pose = { x: 0, y: 0, a: 0 };
  const pts = new Float32Array(64);

  function drawRope(ctx, r, alpha, t) {
    const n = Math.min(r.bodies.length, 30);
    pts[0] = r.anchor.x; pts[1] = r.anchor.y;
    for (let i = 0; i < n; i++) {
      Dangle.World.pose(r.bodies[i], alpha, pose);
      pts[2 * i + 2] = pose.x; pts[2 * i + 3] = pose.y;
    }
    // Smooth curve through the segment midpoints.
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 1; i < n; i++) {
      const mx = (pts[2 * i] + pts[2 * i + 2]) / 2, my = (pts[2 * i + 1] + pts[2 * i + 3]) / 2;
      ctx.quadraticCurveTo(pts[2 * i], pts[2 * i + 1], mx, my);
    }
    ctx.lineTo(pts[2 * n], pts[2 * n + 1]);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = Dangle.Kit.shade(t.post, -0.25); ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = t.post; ctx.lineWidth = 6.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.stroke();
    // Knot at the tail, peg at the pivot.
    ctx.fillStyle = t.post;
    ctx.beginPath(); ctx.arc(pts[2 * n], pts[2 * n + 1], 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = Dangle.Kit.shade(t.post, -0.35);
    ctx.beginPath(); ctx.arc(r.anchor.x, r.anchor.y, 9, 0, Math.PI * 2); ctx.fill();
  }

  function sprite(ctx, b, alpha, layer) {
    const s = Dangle.LevelLayer.spriteFor(layer, b);
    Dangle.World.pose(b, alpha, pose);
    ctx.save();
    ctx.translate(pose.x, pose.y);
    if (pose.a) ctx.rotate(pose.a);
    ctx.drawImage(s.canvas, -b.dg.size.w / 2 - s.pad, -b.dg.size.h / 2 - s.pad, s.w, s.h);
    ctx.restore();
  }

  function draw(ctx, W, alpha, layer) {
    for (const b of W.drawables) if (!b.dg.toy && (b.dg.kind === 'crate' || b.dg.mover)) sprite(ctx, b, alpha, layer);
    if (W.ropes) for (const r of W.ropes) drawRope(ctx, r, alpha, layer.theme);
  }

  Dangle.DrawWorld = { draw };
})();
