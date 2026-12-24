// Text. Headings: Lilita One with a thick dark outline and a drop edge, rendered once per string into cached sprites.
// Everything else (and numbers that change every frame): plain(). Both fonts ship in fonts/ (SIL OFL).
window.Dangle = window.Dangle || {};

(function () {
  const HEAD = '"Lilita One", "Arial Rounded MT Bold", "Arial Black", sans-serif';
  const BODY = 'Fredoka, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  const INK = '#2a2950';
  const cache = new Map(), widths = new Map();
  const CAP = 200;
  let res = 2;
  const measureCtx = document.createElement('canvas').getContext('2d');

  function font(size, display) { return display ? `${size}px ${HEAD}` : `600 ${size}px ${BODY}`; }
  function measure(str, size, display) {
    const key = (display ? 'h' : 'b') + str;
    let w = widths.get(key);
    if (w === undefined) { measureCtx.font = font(100, display); w = measureCtx.measureText(str).width / 100; if (widths.size > 600) widths.clear(); widths.set(key, w); }
    return w * size;
  }
  function clear() { for (const s of cache.values()) s.canvas.width = s.canvas.height = 0; cache.clear(); widths.clear(); }
  function setResolution(px) { res = Math.min(4, Math.max(1, Math.ceil(px * 2) / 2)); clear(); }
  // Canvas text can't wait for a web font by itself: load them, then redo anything drawn with the stand-in.
  if (document.fonts && document.fonts.load) Promise.all(['40px "Lilita One"', '600 20px Fredoka'].map((f) => document.fonts.load(f))).then(clear, () => {});

  function sprite(str, size, fill, stroke, weight) {
    const key = `${str}|${size}|${fill}|${stroke}|${weight}`;
    let s = cache.get(key);
    if (s) return s;
    const drop = size * 0.07, pad = Math.ceil(size * weight / 2 + drop + 3), tw = measure(str, size, true), w = Math.ceil(tw) + 2 * pad, h = Math.ceil(size * 1.1) + 2 * pad, base = pad + size * 0.86;
    s = Dangle.Kit.sprite(w, h, res, (g) => {
      g.font = font(size, true); g.lineJoin = 'round'; g.lineWidth = size * weight;
      g.strokeStyle = stroke; g.fillStyle = stroke;
      if (weight) for (const dy of [drop, 0]) g.strokeText(str, pad, base + dy);
      g.fillStyle = fill; g.fillText(str, pad, base);
    });
    Object.assign(s, { pad, base, tw });
    if (cache.size >= CAP) { const k = cache.keys().next().value, old = cache.get(k); old.canvas.width = old.canvas.height = 0; cache.delete(k); }
    cache.set(key, s);
    return s;
  }

  // Heading. (x, y) is the baseline start. opts: fill, stroke, align ('left' | 'center' | 'right'), alpha, weight (outline, x size)
  function text(ctx, str, x, y, size, opts) {
    opts = opts || {};
    if (!str) return;
    const s = sprite(str, size, opts.fill || '#ffffff', opts.stroke || INK, opts.weight === undefined ? 0.24 : opts.weight);
    const dx = opts.align === 'center' ? x - s.tw / 2 : opts.align === 'right' ? x - s.tw : x, prev = ctx.globalAlpha;
    if (opts.alpha !== undefined) ctx.globalAlpha = prev * opts.alpha;
    ctx.drawImage(s.canvas, dx - s.pad, y - s.base, s.w, s.h);
    ctx.globalAlpha = prev;
  }

  // Plain crisp text. halo: a colour to outline it with. display: use the heading font.
  function plain(ctx, str, x, y, size, color, align, halo, display) {
    ctx.font = font(size, display);
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    if (halo) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.24; ctx.strokeStyle = halo; ctx.strokeText(str, x, y); }
    ctx.fillStyle = color || INK; ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  }

  Dangle.Type = { text, plain, measure, font, setResolution };
})();
