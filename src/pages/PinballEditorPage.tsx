import StandaloneWindow from "../components/StandaloneWindow/StandaloneWindow";
import PinballEditor from "../pinball/editor/PinballEditor";

export default function PinballEditorPage() {
  return (
    <StandaloneWindow
      title="Pinball Table Editor"
      icon="🛠️"
      fullscreen
      helpContent={
        <ul>
          <li>V Select · W Wall · G Gate · R Ramp · F/Shift+F Flippers · B Bumper · P Post</li>
          <li>S Sling · T Target · D Drop targets · L Lane · N Spinner · K Kickback</li>
          <li>Paths: click points, double-click or Enter to finish, Esc to cancel</li>
          <li>Click a selected point twice: corner ↔ smooth · Double-click a wall: add a point</li>
          <li>Wheel: zoom · Middle-drag, Space+drag or Ctrl+drag: pan · 0: fit</li>
          <li>Ctrl+Z / Ctrl+Y undo/redo · Ctrl+D duplicate · Del delete · Alt: no snapping</li>
          <li>F5: play-test · Ctrl+S: save</li>
        </ul>
      }
    >
      <PinballEditor />
    </StandaloneWindow>
  );
}
