// All tunable numbers live here. Physics values are starting points (see docs/MASTER_PROMPT.md 5.2-5.3).
// Units: pixels, seconds, masses in Matter units. Accelerations are px/s^2.
window.Dangle = window.Dangle || {};

Dangle.config = {
  BG_COLOR: '#fdf0dc',

  // --- Loop / solver ---
  STEP: 1 / 120,            // fixed physics timestep (s)
  MAX_STEPS_PER_FRAME: 5,   // spiral-of-death guard
  MAX_FRAME_DT: 0.1,        // clamp huge frame gaps (tab switch, breakpoints)
  POS_ITERATIONS: 10,
  VEL_ITERATIONS: 8,
  CONSTRAINT_ITERATIONS: 8, // chains of players/ropes need this to stay stiff
  LIMIT_PASSES: 2,          // passes of the post-step arm safety net
  LIMIT_SLOP: 3,            // px of arm over-stretch the solver may leave before the safety net acts

  // --- World ---
  GRAVITY: 1000,            // px/s^2
  KILL_Y: 1500,             // falling past this respawns the player
  WORLD_LIMIT: 6000,        // |x| or |y| beyond this = out of bounds

  // --- Player body (level distances should be expressed relative to REACH) ---
  HEAD_RADIUS: 20,
  HAND_RADIUS: 10,
  REACH: 150,               // full-stick arm length (levels scale with it)
  HEAD_MASS: 6,
  HAND_MASS: 1,             // light hands reach fast; spring stays stable (hand omega*dt ~0.33)
  HEAD_GRIP: 1.2,           // head friction on floors, in g (walls are frictionless for players)
  HEAD_STICK: 3,            // g while (almost) still: flicking your arms doesn't shove you around
  HEAD_STICK_SPEED: 70,     // px/s
  HEAD_GRIP_PULLING: 0.12,  // share of that friction left while a gripping arm drags the head along
  HAND_GRIP: 2.5,           // hand friction on floors, in g: pushing on the floor doesn't skate
  HAND_GRIP_AIMED: 0.3,     // ...but a reaching hand skims over the ground instead of snagging
  SLICK_GRIP_SCALE: 0.08,   // ice / slick surfaces keep this fraction of the grip
  HEAD_AIR_DRAG: 0.0012,    // low: swings and flings carry
  HAND_AIR_DRAG: 0.012,     // the hands carry most of a swing's air drag
  TILT_PER_SPEED: 0.0007,   // cosmetic face lean (rad per px/s of sideways speed)
  TILT_MAX: 0.45,

  // --- Free arms (vector spring between head and hand): the hand flies to where the stick points ---
  ARM_FREQ: 17,             // rad/s stiffness of the aim spring
  ARM_DAMP: 0.43,           // in head units; ~0.9 of critical for the light hand, so reaches are snappy
  FREE_ARM_CAP: 1.6,        // max pull of a reaching arm through open air (head weights)
  BLOCKED_ARM_CAP: 0.4,     // ...and pushing down on something it touches: two pushing hands can't lift the head
  RELAX_CAP: 0.3,           // free arm pull at neutral stick, in head weights
  ARM_SPREAD: 0.13,         // radians two free hands fan apart around the aim
  ARM_RELAX: 0.12,          // stiffness multiplier when the stick is neutral (arms dangle)
  ARM_RELAX_X: 30,          // relaxed hand offset from the head (px)
  ARM_RELAX_Y: 34,
  ARM_MAX_STRETCH: 1.2,     // hard limit, as a multiple of REACH
  SLIP_STRETCH: 1.1,        // a free hand pulled this far out (x REACH) slips off whatever it is hooked over

  // --- Gripping arms: the BODY goes where the stick points, relative to the grip ---
  PULL_UP_CAP: 2.15,        // g, stick up: one arm lifts you (hanging weight is 1.33 g)
  PULL_SIDE_CAP: 0.95,      // g, stick sideways: swings and pumps, but can't hold you out level
  PULL_LEVEL_CAP: 1.9,      // g, sideways when the grip is level or below: crawling, hauling in, vaulting
  CRAWL_SPEED: 430,         // px/s a hand-over-hand crawl along the ground tops out at
  PULL_UP_SPEED: 520,       // px/s an up-pull tops out at
  PULL_SIDE_SPEED: 700,     // px/s a side-pull tops out at (swinging downhill can still go faster)
  PULL_DOWN_CAP: 0.7,       // g, stick down: extra weight at the bottom of a swing
  PULL_TWO_HANDS: 0.6,      // each arm's share when both hands grip
  PULL_UP_REACH: 0.62,      // how far above the grip an up-pull carries the head (x REACH)
  PULL_SIDE_REACH: 1.1,     // how far beside the grip a side-pull carries it
  PULL_FREQ: 14,            // rad/s: how sharply the pull eases off near that point
  PULL_DAMP: 0.45,
  PULL_BRAKE: 0.3,          // share of the cap an arm may brake with once past that point
  HEAVE_CAP: 2.4,           // g an anchored arm can lift or throw a friend (or crate) with

  // --- Flings: letting go of a fast swing while steering along it ---
  FLING_MIN_SPEED: 380,     // px/s
  FLING_BOOST: 1.14,        // speed multiplier for a well-timed release
  FLING_MIN_HOLD: 0.18,     // s the grip must have lasted (no boosts from mashing)
  AIR_REACTION: 0.35,       // share of a reach's sideways kick that the head feels in free flight
  AIR_STEER: 130,           // px/s^2 of sideways steering in free flight
  AIM_DEADZONE: 0.18,

  // --- Grab ---
  GRAB_TOLERANCE: 13,       // px beyond the hand radius that still counts as touching
  GRAB_TOLERANCE_ASSIST: 24,
  GRAB_BUFFER: 0.12,        // s: pressing just before contact still grabs
  GRAB_COYOTE: 0.12,        // s: contact that was just lost still grabs
  PIN_STIFFNESS: 1,
  GRAB_REEL: 900,           // px/s a fresh grip reels the hand onto its anchor (no snap)
  TOGGLE_GRAB: false,       // tap to grab, tap to release
  ASSIST: false,            // bigger grab tolerance

  CRATE_FRICTION: 0.06,     // Matter friction (per-iteration, warm-started: strong). 0.06 = draggable

  // --- Safety clamps (px/s) ---
  MAX_HEAD_SPEED: 2200,
  MAX_HAND_SPEED: 2400,     // < (24px wall + hand diameter)/2 per step: can't tunnel

  // --- Levels (Phase 3) ---
  RESPAWN_DELAY_SOLO: 0.6,  // s between a death and coming back
  RESPAWN_DELAY_COOP: 0.9,
  TRAMPOLINE_LAUNCH: 900,   // px/s upward on a fresh bounce (apex ~3.1 REACH)
  TRAMPOLINE_KEEP: 0.9,     // fraction of landing speed kept when it is faster than the launch
  WIND_LIFT: 1.15,          // default wind column lift, in g (net 0.15 g: a gentle float)
  WIND_DRAG: 1.5,           // 1/s turbulence inside a wind column: floats settle (top speed ~100 px/s), no bobbing
  KILL_DEPTH: 420,          // px below the lowest floor where falling players respawn
  GOAL_HOLD: 0.45,          // s everybody must be in the finish zone together

  // --- Toys (js/physics/toys.js) ---
  ICE_HOLD: 1.0,            // s a grip on ice lasts
  ICE_NUMB: 0.3,            // s before that hand can grab again
  CRUMBLE_TIME: 0.9,        // s a touched block holds before it gives way
  CRUMBLE_BACK: 2.6,        // s until it grows back
  BALLOON_R: 30,
  BALLOON_RISE: 125,        // px/s
  BALLOON_DRIFT: 130,       // px/s the stick can steer it sideways
  BALLOON_HOME: 170,        // px/s it floats back when let go
  BALLOON_LIFE: 5,          // s of being held before it pops
  BALLOON_BACK: 1.6,
  CANNON_CATCH: 48,         // px from the breech that loads you
  CANNON_LEN: 62,
  CANNON_FUSE: 0.7,         // s before a fixed cannon fires
  CANNON_WAIT: 3.2,         // s before a sweeping one fires on its own

  // --- Being silly (js/physics/silly.js) ---
  POOP_R: 15,
  POOP_COOLDOWN: 1.1,       // s
  POOP_BOOST: 185,          // px/s of upward hop (17 px high: a nudge, not a jetpack)
  POOP_LIFE: 14,            // s one stays on the ground
  POOP_HAT: 5,              // s one stays on your head
  POOP_HOLD: 0.45,          // s a grip on a pooped-on spot lasts
  ROCKET_SPEED: 1050,       // px/s after a chilli
  ROCKET_TIME: 0.55,        // s of flames (looks only)
  CHILI_BACK: 7,            // s until it grows back
  TAUNT_TIME: 1.3,
  TAUNT_SCARE: 430,         // px within which a taunt scares the bird
  COIN_R: 24,
  BIRD_FIRST: 14,           // s into a level before it can show up
  BIRD_AGAIN: 26,
  BIRD_SPEED: 230,          // px/s
  BIRD_KEEP: 11,            // s it shows off with the coin before flying away
  PARTY_READY: 3,           // s of countdown before a party game
  SLOWMO: 0.3,              // game speed during a close finish...
  SLOWMO_TIME: 0.9,         // ...and for how long (real seconds)

  // --- Stage: one level = one screen ---
  STAGE_W: 1600, STAGE_H: 900,

  // --- Audio (Phase 10): synthesized Web Audio SFX, no files (js/core/audio.js). ---
  AUDIO_MASTER_TRIM: 0.85,     // overall headroom below the volume slider's 100%, so stacked sounds don't clip
  AUDIO_CREAK_STRETCH: 0.88,   // arm stretch fraction (of max) above which a held grip creaks
  AUDIO_CREAK_COOLDOWN: 1.3,   // s between creak sounds per player, however long the grip is held

  // --- Look ---
  SCREEN_SHAKE: true,       // subtle shake on big impacts (a Settings toggle in Phase 5)

  // --- Camera ---
  CAM_MIN_W: 1600,          // world units always visible horizontally
  CAM_MIN_H: 900,
  CAM_MAX_W: 2200,          // co-op zoom-out limit; beyond it an arrow points at the player
  CAM_MAX_H: 1250,
  CAM_MARGIN: 260,
  CAM_SMOOTH: 6,            // 1/s follow speed
  CAM_LOOKAHEAD: 170,       // px the view leads the players' motion
  CAM_LOOK_SMOOTH: 2.2,     // 1/s lookahead response (slow so it doesn't jitter)
  CAM_INTRO_HOLD: 0.7,      // s the intro rests on the goal
  CAM_INTRO_PAN: 1.8,       // s the intro takes to glide back to the players
};
