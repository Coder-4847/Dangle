// The silly half (poop, chilli, taunts, coin, bird) and the party games, headless: node tools/silly-test.js
const D = require('./load-game.js');
const cfg = D.config, STEP = cfg.STEP;
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const make = (id, n, opts) => { const W = D.Level.load(D.Levels.spec(id), n, null, opts); W.log = []; return W; };
const run = (W, secs, each) => { for (let i = 0, n = Math.round(secs / STEP); i < n; i++) { if (each) each(i * STEP); D.World.step(W); W.log.push(...W.level.events); W.level.events.length = 0; } };
const saw = (W, type) => W.log.filter((e) => e.type === type).length;
const put = (W, p, x, y) => { p.spawn = { x, y }; if (p.dead) D.Player.revive(W, p, x, y); else D.Player.respawn(W, p); };
const tap = (W, p, key, secs) => { p.input[key] = true; run(W, 0.03); p.input[key] = false; run(W, secs || 0); };

{ // poop
  const W = make('w1-1', 2), [a, b] = W.players;
  run(W, 0.8); const y0 = a.head.position.y; let top = y0;
  a.input.poop = true; run(W, 0.6, () => { top = Math.min(top, a.head.position.y); });
  check(saw(W, 'poop') === 1 && y0 - top > 8 && y0 - top < 40, `poop: one per press, a small hop (${(y0 - top).toFixed(0)} px)`);
  a.input.poop = false; run(W, 0.03); tap(W, a, 'poop', 0.1);
  check(saw(W, 'poop') === 1, 'cooldown holds');
  run(W, 1.5); check(saw(W, 'plop') === 1 && W.level.silly.poops.some((q) => q.on && q.st === 1), 'it lands and stays');
  const q = W.level.silly.poops.find((k) => k.on);
  check(D.Silly.slimy(W, q.x, q.y, 5) && !D.Silly.slimy(W, q.x + 200, q.y, 5), 'the spot is slippery, others are not');
  D.Silly.drop(W, b.head.position.x, b.head.position.y - 160, 0, 0, 0); run(W, 0.6);
  check(b.pooped > 0 && a.stats.hits === 1 && b.stats.hit === 1 && saw(W, 'splat') === 1, 'a friend gets splatted');
  a.spicy = true; a.input.aimX = 0; a.input.aimY = -1; run(W, 0.2); tap(W, a, 'poop'); const vy = D.Player.velY(a.head);
  check(vy < -700 && !a.spicy && saw(W, 'rocket') === 1, `chilli: rocket (${Math.round(-vy)} px/s up)`);
  run(W, cfg.POOP_LIFE + 6); check(!W.level.silly.poops.some((k) => k.on), 'poops go away');
  tap(W, a, 'taunt', 0.05); check(a.tauntT > 0 && saw(W, 'taunt') === 1, 'taunt');
}
{ // slippery grip: hold a pooped-on ledge and you drop
  const hold = (dirty) => {
    const W = make('w1-2', 1), p = W.players[0], peg = W.drawables.find((b) => b.dg.kind === 'helper'), x = peg.position.x, y = peg.position.y;
    put(W, p, x, y + 70); if (dirty) D.Silly.drop(W, x, y - 40, 0, 0, -1);
    p.input.aimY = -1; let t = 0;
    run(W, 0.35); p.input.grab[0] = p.input.grab[1] = true; run(W, 1.6, () => { if (p.grab[0].pin || p.grab[1].pin) t += STEP; });
    return t;
  };
  const clean = hold(false), dirty = hold(true);
  check(clean > 1 && dirty < clean * 0.75, `grip on poop slips (clean ${clean.toFixed(2)} s, pooped ${dirty.toFixed(2)} s of 1.6)`);
}
{ // coin
  const W = make('w1-1', 2), [a, b] = W.players, k = W.level.silly.coin, home = W.level.spec.coin, g = W.level.spec.goal;
  run(W, 0.6); put(W, a, home.x, home.y); run(W, 0.1); check(k.who === 0 && saw(W, 'coin') === 1, 'touching the coin takes it');
  put(W, a, 600, 600); run(W, 1); check(Math.hypot(k.x - a.head.position.x, k.y - a.head.position.y) < 90, 'it follows');
  D.Player.die(W, a, 'spikes'); run(W, 0.1); check(k.who === D.Silly.HOME && k.x === home.x, 'fall and it goes home');
  run(W, 3); put(W, b, home.x, home.y); run(W, 0.1); put(W, b, g.x + 200, g.y + g.h - 25); put(W, a, g.x + 100, g.y + g.h - 25); run(W, 1);
  check(W.level.complete && W.level.gotCoin, 'carried to the finish: kept');
}
{ // bird
  const W = make('w1-1', 1, { bird: true }), p = W.players[0], S = W.level.silly, home = W.level.spec.coin;
  p.input.aimX = 0.3; run(W, 0.2); p.input.aimX = 0;
  check(S.bird.st === 'away', 'no bird at first'); S.bird.t = 0; run(W, 12, () => { if (S.coin.who === D.Silly.BIRD) return; });
  check(saw(W, 'steal') === 1, 'the bird steals the coin');
  if (S.coin.who !== D.Silly.BIRD) { S.bird.st = 'flee'; S.bird.t = 9; S.coin.who = D.Silly.BIRD; }
  put(W, p, S.bird.x, S.bird.y); run(W, 0.05); check(S.coin.who === 0 && saw(W, 'bonk') === 1, 'bonk it and the coin is yours');
  S.coin.who = D.Silly.BIRD; S.bird.st = 'flee'; S.bird.t = 9; S.bird.x = p.head.position.x + 200; S.bird.y = p.head.position.y - 200; S.bird.vx = S.bird.vy = 0; tap(W, p, 'taunt', 0.05);
  check(S.coin.who === D.Silly.HOME && S.coin.x === home.x, 'a taunt scares it off');
  const N = make('w1-1', 1, { bird: true }); run(N, 40); check(saw(N, 'squawk') === 0, 'it waits until somebody plays');
}
{ // party rules
  const W = make('party-coins', 2), G = W.level.party, p = W.players[0];
  run(W, cfg.PARTY_READY + 0.5); const k = G.coins.find((c) => c.on); put(W, p, k.x, k.y); run(W, 0.4);
  check(G.scores[0] >= 1, 'coins: touching one scores'); G.scores[0] = 5; D.Player.die(W, p, 'fell'); run(W, 0.1); check(G.scores[0] === 3, 'coins: a fall costs two');
  run(W, 62); check(W.level.complete && G.winners.join() === '0', 'coins: time up, most coins wins');
  const H = make('party-hoops', 2), Q = H.level.party, h = H.level.spec.party.hoops;
  run(H, cfg.PARTY_READY + 0.2); D.World.teleport(Q.ball, h[1].x, h[1].y - 90); run(H, 0.8); check(Q.scores.join() === '1,0', 'hoops: the right hoop scores for the left team');
  run(H, 1.5); check(Math.abs(Q.ball.position.x - H.level.spec.party.ball.x) < 300, 'hoops: the ball comes back');
  D.World.teleport(Q.ball, h[0].x, h[0].y + 60); D.Player.setVel(Q.ball, 0, -500); run(H, 0.35); check(Q.scores[1] === 0, 'hoops: up through the net does not count');
  Q.scores[1] = 5; run(H, 0.1); check(H.level.complete && Q.winners.join() === '1', 'hoops: first to five wins');
  const L = make('party-hang', 3), Z = L.level.party; let most = 0;
  run(L, 50, () => { most = Math.max(most, Z.round); }); check(most >= 2, `hanging: the floor goes, rounds go on (${most} in a minute with nobody hanging)`);
  for (let i = 0; i < 3; i++) { run(L, 6, () => { if (Z.wait <= 0 && Z.ready <= 0) { if (!L.players[1].dead) put(L, L.players[1], 800, 100); } }); }
  check(L.level.complete && Z.winners.join() === '1', `hanging: last one alive wins (${Z.scores.join('-')})`);
  const one = make('party-hang', 1); run(one, 20); check(one.level.complete && one.level.party.scores[0] > 2, `hanging alone: ends with a time (${one.level.party.scores[0].toFixed(1)} s)`);
}
{ // everybody mashing every button in every arena
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t0 = Date.now(); let bad = '';
  for (const id of ['party-coins', 'party-hoops', 'party-hang', 'w2-2', 'w5-2', 'w8-2']) for (let n = 1; n <= 4; n++) {
    const W = make(id, n, { bird: true }), fresh = D.Level.census(W); if (W.level.silly.bird) W.level.silly.bird.t = 0;
    let c = 0;
    run(W, 20, () => { if (c++ % 24 === 0) for (const p of W.players) { const a = rnd() * 6.28; Object.assign(p.input, { aimX: Math.cos(a), aimY: Math.sin(a), poop: rnd() < 0.4, taunt: rnd() < 0.2 }); p.input.grab[0] = rnd() < 0.6; p.input.grab[1] = rnd() < 0.6; if (rnd() < 0.02) p.spicy = true; } });
    for (const p of W.players) for (const b of p.bodies) if (!isFinite(b.position.x + b.position.y)) bad = id + ' NaN';
    for (const p of W.players) if (p.dead) { p.deadT = 0; } W.level.complete = true; run(W, 0.1); for (const p of W.players) if (p.dead) D.Player.revive(W, p, 800, 300);
    if (JSON.stringify(D.Level.census(W)).replace(/"(pins|constraints|joints|grips)":\d+/g, '') !== JSON.stringify(fresh).replace(/"(pins|constraints|joints|grips)":\d+/g, '')) bad = bad || id + ' leaks ' + JSON.stringify([fresh, D.Level.census(W)]);
    D.Level.unload(W);
  }
  check(!bad, `1-4 players mashing everything, 24 runs (${((Date.now() - t0) / 1000).toFixed(1)} s) ${bad}`);
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exitCode = fails ? 1 : 0;
