import { UI } from "../constants/ui";
import type { MeshEditSelectionMode } from "../mesh-edit/mesh-edit-topology";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { HintedButton } from "./HintedButton";

const toolbarButtonClass =
  "rounded-md border px-2.5 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus";

const modes: { mode: MeshEditSelectionMode; label: string; hint: string }[] = [
  {
    mode: "vertex",
    label: UI.toolbar.meshEditVertex,
    hint: UI.tips.toolbar.meshEditVertex,
  },
  {
    mode: "edge",
    label: UI.toolbar.meshEditEdge,
    hint: UI.tips.toolbar.meshEditEdge,
  },
  {
    mode: "face",
    label: UI.toolbar.meshEditFace,
    hint: UI.tips.toolbar.meshEditFace,
  },
];

export function MeshEditSubmodeToolbar() {
  const active = useMeshEditStore((state) => state.active);
  const selectionMode = useMeshEditStore((state) => state.selectionMode);
  const setSelectionMode = useMeshEditStore((state) => state.setSelectionMode);

  if (!active) {
    return null;
  }

  return (
    <div
      className="flex items-center gap-1 border-l border-editor-border pl-2"
      role="group"
      aria-label={UI.toolbar.meshEditSubmodes}
    >
      {modes.map((entry) => (
        <HintedButton
          key={entry.mode}
          type="button"
          className={`${toolbarButtonClass} ${
            selectionMode === entry.mode
              ? "border-editor-selection bg-editor-panel text-editor-text"
              : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
          }`}
          aria-pressed={selectionMode === entry.mode}
          hint={entry.hint}
          onClick={() => {
            setSelectionMode(entry.mode);
          }}
        >
          {entry.label}
        </HintedButton>
      ))}
    </div>
  );
}