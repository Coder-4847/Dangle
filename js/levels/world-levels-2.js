// Worlds 5-8, five one-screen levels each. See world-levels-1.js for the handy numbers.
// Belts: positive speed runs clockwise (top to the right, right side down, bottom to the left, left side up).
window.Dangle = window.Dangle || {};

(function () {
  const world = (w, theme, levels) => levels.forEach(([name, build, extra], i) =>
    Dangle.Levels.register(Object.assign({ id: `w${w}-${i + 1}`, name, theme, build, thorns: w > 1 }, extra)));

  world(5, 'factory', [
    ['Clocking In', (s) => {
      s.coin(5.3, 4.95).start(-0.3, 4.3, 2.4).goal(8.5, 4.3, 2.5);
      s.belt(2.6, 4.3, 2.3, 150).belt(5.7, 4.3, 2.3, -110);
      s.pit(2.4, 5.6, 5.9);
    }, { hints: ['belt'] }],
    ['Under the Belt', (s) => {
      s.coin(2.9, 1.9).start(-0.3, 4.4, 2.6).goal(8.4, 4.4, 2.6);
      s.belt(2.8, 2.7, 5.2, -190).spikes(3.4, 2.7, 4.0);
      s.pit(3.6, 5.5, 3.4);
    }],
    ['Goods Lift', (s) => {
      s.coin(5.0, 4.2).chili(1.1, 3.9).start(-0.3, 5.0, 3.2).goal(7.8, 1.6, 3.2);
      s.belt(3.6, 1.5, 0.4, 170, 3.2).belt(5.9, 0.9, 0.4, -170, 2.6).pit(4.2, 5.4, 3.0);
    }],
    ['Wrong Way Round', (s) => {
      s.coin(5.4, 1.75).start(-0.3, 3.2, 2.2).goal(8.6, 3.2, 2.4);
      s.belt(2.4, 3.8, 1.7, -160).belt(4.6, 2.6, 1.6, 200).belt(6.6, 3.8, 1.7, -160);
      s.box(4.7, 0, 1.4, 0.9).spikes(4.8, 0.9, 1.2, 'down').pit(2.4, 5.6, 6.0);
    }],
    ['Assembly Line', (s) => {
      s.coin(5.2, 1.5).start(-0.3, 4.8, 2.0).goal(8.8, 1.9, 2.2);
      s.belt(2.4, 3.0, 0.4, 170, 2.0).hook(4.4, 0.2, 2.0, 0.5, 2.8).belt(5.5, 3.6, 1.5, 180).belt(7.6, 1.6, 0.4, 170, 2.6);
      s.pit(3.0, 5.6, 5.5);
    }],
  ]);

  world(6, 'sky', [
    ['Up, Up', (s) => {
      s.coin(3.0, 1.8).start(-0.3, 5.0, 4.4).goal(6.4, 1.9, 4.6, 0.5);
      s.balloon(4.6, 4.0, 0.5);
    }, { hints: ['balloon'] }],
    ['Party Line', (s) => {
      s.coin(3.9, 1.4).start(-0.3, 4.2, 2.2).goal(8.7, 3.6, 2.3);
      s.balloon(2.8, 3.4, 0.9).balloon(5.0, 3.4, 0.9).balloon(7.2, 3.4, 0.9);
    }],
    ['Needle Room', (s) => {
      s.coin(2.2, 2.3).start(-0.3, 5.2, 3.0).goal(8.2, 1.4, 2.8, 0.5);
      s.balloon(3.3, 4.4, 0.2);
      s.box(1.2, 2.9, 2.0, 0.4).spikes(1.25, 3.3, 1.9, 'down').box(5.2, 2.5, 5.7, 0.9).spikes(5.25, 3.4, 5.4, 'down').spikes(3.6, 0, 1.4, 'down').spikes(5.2, 2.6, 0.8, 'left');
    }],
    ['Windy Corner', (s) => {
      s.coin(3.35, 1.1).chili(4.85, 1.7).start(-0.3, 4.6, 2.3).goal(8.9, 2.2, 2.1);
      s.wind(2.6, 0.8, 1.5, 5.2).box(4.3, 2.4, 1.1, 0.4).balloon(6.3, 2.8, 0.7).pit(5.9, 4.8, 1.2);
    }],
    ['Cloud Nine', (s) => {
      s.coin(8.7, 3.6).start(-0.3, 5.0, 2.0).goal(4.0, 1.3, 2.6, 0.4);
      s.balloon(2.4, 4.2, 1.6).box(5.0, 3.4, 1.0, 0.4).bouncer(8.2, 5.2, 1.0).box(7.9, 5.2, 1.6, 0.4).balloon(9.6, 2.9, 0.4).slick(3.6, 1.7, 0.4, 2.0);
    }],
  ]);

  world(7, 'cove', [
    ['Boom', (s) => {
      s.coin(5.7, 1.6).start(-0.3, 4.4, 2.8).goal(7.6, 4.4, 3.4);
      s.cannon(2.0, 4.05, 1075, 54);
    }, { hints: ['cannon'] }],
    ['Take Aim', (s) => {
      s.coin(5.05, 1.0).start(-0.3, 4.6, 2.6).goal(7.3, 2.9, 2.5, 0.5);
      s.cannon(2.0, 4.25, 1080, 20, 85, 3.0).slick(4.8, 2.1, 0.5, 4.5).spikes(4.8, 2.1, 0.5);
    }, { hints: ['aim'] }],
    ['Pass the Parcel', (s) => {
      s.coin(5.8, 1.6).start(-0.3, 5.0, 2.4).goal(8.4, 1.7, 2.6);
      s.cannon(1.7, 4.65, 950, 60).box(5.2, 3.3, 1.2, 0.4).cannon(5.8, 2.95, 900, 35, 90, 2.6);
      s.spikes(8.4, 2.4, 2.4, 'left');
    }],
    ['Crow\'s Nest', (s) => {
      s.coin(5.6, 0.6).start(-0.3, 5.0, 2.4).goal(8.2, 3.4, 2.8);
      s.cannon(1.6, 4.65, 1120, 78).hook(4.0, 0, 1.6, 0.5, 2.8).peg(5.6, 1.4).hook(7.0, 0, 1.6, 0.5, 2.8, 0.5);
    }],
    ['Broadside', (s) => {
      s.coin(2.7, 1.7).start(-0.3, 5.1, 2.0).goal(8.3, 5.0, 2.7);
      s.cannon(1.3, 4.75, 1000, 60, 100, 2.6).box(1.9, 2.6, 1.6, 0.35).crumble(4.0, 2.4, 0.9).cannon(5.9, 2.9, 820, 0, 70, 2.4).box(5.4, 3.2, 1.0, 0.4);
      s.box(7.5, 2.6, 0.45, 1.3).spikes(7.5, 2.65, 1.2, 'left').spikes(7.5, 2.6, 0.45);
    }],
  ]);

  world(8, 'night', [
    ['All Aboard', (s) => {
      s.coin(5.4, 3.0).start(-0.3, 4.0, 2.4).goal(8.5, 4.0, 2.5);
      s.train(4.4, 1.7, 5, 2.9, 170);
    }, { hints: ['train'] }],
    ['Hangers On', (s) => {
      s.coin(5.5, 4.3).chili(1.1, 3.2).start(-0.3, 4.2, 2.6).goal(8.4, 4.2, 2.6);
      s.train(2.7, 1.0, 6, 2.5, 190).pit(4.2, 5.2, 2.6);
    }],
    ['Crossed Lines', (s) => {
      s.coin(9.7, 3.0).start(-0.3, 5.0, 2.3).goal(-0.3, 1.8, 2.3, 0.45);
      s.train(5.2, 1.6, 5, 3.0, 180).train(2.6, 1.3, 5, 2.9, -150, 0.3).box(8.6, 3.9, 2.4, 0.4).box(-0.3, 3.5, 2.1, 0.35).spikes(0, 3.5, 1.7);
    }],
    ['Rush Hour', (s) => {
      s.coin(6.2, 1.1).chili(1.0, 2.6).start(-0.3, 3.6, 2.0).goal(8.8, 2.2, 2.1);
      s.train(4.4, 1.2, 6, 2.5, 300).wheel(6.2, 2.7, 1.0, 3, 0.2).crumble(7.7, 2.6, 0.6);
      s.box(3.6, 0, 0.5, 2.4).spikes(3.6, 0.8, 1.5, 'left');
    }],
    ['The Big Finish', (s) => {
      s.coin(6.4, 1.2).start(-0.3, 5.1, 2.0).goal(8.5, 1.7, 2.5, 0.45);
      s.cannon(1.3, 4.75, 1050, 74).train(2.6, 1.2, 5, 3.0, 160).balloon(7.8, 4.2, 0.6).hook(4.4, 0, 1.3, 0.5, 2.6).crumble(6.0, 4.6, 1.0);
      s.box(8.5, 3.4, 2.5, 0.4).spikes(8.5, 3.8, 2.1, 'down');
    }],
  ]);
})();
