import { TOOL_BUTTONS, toolId, type Tool } from "../model/tools";

interface Props {
  readonly tool: Tool;
  readonly onTool: (tool: Tool) => void;
  readonly onPlay: () => void;
  readonly canPlay: boolean;
}

/** The vertical tool strip: Play first, then the drawing and placing tools. */
export function Toolbox({ tool, onTool, onPlay, canPlay }: Props) {
  const active = toolId(tool);
  return (
    <div className="pbe-tools">
      <button className="pbe-tool pbe-tool--play" onClick={onPlay} title={canPlay ? "Play-test (F5)" : "Fix the table's problems to play"} disabled={!canPlay}>
        <span className="pbe-tool__icon">▶</span>
        <span className="pbe-tool__label">Play</span>
      </button>
      {TOOL_BUTTONS.map((b) => (
        <button
          key={b.id}
          className={`pbe-tool${active === b.id ? " pbe-tool--active" : ""}`}
          onClick={() => onTool(b.tool)}
          title={`${b.label} (${b.key})`}
        >
          <span className="pbe-tool__icon">{b.icon}</span>
          <span className="pbe-tool__label">{b.label}</span>
        </button>
      ))}
    </div>
  );
}
