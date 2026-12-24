// Run every automated check: node tools/check-all.js   (independent checks run side by side)
// physics stress tests, the playground's scripted player, level linter (+ its selftest), saves, level smoke, camera.
// NOT run: gap-bots, segment-bots, level-bot, coop-bots. They script the old inverted stick ("push away from the
// grip") and prove the 150 segment levels, all of which Phase 2 of the remake replaces.
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const checks = [
  ['physics stress tests', 'sim-test.js'],
  ['playground bot', 'playground-test.js'],
  ['level linter selftest', 'lint-levels.js', '--selftest'],
  ['level linter', 'lint-levels.js'],
  ['saves and unlock rules', 'progress-test.js'],
  ['level smoke test', 'level-smoke.js'],
  ['camera', 'camera-test.js'],
];
let failed = 0, next = 0, running = 0;
function start() {
  while (running < Math.max(1, Math.min(3, os.cpus().length - 1)) && next < checks.length) {
    const [name, file, ...args] = checks[next++];
    const t0 = Date.now();
    let out = '';
    running++;
    const p = spawn(process.execPath, [path.join(__dirname, file), ...args]);
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => {
      running--;
      if (code !== 0) failed++;
      console.log(`${code === 0 ? 'PASS' : 'FAIL'}  ${name.padEnd(24)} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      if (code !== 0) console.log(out.split('\n').filter((l) => /FAIL|error|EXCEPTION|Error/.test(l)).slice(0, 12).map((l) => '      ' + l).join('\n'));
      if (next < checks.length) start();
      else if (!running) { console.log(failed ? `${failed} check(s) failed` : 'everything passes'); process.exitCode = failed ? 1 : 0; }
    });
  }
}
start();
