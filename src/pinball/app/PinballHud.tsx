import { STRINGS } from "../content/strings";
import type { GameStatus } from "../sim/rules/game";

interface PinballHudProps {
  status: GameStatus | null;
  loaded: boolean;
  touchHints: boolean;
  /** Latest announcement ("SKILL SHOT!"), shown briefly. */
  message: { text: string; key: number } | null;
}

/** Status bar plus the overlays drawn over the table (loading, launch hint, messages, game over). */
export function PinballHud({ status, loaded, touchHints, message }: PinballHudProps) {
  const playing = status?.phase === "playing";
  return (
    <>
      <div className="pinball-app__bar">
        <span>{status ? STRINGS.ball(status.ballNumber, status.ballsPerGame) : ""}</span>
        <span className="pinball-app__score">{status ? STRINGS.score(status.score) : ""}</span>
        <span className="pinball-app__flags">
          {status && status.multiplier > 1 && <span className="pinball-app__flag">{STRINGS.multiplier(status.multiplier)}</span>}
          {status?.multiballActive && <span className="pinball-app__flag pinball-app__flag--multi">{STRINGS.multiballLit}</span>}
          {status?.ballSaveActive && <span className="pinball-app__flag pinball-app__flag--save">{STRINGS.ballSaveLit}</span>}
        </span>
      </div>
      {!loaded && <div className="pinball-app__center-msg">{STRINGS.loading}</div>}
      {loaded && message && (
        <div key={message.key} className="pinball-app__message">
          {message.text}
        </div>
      )}
      {loaded && playing && status?.ballOnPlunger && (
        <div className="pinball-app__hint">{touchHints ? STRINGS.launchHintTouch : STRINGS.launchHintKeys}</div>
      )}
      {loaded && status?.phase === "gameOver" && (
        <div className="pinball-app__center-msg pinball-app__center-msg--panel">
          <div>{STRINGS.gameOver}</div>
          <div className="pinball-app__final">{STRINGS.score(status.score)}</div>
          <div className="pinball-app__small">{STRINGS.playAgainKeys}</div>
        </div>
      )}
    </>
  );
}
