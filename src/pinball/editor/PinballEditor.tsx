import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWindowMenus } from "../../components/Window/useWindowMenus";
import type { MenuBarMenu } from "../../components/MenuBar/MenuBar";
import { BLANK_DOC } from "../content/tables/blank";
import { TABLE_LIBRARY } from "../content/tables/library";
import { NEBULA_DOC } from "../content/tables/nebula";
import { readDraft, readTableFile, tableFileName, writeDraft, writeTableFile } from "../files/tableFiles";
import type { TableDoc } from "../table/doc";
import { compileTable } from "../table/compile";
import { validateTable } from "../table/validate";
import { deleteItems, deletePoint, duplicateItems, findItem, isPathItem, moveItems, replaceItem } from "./model/docOps";
import { commit, historyOf, preview, redo, undo, type History } from "./model/history";
import { TOOL_BUTTONS, toolId, type Tool } from "./model/tools";
import { OpenDialog } from "./panels/OpenDialog";
import { ItemPanel } from "./panels/ItemPanel";
import { TablePanel } from "./panels/TablePanel";
import { Toolbox } from "./panels/Toolbox";
import { PlayTest } from "./PlayTest";
import { EditorCanvas, type ActivePoint, type CanvasHandle } from "./view/EditorCanvas";
import { fitViewport, type Viewport } from "./view/viewport";
import { downloadJson, pickJsonFile } from "./jsonFiles";
import "./PinballEditor.css";

const GRID = 5;
const SELECT: Tool = { kind: "select" };

interface EditorProps {
  readonly onQuit?: () => void;
}

/** Start from the autosaved draft if there is one, else a copy of the blank table. */
function initialState() {
  const draft = readDraft();
  return {
    history: historyOf<TableDoc>(draft?.doc ?? BLANK_DOC),
    fileId: draft?.fileId ?? null,
    // "Saved" means unchanged since it was loaded or saved; a fresh table starts clean.
    savedDoc: !draft ? BLANK_DOC : draft.dirty ? null : draft.doc,
  };
}

