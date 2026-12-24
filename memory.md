# Dangle: handoff for a fresh session

Read `CLAUDE.md` (rules, folder map) and the top of `PROGRESS.md` (remake plan + what each phase did). Everything below "Phase 0" in PROGRESS.md
is history of the old 150-level game.

- **State**: remake Phases 1 and 2 are done on the working branch. The live site (`main`, mirrored to `gh-pages`) still has the old game.
- **Next**: remake Phase 3, only when the user says so: poop button (squishy physics poop, sound, small upward boost, splats friends, slippery,
  cooldown, chili = rocket), golden coin per level that unlocks hats / glasses / faces / poop styles, a bird that steals the coin, party
  minigames (Coin Scramble, Basketball, Last One Hanging), taunt button, end-of-level awards, slow-motion close finishes, music and new
  sounds, full QA, then push to `main`, check the live site and send the link.
- **Originality**: Heave Ho's formula only. No names, art, sounds or characters from it. `reference/` stays out of git.
- **Gotchas**: must work from file:// (no fetch, no modules). `W.level.events` is drained once per frame by Fx, Splat and Audio. Never write physics
  from render code. Changing physics or a level can invalidate `tools/solutions.json`: re-solve, then `--check`. Headless Chromium has no GPU, so
  its frame times are far worse than a real computer's.
- **Dev**: `?dev=1`, `?level=w3-2&players=3`, `?theme=night`, `?stress=1`; `Dangle.debug` in the console.
