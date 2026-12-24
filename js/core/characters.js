// Playable characters: original designs (colours + one simple head feature each). Data only, so the
// node tools can load it; js/render/characters.js turns it into sprites. Gloves are always
// left = blue, right = red, whoever you pick.
window.Dangle = window.Dangle || {};

Dangle.Characters = {
  list: [
    { id: 'pip',      name: 'Pip',      body: '#ff9a2e', dark: '#b3560f', arm: '#e87c12', cheek: '#f26b4b', hat: 'sprout',    hatColor: '#6fbf5a' },
    { id: 'moss',     name: 'Moss',     body: '#3ecf9b', dark: '#14805c', arm: '#22b181', cheek: '#f28f8f', hat: 'beanie',    hatColor: '#e2574c' },
    { id: 'bluebell', name: 'Bluebell', body: '#4fb0ff', dark: '#1f64ab', arm: '#2f93ea', cheek: '#f29ab6', hat: 'bow',       hatColor: '#f26b8a' },
    { id: 'sunny',    name: 'Sunny',    body: '#ffd22e', dark: '#a87c00', arm: '#efb70c', cheek: '#f29a6b', hat: 'propeller', hatColor: '#4f86d9' },
    { id: 'rosie',    name: 'Rosie',    body: '#ff86a8', dark: '#b83a62', arm: '#f0648b', cheek: '#e8526f', hat: 'daisy',     hatColor: '#ffffff' },
    { id: 'plum',     name: 'Plum',     body: '#a97bff', dark: '#5f37b0', arm: '#8d5cf0', cheek: '#f28fb0', hat: 'headband',  hatColor: '#f2c94c' },
  ],
  GLOVES: [
    { fill: '#2f7bff', dark: '#123f96' },   // left
    { fill: '#ff4a40', dark: '#a01710' },   // right
  ],
  get(i) { const l = Dangle.Characters.list; return l[((i % l.length) + l.length) % l.length]; },
};
