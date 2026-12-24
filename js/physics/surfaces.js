// Builders for the world's solid things. Every static piece is at least 24 px thick
// (thin geometry tunnels), and each gets a `kind` that drawing and rules key off.
window.Dangle = window.Dangle || {};

(function () {
  const M = Matter;
  const reg = (W, b, kind, o) => Dangle.World.register(W, b, kind, o);

  // Static rectangle given by its top-left corner (or, with opts.angle, its centre-preserving
  // rotation in radians). kind: 'ground' | 'ice' (grabbable, slick for players) | 'helper'
  // (grabbable beam) | 'noGrab' (hands slide off) | 'trampoline' (bounces, not grabbable).
  function block(W, x, y, w, h, kind, opts) {
    kind = kind || 'ground';
    opts = opts || {};
    const noGrab = kind === 'noGrab';
    const b = M.Bodies.rectangle(x + w / 2, y + h / 2, w, h, {
      isStatic: true,
      // Matter's "static" friction fully cancels slow sliding below a threshold that scales with
      // the pair's max frictionStatic; keep it low or heads stick-slip crawl up walls.
      friction: noGrab || kind === 'ice' ? 0.03 : 1,
      frictionStatic: noGrab || kind === 'ice' ? 0.03 : 0.2,
      restitution: 0,
    });
    if (opts.angle) M.Body.setAngle(b, opts.angle);
    reg(W, b, kind, { grabbable: !noGrab && kind !== 'trampoline' && kind !== 'wall', size: { w, h }, hidden: opts.hidden });
    if (kind === 'ice') b.dg.slick = true;
    return b;
  }

  // Pushable, grabbable box. Its centre is at (x, y).
  function crate(W, x, y, size, mass) {
    const b = M.Bodies.rectangle(x, y, size, size, { friction: Dangle.config.CRATE_FRICTION, frictionStatic: 0.2, restitution: 0, frictionAir: 0.01 });
    M.Body.setMass(b, mass);
    return reg(W, b, 'crate', { size: { w: size, h: size } });
  }

  // A bouncy, grabbable ball.
  function ball(W, x, y, r, mass) {
    const b = M.Bodies.circle(x, y, r, { friction: 0.02, frictionStatic: 0.1, restitution: 0.72, frictionAir: 0.004 });
    M.Body.setMass(b, mass);
    return reg(W, b, 'ball', { size: { w: 2 * r, h: 2 * r } });
  }

  // A static block that Dangle.Toys moves itself (hooks, wheels, train carts): drawn and interpolated like a
  // moving platform, carries heads and hands the same way, but ignores the mover timetable below.
  function driven(W, x, y, w, h, kind) {
    const b = block(W, x, y, w, h, kind);
    b.dg.mover = { vx: 0, vy: 0, driven: true };
    b._px = b.position.x; b._py = b.position.y; b._pa = 0;
    W.dynamic.push(b);
    return b;
  }

  // Hanging rope from a fixed point. Segments are grabbable but collide with nothing,
  // so players pass through them and grab by touch. Returns the rope record.
  function rope(W, x, y, segments, spacing, segMass) {
    const bodies = [];
    for (let i = 0; i < segments; i++) {
      const b = M.Bodies.circle(x, y + spacing * (i + 0.5), 7, {
        collisionFilter: { category: 0x0008, mask: 0 },
        frictionAir: 0.02,
      });
      M.Body.setMass(b, segMass);
      reg(W, b, 'ropeSeg', { hidden: true });
      bodies.push(b);
    }
    const link = (a, b, pa, pb, len) => Dangle.World.addConstraint(W, M.Constraint.create({
      bodyA: a, bodyB: b, pointA: pa, pointB: pb, length: len, stiffness: 1, damping: 0.02,
    }));
    // Fixed top: bodyB omitted means a world-space point.
    Dangle.World.addConstraint(W, M.Constraint.create({
      bodyA: bodies[0], pointA: { x: 0, y: -spacing / 2 }, pointB: { x, y }, length: 0, stiffness: 1, damping: 0.02,
    }));
    for (let i = 0; i < segments - 1; i++) {
      link(bodies[i], bodies[i + 1], { x: 0, y: spacing / 2 }, { x: 0, y: -spacing / 2 }, 0);
    }
    const r = { anchor: { x, y }, bodies, spacing };
    (W.ropes = W.ropes || []).push(r);
    return r;
  }

  // Static block that glides back and forth by (dx, dy) with eased ends. Moved by us every
  // step with a matching velocity, so friction carries heads and pins carry hands.
  function mover(W, x, y, w, h, path) {
    const b = block(W, x, y, w, h, path.kind || 'ground');
    b.dg.mover = { vx: 0, vy: 0, bx: b.position.x, by: b.position.y, dx: path.dx || 0, dy: path.dy || 0, period: path.period || 4, phase: path.phase || 0, dwell: path.dwell || 0 };
    b._px = b.position.x; b._py = b.position.y; b._pa = 0;
    W.dynamic.push(b);                // interpolated like a dynamic body
    (W.movers = W.movers || []).push(b);
    return b;
  }

  const v2 = { x: 0, y: 0 };
  function preStep(W) {
    if (!W.movers) return;
    const t = W.time + Dangle.config.STEP;
    for (const b of W.movers) {
      const m = b.dg.mover;
      // Eased glide between the ends; `dwell` (0..0.4) is the share of each half cycle spent resting at an end (time to step on/off).
      const ph = (((t / m.period + m.phase) % 1) + 1) % 1;
      const tri = ph < 0.5 ? 2 * ph : 2 - 2 * ph;
      const v = Math.min(1, Math.max(0, (tri - m.dwell) / (1 - 2 * m.dwell)));
      const u = (1 - Math.cos(Math.PI * v)) / 2;
      v2.x = m.bx + m.dx * u; v2.y = m.by + m.dy * u;
      m.vx = (v2.x - b.position.x) / Dangle.config.STEP;   // px/s, for head friction
      m.vy = (v2.y - b.position.y) / Dangle.config.STEP;
      M.Body.setPosition(b, v2, true);
    }
  }

  // Rope "long-range attachment": segment i can never be further from the anchor than the
  // rope length above it. Heavy loads can't stretch a rope, whatever the solver does.
  function postStep(W) {
    if (!W.ropes) return;
    const P = Dangle.Player;
    for (const r of W.ropes) {
      for (let i = 0; i < r.bodies.length; i++) {
        const b = r.bodies[i];
        const max = (i + 0.5) * r.spacing;
        const dx = b.position.x - r.anchor.x;
        const dy = b.position.y - r.anchor.y;
        const d = Math.hypot(dx, dy);
        if (d <= max) continue;
        const nx = dx / d;
        const ny = dy / d;
        v2.x = r.anchor.x + nx * max; v2.y = r.anchor.y + ny * max;
        M.Body.setPosition(b, v2);
        const vx = P.velX(b);
        const vy = P.velY(b);
        const out = vx * nx + vy * ny;
        if (out > 0) P.setVel(b, vx - out * nx, vy - out * ny);
      }
    }
  }

  Dangle.Surfaces = { block, crate, ball, rope, mover, driven, preStep, postStep };
})();
