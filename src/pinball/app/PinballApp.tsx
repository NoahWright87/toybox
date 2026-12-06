import { useEffect, useMemo, useRef, useState } from "react";
import { useWindowMenus } from "../../components/Window/useWindowMenus";
import type { MenuBarMenu } from "../../components/MenuBar/MenuBar";
import { DEFAULT_CAMERA } from "../content/camera";
import { DEFAULT_CONTROLS } from "../content/controls";
import { DEFAULT_RULES } from "../content/rules";
import { STRINGS } from "../content/strings";
import { DEFAULT_TABLE } from "../content/tables";
import { DEFAULT_CONFIG } from "../content/tuning";
import { PinballControls } from "../input/controls";
import type { ViewTransform } from "../input/types";
import type { GameStatus } from "../sim/rules/game";
import { messageFor } from "./messages";
import { PinballHud } from "./PinballHud";
import { PinballSession } from "./session";
import "./PinballApp.css";

const MESSAGE_MS = 2000;

interface PinballAppProps {
  onQuit?: () => void;
}

/**
 * Hosts a pinball session: wires input, the sim session and the (lazy-loaded)
 * Phaser renderer to a DOM element, and shows the HUD and window menus.
 */
export default function PinballApp({ onQuit }: PinballAppProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<PinballSession | null>(null);
  const [status, setStatus] = useState<GameStatus | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);
  const [touchHints, setTouchHints] = useState(() => window.matchMedia?.("(pointer: coarse)").matches ?? false);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;

    let view: ViewTransform | null = null;
    const controls = new PinballControls(root, DEFAULT_TABLE.plunger, DEFAULT_CONTROLS, () => view);
    const session = new PinballSession(DEFAULT_TABLE, DEFAULT_CONFIG, DEFAULT_RULES, controls, randomSeed);
    sessionRef.current = session;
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
        table: DEFAULT_TABLE,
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
      sessionRef.current = null;
    };
  }, []);

  const menus = useMemo<MenuBarMenu[]>(
    () => [
      {
        label: STRINGS.menuGame,
        items: [
          {
            label: STRINGS.menuNewGame,
            onClick: () => {
              sessionRef.current?.newGame();
              rootRef.current?.focus({ preventScroll: true });
            },
          },
          ...(onQuit ? [{ separator: true as const }, { label: STRINGS.menuExit, onClick: onQuit }] : []),
        ],
      },
    ],
    [onQuit],
  );
  useWindowMenus(menus);

  return (
    <div
      ref={rootRef}
      className="pinball-app"
      tabIndex={0}
      onPointerDown={(e) => setTouchHints(e.pointerType === "touch")}
    >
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
