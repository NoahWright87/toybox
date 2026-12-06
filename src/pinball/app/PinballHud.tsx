import { STRINGS } from "../content/strings";
import type { GameStatus } from "../sim/rules/game";

interface PinballHudProps {
  status: GameStatus | null;
  loaded: boolean;
  touchHints: boolean;
}

/** Status bar plus the overlays drawn over the table (loading, launch hint, game over). */
export function PinballHud({ status, loaded, touchHints }: PinballHudProps) {
  const playing = status?.phase === "playing";
  return (
    <>
      <div className="pinball-app__bar">
        <span>{status ? STRINGS.ball(status.ballNumber, status.ballsPerGame) : ""}</span>
      </div>
      {!loaded && <div className="pinball-app__center-msg">{STRINGS.loading}</div>}
      {loaded && playing && status?.ballOnPlunger && (
        <div className="pinball-app__hint">{touchHints ? STRINGS.launchHintTouch : STRINGS.launchHintKeys}</div>
      )}
      {loaded && status?.phase === "gameOver" && (
        <div className="pinball-app__center-msg pinball-app__center-msg--panel">
          <div>{STRINGS.gameOver}</div>
          <div className="pinball-app__small">{STRINGS.playAgainKeys}</div>
        </div>
      )}
    </>
  );
}
