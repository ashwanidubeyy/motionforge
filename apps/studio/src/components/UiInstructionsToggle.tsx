import { UI } from "../constants/ui";
import { useInstructionHint } from "../hooks/use-instruction-hint";
import { useUiInstructionsStore } from "../stores/ui-instructions-store";

const toggleClass =
  "rounded-md border border-editor-border bg-editor-chrome px-2.5 py-1 text-xs font-medium text-editor-text hover:border-editor-focus";

export function UiInstructionsToggle() {
  const enabled = useUiInstructionsStore((state) => state.enabled);
  const toggle = useUiInstructionsStore((state) => state.toggle);
  const hint = useInstructionHint(UI.tips.topBar.instructionsToggle);

  return (
    <button
      type="button"
      className={toggleClass}
      aria-pressed={enabled}
      title={hint}
      onClick={toggle}
    >
      {enabled ? UI.topBar.instructionsOn : UI.topBar.instructionsOff}
    </button>
  );
}