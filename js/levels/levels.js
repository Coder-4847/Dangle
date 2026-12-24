// Level registry: definitions in, specs (plain data, see builder.js) out.
//   { id, name, theme, w?, h?, hints?, build(s) }
window.Dangle = window.Dangle || {};

(function () {
  const defs = [];
  const cache = {};

  function register(def) {
    if (defs.some((d) => d.id === def.id)) throw new Error('duplicate level id ' + def.id);
    defs.push(def);
  }
  function compile(def) { const s = Dangle.Builder.create(def); def.build(s); if (def.thorns) s.thorns(); return s.settle().spec; }

  // Compiled specs are cached; the loader never mutates them.
  function spec(id) {
    if (!cache[id]) {
      const def = get(id);
      if (!def) throw new Error('unknown level ' + id);
      cache[id] = compile(def);
    }
    return cache[id];
  }
  function get(id) { return defs.find((d) => d.id === id) || null; }

  Dangle.Levels = { register, compile, spec, get, find: get, list() { return defs.slice(); } };
})();
