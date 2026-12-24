# Dangle: handoff for a fresh session

Read `CLAUDE.md` (rules, folder map) and the top of `PROGRESS.md` (remake plan + what each phase did). Everything below "Phase 0" in PROGRESS.md
is history of the old 150-level game.

- **State**: all three remake phases are done and live (`main`, mirrored to `gh-pages`): https://coder-4847.github.io/Dangle/
- **Next**: nothing planned. Wait for the user's feedback from playing (likely: difficulty, sound balance, party game balance).
- **Originality**: Heave Ho's formula only. No names, art, sounds or characters from it. `reference/` stays out of git.
- **Gotchas**: must work from file:// (no fetch, no modules). `W.level.events` is drained once per frame by Fx, Splat, Audio and HudParty. Never write physics
  from render code. Changing physics or a level can invalidate `tools/solutions.json`: re-solve, then `--check`. Headless Chromium has no GPU, so
  its frame times are far worse than a real computer's.
- **Dev**: `?dev=1`, `?level=w3-2&players=3`, `?theme=night`, `?stress=1`; `Dangle.debug` in the console.
