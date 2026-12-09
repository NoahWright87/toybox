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

## The Nebula table

A tall table (520 × 1500 mm, ~40% taller than a standard playfield):

- **Top:** four rollover lanes (S-T-A-R) feeding three pop bumpers.
- **Left:** an orbit lane with a spinner; two standup targets on its inner wall. One-way
  gates at both ends: shots go up it and round the top, but a ball coming round the top (every
  strong plunge) is turned into the playfield, and one falling back down the orbit rolls out
  toward the left inlane, never straight into the outlane.
- **Right:** a bank of three drop targets; a small upper flipper (right button) halfway up.
- **Bottom:** two slingshots, inlanes and outlanes with rollovers, a kickback in the left outlane.
- **Shooter lane:** a one-way gate at the top lets the ball out but not back in.
- **Ramp:** from a mouth in the middle of the field it climbs over the posts, sweeps across
  under the bumpers and drops the ball onto the upper flipper's guide. Balls on the ramp pass
  over everything below, and playfield balls roll underneath it. A weak shot rolls back out.
  The mouth sits where well-timed shots from either flipper cross (about a 50–65 ms window).

## Scoring and rules

| Action | Points (× multiplier) |
|---|---|
| Pop bumper | 100 |
| Slingshot kick | 30 |
| Standup target | 250 |
| Drop target / whole bank | 500 / 5,000 |
| Rollover, unlit / already lit | 500 / 100 |
| Lane group complete | 2,500 |
| Spinner half-turn | 50 |
| Kickback | 1,000 |
| Skill shot | 10,000 (not multiplied) |
| Ramp | 2,000 |
| Jackpot (ramp during multiball) | 25,000 (not multiplied) |

- **Lane groups** (top S-T-A-R, bottom in/outlanes): rolling over a lane lights it. Lighting a
  whole group raises the bonus multiplier (max 5×) and clears the lights. Pressing a flipper
  button shifts the lit lanes left/right (lane change).
- **Skill shot:** after each serve one top lane flashes. If the first top lane the ball reaches
  is the flashing one (within 3 s of launch), it pays the skill shot. Lane change moves it.
- **Drop targets:** clearing the bank arms the kickback and pops the targets back up 1.5 s later
  (once no ball is in the way).
- **Kickback:** armed at the start of a game. While lit, a ball entering the left outlane is
  fired back up; then it goes dark until the drop bank is cleared again.
- **Ball save:** for 10 s after a ball first leaves the shooter lane, every drain gives the
  ball back (relaunching a saved ball doesn't restart the timer). The HUD shows SAVE while
  it's lit. Plunging must never be what loses a ball.
- **Multiball:** three lamps at the ramp mouth count ramps. The third ramp starts multiball:
  two more balls are fired up the shooter lane, one at a time (a ball waiting on the plunger
  is fired first). Each ramp during multiball pays the jackpot. Multiball ends when one ball
  is left; losing multiball balls doesn't cost a ball. Balls bounce off each other.
- **End-of-ball bonus:** 100 per switch hit during the ball, × the multiplier. The multiplier
  resets each ball.
- The HUD shows ball number, score, multiplier and ball save; big moments pop a message
  (SKILL SHOT!, BALL SAVED!, KICKBACK LIT, …).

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
