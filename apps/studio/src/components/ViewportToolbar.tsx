import type { PrimitiveKind } from "@motionforge/core";
import { addPrimitiveFromToolbar } from "../actions/create-primitive";
import { UI } from "../constants/ui";
import { TransformModeToolbar } from "./TransformModeToolbar";

function ToolbarButton({
  kind,
  label,
}: {
  kind: PrimitiveKind;
  label: string;
}) {
  return (
    <button
      type="button"
      className="rounded-md border border-editor-border bg-editor-chrome px-3 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus"
      onClick={() => {
        addPrimitiveFromToolbar(kind);
      }}
    >
      {label}
    </button>
  );
}

export function ViewportToolbar() {
  return (
    <div
      className="flex shrink-0 flex-wrap gap-2 border-b border-editor-border bg-editor-chrome px-3 py-2"
      aria-label={UI.toolbar.ariaLabel}
      role="toolbar"
    >
      <ToolbarButton kind="sphere" label={UI.toolbar.addSphere} />
      <ToolbarButton kind="cube" label={UI.toolbar.addCube} />
      <ToolbarButton kind="plane" label={UI.toolbar.addPlane} />
      <TransformModeToolbar />
    </div>
  );
}