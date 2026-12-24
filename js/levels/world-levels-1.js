// Worlds 1-4, five one-screen levels each. Distances in arm lengths (see builder.js): a screen is 10.67 wide, 6 high.
// Handy numbers: hand over hand between pegs 1.0-1.3 apart; a pumped swing and a good release carries 2.5-3 across;
// one arm pulls you up about 1.2; a bouncer throws you about 2.7 up. Every level is proven by tools/solver.js.
window.Dangle = window.Dangle || {};

(function () {
  const world = (w, theme, levels) => levels.forEach(([name, build, extra], i) =>
    Dangle.Levels.register(Object.assign({ id: `w${w}-${i + 1}`, name, theme, build, thorns: w > 1 }, extra)));

  world(1, 'dunes', [
    ['Hands First', (s) => {
      s.coin(3.35, 4.7).start(-0.3, 4.3, 3.1).land(3.9, 4.3, 2.2).land(3.0, 5.2, 0.7).goal(7.5, 3.7, 3.5);
      s.peg(6.75, 3.0);
    }, { hints: ['move', 'grab'] }],
    ['Monkey Business', (s) => {
      s.coin(5.2, 2.2).start(-0.3, 4.4, 2.5).goal(8.4, 4.4, 2.6);
      s.peg(2.9, 3.4).peg(4.05, 3.05).peg(5.2, 3.3).peg(6.35, 3.0).peg(7.5, 3.3);
    }, { hints: ['swing', 'coin'] }],
    ['Up You Get', (s) => {
      s.coin(0.7, 2.5).start(-0.3, 5.0, 3.4).box(4.0, 4.0, 1.5, 0.45).box(1.6, 3.1, 1.5, 0.4).box(4.3, 2.2, 1.5, 0.4);
      s.goal(7.6, 2.4, 3.4).peg(6.7, 1.7);
    }, { hints: ['silly'] }],
    ['Hook, Line', (s) => {
      s.coin(5.15, 1.6).start(-0.3, 4.4, 2.3).goal(8.5, 4.2, 2.5);
      s.hook(3.6, 0.5, 2.6, 0.55, 3.2, 0).hook(6.7, 0.5, 2.6, 0.55, 3.2, 0.5);
    }, { hints: ['letgo'] }],
    ['The Long Swing', (s) => {
      s.coin(5.4, 3.9).start(-0.3, 3.4, 2.0).goal(8.7, 2.6, 2.3);
      s.hook(3.2, 0.2, 2.4, 0.6, 3.0, 0).box(4.9, 4.6, 1.0, 0.4).spikes(4.95, 4.6, 0.9).rope(5.4, 0, 2.6).hook(7.4, 0.1, 2.0, 0.5, 2.8, 0.25);
    }],
  ]);

  world(2, 'fair', [
    ['Round We Go', (s) => {
      s.coin(5.4, 1.2).start(-0.3, 4.4, 3.5).goal(7.5, 4.0, 3.5);
      s.wheel(5.4, 3.1, 1.35, 4, 0.13);
    }, { hints: ['wheel'] }],
    ['Change Partners', (s) => {
      s.coin(5.4, 1.9).chili(1.2, 3.6).start(-0.3, 4.6, 2.6).goal(8.5, 4.2, 2.5);
      s.wheel(3.9, 3.3, 1.15, 4, 0.14).wheel(6.9, 2.9, 1.15, 4, -0.14, 0.125);
    }, { hints: ['chili'] }],
    ['The Big One', (s) => {
      s.coin(2.6, 2.6).start(-0.3, 5.0, 3.2).goal(8.0, 1.9, 3.0);
      s.wheel(5.4, 2.9, 2.1, 6, 0.07).spikes(8.0, 3.2, 2.2, 'left');
    }],
    ['Mind Your Head', (s) => {
      s.coin(5.45, 4.3).start(-0.3, 3.4, 2.7).goal(8.3, 3.4, 2.7);
      s.box(3.4, 0, 3.9, 0.45).spikes(3.5, 0.45, 3.7, 'down').pit(4.4, 5.3, 1.9);
      s.wheel(4.2, 3.0, 0.95, 3, 0.2).wheel(6.7, 3.0, 0.95, 3, 0.2, 0.16);
    }],
    ['Teacup Trouble', (s) => {
      s.coin(3.0, 2.2).start(-0.3, 5.0, 2.2).goal(8.6, 1.8, 2.4);
      s.wheel(3.1, 4.0, 0.9, 3, 0.22).wheel(5.3, 3.1, 0.9, 3, -0.22).wheel(7.4, 2.2, 0.9, 3, 0.22);
    }],
  ]);

  world(3, 'canyon', [
    ['Careful Now', (s) => {
      s.coin(5.4, 2.9).chili(6.1, 3.2).start(-0.3, 4.3, 2.5).goal(8.5, 4.3, 2.5);
      s.crumble(2.8, 4.3, 1.0).crumble(4.2, 4.0, 1.0).crumble(5.6, 4.0, 1.0).crumble(7.0, 4.3, 1.0);
    }, { hints: ['crumble'] }],
    ['Loose Teeth', (s) => {
      s.coin(5.4, 4.6).start(-0.3, 4.4, 2.4).goal(8.5, 4.4, 2.5);
      s.crumble(2.8, 3.0, 0.4, 0.4).crumble(4.0, 2.8, 0.4, 0.4).peg(5.4, 3.0).crumble(6.4, 2.8, 0.4, 0.4).crumble(7.6, 3.0, 0.4, 0.4);
    }],
    ['Shaky Stairs', (s) => {
      s.coin(3.4, 2.4).start(-0.3, 5.1, 2.6).goal(8.4, 1.6, 2.6);
      s.crumble(2.9, 4.4, 1.0).crumble(4.3, 3.7, 1.0).box(5.7, 3.1, 0.9, 0.4).crumble(4.4, 2.2, 0.9).crumble(6.8, 2.3, 0.9);
      s.pit(2.9, 5.7, 5.2);
    }],
    ['Hourglass', (s) => {
      s.coin(3.4, 4.3).start(-0.3, 2.4, 2.6).goal(8.2, 3.6, 2.8);
      s.crumble(2.9, 2.4, 1.1).crumble(4.2, 3.3, 1.1).crumble(5.5, 4.2, 1.1).crumble(6.9, 4.4, 0.9);
      s.box(4.9, 0, 0.5, 2.3).spikes(4.95, 2.3, 0.4, 'down').spikes(4.9, 0.2, 2.1, 'left').spikes(5.4, 0.2, 2.1, 'right');
    }],
    ['The Last Bite', (s) => {
      s.coin(3.7, 1.9).chili(5.35, 3.0).start(-0.3, 4.6, 2.0).goal(8.9, 2.4, 2.1);
      s.crumble(2.3, 3.6, 0.45, 0.45).crumble(3.5, 3.0, 0.45, 0.45).rope(4.9, 0, 2.5).crumble(6.0, 3.6, 0.9).crumble(7.3, 2.9, 0.45, 1.6);
    }],
  ]);

  world(4, 'ice', [
    ['Cold Feet', (s) => {
      s.coin(5.0, 2.0).start(-0.3, 3.6, 2.4).goal(8.3, 4.2, 2.7);
      s.ice(2.5, 3.9, 2.2, 0.4).ice(5.5, 4.2, 2.0, 0.4).peg(5.0, 3.0);
    }, { hints: ['ice'] }],
    ['Icicle Row', (s) => {
      s.coin(5.4, 1.8).chili(1.1, 3.3).start(-0.3, 4.3, 2.4).goal(8.5, 4.3, 2.5);
      s.ice(2.75, 2.5, 0.4, 0.8).ice(4.0, 2.3, 0.4, 0.8).peg(5.4, 2.9).ice(6.4, 2.3, 0.4, 0.8).ice(7.6, 2.5, 0.4, 0.8);
    }],
    ['Ski Jump', (s) => {
      s.coin(5.2, 2.4).start(-0.3, 1.6, 1.7).goal(8.0, 4.3, 3.0);
      s.ice(1.15, 2.75, 4.0, 0.35, 0.52).ice(4.72, 3.6, 0.9, 0.35, -0.12);
      s.pit(6.1, 5.4, 1.2);
    }],
    ['Chimney', (s) => {
      s.coin(3.0, 1.2).start(2.6, 5.2, 4.2, 0.5).goal(7.4, 1.5, 3.6);
      s.ice(2.0, 0.4, 0.6, 5.3).ice(5.0, 2.4, 0.5, 1.8).box(2.6, 3.9, 0.7, 0.3).box(4.3, 3.0, 0.7, 0.3).box(2.6, 2.0, 0.7, 0.3).peg(5.4, 1.2).peg(6.5, 0.9);
    }],
    ['Black Ice', (s) => {
      s.coin(7.35, 2.6).start(-0.3, 4.4, 2.1).goal(8.7, 3.0, 2.3);
      s.ice(2.0, 4.7, 1.5, 0.35).ice(3.9, 2.9, 0.4, 0.9).hook(5.6, 0.2, 2.5, 0.55, 3.0).ice(6.9, 3.4, 0.9, 0.35).ice(7.7, 1.6, 0.4, 0.9);
      s.pit(3.8, 5.6, 4.6);
    }],
  ]);
})();
