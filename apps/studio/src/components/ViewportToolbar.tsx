import type { PrimitiveKind, ToolbarLightKind } from "@motionforge/core";
import { addLightFromToolbar } from "../actions/create-light";
import { addPrimitiveFromToolbar } from "../actions/create-primitive";
import { UI } from "../constants/ui";
import { TransformModeToolbar } from "./TransformModeToolbar";
import { useViewportStore } from "../stores/viewport-store";

const toolbarButtonClass =
  "rounded-md border border-editor-border bg-editor-chrome px-3 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus";

function PrimitiveToolbarButton({
  kind,
  label,
}: {
  kind: PrimitiveKind;
  label: string;
}) {
  return (
    <button
      type="button"
      className={toolbarButtonClass}
      onClick={() => {
        addPrimitiveFromToolbar(kind);
      }}
    >
      {label}
    </button>
  );
}

function LightToolbarButton({
  kind,
  label,
}: {
  kind: ToolbarLightKind;
  label: string;
}) {
  return (
    <button
      type="button"
      className={toolbarButtonClass}
      onClick={() => {
        addLightFromToolbar(kind);
      }}
    >
      {label}
    </button>
  );
}

function ViewportModeToggle() {
  const viewportMode = useViewportStore((state) => state.viewportMode);
  const setViewportMode = useViewportStore((state) => state.setViewportMode);
  const inPreview = viewportMode === "interactionPreview";
  return (
    <button
      type="button"
      className={toolbarButtonClass}
      aria-pressed={inPreview}
      onClick={() => {
        setViewportMode(inPreview ? "edit" : "interactionPreview");
      }}
    >
      {inPreview ? UI.toolbar.editMode : UI.toolbar.interactionPreview}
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
      <PrimitiveToolbarButton kind="sphere" label={UI.toolbar.addSphere} />
      <PrimitiveToolbarButton kind="cube" label={UI.toolbar.addCube} />
      <PrimitiveToolbarButton kind="plane" label={UI.toolbar.addPlane} />
      <PrimitiveToolbarButton kind="cylinder" label={UI.toolbar.addCylinder} />
      <PrimitiveToolbarButton kind="torus" label={UI.toolbar.addTorus} />
      <LightToolbarButton kind="point" label={UI.toolbar.addPointLight} />
      <LightToolbarButton kind="spot" label={UI.toolbar.addSpotLight} />
      <ViewportModeToggle />
      <TransformModeToolbar />
    </div>
  );
}