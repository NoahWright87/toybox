import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { DEFAULT_CAMERA } from "../content/camera";
import { DEFAULT_CONTROLS } from "../content/controls";
import { DEFAULT_RULES } from "../content/rules";
import { DEFAULT_CONFIG } from "../content/tuning";
import { PinballControls } from "../input/controls";
import type { ViewTransform } from "../input/types";
import type { GameStatus } from "../sim/rules/game";
import type { TableDef } from "../sim/table";
import { messageFor } from "./messages";
import { PinballHud } from "./PinballHud";
import { PinballSession } from "./session";
import "./PinballApp.css";

const MESSAGE_MS = 2000;

interface PinballGameViewProps {
  readonly table: TableDef;
  /** Receives the running session (for menus like New Game). */
  readonly sessionRef?: MutableRefObject<PinballSession | null>;
}

/**
 * Plays one table: wires input, the sim session and the (lazy-loaded) Phaser
 * renderer to a DOM element, and shows the HUD. Remount it to switch tables.
 */
export function PinballGameView({ table, sessionRef }: PinballGameViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<GameStatus | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);
  const [touchHints, setTouchHints] = useState(() => window.matchMedia?.("(pointer: coarse)").matches ?? false);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;

    let view: ViewTransform | null = null;
    const controls = new PinballControls(root, table.plunger, DEFAULT_CONTROLS, () => view);
    const session = new PinballSession(table, DEFAULT_CONFIG, DEFAULT_RULES, controls, randomSeed);
    if (sessionRef) sessionRef.current = session;
    const unsubscribe = session.subscribe(setStatus);
    let messageTimer: ReturnType<typeof setTimeout> | undefined;
    const unlisten = session.onEvents((events) => {
      const text = events.map(messageFor).filter((m): m is string => m !== null).pop();
      if (!text) return;
      setMessage({ text, key: Date.now() });
      clearTimeout(messageTimer);
      messageTimer = setTimeout(() => setMessage(null), MESSAGE_MS);
    });
    exposeForDevTools(session);

    let unmount: (() => void) | null = null;
    let cancelled = false;
    import("../render/phaser/mountPhaser").then(({ mountPhaser }) => {
      if (cancelled) return;
      unmount = mountPhaser(stage, {
        session,
        table,
        camera: DEFAULT_CAMERA,
        onView: (v) => {
          view = v;
        },
      });
      setLoaded(true);
    });
    root.focus({ preventScroll: true });

    return () => {
      cancelled = true;
      unmount?.();
      unsubscribe();
      unlisten();
      clearTimeout(messageTimer);
      controls.destroy();
      if (sessionRef) sessionRef.current = null;
    };
  }, [table, sessionRef]);

  return (
    <div ref={rootRef} className="pinball-app" tabIndex={0} onPointerDown={(e) => setTouchHints(e.pointerType === "touch")}>
      <div ref={stageRef} className="pinball-app__stage" />
      <PinballHud status={status} loaded={loaded} touchHints={touchHints} message={message} />
    </div>
  );
}

/** Each game gets a fresh seed so the skill-shot lane varies (the sim itself stays deterministic). */
const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

function exposeForDevTools(session: PinballSession): void {
  if (import.meta.env.DEV) (window as unknown as { __pinball?: PinballSession }).__pinball = session;
}
