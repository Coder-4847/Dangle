// What gold coins buy: hats, glasses, face extras and poop styles, unlocked one after another as coins come in.
// Data and rules only (tools/progress-test.js runs it under node); the pictures are in js/render/outfits.js.
window.Dangle = window.Dangle || {};

(function () {
  const SLOTS = [
    { id: 'hat', name: 'Hat', items: [['', 'Own hat'], ['party', 'Party hat'], ['cap', 'Cap'], ['chef', 'Chef'], ['cowboy', 'Cowboy'], ['tophat', 'Top hat'], ['pirate', 'Pirate'], ['viking', 'Viking'], ['wizard', 'Wizard'], ['halo', 'Halo'], ['crown', 'Crown']] },
    { id: 'glasses', name: 'Glasses', items: [['', 'None'], ['round', 'Round'], ['shades', 'Shades'], ['star', 'Stars'], ['heart', 'Hearts'], ['threed', '3D'], ['monocle', 'Monocle'], ['goggles', 'Goggles']] },
    { id: 'face', name: 'Face', items: [['', 'Plain'], ['tash', 'Moustache'], ['nose', 'Clown nose'], ['beard', 'Beard'], ['lashes', 'Lashes'], ['teeth', 'Big teeth'], ['brows', 'Big brows']] },
    { id: 'poop', name: 'Poop', items: [['', 'Classic'], ['mint', 'Mint'], ['pink', 'Bubblegum'], ['toxic', 'Toxic'], ['bolt', 'Robot'], ['galaxy', 'Galaxy'], ['rainbow', 'Rainbow'], ['gold', 'Solid gold']] },
  ];
  // The order things unlock in: one from each slot in turn, so there's always something different next.
  const ORDER = [];
  for (let i = 1; i < 12; i++) for (const s of SLOTS) if (s.items[i]) ORDER.push({ slot: s.id, id: s.items[i][0], name: s.items[i][1] });
  const TOTAL = 40;
  ORDER.forEach((o, i) => { o.at = Math.ceil((i + 1) * TOTAL / ORDER.length); });

  const slot = (id) => SLOTS.find((s) => s.id === id);
  const need = (slotId, id) => { if (!id) return 0; const o = ORDER.find((q) => q.slot === slotId && q.id === id); return o ? o.at : Infinity; };
  const unlocked = (slotId, id, coins) => Dangle.Storage && Dangle.Storage.dev ? need(slotId, id) < Infinity : coins >= need(slotId, id);
  // Everything that opens when the count goes from `before` to `after`.
  const opened = (before, after) => ORDER.filter((o) => o.at > before && o.at <= after);
  const next = (coins) => ORDER.find((o) => o.at > coins) || null;

  function clean(raw) {
    const o = {};
    for (const s of SLOTS) { const v = raw && typeof raw === 'object' ? raw[s.id] : ''; o[s.id] = s.items.some((i) => i[0] === v) ? v : ''; }
    return o;
  }
  // Put the saved outfits on the characters: every place that draws a character then shows them.
  function dress(outfits) { for (const ch of Dangle.Characters.list) ch.outfit = clean(outfits && outfits[ch.id]); }

  Dangle.Wardrobe = { SLOTS, ORDER, TOTAL, slot, need, unlocked, opened, next, clean, dress };
})();
