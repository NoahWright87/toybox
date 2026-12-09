import { fsStore } from "../../experiences/NsDoors97/filesystem/FileSystemStore";
import { PINBALL_EDITOR_DRAFT_ID, PINBALL_TABLES_ID } from "../../experiences/NsDoors97/filesystem/types";
import type { TableDoc } from "../table/doc";
import { validateTable, type ValidationResult } from "../table/validate";

/**
 * Pinball tables saved in the Doors file system as C:\Programs\Games\Pinball\Tables\*.TBL
 * (plain table-document JSON, so they can be opened, copied and hand-edited).
 */

export interface TableFile {
  readonly id: string;
  readonly name: string;
}

const EXT = ".TBL";

export function listTableFiles(): TableFile[] {
  return fsStore
    .getChildren(PINBALL_TABLES_ID)
    .filter((n) => n.kind === "file" && n.name.toUpperCase().endsWith(EXT))
    .map((n) => ({ id: n.id, name: n.name.slice(0, -EXT.length) }));
}

export function readTableFile(id: string): ValidationResult {
  const content = fsStore.getFile(id)?.content;
  if (!content) return { ok: false, error: "The file is empty or missing." };
  try {
    return validateTable(JSON.parse(content));
  } catch {
    return { ok: false, error: "The file isn't valid JSON." };
  }
}

const fileName = (name: string) => `${name.replace(/[\\/:*?"<>|]/g, "").trim() || "Untitled"}${EXT}`;

/** Save `doc` to an existing file, or a new file named after the table. Returns the file id. */
export function writeTableFile(doc: TableDoc, existingId?: string | null): string {
  const json = JSON.stringify(doc, null, 2);
  if (existingId && fsStore.getFile(existingId)) {
    fsStore.writeFile(existingId, json);
    return existingId;
  }
  let name = fileName(doc.name);
  for (let n = 2; fsStore.findChild(PINBALL_TABLES_ID, name); n++) name = fileName(`${doc.name} ${n}`);
  return fsStore.createFile(PINBALL_TABLES_ID, name, { fileType: "dat", appId: "pinball-editor", content: json }).id;
}

export const tableFileName = (id: string): string | null => fsStore.getNode(id)?.name ?? null;

// ── Editor draft: the table being edited, so a reload loses nothing ─────────

export interface Draft {
  readonly doc: TableDoc;
  /** The .TBL file it came from / was last saved to, if any. */
  readonly fileId: string | null;
  /** Whether it has changes not yet saved to that file. */
  readonly dirty: boolean;
}

export function readDraft(): Draft | null {
  const content = fsStore.getFile(PINBALL_EDITOR_DRAFT_ID)?.content;
  if (!content) return null;
  try {
    const raw = JSON.parse(content) as { doc?: unknown; fileId?: unknown; dirty?: unknown };
    const result = validateTable(raw.doc);
    if (!result.ok) return null;
    return { doc: result.doc, fileId: typeof raw.fileId === "string" ? raw.fileId : null, dirty: raw.dirty === true };
  } catch {
    return null;
  }
}

export function writeDraft(draft: Draft): void {
  fsStore.writeFile(PINBALL_EDITOR_DRAFT_ID, JSON.stringify(draft));
}
