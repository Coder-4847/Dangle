// Sounds for the silly half: farts, splats, taunts, the bird, coins, party games. Built from audio.js' two primitives.
window.Dangle = window.Dangle || {};

(function () {
  const A = Dangle.Audio, { tone, burst, sounds } = A;
  const R = Math.random;
  // A fart is a buzzy low note whose pitch wanders, chopped up by a flapping rate. Never the same twice.
  function fart(size, up) {
    const f = (70 + R() * 55) / size, n = 3 + Math.floor(R() * 4 * size);
    let t = 0;
    for (let i = 0; i < n; i++) {
      const len = (0.045 + R() * 0.06) * size, a = f * (0.85 + R() * 0.45) * (up ? 1 + i * 0.12 : 1 - i * 0.05);
      tone(a, { type: 'sawtooth', gain: 0.34, attack: 0.004, decay: len, delay: t, glideTo: a * (up ? 1.5 : 0.75), filter: { type: 'lowpass', freq: 900, glideTo: 380, q: 5 } });
      burst({ gain: 0.09, attack: 0.004, decay: len, delay: t, filter: { type: 'bandpass', freq: 420, q: 2 } });
      t += len * 0.8;
    }
  }
  const PITCH = [1, 1.28, 0.8, 1.5];
  function say(i, notes, gain) { const k = PITCH[(i || 0) % 4]; notes.forEach(([f, d, v], n) => tone(f * k, { type: 'sawtooth', gain: gain || 0.24, attack: 0.02, decay: 0.15, delay: d, glideTo: f * k * 0.9, filter: { type: 'bandpass', freq: v, glideTo: v * 0.8, q: 3.5 } })); }

  Object.assign(sounds, {
    poop: () => fart(0.9 + R() * 0.4),
    rocket() { fart(1.7, true); burst({ gain: 0.5, attack: 0.01, decay: 0.7, filter: { type: 'lowpass', freq: 500, glideTo: 2600, q: 1 } }); },
    birdpoop: () => tone(900, { type: 'sine', gain: 0.1, attack: 0.004, decay: 0.12, glideTo: 380 }),
    plop() { tone(210, { type: 'sine', gain: 0.24, attack: 0.002, decay: 0.09, glideTo: 90 }); burst({ gain: 0.12, attack: 0.001, decay: 0.07, filter: { type: 'lowpass', freq: 900, q: 3 } }); },
    splat(e) { burst({ gain: 0.32, attack: 0.001, decay: 0.14, filter: { type: 'lowpass', freq: 1700, glideTo: 250, q: 4 } }); tone(170, { type: 'sine', gain: 0.25, attack: 0.002, decay: 0.12, glideTo: 60 }); if (e.player >= 0) say(e.player, [[300, 0.12, 900], [240, 0.3, 650]], 0.22); },
    taunt: (e) => say(e.player, [[392, 0, 1500], [330, 0.18, 1000], [440, 0.36, 1600], [392, 0.54, 1500], [330, 0.72, 1000]]),
    chili(e) { say(e.player, [[420, 0, 900], [620, 0.14, 1800]], 0.26); burst({ gain: 0.2, attack: 0.05, decay: 0.5, delay: 0.2, filter: { type: 'highpass', freq: 3500 } }); },
    coin() { [988, 1319, 1568].forEach((f, i) => tone(f, { type: 'square', gain: 0.07, attack: 0.002, decay: i === 2 ? 0.35 : 0.08, delay: i * 0.07 })); },
    coinhome: () => tone(780, { type: 'triangle', gain: 0.13, attack: 0.004, decay: 0.3, glideTo: 390 }),
    squawk() { for (const d of [0, 0.2]) tone(1150 + R() * 150, { type: 'sawtooth', gain: 0.14, attack: 0.01, decay: 0.13, delay: d, glideTo: 700, filter: { type: 'bandpass', freq: 1900, q: 3 } }); },
    steal() { sounds.squawk(); tone(660, { type: 'triangle', gain: 0.16, attack: 0.004, decay: 0.3, delay: 0.1, glideTo: 220 }); },
    bonk() { tone(330, { type: 'square', gain: 0.14, attack: 0.001, decay: 0.07, glideTo: 180 }); tone(1500, { type: 'sawtooth', gain: 0.13, attack: 0.01, decay: 0.28, delay: 0.06, glideTo: 500, filter: { type: 'bandpass', freq: 1700, q: 3 } }); },
    pickup: (e) => { const f = e.big ? 1175 : 988; tone(f, { type: 'square', gain: 0.07, attack: 0.002, decay: 0.05 }); tone(f * 1.335, { type: 'square', gain: 0.07, attack: 0.002, decay: 0.16, delay: 0.06 }); },
    score() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, { type: 'square', gain: 0.07, attack: 0.003, decay: 0.12, delay: i * 0.08 })); burst({ gain: 0.18, attack: 0.02, decay: 0.8, filter: { type: 'bandpass', freq: 1300, q: 0.6 } }); },
    round() { [392, 523, 659].forEach((f, i) => tone(f, { type: 'triangle', gain: 0.2, attack: 0.004, decay: 0.22, delay: i * 0.1 })); },
    count: (e) => tone(e.n ? 440 : 880, { type: 'square', gain: 0.1, attack: 0.002, decay: e.n ? 0.12 : 0.4 }),
    tick: () => tone(1250, { type: 'square', gain: 0.06, attack: 0.001, decay: 0.04 }),
    ballback: () => tone(300, { type: 'sine', gain: 0.14, attack: 0.004, decay: 0.12, glideTo: 520 }),
  });
  A.fart = () => fart(0.9 + R() * 0.4);
  A.reward = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { type: 'triangle', gain: 0.18, attack: 0.004, decay: i === 4 ? 0.6 : 0.14, delay: i * 0.08 }));
})();
