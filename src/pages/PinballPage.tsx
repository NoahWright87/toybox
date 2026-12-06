import StandaloneWindow from "../components/StandaloneWindow/StandaloneWindow";
import PinballApp from "../pinball/app/PinballApp";
import { STRINGS } from "../pinball/content/strings";

export default function PinballPage() {
  return (
    <StandaloneWindow
      title={STRINGS.title}
      icon="🎮"
      fullscreen
      helpContent={
        <ul>
          {STRINGS.help.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      }
    >
      <PinballApp />
    </StandaloneWindow>
  );
}
