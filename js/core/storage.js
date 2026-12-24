// Persistence: settings and progress in localStorage (always in try/catch; falls back to memory when storage is
// blocked, and remembers that so the UI can say progress won't be kept). Also the unlock rules.
// Pure logic + storage: no DOM, so tools/progress-test.js can run it under node.
window.Dangle = window.Dangle || {};

(function () {
  const KEY_SETTINGS = 'dangle.v1.settings';
  const KEY_PROGRESS = 'dangle.v2.progress';     // v1 was the old 150 levels
  const OPEN_NEXT = 3;                           // levels to finish before the next world opens
  const AHEAD = 2;                               // levels open beyond the ones you've finished, so nobody gets stuck

  const DEFAULT_SETTINGS = { volume: 0.8, music: 0.5, toggleGrab: false, assist: false, reduceShake: false, mouseAim: false, chars: [0, 1, 2, 3], outfits: {} };

  let persistent = true;              // false when localStorage is unavailable
  const memory = {};                  // fallback store
  let settings = null, progress = null, dev = false;

  function read(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { if (!(e instanceof SyntaxError)) persistent = false; return memory[key] ? JSON.parse(memory[key]) : null; }
  }
  function write(key, value) {
    const raw = JSON.stringify(value);
    memory[key] = raw;
    try { window.localStorage.setItem(key, raw); } catch (e) { persistent = false; }
  }

  // Merge saved values over defaults, keeping only what we know (a corrupted or older save can't break us).
  function sanitizeSettings(raw) {
    const s = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    if (!raw || typeof raw !== 'object') return s;
    const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
    s.volume = num(raw.volume, 0, 1, s.volume); s.music = num(raw.music, 0, 1, s.music);
    if (raw.outfits && typeof raw.outfits === 'object') for (const ch of Dangle.Characters.list) if (raw.outfits[ch.id]) s.outfits[ch.id] = Dangle.Wardrobe.clean(raw.outfits[ch.id]);
    for (const k of ['toggleGrab', 'assist', 'reduceShake', 'mouseAim']) if (typeof raw[k] === 'boolean') s[k] = raw[k];
    if (Array.isArray(raw.chars)) s.chars = s.chars.map((d, i) => num(raw.chars[i], 0, 99, d) | 0);
    return s;
  }
  function sanitizeProgress(raw) {
    const p = { levels: {}, party: {} }, src = raw && typeof raw === 'object' && raw.levels;
    if (raw && raw.party && typeof raw.party === 'object') for (const k in raw.party) if (/^party-\w+$/.test(k) && typeof raw.party[k] === 'number' && isFinite(raw.party[k])) p.party[k] = raw.party[k];
    if (!src || typeof src !== 'object') return p;
    for (const id of Object.keys(src)) {
      const r = src[id];
      if (r && typeof r === 'object' && Dangle.Worlds.parse(id)) p.levels[id] = { done: !!r.done, best: typeof r.best === 'number' && r.best > 0 && isFinite(r.best) ? r.best : 0, clean: !!r.clean, coin: !!r.coin };
    }
    return p;
  }

  function init(opts) {
    dev = !!(opts && opts.dev);
    settings = sanitizeSettings(read(KEY_SETTINGS));
    progress = sanitizeProgress(read(KEY_PROGRESS));
  }
  function getSettings() { if (!settings) init(); return settings; }
  function saveSettings() { write(KEY_SETTINGS, settings); }
  function record(id) { if (!progress) init(); return progress.levels[id] || null; }

  // Called when a level is finished.
  function recordResult(id, time, deaths, coin) {
    const prev = record(id) || { done: false, best: 0, clean: false, coin: false }, before = coins();
    const first = !prev.done, clean = deaths === 0, newBest = first || time < prev.best;
    progress.levels[id] = { done: true, best: newBest ? time : prev.best, clean: prev.clean || clean, coin: !!(prev.coin || coin) };
    write(KEY_PROGRESS, progress);
    return { first, newBest, clean, coin: !!coin, newCoin: !!coin && !prev.coin, coins: coins(), opened: Dangle.Wardrobe.opened(before, coins()), best: progress.levels[id].best, prevBest: prev.best };
  }

  function coins() { let n = 0; for (const id in progress.levels) if (progress.levels[id].coin) n++; return n; }
  // Party games on your own: a personal best. Returns { best, newBest }.
  function recordParty(id, score) {
    if (!progress) init();
    const old = progress.party[id] || 0, newBest = score > old;
    if (newBest) { progress.party[id] = score; write(KEY_PROGRESS, progress); }
    return { best: Math.max(old, score), newBest: newBest && old > 0 };
  }

  // ---- unlock rules ----
  function isDone(id) { const r = record(id); return !!(r && r.done); }
  function worldProgress(w) {
    let done = 0, clean = 0;
    for (let n = 1; n <= Dangle.Worlds.PER; n++) { const r = record(Dangle.Worlds.levelId(w, n)); if (r && r.done) { done++; if (r.clean) clean++; } }
    return { done, clean, total: Dangle.Worlds.PER };
  }
  function worldUnlocked(w) {
    if (dev) return true;
    for (let i = 1; i < w; i++) if (worldProgress(i).done < OPEN_NEXT) return false;
    return true;
  }
  function levelUnlocked(id) {
    const p = Dangle.Worlds.parse(id);
    return !!p && (dev || (worldUnlocked(p.w) && (isDone(id) || p.n <= worldProgress(p.w).done + AHEAD)));
  }
  function totals() { let done = 0, clean = 0; for (const w of Dangle.Worlds.list) { const q = worldProgress(w.id); done += q.done; clean += q.clean; } return { done, clean, total: Dangle.Worlds.total }; }
  // The first unfinished level that's open (where the level select starts).
  function nextUp() { return Dangle.Worlds.allIds().find((id) => !isDone(id) && levelUnlocked(id)) || Dangle.Worlds.levelId(1, 1); }
  function reset() { progress = { levels: {}, party: {} }; write(KEY_PROGRESS, progress); }

  Dangle.Storage = {
    init, getSettings, saveSettings, record, recordResult, reset, sanitizeSettings, sanitizeProgress,
    coins: () => { if (!progress) init(); return coins(); }, recordParty, partyBest: (id) => { if (!progress) init(); return progress.party[id] || 0; }, isDone, worldProgress, worldUnlocked, levelUnlocked, totals, nextUp, OPEN_NEXT, DEFAULT_SETTINGS,
    get persistent() { return persistent; },
    get dev() { return dev; },
  };
})();
