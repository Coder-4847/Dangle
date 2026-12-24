// Party games: rules for the three quick arenas (levels/party-levels.js). State lives in W.level.party; scores are per
// player (basketball: per team, 0 = left, 1 = right). Everything else (respawning, toys, poop) works as in any level.
window.Dangle = window.Dangle || {};

(function () {
  const cfg = () => Dangle.config;
  const P = () => Dangle.Player;
  const emit = (W, type, x, y, extra) => { W.level.events.push(Object.assign({ type, x, y }, extra)); };
  const next = (G) => { G.seed = (Math.imul(G.seed, 1664525) + 1013904223) >>> 0; return G.seed / 4294967296; };

  function create(W, n) {
    const d = W.level.spec.party;
    const G = { kind: d.kind, ready: cfg().PARTY_READY, t: d.time || 0, scores: new Array(n).fill(0), seed: (d.seed || 12345) >>> 0, winners: [], solo: n === 1, last: 0 };
    G.falls = new Array(n).fill(0);
    if (d.kind === 'coins') G.coins = d.spots.map((s) => ({ x: s.x, y: s.y, on: false, big: false, t: 9 }));
    if (d.kind === 'hoops') { G.scores = [0, 0]; G.ball = W.level.balls[0]; G.wait = 0; }
    if (d.kind === 'hang') { G.round = 1; G.wait = 0; G.up = 0; G.out = []; G.falling = false; }
    return G;
  }
  const team = (i) => i % 2;

  // ---- Coin Scramble ---- grab the most before time runs out. Falling costs you two.
  function coins(W, G, dt) {
    let live = 0;
    for (const k of G.coins) { k.t += dt; if (k.on) live++; }
    const want = Math.min(G.coins.length - 2, 3 + Math.ceil(W.players.length / 2));
    while (live < want) {
      const free = G.coins.filter((k) => !k.on && k.t > 1.2);
      if (!free.length) break;
      const k = free[Math.floor(next(G) * free.length)];
      k.on = true; k.t = 0; k.big = next(G) < 0.14; live++;
    }
    for (const k of G.coins) {
      if (!k.on || k.t < 0.25) continue;
      const r = k.big ? 32 : 24;
      for (const p of W.players) {
        if (p.dead) continue;
        const near = (b, q) => Math.hypot(b.position.x - k.x, b.position.y - k.y) < q + r;
        if (!near(p.head, cfg().HEAD_RADIUS) && !near(p.hands[0], cfg().HAND_RADIUS) && !near(p.hands[1], cfg().HAND_RADIUS)) continue;
        k.on = false; k.t = 0; G.scores[p.index] += k.big ? 3 : 1;
        emit(W, 'pickup', k.x, k.y, { player: p.index, big: k.big });
        break;
      }
    }
    for (const p of W.players) if (p.deaths > G.falls[p.index]) { G.falls[p.index] = p.deaths; G.scores[p.index] = Math.max(0, G.scores[p.index] - 2); }
  }

  // ---- Basketball ---- the ball has to drop through from above. Left team shoots right, and the other way round.
  function hoops(W, G, dt) {
    const d = W.level.spec.party, b = G.ball, x = b.position.x, y = b.position.y;
    if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0) resetBall(W, G); return; }
    if (y > W.killY || x < -200 || x > W.level.spec.w + 200) { resetBall(W, G); return; }
    for (let i = 0; i < 2; i++) {
      const h = d.hoops[i];
      if (P().velY(b) > 0 && b._py < h.y && y >= h.y && Math.abs(x - h.x) < h.w / 2) {
        const t = G.solo ? 0 : i === 1 ? 0 : 1;                       // the right hoop scores for the left team
        G.scores[t]++; G.wait = 1.3;
        emit(W, 'score', h.x, h.y, { team: t });
      }
    }
    if (!G.solo && Math.max(G.scores[0], G.scores[1]) >= d.goals) finish(W, G);
  }
  function resetBall(W, G) {
    const at = W.level.spec.party.ball;
    Dangle.Grab.releaseTargeting(W, [G.ball]);
    Dangle.World.teleport(G.ball, at.x, at.y);
    emit(W, 'ballback', at.x, at.y);
  }

  // ---- Last One Hanging ---- the floor goes, then every block you hold. Last one alive takes the round.
  function hang(W, G, dt) {
    const L = W.level;
    if (G.wait > 0) {
      G.wait -= dt;
      if (G.wait > 0) return;
      if (G.solo || Math.max(...G.scores) >= L.spec.party.rounds) { finish(W, G); return; }
      newRound(W, G); return;
    }
    G.up += dt;
    if (!G.falling) solid(L, (t) => t.d.floor);
    if (!G.falling && G.up > 2.5) { G.falling = true; for (const t of L.toys) if (t.d.floor) { t.s.st = 1; t.s.t = 0; emit(W, 'crack', t.body.position.x, t.body.position.y); } }
    // After a while broken blocks stop growing back, so a round always ends.
    if (G.up > L.spec.party.sudden) for (const t of L.toys) if (t.kind === 'crumble' && t.s.st === 2) t.s.t = Math.min(t.s.t, 1);
    for (const t of L.toys) if (t.d.floor && t.s.st === 2) t.s.t = Math.min(t.s.t, 1);
    if (G.solo) G.scores[0] = G.up;
    let alive = 0, who = -1;
    for (const p of W.players) if (p.dead) p.deadT = 1e6; else { alive++; who = p.index; }
    if (alive > (G.solo ? 0 : 1)) return;
    if (!G.solo && who >= 0) { G.scores[who]++; }
    G.last = who; G.wait = 1.9;
    emit(W, 'round', L.spec.w / 2, 300, { player: who });
  }
  // Nothing crumbles under anybody's feet before it's meant to.
  function solid(L, which) { for (const t of L.toys) if (t.kind === 'crumble' && t.s.st === 1 && which(t)) { t.s.st = 0; t.s.t = 0; } }
  function newRound(W, G) {
    G.round++; G.up = 0; G.falling = false; G.ready = 1.6;
    for (const t of W.level.toys) if (t.kind === 'crumble') { t.s.st = 0; t.s.t = 0; t.body.dg.off = false; t.body.collisionFilter.mask = 0xFFFFFFFF; }
    W.players.forEach((p, i) => { const at = W.level.spec.spawns[(i + G.round - 1) % 4]; if (p.dead) { P().revive(W, p, at.x, at.y); } else { p.spawn = { x: at.x, y: at.y }; P().respawn(W, p); } });
  }

  function finish(W, G) {
    const L = W.level;
    if (L.complete) return;
    const top = Math.max(...G.scores);
    G.winners = W.players.filter((p) => (G.kind === 'hoops' && !G.solo ? G.scores[team(p.index)] : G.scores[p.index]) === top).map((p) => p.index);
    if (!G.solo && G.winners.length === W.players.length) G.winners = [];                // a draw
    L.complete = true; L.completeT = L.t; L.time = L.t;
    for (const p of W.players) if (p.dead) p.deadT = Math.min(p.deadT, 0.1);
    emit(W, 'complete', L.spec.w / 2, 240, {});
  }

  const RULES = { coins, hoops, hang };
  function step(W, dt) {
    const L = W.level, G = L.party;
    if (L.complete) return;
    if (G.ready > 0) { if (G.kind === 'hang') solid(L, () => true); if (G.ball) Dangle.World.teleport(G.ball, L.spec.party.ball.x, L.spec.party.ball.y); const was = Math.ceil(G.ready); G.ready -= dt; if (Math.ceil(G.ready) !== was) emit(W, 'count', 0, 0, { n: Math.ceil(G.ready) }); return; }
    if (G.kind !== 'hang') { const was = Math.ceil(G.t); G.t -= dt; if (G.t <= 5 && Math.ceil(G.t) !== was && G.t > 0) emit(W, 'tick', 0, 0); if (G.t <= 0) { G.t = 0; finish(W, G); return; } }
    RULES[G.kind](W, G, dt);
  }

  Dangle.Party = { create, step, team };
})();
