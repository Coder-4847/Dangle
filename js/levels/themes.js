// World palettes. Flat and bold: a dark, solid ground against a lighter backdrop, so what you can hold always reads.
//   sky: [top, bottom]   sun: disc colour   layers: [far, mid, near] backdrop silhouettes   ground: [fill, underside]
//   top: the bright walkable edge (edge: its style in level-layer.js)   accent: flags and finish   deep: what waits below
window.Dangle = window.Dangle || {};

(function () {
  const T = {
    dunes:   { name: 'Sunny Drop', sky: ['#ffbd7a', '#ffe6b8'], sun: '#fff4d2', layers: ['#fbc08a', '#f7a57c', '#ee8a6e'], ground: ['#3b3a6b', '#2a2950'], top: '#ff6f61', edge: 'drip', accent: '#19b99a', deep: { kind: 'dust', c: '#e2745f' }, post: '#2a2950', ice: ['#bfe9ff', '#7cc3e8'] },
    fair:    { name: 'Funfair', sky: ['#6fd0ea', '#d7f6ea'], sun: '#fffbe0', layers: ['#a9e4e4', '#86d3dc', '#62bfd0'], ground: ['#7a2f6f', '#561f50'], top: '#ffd23f', edge: 'bunting', accent: '#ff5d8f', deep: { kind: 'dust', c: '#4fb0c6' }, post: '#561f50', ice: ['#bfe9ff', '#7cc3e8'] },
    canyon:  { name: 'Crumble Canyon', sky: ['#ffab8c', '#ffe5c4'], sun: '#fff1d6', layers: ['#f8b08f', '#ec8f74', '#d9735f'], ground: ['#6d2b3c', '#4d1c2b'], top: '#ffb347', edge: 'rock', accent: '#2cb5a0', deep: { kind: 'dust', c: '#c25d50' }, post: '#4d1c2b', ice: ['#bfe9ff', '#7cc3e8'] },
    ice:     { name: 'Brrr Mountain', sky: ['#8ccdfb', '#e9f8ff'], sun: '#ffffff', layers: ['#c3e4fa', '#a3d2f2', '#7fbbe6'], ground: ['#2f5a8a', '#1f4068'], top: '#ffffff', edge: 'drip', accent: '#ff7a3d', deep: { kind: 'water', c: '#3f8fd0' }, post: '#1f4068', ice: ['#c9f2ff', '#5fc4ee'] },
    factory: { name: 'Gizmo Factory', sky: ['#ffd073', '#fff0c2'], sun: '#fffbe6', layers: ['#f7cf82', '#edb765', '#dd9b4c'], ground: ['#33424d', '#212c34'], top: '#ffb300', edge: 'stripes', accent: '#e8453c', deep: { kind: 'goo', c: '#7bc043' }, post: '#212c34', ice: ['#bfe9ff', '#7cc3e8'] },
    sky:     { name: 'Balloon Bay', sky: ['#7dbcff', '#ffe3f1'], sun: '#fff6d8', layers: ['#c5defc', '#ddeafd', '#f6f8ff'], ground: ['#8a5644', '#653b2f'], top: '#7ed957', edge: 'drip', accent: '#ff5d8f', deep: { kind: 'cloud', c: '#ffffff' }, post: '#653b2f', ice: ['#bfe9ff', '#7cc3e8'] },
    cove:    { name: 'Cannon Cove', sky: ['#57c9d6', '#e2f8e6'], sun: '#fff8d6', layers: ['#a5e2da', '#7fd0cd', '#55b8c0'], ground: ['#7d4a32', '#5a3222'], top: '#e7a55f', edge: 'planks', accent: '#e8453c', deep: { kind: 'water', c: '#1f8fae' }, post: '#5a3222', ice: ['#bfe9ff', '#7cc3e8'] },
    night:   { name: 'Midnight Express', sky: ['#1d1a52', '#7a3f8f'], sun: '#ffeec2', layers: ['#4a3283', '#382670', '#291c5a'], ground: ['#0f1030', '#07081c'], top: '#3df0c8', edge: 'neon', accent: '#ffd23f', deep: { kind: 'dust', c: '#1c1446' }, post: '#d9c8ff', dark: true, ice: ['#bfe9ff', '#7cc3e8'] },
  };
  for (const id in T) { T[id].id = id; T[id].hazard = id === 'night' ? '#ff3f7a' : '#ff2f55'; }
  Dangle.Themes = { get(id) { return T[id] || T.dunes; }, ids() { return Object.keys(T); } };
})();
