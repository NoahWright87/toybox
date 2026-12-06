/** All player-facing pinball text. Placeholder copy until finalized. */
export const STRINGS = {
  title: "Pinball",
  ball: (n: number, of: number) => `BALL ${n}/${of}`,
  gameOver: "GAME OVER",
  playAgainKeys: "PULL PLUNGER TO PLAY AGAIN",
  loading: "LOADING…",
  launchHintTouch: "DRAG PLUNGER DOWN, LET GO",
  launchHintKeys: "HOLD SPACE, LET GO",
  menuGame: "Game",
  menuNewGame: "New Game",
  menuExit: "Exit",
  help: [
    "Space / ↓ — hold to pull the plunger, release to launch",
    "Z / ← / Left Shift — left flipper",
    "/ / → / Right Shift — right flipper",
    "Touch: tap the left or right half for that flipper",
    "Touch: drag the plunger down and let go to launch",
  ],
} as const;
