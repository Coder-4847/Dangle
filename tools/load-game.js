// Loads the gameplay files (no drawing) under node, in the same order as index.html, and returns Dangle.
const path = require('path');
global.window = global;
global.Matter = require('../js/lib/matter.min.js');
for (const f of ['config', 'core/characters', 'physics/world', 'physics/grab', 'physics/player', 'physics/surfaces', 'physics/hazards', 'physics/toys', 'physics/silly', 'physics/party', 'levels/builder', 'levels/levels', 'levels/worlds',
  'levels/themes', 'levels/world-levels-1', 'levels/world-levels-2', 'levels/playground', 'levels/party-levels', 'levels/loader']) require(path.join('..', 'js', f + '.js'));
module.exports = global.Dangle;
