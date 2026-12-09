import * as Phaser from "phaser";
import { PALETTE } from "./palette";
import { TableScene, type TableSceneOptions } from "./TableScene";

/**
 * Start Phaser inside `parent`, filling it. The canvas is sized in device pixels
 * (CSS size × devicePixelRatio) so the table stays sharp on phones. Phaser's own
 * input is off: input/ handles keys and touches on the parent element instead.
 * Returns a function that tears everything down.
 */
export function mountPhaser(parent: HTMLElement, opts: Omit<TableSceneOptions, "pixelRatio">): () => void {
  const ratio = () => Math.min(window.devicePixelRatio || 1, 3);
  const cssSize = () => ({ w: Math.max(1, parent.clientWidth), h: Math.max(1, parent.clientHeight) });

  const { w, h } = cssSize();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: w * ratio(),
    height: h * ratio(),
    backgroundColor: PALETTE.backdrop,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE },
    render: { antialias: true },
    scene: [new TableScene({ ...opts, pixelRatio: ratio })],
  });

  if (import.meta.env.DEV) (window as unknown as { __phaser?: Phaser.Game }).__phaser = game;

  const fit = () => {
    const size = cssSize();
    game.scale.resize(size.w * ratio(), size.h * ratio());
    game.canvas.style.width = `${size.w}px`;
    game.canvas.style.height = `${size.h}px`;
  };
  game.events.once(Phaser.Core.Events.READY, fit);
  const observer = new ResizeObserver(fit);
  observer.observe(parent);

  return () => {
    observer.disconnect();
    game.destroy(true);
  };
}
