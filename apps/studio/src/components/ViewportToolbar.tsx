import { UI } from "../constants/ui";
import { AddObjectMenu } from "./AddObjectMenu";
import { HintedButton } from "./HintedButton";
import { InspectorHelpTip } from "./inspector/InspectorHelpTip";
import { MeshEditSubmodeToolbar } from "./MeshEditSubmodeToolbar";
import { MeshEditToggle } from "./MeshEditToggle";
import { TransformModeToolbar } from "./TransformModeToolbar";
import { useViewportStore } from "../stores/viewport-store";

const toolbarButtonClass =
  "rounded-md border border-editor-border bg-editor-chrome px-3 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus";

function ViewportModeToggle() {
  const viewportMode = useViewportStore((state) => state.viewportMode);
  const setViewportMode = useViewportStore((state) => state.setViewportMode);
  const inPreview = viewportMode === "interactionPreview";
  const hint = inPreview
    ? UI.tips.toolbar.editMode
    : UI.tips.toolbar.interactionPreview;
  return (
    <HintedButton
      type="button"
      className={toolbarButtonClass}
      aria-pressed={inPreview}
      hint={hint}
      onClick={() => {
        setViewportMode(inPreview ? "edit" : "interactionPreview");
      }}
    >
      {inPreview ? UI.toolbar.editMode : UI.toolbar.interactionPreview}
    </HintedButton>
  );
}

export function ViewportToolbar() {
  return (
    <div
      className="flex shrink-0 flex-wrap items-center gap-2 border-b border-editor-border bg-editor-chrome px-3 py-2"
      aria-label={UI.toolbar.ariaLabel}
      role="toolbar"
    >
      <AddObjectMenu />
      <div className="flex items-center gap-1">
        <ViewportModeToggle />
        <InspectorHelpTip text={UI.help.interactionPreview} />
      </div>
      <MeshEditToggle />
      <MeshEditSubmodeToolbar />
      <TransformModeToolbar />
    </div>
  );
}