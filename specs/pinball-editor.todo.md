# Pinball Table Editor — Roadmap

Lets the player (and the product owner) build pinball tables in the browser and play them.

## Decisions (from the product owner)

- **Desktop first.** Mouse + keyboard is the main target; phones can make small tweaks.
- **Smooth curves.** Click points to lay a path; it becomes a smooth curve through them.
  Any point can be switched to a sharp corner. Drag points to reshape.
- **Play-test button** runs the table in the real game, inside the editor.
- **Tables are Doors files** in `C:\Games\Pinball\`, and Pinball can load them.
- **Ghost-ball preview** on the real sim (trails match the game exactly).
- **Export** a table as JSON to commit it to the repo as an official table.
- **New table** from a blank template (walls, shooter lane, flippers, drain) or a copy of Nebula.

## Architecture

- `src/pinball/table/` (pure TS, purity-tested): the **table document** format (`TableDoc`,
  plain JSON) and `compileTable(doc) → TableDef`. One format for editor, Doors files,
  export and official tables.
- Official tables are `content/tables/*.table.json` documents.
- `src/pinball/editor/`: the editor UI (React + SVG). Edits a `TableDoc`; never touches the sim.
- Play-test and ghost balls compile the doc and run the same sim as the game.

## Phases

### E1 — Table document format ✅
- [x] `TableDoc` covers everything Nebula uses: curved/straight walls with corners, one-way
      gates, posts, bumpers, slingshots, standups, drop banks, rollovers (+ lane groups),
      spinners, kickbacks, flippers, ramps, plunger, rules links.
- [x] `compileTable` produces a `TableDef`; Nebula is a `.table.json` and passes every
      existing table test (launch safety, dead spots, ramp reachability via sim).
- [x] Round-trip and validation tests (bad docs are rejected with a reason, not a crash).

### E2 — Editor shell ✅
- Route `/pinball-editor`; Doors Start → Game Dev → Pinball Editor; Pinball Game menu →
  "Table Editor…".
- SVG canvas: pan/zoom, grid + snap, select/move, multi-select, undo/redo, delete, duplicate.
- Path tool: click to add points, double-click / Enter to finish, Esc to cancel; drag points;
  click a point to toggle corner/smooth; click a segment to insert a point.
- Element palette for every item type; properties panel.

### E3 — Files ✅
- Save / Save As / Open in `C:\Games\Pinball\*.TBL` via `fsStore`.
- New: blank template or copy of Nebula.
- Export JSON (download) / Import JSON.
- Pinball: Game → Table lists Nebula plus the player's tables.

### E4 — Play-test ✅
- Play button runs the current doc in the real game inside the editor; Esc returns.

### E5 — Ghost-ball preview
- Live trails from the real sim in a Web Worker, aimed at the selected element.

## Also owed (repo rule)

- Pinball must persist an in-progress game to `fsStore` (score, ball number, rules state),
  resuming at the start of the current ball after a reload.

## Related

- `specs/pinball.md`, `specs/pinball.todo.md`
