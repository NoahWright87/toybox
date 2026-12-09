import { useEffect, useMemo, useRef, useState } from "react";
import { useWindowMenus } from "../../components/Window/useWindowMenus";
import type { MenuBarMenu } from "../../components/MenuBar/MenuBar";
import { fsStore } from "../../experiences/NsDoors97/filesystem/FileSystemStore";
import { STRINGS } from "../content/strings";
import { DEFAULT_TABLE } from "../content/tables";
import { TABLE_LIBRARY } from "../content/tables/library";
import { listTableFiles, readTableFile, type TableFile } from "../files/tableFiles";
import type { TableDef } from "../sim/table";
import { compileTable } from "../table/compile";
import { PinballGameView } from "./PinballGameView";
import type { PinballSession } from "./session";

interface PinballAppProps {
  readonly onQuit?: () => void;
  /** Open the table editor (the menu item is hidden without it). */
  readonly onOpenEditor?: () => void;
}

/** Built-in tables first, then the player's own from C:\Programs\Games\Pinball\Tables. */
const BUILT_IN = "builtin:nebula";

/** The Pinball game window: the game view plus its menus and table choice. */
export default function PinballApp({ onQuit, onOpenEditor }: PinballAppProps) {
  const sessionRef = useRef<PinballSession | null>(null);
  const [tableKey, setTableKey] = useState(BUILT_IN);
  const [files, setFiles] = useState<TableFile[]>(listTableFiles);
  const [error, setError] = useState<string | null>(null);

  // Keep the Table menu in step with files saved by the editor.
  useEffect(() => fsStore.subscribe(() => setFiles(listTableFiles())), []);

  const table = useMemo<TableDef>(() => {
    if (tableKey === BUILT_IN) return DEFAULT_TABLE;
    const result = readTableFile(tableKey);
    if (!result.ok) return DEFAULT_TABLE;
    return compileTable(result.doc, TABLE_LIBRARY);
  }, [tableKey]);

  const chooseTable = (key: string) => {
    if (key !== BUILT_IN) {
      const result = readTableFile(key);
      if (!result.ok) return setError(STRINGS.tableLoadFailed(result.error));
    }
    setError(null);
    setTableKey(key);
  };

  const menus = useMemo<MenuBarMenu[]>(
    () => [
      {
        label: STRINGS.menuGame,
        items: [
          { label: STRINGS.menuNewGame, onClick: () => sessionRef.current?.newGame() },
          { separator: true as const },
          { label: "Nebula", checked: tableKey === BUILT_IN, onClick: () => chooseTable(BUILT_IN) },
          ...files.map((f) => ({ label: f.name, checked: tableKey === f.id, onClick: () => chooseTable(f.id) })),
          ...(onOpenEditor ? [{ separator: true as const }, { label: STRINGS.menuTableEditor, onClick: onOpenEditor }] : []),
          ...(onQuit ? [{ separator: true as const }, { label: STRINGS.menuExit, onClick: onQuit }] : []),
        ],
      },
    ],
    [onQuit, onOpenEditor, files, tableKey],
  );
  useWindowMenus(menus);

  return (
    <>
      <PinballGameView key={tableKey} table={table} sessionRef={sessionRef} />
      {error && (
        <div className="pinball-app__error" onClick={() => setError(null)}>
          {error}
        </div>
      )}
    </>
  );
}
