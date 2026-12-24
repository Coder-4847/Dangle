# Dangle

A 2D physics platformer for the browser: a blobby head with two stretchy arms. Grab, swing, heave and fling
yourself — and your friend — to the goal. Inspired by the *formula* of games like Heave Ho (a head, two arms,
grab-and-swing physics), but every name, character, sound and piece of art here is original.

One to four players on one screen: 40 handmade levels in 8 worlds, each world with its own toy. Every level can be
finished alone, and every level is sillier with friends. There are gold coins to collect, hats to unlock, a thieving bird, three party games,
and a poop button.

## Playing it

**Play in your browser:** https://coder-4847.github.io/Dangle/

Dangle is a fully static site: plain HTML, CSS and JavaScript, no build step, no server required, and no
internet connection needed once you have the files. There are two ways to run it:

- **Double-click `index.html`.** It opens straight in your browser and works completely offline. This is why
  the code uses classic `<script>` tags instead of ES modules — modules are blocked on the `file://` protocol.
- **Serve it locally** (needed only if you want the browser's dev tools network tab, or you're editing the
  code and don't want to fight cached JavaScript): `python tools/serve.py 8000`, then open
  `http://localhost:8000/`.

No installation, no `npm install`, no accounts. Progress (finished levels, best times, coins, outfits) is saved to your
browser's `localStorage`; if that's unavailable (private browsing, some embedded contexts), the game still
plays fine, it just can't remember your progress between visits, and Settings tells you so.

## Controls

| | Reach / swing | Left hand | Right hand | Poop | Be rude |
|---|---|---|---|---|---|
| Keys 1 | `W A S D` | `Q` | `E` | `Space` | `F` |
| Keys 2 | `I J K L` | `U` | `O` | `;` | `H` |
| Keys 3 | arrow keys | `,` | `.` | `/` | `M` |
| Mouse | the hands follow the pointer | left button | right button | wheel click | scroll |
| Gamepad (up to 4) | left stick | left bumper / trigger | right bumper / trigger | A or X | Y |

Hold a grab button to hold on; the stick always means "go this way". On your own, any of these works: move the
mouse and the hands follow it, press a direction key and the keys take over (`Q` `E` `Space` `F` work along with the mouse). With friends, each
person presses a grab button in the lobby (or clicks the empty card, for the mouse) to join on their own controls. Cheap keyboards can't register many keys at
once, so for three or more people gamepads are more comfortable.

`Esc` (or Start) pauses; hold `R` to start the level over. Settings has tap-to-grab, a helping hand (easier grabs),
screen shake, full screen, and separate volumes for sounds and music.

## Silly things

- **Poop** gives you a tiny hop, sticks to the ground, makes grips slip, and looks good on a friend's head. Eat a **chilli** first and it's a rocket.
- Every level hides a **gold coin**. Touch it and carry it to the finish. Coins unlock hats, glasses, faces and poop styles, picked in the lobby.
- A **bird** may come for the coin. Touch it, hit it with poop, or be rude to it.
- **Party games**: Coin Scramble, Basketball and Last One Hanging, for one to four players.

## Worlds

| # | World | Toy |
|---|---|---|
| 1 | Sunny Drop | Swinging hooks |
| 2 | Funfair | Spinning wheels |
| 3 | Crumble Canyon | Crumbling blocks |
| 4 | Brrr Mountain | Slippery ice |
| 5 | Gizmo Factory | Conveyor belts |
| 6 | Balloon Bay | Balloons |
| 7 | Cannon Cove | Cannons |
| 8 | Midnight Express | Moving trains |

Finish three levels in a world to open the next. Everybody has to be in the finish zone together. A star means nobody fell.

## Project layout

```
index.html  css/style.css        entry point and styling
js/lib/matter.min.js             vendored physics engine (offline, no CDN)
fonts/                           Lilita One and Fredoka (SIL Open Font License)
js/config.js                     every tunable number in the game, in one place
js/core/                         loop, input, camera, characters, save data, unlocks, audio, music
js/physics/                      the player, grabbing, world geometry, level rules, toys, silly things, party games
js/levels/                       level format, the 40 levels and the party arenas
js/render/                       backdrops, ground, toys, characters, particles
js/ui/                           menus, screens, HUD
js/dev/                          physics stress-test harness (?stress=1)
tools/                           Node scripts that check the game without a browser (see below)
docs/MASTER_PROMPT.md            the full design brief this project was built from
```

## For developers

There's no build step and nothing to install, but there is a battery of offline checks. From the project
folder, with Node installed:

```bash
node tools/check-all.js          # runs everything below and more; must print "everything passes"
node tools/sim-test.js           # physics stress tests (grabbing, swinging, chains, tunneling, low frame rate...)
node tools/solver.js --check     # replays a saved solution of every level, played by one player
node tools/silly-test.js         # poop, coins, the bird, party games
node tools/lint-levels.js        # spawns, finish zones, spikes and toys are where they should be
node tools/level-smoke.js        # every level with 1-4 players: dying, coming back, finishing, unloading
```

In the browser, `?dev=1` unlocks everything and adds a debug overlay (backtick toggles it), a live tuning panel,
`L` to skip to the next level and `R` to restart. `?level=w3-2&players=3` jumps straight into a level, and
`?stress=1` opens the physics stress-test table.

After changing a level or the physics, `node tools/solver.js <level>` plays it until it finds a way to the finish.
`node tools/level-sheet.js out.png w3` draws a world's levels with their solutions.

`docs/MASTER_PROMPT.md` is the original design specification (since remade), and `PROGRESS.md` is a running log of what was
built in each development phase and why particular numbers were chosen.

## Credits

Built by Claude Code (Anthropic) working with Ettan Bansal, following the design brief in
`docs/MASTER_PROMPT.md`. Inspired by the formula of Heave Ho (Le Cartel Studio) — no assets, names, art,
music or characters from that game are used; everything here is original.
