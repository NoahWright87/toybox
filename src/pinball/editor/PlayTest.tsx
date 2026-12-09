import { useEffect } from "react";
import { PinballGameView } from "../app/PinballGameView";
import type { TableDef } from "../sim/table";

/** Plays the table being edited in the real game. Esc or the button returns to editing. */
export function PlayTest({ table, onBack }: { table: TableDef; onBack: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onBack();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  return (
    <div className="pbe-play">
      <button className="pbe-btn pbe-play__back" onClick={onBack}>
        ◀ Back to editor (Esc)
      </button>
      <div className="pbe-play__game">
        <PinballGameView table={table} />
      </div>
    </div>
  );
}
