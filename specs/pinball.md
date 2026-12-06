# Pinball

A straight-on (top-down) pinball table with a camera that follows the ball. Runs in an
NS Doors 97 window (Start → Games → Pinball) and full-page at `/pinball`.

## Controls

| Action | Keyboard | Touch / mouse |
|---|---|---|
| Left flipper | Z, ←, Left Shift | Press the left half of the table |
| Right flipper | /, →, Right Shift, M | Press the right half of the table |
| Plunger | Hold Space / ↓ / Enter to pull back (full pull after 1 s), release to fire | Press on the plunger, drag down, let go |

- Both flippers can be held at once (two fingers on touch).
- Keys only act while the pinball window has focus.
- Launch strength scales with how far the plunger was pulled.

## Game flow

- A game is 3 balls. Each ball starts resting on the plunger; a blinking hint says how to launch.
- The ball sits still while the plunger is pulled back; the plunger strikes it on release.
  A weak launch rolls back onto the plunger and can be launched again.
- A ball that falls off the bottom drains. The next ball is served after 1 second.
- After the last ball: GAME OVER. Pulling the plunger starts a new game. Game → New Game
  restarts at any time.

## Camera

- The table fills the window width, but at least 620 mm of table height is always visible,
  so wide screens don't zoom in too far.
- The camera eases vertically to follow the lowest ball, never showing past the table ends.

## Physics guarantees

- The ball never passes through walls, posts or flippers, at any speed.
- The same table and the same inputs always produce the same game (deterministic).

## Architecture

See the Pinball section of `CLAUDE.md`. Code lives in `src/pinball/`.

## Related

- `specs/ns-doors-97.md`
