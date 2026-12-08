import { UI } from "../constants/ui";
import { useAutosaveFeedbackStore } from "../stores/autosave-feedback-store";

export function AutosaveBanner() {
  const warning = useAutosaveFeedbackStore((state) => state.warning);
  const dismissWarning = useAutosaveFeedbackStore(
    (state) => state.dismissWarning,
  );

  if (warning === null) {
    return null;
  }

  return (
    <div
      className="col-span-full flex items-center justify-between gap-3 border-b border-editor-border bg-editor-panel px-4 py-2 text-sm text-editor-text"
      role="status"
    >
      <span>{warning}</span>
      <button
        type="button"
        className="shrink-0 rounded border border-editor-border px-2 py-1 text-xs text-editor-muted hover:bg-editor-bg"
        onClick={dismissWarning}
      >
        {UI.autosave.dismiss}
      </button>
    </div>
  );
}