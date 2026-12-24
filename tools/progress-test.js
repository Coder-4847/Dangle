// Saves + unlock rules: node tools/progress-test.js
const store = {};
let blocked = false, fails = 0;
global.window = global;
Object.defineProperty(global, 'localStorage', { configurable: true, value: {
  getItem(k) { if (blocked) throw new Error('blocked'); return k in store ? store[k] : null; },
  setItem(k, v) { if (blocked) throw new Error('blocked'); store[k] = String(v); },
} });
require('../js/levels/worlds.js');
require('../js/core/storage.js');
const S = global.Dangle.Storage, id = global.Dangle.Worlds.levelId;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${msg}`); if (!ok) fails++; };

S.init({});
check(S.worldUnlocked(1) && !S.worldUnlocked(2), 'fresh save: only world 1 is open');
check(S.levelUnlocked(id(1, 1)) && S.levelUnlocked(id(1, 2)) && !S.levelUnlocked(id(1, 3)), 'two levels open at the start');
check(S.nextUp() === id(1, 1), 'next up is the first level');

let r = S.recordResult(id(1, 1), 20, 3);
check(r.first && r.newBest && !r.clean && r.best === 20, 'first finish is recorded');
r = S.recordResult(id(1, 1), 25, 0);
check(!r.first && !r.newBest && r.best === 20 && S.record(id(1, 1)).clean, 'a slower clean run keeps the best time and adds the star');
r = S.recordResult(id(1, 1), 15, 4);
check(r.newBest && r.prevBest === 20 && S.record(id(1, 1)).clean, 'a faster messy run keeps the star');
check(S.levelUnlocked(id(1, 3)) && !S.levelUnlocked(id(1, 4)) && S.nextUp() === id(1, 2), 'finishing one opens one more');
S.recordResult(id(1, 2), 9, 1);
check(!S.worldUnlocked(2), 'two finished: world 2 still shut');
S.recordResult(id(1, 4), 9, 1);
check(S.worldUnlocked(2) && !S.worldUnlocked(3) && S.levelUnlocked(id(2, 2)), 'three finished: world 2 opens');
check(S.totals().done === 3 && S.totals().clean === 1 && S.totals().total === 40, 'totals add up');

S.getSettings().volume = 0.3; S.saveSettings(); S.init({});
check(S.getSettings().volume === 0.3 && S.record(id(1, 1)).best === 15, 'everything survives a reload');
S.reset(); S.init({});
check(S.totals().done === 0 && S.getSettings().volume === 0.3, 'erasing progress keeps the settings');
S.init({ dev: true });
check(S.worldUnlocked(8) && S.levelUnlocked(id(8, 5)), '?dev=1 opens everything');

store['dangle.v1.settings'] = '{"volume":"loud","chars":"x","toggleGrab":1}'; store['dangle.v2.progress'] = '{"levels":{"w1-1":5,"zz":{"done":true},"w1-2":{"done":true,"best":"fast"}}}';
S.init({});
check(S.getSettings().volume === 0.8 && S.getSettings().chars.join() === '0,1,2,3' && S.getSettings().toggleGrab === false, 'garbage settings fall back to defaults');
check(!S.record('w1-1') && !S.record('zz') && S.record('w1-2').done && S.record('w1-2').best === 0, 'garbage progress is cleaned up');
store['dangle.v2.progress'] = 'not json {'; S.init({});
check(S.totals().done === 0, 'unreadable progress is survived');
blocked = true; S.init({}); S.recordResult(id(1, 1), 33, 0);
check(!S.persistent && S.record(id(1, 1)).best === 33, 'blocked storage: works in memory and says so');
console.log(fails ? `${fails} failed` : 'saves and unlocks ok');
process.exit(fails ? 1 : 0);
