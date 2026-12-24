// Three party arenas (rules: physics/party.js). One to four players; on your own you play for a personal best.
window.Dangle = window.Dangle || {};

(function () {
  const R = () => Dangle.config.REACH;
  const reg = (id, name, theme, build, extra) => Dangle.Levels.register(Object.assign({ id, name, theme, build }, extra));

  reg('party-coins', 'Coin Scramble', 'fair', (s) => {
    s.box(3.6, 4.7, 3.47, 0.5).box(0.5, 3.6, 1.6, 0.4).box(8.57, 3.6, 1.6, 0.4).box(4.6, 2.55, 1.47, 0.35);
    s.peg(2.8, 3.0).peg(7.87, 3.0).peg(3.6, 2.0).peg(7.07, 2.0).peg(2.3, 1.5).peg(8.37, 1.5).peg(5.335, 1.0);
    s.hook(2.9, 3.4, 1.0, 0.7, 2.6).hook(7.77, 3.4, 1.0, 0.7, 2.6, 0.5);
    s.spawn(5.335, 4.7);
    const at = (x, y) => ({ x: x * R(), y: y * R() });
    s.spec.party = { kind: 'coins', time: 60, seed: 77, spots: [at(1.3, 3.2), at(9.37, 3.2), at(5.335, 2.1), at(4.0, 4.3), at(6.67, 4.3), at(2.9, 2.3), at(7.77, 2.3), at(1.5, 1.4), at(9.17, 1.4), at(4.3, 0.8), at(6.37, 0.8), at(5.335, 4.35), at(2.7, 5.1), at(7.97, 5.1)] };
    s.chili(5.335, 3.2);
  });

  reg('party-hoops', 'Basketball', 'factory', (s) => {
    s.box(-0.3, 5.3, 11.3, 1.2).box(2.45, 3.9, 1.4, 0.35).box(6.82, 3.9, 1.4, 0.35);
    s.peg(2.8, 2.5).peg(7.87, 2.5).peg(5.335, 2.2).peg(4.35, 1.2).peg(6.32, 1.2);
    // A backboard and a rim each side: the ball has to come down between them. The rim is a knob, so you can hang on and dunk.
    s.box(0.2, 1.75, 0.17, 1.4, 'noGrab').box(10.3, 1.75, 0.17, 1.4, 'noGrab').peg(1.62, 3.0).peg(9.05, 3.0);
    s.spawn(5.335, 5.3);
    s.ball(5.335, 3.2, 27, 1.1);
    const hoop = (x) => ({ x: x * R(), y: 3.06 * R(), w: 1.1 * R() });
    s.spec.party = { kind: 'hoops', time: 90, goals: 5, hoops: [hoop(0.94), hoop(9.73)], ball: { x: 5.335 * R(), y: 3.2 * R() } };
  });

  reg('party-hang', 'Last One Hanging', 'canyon', (s) => {
    s.crumble(3.0, 4.6, 4.67, 0.4); s.spec.toys[0].floor = true;
    for (const [x, y] of [[3.1, 3.2], [4.45, 2.9], [5.8, 2.9], [7.15, 3.2], [1.85, 2.4], [8.4, 2.4], [2.9, 1.7], [4.3, 1.4], [5.95, 1.4], [7.35, 1.7], [5.1, 0.5]]) s.crumble(x, y, 0.42, 0.42);
    s.spawn(5.335, 4.6);
    s.spec.party = { kind: 'hang', rounds: 3, sudden: 22 };
  });

  Dangle.PartyGames = [
    { id: 'party-coins', name: 'Coin Scramble', line: 'Most coins in a minute wins', solo: 'Best', unit: 'coins' },
    { id: 'party-hoops', name: 'Basketball', line: 'First team to 5. Heave it in!', solo: 'Best', unit: 'baskets' },
    { id: 'party-hang', name: 'Last One Hanging', line: 'Everything crumbles. First to 3 rounds', solo: 'Best', unit: 'seconds' },
  ];
})();
