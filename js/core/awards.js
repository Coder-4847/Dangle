// Silly end-of-level awards: everybody gets the one they stood out for most. Reads the numbers physics/silly.js keeps.
window.Dangle = window.Dangle || {};

(function () {
  // score(stats, player): how much they deserve it (0 = not at all). Rough scale: 1 = clearly.
  const LIST = [
    ['Gravity tester', (s, p) => p.deaths / 4],
    ['Never fell', (s, p) => (p.deaths ? 0 : 0.35)],
    ['Stink cloud', (s) => s.poops / 7],
    ['Sharpshooter', (s) => s.hits / 1.5],
    ['Human toilet', (s) => s.hit / 1.5],
    ['Big mouth', (s) => s.taunts / 5],
    ['Frequent flyer', (s) => s.flings / 5],
    ['Treasure hunter', (s) => s.coin * 0.8],
    ['Bird bully', (s) => s.bird * 1.2],
    ['Clingy', (s) => s.friend / 12],
    ['Professional dangler', (s) => s.hang / 40],
    ['Marathon arms', (s) => s.dist / 16000],
    ['Head in the clouds', (s) => (s.top < 60 ? 0.7 : 0)],
    ['Deep thinker', (s) => s.still / 25],
  ];
  const SPARE = ['Moral support', 'Nice hair', 'Was also there', 'Best smile'];

  // players: [{ index, deaths, stats }] -> a title each. Highest claim picks first; no title twice.
  function give(players) {
    const claims = [], out = players.map(() => null), used = new Set();
    players.forEach((p, i) => LIST.forEach(([name, f], k) => {
      let v = f(p.stats, p);
      const others = players.filter((q) => q !== p).map((q) => f(q.stats, q));
      if (others.length) v *= v > Math.max(...others) ? 1.5 : v < Math.max(...others) ? 0.5 : 1;      // standing out counts
      claims.push({ i, k, name, v });
    }));
    claims.sort((a, b) => b.v - a.v || a.k - b.k || a.i - b.i);
    for (const c of claims) if (c.v >= 0.3 && !out[c.i] && !used.has(c.name)) { out[c.i] = c.name; used.add(c.name); }
    return out.map((t, i) => t || SPARE[i % SPARE.length]);
  }

  Dangle.Awards = { give, LIST };
})();
