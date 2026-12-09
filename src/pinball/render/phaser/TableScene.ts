import * as Phaser from "phaser";
import type { PinballSession } from "../../app/session";
import type { ViewTransform } from "../../input/types";
import type { TableDef } from "../../sim/table";
import { followFrame, followTarget, viewTransform, type CameraConfig, type CameraFrame } from "../camera";
import { drawPlunger } from "./drawPlunger";
import { drawStaticTable } from "./drawTable";
import { DEPTH, drawRamps, RAMP_BALL_SCALE } from "./drawRamps";
import { ElementsView } from "./elementsView";
import { PLAYFIELD } from "../../sim/physics/layers";
import type { Ball } from "../../sim/physics/types";
import { ballTexture, flipperTexture, TEXELS_PER_MM } from "./placeholderTextures";

export interface TableSceneOptions {
  readonly session: PinballSession;
  readonly table: TableDef;
  readonly camera: CameraConfig;
  /** Device pixels per CSS pixel; the canvas is sized in device pixels. */
  readonly pixelRatio: () => number;
  /** Receives the CSS-pixel view transform each frame (touch input needs it). */
  readonly onView: (view: ViewTransform) => void;
}

/**
 * Draws the session's current game. Purely a view: it advances the session with
 * frame times and mirrors sim state into game objects, never mutating the sim.
 */
export class TableScene extends Phaser.Scene {
  private readonly balls = new Map<number, Phaser.GameObjects.Image>();
  private flippers: Phaser.GameObjects.Image[] = [];
  private plunger!: Phaser.GameObjects.Graphics;
  private elements!: ElementsView;
  private frame: CameraFrame | null = null;

  constructor(private readonly opts: TableSceneOptions) {
    super({ key: "table" });
  }

  create(): void {
    const { table } = this.opts;
    // The camera zooms and scrolls smoothly; snapping to whole pixels would jitter.
    this.cameras.main.setRoundPixels(false);
    drawStaticTable(this, table);
    this.elements = new ElementsView(this, table);
    drawRamps(this, this.opts.session.game.sim.state.ramps);
    this.plunger = this.add.graphics();
    this.flippers = table.flippers.map((def) => {
      const { key, originX } = flipperTexture(this, def);
      return this.add
        .image(def.pivot.x, def.pivot.y, key)
        .setOrigin(originX, 0.5)
        .setScale(1 / TEXELS_PER_MM)
        .setDepth(DEPTH.flippers);
    });
  }

  update(time: number, deltaMs: number): void {
    const events = this.opts.session.advance(deltaMs);
    const game = this.opts.session.game;
    const state = game.sim.state;
    this.elements.update(state, game.rulesState, events, time);

    state.flippers.forEach((f, i) => this.flippers[i]?.setRotation(f.angle));
    drawPlunger(this.plunger, state.plunger);
    this.syncBalls(state.balls);
    this.updateCamera(state.balls, deltaMs / 1000);
  }

  private syncBalls(balls: readonly Ball[]): void {
    const live = new Set<number>();
    for (const ball of balls) {
      live.add(ball.id);
      let sprite = this.balls.get(ball.id);
      if (!sprite) {
        sprite = this.add.image(0, 0, ballTexture(this, ball.radius));
        this.balls.set(ball.id, sprite);
      }
      const onRamp = ball.layer !== PLAYFIELD;
      sprite
        .setPosition(ball.pos.x, ball.pos.y)
        .setDepth(onRamp ? DEPTH.rampBall : DEPTH.playfieldBall)
        .setScale((onRamp ? RAMP_BALL_SCALE : 1) / TEXELS_PER_MM);
    }
    for (const [id, sprite] of this.balls) {
      if (!live.has(id)) {
        sprite.destroy();
        this.balls.delete(id);
      }
    }
  }

  private updateCamera(balls: readonly { pos: { x: number; y: number } }[], dt: number): void {
    const { table, camera, pixelRatio, onView } = this.opts;
    const view = { width: this.scale.width, height: this.scale.height };
    this.frame = followFrame(this.frame, followTarget(balls), view, table, camera, dt);
    const cam = this.cameras.main;
    cam.setZoom(this.frame.zoom);
    cam.centerOn(this.frame.center.x, this.frame.center.y);

    const ratio = pixelRatio();
    onView(
      viewTransform({
        zoom: this.frame.zoom / ratio,
        center: this.frame.center,
        viewWidth: view.width / ratio,
        viewHeight: view.height / ratio,
      }),
    );
  }
}