/** The pinball table editor. */
export default function PinballEditor({ onQuit }: EditorProps) {
  const [init] = useState(initialState);
  const [history, setHistory] = useState<History<TableDoc>>(init.history);
  const [fileId, setFileId] = useState<string | null>(init.fileId);
  const [savedDoc, setSavedDoc] = useState<TableDoc | null>(init.savedDoc);
  const [selection, setSelection] = useState<string[]>([]);
  const [activePoint, setActivePoint] = useState<ActivePoint | null>(null);
  const [tool, setTool] = useState<Tool>(SELECT);
  const [snapOn, setSnapOn] = useState(true);
  const [viewport, setViewport] = useState<Viewport>({ x: 20, y: 20, scale: 0.5 });
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canvasRef = useRef<CanvasHandle>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const doc = history.present;
  const dirty = doc !== savedDoc;
  const validation = useMemo(() => validateTable(doc), [doc]);

  // Autosave the working table so a reload or rotation loses nothing.
  useEffect(() => writeDraft({ doc, fileId, dirty }), [doc, fileId, dirty]);

  const change = useCallback((next: TableDoc, from?: TableDoc) => setHistory((h) => commit(h, next, from ?? h.present)), []);
  const select = useCallback((ids: string[], point: ActivePoint | null = null) => {
    setSelection(ids);
    setActivePoint(point);
  }, []);

  const fit = useCallback(() => {
    const el = areaRef.current;
    if (el) setViewport(fitViewport(doc.width, doc.height, el.clientWidth, el.clientHeight));
  }, [doc.width, doc.height]);
  // Fit the table to the window once it has a size.
  useEffect(() => {
    requestAnimationFrame(fit);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice((n) => (n === text ? null : n)), 2500);
  };

  const loadDoc = (next: TableDoc, id: string | null) => {
    setHistory(historyOf(next));
    setFileId(id);
    setSavedDoc(next);
    select([]);
    setTool(SELECT);
    requestAnimationFrame(() => {
      const el = areaRef.current;
      if (el) setViewport(fitViewport(next.width, next.height, el.clientWidth, el.clientHeight));
    });
  };

  const confirmDiscard = () => !dirty || window.confirm("Discard unsaved changes to this table?");

  const actions = {
    newBlank: () => confirmDiscard() && loadDoc({ ...BLANK_DOC }, null),
    newFromNebula: () => confirmDiscard() && loadDoc({ ...NEBULA_DOC, id: "my-nebula", name: "My Nebula" }, null),
    open: () => setOpenDialog(true),
    save: () => {
      const id = writeTableFile(doc, fileId);
      setFileId(id);
      setSavedDoc(doc);
      say(`Saved ${tableFileName(id) ?? ""}`);
    },
    saveAs: () => {
      const name = window.prompt("Save table as:", doc.name);
      if (!name) return;
      const named = { ...doc, name, id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "table" };
      const id = writeTableFile(named, null);
      change(named);
      setFileId(id);
      setSavedDoc(named);
      say(`Saved ${tableFileName(id) ?? ""}`);
    },
    exportJson: () => downloadJson(`${doc.id}.table.json`, doc),
    importJson: async () => {
      const result = await pickJsonFile();
      if (!result) return;
      if (!result.ok) return say(`Can't import: ${result.error}`);
      if (confirmDiscard()) loadDoc(result.doc, null);
    },
    undo: () => setHistory(undo),
    redo: () => setHistory(redo),
    deleteSelection: () => {
      if (activePoint) {
        const item = findItem(doc, activePoint.itemId);
        if (item && isPathItem(item) && item.points.length > 2) {
          change(replaceItem(doc, deletePoint(item, activePoint.index)));
          setActivePoint(null);
          return;
        }
      }
      if (selection.length === 0) return;
      change(deleteItems(doc, new Set(selection)));
      select([]);
    },
    duplicate: () => {
      if (selection.length === 0) return;
      const result = duplicateItems(doc, new Set(selection));
      change(result.doc);
      select(result.ids);
    },
    selectAll: () => select(doc.items.map((i) => i.id)),
    play: () => {
      if (!validation.ok) return say(`Can't play yet: ${validation.error}`);
      setPlaying(true);
    },
  };

  const menus = useMemo<MenuBarMenu[]>(
    () => [
      {
        label: "File",
        items: [
          { label: "New Blank Table", onClick: actions.newBlank },
          { label: "New from Nebula", onClick: actions.newFromNebula },
          { label: "Open…", onClick: actions.open },
          { separator: true as const },
          { label: "Save        Ctrl+S", onClick: actions.save },
          { label: "Save As…", onClick: actions.saveAs },
          { separator: true as const },
          { label: "Export JSON…", onClick: actions.exportJson },
          { label: "Import JSON…", onClick: actions.importJson },
          ...(onQuit ? [{ separator: true as const }, { label: "Exit", onClick: onQuit }] : []),
        ],
      },
      {
        label: "Edit",
        items: [
          { label: "Undo        Ctrl+Z", onClick: actions.undo },
          { label: "Redo        Ctrl+Y", onClick: actions.redo },
          { separator: true as const },
          { label: "Duplicate   Ctrl+D", onClick: actions.duplicate },
          { label: "Delete      Del", onClick: actions.deleteSelection },
          { label: "Select All  Ctrl+A", onClick: actions.selectAll },
        ],
      },
      {
        label: "View",
        items: [
          { label: "Fit Table   0", onClick: fit },
          { label: `Snap to ${GRID} mm grid`, checked: snapOn, onClick: () => setSnapOn((s) => !s) },
        ],
      },
      { label: "Play", items: [{ label: "▶ Play-test   F5", onClick: actions.play }] },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc, fileId, selection, activePoint, snapOn, validation, dirty, onQuit],
  );
  const playMenus = useMemo<MenuBarMenu[]>(
    () => [{ label: "Play", items: [{ label: "◀ Back to editor   Esc", onClick: () => setPlaying(false) }] }],
    [],
  );
  useWindowMenus(playing ? playMenus : menus);

  // Keyboard shortcuts (only while the editor, not a text field, has focus).
  useEffect(() => {
    const el = rootRef.current;
    if (!el || playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (canvasRef.current?.handleKey(e)) return e.preventDefault();
      if (e.type !== "keydown") return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") (e.shiftKey ? actions.redo : actions.undo)();
      else if (mod && key === "y") actions.redo();
      else if (mod && key === "s") actions.save();
      else if (mod && key === "d") actions.duplicate();
      else if (mod && key === "a") actions.selectAll();
      else if (e.key === "Delete" || e.key === "Backspace") actions.deleteSelection();
      else if (e.key === "Escape") (tool.kind === "select" ? select([]) : setTool(SELECT));
      else if (e.key === "0") fit();
      else if (e.key === "F5") actions.play();
      else if (e.key.startsWith("Arrow") && selection.length > 0) {
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        change(moveItems(doc, new Set(selection), dx, dy));
      } else if (!mod) {
        const button = TOOL_BUTTONS.find((b) => b.key === e.key);
        if (!button) return;
        setTool(button.tool);
      } else return;
      e.preventDefault();
    };
    el.addEventListener("keydown", onKey);
    el.addEventListener("keyup", onKey);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("keyup", onKey);
    };
  });

  const selectedItem = selection.length === 1 ? findItem(doc, selection[0]) : undefined;
  const activeHint = TOOL_BUTTONS.find((b) => b.id === toolId(tool))?.hint ?? "";
  const title = `${doc.name}${dirty ? " *" : ""}${fileId ? "" : " (unsaved)"}`;

  if (playing) {
    return <PlayTest table={compileTable(doc, TABLE_LIBRARY)} onBack={() => setPlaying(false)} />;
  }

  return (
    <div ref={rootRef} className="pbe" tabIndex={0}>
      <Toolbox tool={tool} onTool={setTool} onPlay={actions.play} canPlay={validation.ok} />
      <div className="pbe__main">
        <div className="pbe__titlebar">
          <span>{title}</span>
          {notice && <span className="pbe__notice">{notice}</span>}
        </div>
        <div className="pbe__area" ref={areaRef} onPointerDown={() => rootRef.current?.focus({ preventScroll: true })}>
          <EditorCanvas
            ref={canvasRef}
            doc={doc}
            selection={selection}
            activePoint={activePoint}
            tool={tool}
            grid={snapOn ? GRID : null}
            viewport={viewport}
            setViewport={setViewport}
            onSelect={select}
            onPreview={(next) => setHistory((h) => preview(h, next))}
            onCommit={change}
            onToolDone={() => setTool(SELECT)}
            onCursor={setCursor}
          />
        </div>
        <div className="pbe__status">
          <span>{activeHint}</span>
          <span>{cursor ? `${Math.round(cursor.x)}, ${Math.round(cursor.y)} mm` : ""}</span>
        </div>
      </div>
      <div className="pbe__side">
        {selectedItem ? (
          <ItemPanel doc={doc} item={selectedItem} onChange={change} />
        ) : selection.length > 1 ? (
          <div className="pbe-panel">
            <div className="pbe-panel__title">{selection.length} items</div>
            <p className="pbe-panel__hint">Drag to move them together, arrow keys to nudge, Ctrl+D to duplicate, Delete to remove.</p>
          </div>
        ) : (
          <TablePanel doc={doc} validation={validation} onChange={change} />
        )}
      </div>
      {openDialog && (
        <OpenDialog
          onClose={() => setOpenDialog(false)}
          onOpen={(id) => {
            const result = readTableFile(id);
            if (!result.ok) return say(`Can't open: ${result.error}`);
            if (!confirmDiscard()) return;
            setOpenDialog(false);
            loadDoc(result.doc, id);
          }}
        />
      )}
    </div>
  );
}
