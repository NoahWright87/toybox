import type { CameraConfig } from "../render/camera";

export const DEFAULT_CAMERA: CameraConfig = {
  minVisibleHeight: 620, // TUNE: mm of table always in view
  followRate: 6, // TUNE
  sideMargin: 8, // TUNE
};
