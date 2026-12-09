import { listTableFiles } from "../../files/tableFiles";

/** Pick a saved table from C:\Programs\Games\Pinball\Tables. */
export function OpenDialog({ onOpen, onClose }: { onOpen: (fileId: string) => void; onClose: () => void }) {
  const files = listTableFiles();
  return (
    <div className="pbe-dialog-backdrop" onClick={onClose}>
      <div className="pbe-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="pbe-dialog__title">
          <span>Open Table</span>
          <button className="pbe-dialog__close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="pbe-dialog__body">
          {files.length === 0 ? (
            <p>No saved tables yet. Use File → Save to save one to C:\Programs\Games\Pinball\Tables.</p>
          ) : (
            files.map((f) => (
              <button key={f.id} className="pbe-dialog__file" onClick={() => onOpen(f.id)}>
                📄 {f.name}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
