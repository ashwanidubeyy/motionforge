import { toggleMeshEditMode } from "../actions/mesh-edit";
import { UI } from "../constants/ui";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { objectIdOfSelection, useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { HintedButton } from "./HintedButton";

const toolbarButtonClass =
  "rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus";

export function MeshEditToggle() {
  const active = useMeshEditStore((state) => state.active);
  const selection = useSelectionStore((state) => state.selection);
  const objectId = objectIdOfSelection(selection);
  const object = useSceneStore((state) =>
    objectId === null ? undefined : state.document.objects[objectId],
  );
  const enabled = object?.type === "mesh";

  return (
    <HintedButton
      type="button"
      className={`${toolbarButtonClass} ${
        active
          ? "border-editor-selection bg-editor-panel text-editor-text"
          : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
      } disabled:opacity-50`}
      aria-pressed={active}
      disabled={!enabled}
      hint={UI.tips.toolbar.meshEdit}
      onClick={() => {
        toggleMeshEditMode();
      }}
    >
      {UI.toolbar.meshEdit}
    </HintedButton>
  );
}