// The band: a small step sequencer on Web Audio. No files; every world has its own tempo, key, chords and instruments,
// and a melody made from a fixed seed (so it's the same tune every time). update() is called once per frame and
// schedules a little ahead of the clock.
window.Dangle = window.Dangle || {};

Dangle.Music = (function () {
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
  // root: midi note. chords: scale degrees, one per bar. swing: 0..0.3. lead/chord: oscillator types.
  const TRACKS = {
    menu:    { bpm: 104, root: 60, scale: MAJ, chords: [0, 5, 3, 4, 0, 5, 1, 4], swing: 0.16, lead: 'triangle', chord: 'triangle', seed: 11 },
    dunes:   { bpm: 112, root: 57, scale: MIX, chords: [0, 0, 6, 0, 3, 0, 6, 4], swing: 0.2, lead: 'triangle', chord: 'sawtooth', seed: 23 },
    fair:    { bpm: 132, root: 60, scale: MAJ, chords: [0, 4, 0, 4, 3, 0, 1, 4], swing: 0, lead: 'square', chord: 'square', seed: 5, waltz: true },
    canyon:  { bpm: 100, root: 55, scale: MIN, chords: [0, 5, 6, 0, 3, 0, 6, 4], swing: 0.22, lead: 'triangle', chord: 'triangle', seed: 41 },
    ice:     { bpm: 96, root: 62, scale: MAJ, chords: [0, 2, 3, 4, 5, 2, 3, 4], swing: 0.1, lead: 'sine', chord: 'triangle', seed: 8, bells: true },
    factory: { bpm: 124, root: 53, scale: MIX, chords: [0, 0, 3, 0, 6, 3, 0, 4], swing: 0, lead: 'square', chord: 'sawtooth', seed: 77, busy: true },
    sky:     { bpm: 108, root: 65, scale: MAJ, chords: [3, 4, 2, 5, 3, 4, 0, 0], swing: 0.14, lead: 'sine', chord: 'triangle', seed: 19, bells: true },
    cove:    { bpm: 126, root: 57, scale: MIN, chords: [0, 6, 5, 4, 0, 6, 4, 0], swing: 0.12, lead: 'square', chord: 'triangle', seed: 31, waltz: true },
    night:   { bpm: 116, root: 52, scale: MIN, chords: [0, 3, 0, 4, 5, 3, 4, 0], swing: 0.28, lead: 'triangle', chord: 'square', seed: 13, busy: true },
    party:   { bpm: 146, root: 58, scale: MAJ, chords: [0, 0, 3, 4, 0, 5, 3, 4], swing: 0.08, lead: 'square', chord: 'sawtooth', seed: 3, busy: true },
  };
  const LOOKAHEAD = 0.18;
  let bus = null, low = null, ac = null, noise = null;
  let track = null, name = '', step = 0, nextT = 0, tune = null, volume = 0.6, quiet = false;

  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const steps = (tr) => (tr.waltz ? 12 : 16);                                  // sixteenths in a bar
  const midi = (tr, deg, oct) => tr.root + 12 * (oct + Math.floor(deg / 7)) + tr.scale[((deg % 7) + 7) % 7];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Eight bars: a two-bar idea, the idea again, something new, the idea with an ending (A A' B A'').
  function compose(tr) {
    const r = rng(tr.seed), n = steps(tr), bar = (density) => { const b = []; for (let i = 0; i < n; i += 2) b.push(r() < (i % 4 === 0 ? density + 0.25 : density - 0.12) ? { i, jump: Math.floor(r() * 5) - 2, len: r() < 0.3 ? 4 : 2 } : null); return b.filter(Boolean); };
    const A = [bar(0.5), bar(0.42)], B = [bar(0.62), bar(0.5)], plan = [A[0], A[1], A[0], A[1], B[0], B[1], A[0], [{ i: 0, jump: 0, len: 4 }, { i: 4, jump: 1, len: 2 }, { i: 6, jump: -1, len: 2 }]];
    return plan.map((b, k) => { let deg = tr.chords[k] + 7; return b.map((q) => { deg += q.jump; const strong = q.i % 8 === 0; if (strong) { const c = tr.chords[k]; deg = c + [0, 2, 4, 7, 9][Math.abs(deg - c) % 5]; } deg = Math.max(3, Math.min(14, deg)); return { i: q.i, deg, len: q.len }; }); });
  }

  function start(ctx, out) {                                                   // called by audio.js once there is a context
    ac = ctx;
    bus = ac.createGain(); low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 9000;
    low.connect(bus); bus.connect(out); level();
    noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = 0;
  }
  function level() { if (!bus) return; bus.gain.setTargetAtTime(volume * (quiet ? 0.45 : 1), ac.currentTime, 0.08); low.frequency.setTargetAtTime(quiet ? 650 : 9000, ac.currentTime, 0.08); }
  function setVolume(v) { volume = Math.max(0, Math.min(1, v)); level(); }
  function setQuiet(q) { if (q !== quiet) { quiet = q; level(); } }            // muffled behind the pause menu
  function play(id) { const n = TRACKS[id] ? id : 'menu'; if (n === name) return; name = n; track = TRACKS[n]; tune = compose(track); step = 0; nextT = 0; }

  function note(type, f, t, len, peak, cut) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(peak * 0.02, t + len);
    if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); q.connect(g); } else o.connect(g);
    g.connect(low); o.start(t); o.stop(t + len + 0.02);
  }
  function drum(t, kind) {
    if (kind === 'kick') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.004, t + 0.16); o.connect(g); g.connect(low); o.start(t); o.stop(t + 0.18); return; }
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noise;
    f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1900; const len = kind === 'hat' ? 0.035 : 0.11;
    g.gain.setValueAtTime(kind === 'hat' ? 0.07 : 0.19, t); g.gain.exponentialRampToValueAtTime(0.002, t + len); s.connect(f); f.connect(g); g.connect(low); s.start(t); s.stop(t + len + 0.01);
  }

  function schedule(tr, k, t, six) {
    const n = steps(tr), bar = Math.floor(k / n) % 8, i = k % n, round = Math.floor(k / (n * 8)), chord = tr.chords[bar];
    const beat = tr.waltz ? i % 4 === 0 : i % 4 === 0, b = i / 4;
    if (beat) {                                                                // oom-pah: bass on the strong beats, chords between
      const oom = tr.waltz ? b === 0 : b % 2 === 0;
      if (oom) { note('triangle', hz(midi(tr, chord + (b === 2 ? 4 : 0), -2)), t, six * 3.6, 0.3, 900); drum(t, 'kick'); }
      else { for (const d of [0, 2, 4]) note(tr.chord, hz(midi(tr, chord + d, 0)), t, six * 1.7, 0.05, 1700); drum(t, 'snap'); }
    }
    if (tr.busy && i % 4 === 2) note('triangle', hz(midi(tr, chord + (i % 8 === 2 ? 2 : 4), -1)), t, six * 1.6, 0.11, 1200);
    if (i % 2 === 0) drum(t, 'hat');
    if (round % 4 === 3 && bar < 4) return;                                    // now and then the tune takes a breath
    for (const q of tune[bar]) if (q.i === i) { const f = hz(midi(tr, q.deg, 0)); note(tr.lead, f, t, six * q.len * 0.95, tr.lead === 'square' ? 0.05 : 0.12, 3200); if (tr.bells) note('sine', f * 2, t, six * 5, 0.05); }
  }

  function update() {
    if (!ac || !track || ac.state !== 'running' || volume < 0.004) { nextT = 0; return; }
    const six = 60 / track.bpm / 4, now = ac.currentTime;
    if (nextT < now) nextT = now + 0.05;                                       // first note, or back from a hiccup
    while (nextT < now + LOOKAHEAD) { schedule(track, step, nextT + (step % 2 ? six * track.swing : 0), six); step++; nextT += six; }
  }
  // For tests: write `secs` of a track into an offline context.
  function render(ctx, id, secs) { start(ctx, ctx.destination); bus.gain.value = 1; const tr = TRACKS[id], six = 60 / tr.bpm / 4; tune = compose(tr); for (let k = 0; k * six < secs; k++) schedule(tr, k, 0.05 + k * six, six); }

  return { start, play, update, setVolume, setQuiet, render, TRACKS, get playing() { return name; } };
})();
