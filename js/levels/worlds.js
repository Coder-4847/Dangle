// The eight worlds. Each has its own look (themes.js) and its own toy; its five levels are in world-levels-*.js.
window.Dangle = window.Dangle || {};

(function () {
  const list = [
    { id: 1, name: 'Sunny Drop',      theme: 'dunes',    toy: 'Swinging hooks',    tip: 'Let go at the top of the swing' },
    { id: 2, name: 'Funfair',         theme: 'fair',     toy: 'Spinning wheels',   tip: 'Ride it round, hop off high' },
    { id: 3, name: 'Crumble Canyon',  theme: 'canyon',   toy: 'Crumbling blocks',  tip: "Don't hang about" },
    { id: 4, name: 'Brrr Mountain',   theme: 'ice',      toy: 'Slippery ice',      tip: 'Ice only holds for a second' },
    { id: 5, name: 'Gizmo Factory',   theme: 'factory',  toy: 'Conveyor belts',    tip: 'Belts carry your hands all the way round' },
    { id: 6, name: 'Balloon Bay',     theme: 'sky',      toy: 'Balloons',          tip: 'Steer it before it pops' },
    { id: 7, name: 'Cannon Cove',     theme: 'cove',     toy: 'Cannons',           tip: 'Climb in, aim, press grab' },
    { id: 8, name: 'Midnight Express', theme: 'night',   toy: 'Moving trains',     tip: 'All aboard. Mind the gap' },
  ];
  const PER = 5;
  const levelId = (w, n) => `w${w}-${n}`;
  function parse(id) {
    const m = /^w(\d)-(\d)$/.exec(id || '');
    return m && +m[1] >= 1 && +m[1] <= list.length && +m[2] >= 1 && +m[2] <= PER ? { w: +m[1], n: +m[2] } : null;
  }
  function allIds() { const a = []; for (const w of list) for (let n = 1; n <= PER; n++) a.push(levelId(w.id, n)); return a; }
  function next(id) { const a = allIds(), i = a.indexOf(id); return i >= 0 && i < a.length - 1 ? a[i + 1] : null; }

  Dangle.Worlds = { list, PER, levelId, parse, allIds, next, total: list.length * PER, get(w) { return list[w - 1]; } };
})();
