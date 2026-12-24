// The moving, breaking and firing things that give each world its character. Every toy is a small deterministic
// machine: kinematic (static to the solver, moved by us each step with a matching velocity), so grips on it are as
// solid as grips on the ground, and everything that changes lives in `toy.s` (plain numbers: easy to snapshot).
//   hook      a handle swinging on a rod          wheel    handles going round a hub
//   crumble   a block that gives way after a bit  belt     a conveyor: carries feet on top, hands all the way round
//   balloon   grab it and it lifts you, then pops cannon   climb in, aim, fire
//   train     carts running through the level     (ice is a surface kind: see ICE_HOLD in grab.js)
window.Dangle = window.Dangle || {};

(function () {
  const M = Matter;
  const cfg = () => Dangle.config;
  const S = () => Dangle.Surfaces;
  const P = () => Dangle.Player;
  const TAU = Math.PI * 2;
  const v2 = { x: 0, y: 0 };

  function glide(b, x, y) {
    const m = b.dg.mover, k = 1 / cfg().STEP;
    m.vx = (x - b.position.x) * k; m.vy = (y - b.position.y) * k;
    v2.x = x; v2.y = y;
    M.Body.setPosition(b, v2, true);
  }
  function jump(b, x, y) {                       // a new place, not a movement: no velocity, no smear
    glide(b, x, y);
    b.dg.mover.vx = b.dg.mover.vy = 0;
    M.Body.setVelocity(b, { x: 0, y: 0 });
    b._px = x; b._py = y;
  }
  function emit(W, type, x, y, extra) { W.level.events.push(Object.assign({ type, x, y }, extra)); }
  function own(b) { b.dg.toy = true; return b; }  // drawn by draw-toys.js, not baked into the level's tiles
  function handle(W, x, y, size) { return own(S().driven(W, x - size / 2, y - size / 2, size, size, 'helper')); }

  // Switch a body off (hands pass through and can't grab) or back on, without disturbing the solver's lists.
  function enable(W, b, on) {
    b.dg.off = !on;
    b.collisionFilter.mask = on ? 0xFFFFFFFF : 0;
    if (!on) Dangle.Grab.releaseTargeting(W, [b]);
  }
  function grippers(W, b, fn) {
    let n = 0;
    for (const p of W.players) for (let i = 0; i < 2; i++) if (!p.dead && p.grab[i].pin && p.grab[i].target === b) { n++; if (fn) fn(p, i); }
    return n;
  }
  function stoodOn(W, b) {
    const list = W.engine.pairs.list;
    for (let i = 0; i < list.length; i++) {
      const pr = list[i];
      if (!pr.isActive || (pr.bodyA !== b && pr.bodyB !== b)) continue;
      const o = pr.bodyA === b ? pr.bodyB : pr.bodyA;
      if (o.dg && o.dg.kind === 'head' && o.position.y < b.position.y) return true;
    }
    return false;
  }

  const kinds = {
    hook: {
      create(W, d) { return { body: handle(W, d.x, d.y + d.len, d.size || 38), s: { a: 0 } }; },
      step(W, t, time) {
        const d = t.d;
        t.s.a = d.amp * Math.sin(TAU * (time / d.period + (d.phase || 0)));
        glide(t.body, d.x + Math.sin(t.s.a) * d.len, d.y + Math.cos(t.s.a) * d.len);
      },
    },
    wheel: {
      create(W, d) {
        const bodies = [];
        for (let i = 0; i < d.n; i++) bodies.push(handle(W, d.x, d.y - d.r, d.size || 38));
        return { bodies, s: { a: 0 } };
      },
      step(W, t, time) {
        const d = t.d;
        t.s.a = TAU * (time * d.speed + (d.phase || 0));
        t.bodies.forEach((b, i) => { const a = t.s.a + i * TAU / d.n; glide(b, d.x + Math.sin(a) * d.r, d.y - Math.cos(a) * d.r); });
      },
    },
    crumble: {
      create(W, d) { return { body: own(S().block(W, d.x, d.y, d.w, d.h, 'crumble')), s: { st: 0, t: 0 } }; },
      step(W, t, time, dt) {
        const s = t.s, c = cfg(), b = t.body;
        s.t += dt;
        if (s.st === 0) {
          if (grippers(W, b) || stoodOn(W, b)) { s.st = 1; s.t = 0; emit(W, 'crack', b.position.x, b.position.y); }
        } else if (s.st === 1 && s.t > c.CRUMBLE_TIME) {
          s.st = 2; s.t = 0; enable(W, b, false); emit(W, 'crumble', b.position.x, b.position.y, { w: t.d.w, h: t.d.h });
        } else if (s.st === 2 && s.t > c.CRUMBLE_BACK && clear(W, b)) { s.st = 0; s.t = 0; enable(W, b, true); }
      },
    },
    belt: {
      create(W, d) { const b = own(S().block(W, d.x, d.y, d.w, d.h, 'belt')); b.dg.belt = d.v; return { body: b, s: {} }; },
      step(W, t, time, dt) {
        // A hand gripping the belt rides round it like a hook on a chain: along the top, down the end, back underneath.
        const hw = t.d.w / 2 + cfg().HAND_RADIUS, hh = t.d.h / 2 + cfg().HAND_RADIUS, step = t.d.v * dt;
        grippers(W, t.body, (p, i) => {
          const q = p.grab[i].pin.pointB;
          const dx = hw - Math.abs(q.x), dy = hh - Math.abs(q.y);
          if (dy <= dx) {                                             // on the top or bottom run
            const side = q.y < 0 ? 1 : -1;
            q.y = -side * hh; q.x += side * step;
            if (Math.abs(q.x) > hw) { q.x = Math.sign(q.x) * hw; q.y += q.y < 0 ? 0.6 : -0.6; }
          } else {
            const side = q.x > 0 ? 1 : -1;
            q.x = side * hw; q.y += side * step;
            if (Math.abs(q.y) > hh) { q.y = Math.sign(q.y) * hh; q.x += q.x < 0 ? 0.6 : -0.6; }
          }
        });
      },
    },
    balloon: {
      create(W, d) {
        const r = cfg().BALLOON_R;
        // Collides with nothing: you hold it, you don't bump into it.
        const b = M.Bodies.circle(d.x, d.y, r, { isStatic: true, collisionFilter: { category: 0x0008, mask: 0 } });
        Dangle.World.register(W, b, 'balloon', { size: { w: 2 * r, h: 2 * r } });
        b.dg.mover = { vx: 0, vy: 0, driven: true };
        b._px = d.x; b._py = d.y; b._pa = 0;
        W.dynamic.push(b);
        return { body: own(b), s: { t: 0, gone: 0, sway: 0 } };
      },
      step(W, t, time, dt) {
        const s = t.s, c = cfg(), d = t.d, b = t.body;
        if (s.gone > 0) {
          s.gone -= dt;
          if (s.gone <= 0) { s.gone = 0; s.t = 0; b.dg.off = false; jump(b, d.x, d.y); emit(W, 'inflate', d.x, d.y); }
          return;
        }
        let steer = 0;
        const n = grippers(W, b, (p) => { steer += p.aim.m * p.aim.dx; });
        let x = b.position.x, y = b.position.y;
        if (n) {
          s.t += dt;
          y -= c.BALLOON_RISE * dt;
          x += Math.max(-1, Math.min(1, steer)) * c.BALLOON_DRIFT * dt;
          s.sway += (Math.max(-1, Math.min(1, steer)) - s.sway) * 4 * dt;
        } else {                                                       // let go: it floats home
          s.t = Math.max(0, s.t - dt); s.sway *= 1 - 4 * dt;
          const ex = d.x - x, ey = d.y - y, e = Math.hypot(ex, ey), k = Math.min(1, c.BALLOON_HOME * dt / (e || 1));
          x += ex * k; y += ey * k;
        }
        glide(b, x, y);
        if (y < d.top || s.t > c.BALLOON_LIFE) {
          emit(W, 'pop', x, y);
          Dangle.Grab.releaseTargeting(W, [b]);
          b.dg.off = true; s.gone = c.BALLOON_BACK;
        }
      },
    },
    cannon: {
      create(W, d) { return { s: { who: -1, t: 0, cool: 0, a: d.a0, armed: 0, kick: 0 } }; },
      step(W, t, time, dt) {
        const s = t.s, c = cfg(), d = t.d;
        s.cool = Math.max(0, s.cool - dt); s.kick = Math.max(0, s.kick - dt * 4);
        const sweeps = d.a1 !== undefined && d.a1 !== d.a0;
        if (sweeps) s.a = d.a0 + (d.a1 - d.a0) * (0.5 - 0.5 * Math.cos(TAU * time / (d.period || 2.4)));
        if (s.who < 0) {
          if (s.cool > 0) return;
          for (const p of W.players) {
            if (p.dead || p.captive || !p.moved || Math.hypot(p.head.position.x - d.x, p.head.position.y - d.y) > c.CANNON_CATCH) continue;
            Dangle.Grab.releaseAll(W, p); Dangle.Grab.releaseTargeting(W, p.bodies);
            p.captive = true; s.who = p.index; s.t = 0; s.armed = 0;
            emit(W, 'load', d.x, d.y, { player: p.index });
            break;
          }
          if (s.who < 0) return;
        }
        const p = W.players[s.who];
        if (p.dead || !p.captive) { p.captive = false; s.who = -1; return; }
        s.t += dt;
        const press = p.input.grab[0] || p.input.grab[1];
        if (!press) s.armed = 1;                                       // the grab you arrived with doesn't fire it
        const fire = sweeps ? (s.t > 0.2 && press && s.armed) || s.t > c.CANNON_WAIT : s.t > c.CANNON_FUSE;
        for (const b of p.bodies) Dangle.World.teleport(b, d.x, d.y);
        if (!fire) return;
        const cx = Math.cos(s.a), cy = Math.sin(s.a), muzzle = c.CANNON_LEN;
        p.captive = false; s.who = -1; s.cool = 0.7; s.kick = 1;
        for (const b of p.bodies) { Dangle.World.teleport(b, d.x + cx * muzzle, d.y + cy * muzzle); P().setVel(b, cx * d.power, cy * d.power); }
        p.flingT = 1.4;
        emit(W, 'cannon', d.x + cx * muzzle, d.y + cy * muzzle, { player: p.index, a: s.a });
      },
    },
    train: {
      create(W, d) {
        const bodies = [];
        for (let i = 0; i < d.n; i++) bodies.push(own(S().driven(W, d.x0, d.y, d.w, d.h, 'cart')));
        return { bodies, s: { u: [] } };
      },
      step(W, t, time) {
        const d = t.d, span = d.x1 - d.x0, v = d.speed;
        t.bodies.forEach((b, i) => {
          const raw = (Math.abs(v) * time + (d.phase || 0) * span + i * d.gap) % span;
          const x = v > 0 ? d.x0 + raw : d.x1 - raw, y = d.y + d.h / 2;
          if (t.s.u[i] === undefined || raw < t.s.u[i]) { Dangle.Grab.releaseTargeting(W, [b]); jump(b, x, y); }   // back to the tunnel
          else glide(b, x, y);
          t.s.u[i] = raw;
        });
      },
    },
  };

  // Is anybody standing where this block wants to reappear?
  function clear(W, b) {
    for (const p of W.players) {
      if (p.dead) continue;
      for (const q of p.bodies) if (M.Bounds.overlaps(q.bounds, b.bounds)) return false;
    }
    return true;
  }

  function create(W, d) { return Object.assign({ kind: d.kind, d }, kinds[d.kind].create(W, d)); }
  function preStep(W, dt) {
    const list = W.level.toys;
    for (let i = 0; i < list.length; i++) kinds[list[i].kind].step(W, list[i], W.time + dt, dt);
  }

  Dangle.Toys = { create, preStep, kinds: Object.keys(kinds) };
})();
