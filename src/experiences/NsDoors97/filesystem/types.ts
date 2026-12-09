// Well-known folder IDs — stable across reloads, used for direct navigation
export const ROOT_ID          = "fs:root";
export const DESKTOP_ID       = "fs:desktop";
export const DUMPSTER_ID      = "fs:dumpster";
export const DOCUMENTS_ID     = "fs:documents";
export const PROGRAMS_ID      = "fs:programs";
export const GAMES_ID         = "fs:games";
export const ACC_ID           = "fs:accessories";
export const SYSTEM_ID        = "fs:system";
export const DOWNLOADS_ID     = "fs:downloads";
export const EGO_ID           = "fs:ego";
// Stable IDs for app-owned files that need reliable direct access
export const NS_ART_BACKUP_ID  = "fs:nsart-backup";
export const DH_SCORES_ID      = "fs:scores-dh";
export const TR_SCORES_ID      = "fs:scores-tr";
export const SYSTEM_INI_ID     = "fs:system-ini";
export const THEME_INI_ID      = "fs:theme-ini";
export const GOOBER_FOLDER_ID  = "fs:goober-dressup";
export const GOOBER_SPRITES_ID = "fs:goober-sprites";
export const CK_SCORES_ID      = "fs:scores-ck";
export const MJ_SCORES_ID      = "fs:scores-mj";
export const MJ_TILES_FOLDER_ID = "fs:mj-tiles";
export const MJ_STATE_ID        = "fs:mj-state";
export const JB_SCORES_ID      = "fs:scores-jb";
export const BB_SCORES_ID      = "fs:scores-bb";
export const JP_SCORES_ID      = "fs:scores-jp";
export const JP_STATE_ID       = "fs:jp-state";
export const JP_IMAGE_ID       = "fs:jp-custom-image";
export const SHMUP_FOLDER_ID   = "fs:shmup";
export const SHMUP_EXE_ID      = "fs:shmup-exe";
export const SHMUP_SPRITES_ID  = "fs:shmup-sprites";
export const SHMUP_SAVES_ID    = "fs:shmup-saves";
export const SHMUP_EDITOR_FOLDER_ID = "fs:shmup-editor";
export const SHMUP_EDITOR_EXE_ID    = "fs:shmup-editor-exe";
export const SHMUP_EDITOR_TILES_ID  = "fs:shmup-editor-tiles";
export const SHMUP_EDITOR_UNITS_ID = "fs:shmup-editor-units";
export const SHMUP_EDITOR_UNIT_DRAFT_ID = "fs:shmup-editor-unit-draft";
export const SHMUP_EDITOR_TILE_DRAFT_ID = "fs:shmup-editor-tile-draft";
export const SHMUP_EDITOR_LEVEL_ID  = "fs:shmup-editor-level";
export const PINBALL_FOLDER_ID        = "fs:pinball";
export const PINBALL_EXE_ID           = "fs:pinball-exe";
export const PINBALL_EDITOR_EXE_ID    = "fs:pinball-editor-exe";
export const PINBALL_TABLES_ID        = "fs:pinball-tables";
export const PINBALL_STATE_ID         = "fs:pinball-state";
export const PINBALL_EDITOR_DRAFT_ID  = "fs:pinball-editor-draft";

export type FSFileType =
  | "text" | "exe" | "bat" | "sys" | "scr" | "drv"
  | "tmp"  | "zip" | "bmp" | "png" | "ini" | "wav" | "dat" | "lnk";

export interface FSFile {
  id: string;
  kind: "file";
  name: string;
  parentId: string;
  createdAt: number;
  modifiedAt: number;
  fileType: FSFileType;
  content: string;
  mimeType: string;
  system: boolean;
  readonly: boolean;
  appId?: string;
}

export interface FSFolder {
  id: string;
  kind: "folder";
  name: string;
  parentId: string | null;
  createdAt: number;
  modifiedAt: number;
  system: boolean;
}

export interface FSShortcut {
  id: string;
  kind: "shortcut";
  name: string;
  parentId: string;
  createdAt: number;
  modifiedAt: number;
  system: boolean;
  targetAppId?: string;
  targetFilePath?: string;
}

export type FSNode = FSFile | FSFolder | FSShortcut;

export const FILE_TYPE_ICONS: Record<FSFileType | "folder" | "shortcut", string> = {
  folder:   "📁",
  shortcut: "🔗",
  text:     "📄",
  exe:      "⚙️",
  bat:      "📜",
  sys:      "🔧",
  scr:      "🖥️",
  drv:      "🔩",
  tmp:      "🗒️",
  zip:      "📦",
  bmp:      "🖼️",
  png:      "🖼️",
  ini:      "📋",
  wav:      "🎵",
  dat:      "💾",
  lnk:      "🔗",
};

export function getNodeIcon(node: FSNode): string {
  if (node.kind === "folder")   return FILE_TYPE_ICONS.folder;
  if (node.kind === "shortcut") return FILE_TYPE_ICONS.shortcut;
  return FILE_TYPE_ICONS[node.fileType] ?? "📄";
}
