import { UI } from "../constants/ui";
import { HintedButton } from "./HintedButton";
import { useSelectionStore } from "../stores/selection-store";
import {
  useViewportStore,
  type TransformGizmoMode,
  type TransformGizmoSpace,
} from "../stores/viewport-store";

function modeHint(mode: TransformGizmoMode): string {
  if (mode === "translate") {
    return UI.tips.toolbar.translate;
  }
  if (mode === "rotate") {
    return UI.tips.toolbar.rotate;
  }
  return UI.tips.toolbar.scale;
}

function ModeButton({
  mode,
  label,
  pressed,
  onPress,
  disabled,
}: {
  mode: TransformGizmoMode;
  label: string;
  pressed: boolean;
  onPress: (mode: TransformGizmoMode) => void;
  disabled?: boolean;
}) {
  return (
    <HintedButton
      type="button"
      className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
        pressed
          ? "border-editor-selection bg-editor-panel text-editor-text"
          : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
      }`}
      aria-pressed={pressed}
      aria-label={label}
      hint={modeHint(mode)}
      disabled={disabled === true}
      onClick={() => {
        onPress(mode);
      }}
    >
      {label}
    </HintedButton>
  );
}

function SpaceButton({
  space,
  label,
  pressed,
  onPress,
}: {
  space: TransformGizmoSpace;
  label: string;
  pressed: boolean;
  onPress: (space: TransformGizmoSpace) => void;
}) {
  const hint =
    space === "world"
      ? UI.tips.toolbar.transformSpaceWorld
      : UI.tips.toolbar.transformSpaceLocal;
  return (
    <HintedButton
      type="button"
      className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
        pressed
          ? "border-editor-selection bg-editor-panel text-editor-text"
          : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
      }`}
      aria-pressed={pressed}
      aria-label={label}
      hint={hint}
      onClick={() => {
        onPress(space);
      }}
    >
      {label}
    </HintedButton>
  );
}

export function TransformModeToolbar() {
  const transformMode = useViewportStore((state) => state.transformMode);
  const transformSpace = useViewportStore((state) => state.transformSpace);
  const setTransformMode = useViewportStore((state) => state.setTransformMode);
  const setTransformSpace = useViewportStore((state) => state.setTransformSpace);
  const snapToGrid = useViewportStore((state) => state.snapToGrid);
  const toggleSnapToGrid = useViewportStore((state) => state.toggleSnapToGrid);
  const snapToObjects = useViewportStore((state) => state.snapToObjects);
  const toggleSnapToObjects = useViewportStore(
    (state) => state.toggleSnapToObjects,
  );
  const selectionKind = useSelectionStore((state) => state.selection?.kind);
  const rotateDisabled =
    selectionKind === "light" || selectionKind === "camera";
  const scaleDisabled = selectionKind === "camera";

  return (
    <div
      className="flex flex-wrap gap-2 border-l border-editor-border pl-2"
      role="toolbar"
      aria-label={UI.toolbar.transformModes}
    >
      <ModeButton
        mode="translate"
        label={UI.toolbar.translate}
        pressed={transformMode === "translate"}
        onPress={setTransformMode}
      />
      <ModeButton
        mode="rotate"
        label={UI.toolbar.rotate}
        pressed={transformMode === "rotate"}
        disabled={rotateDisabled}
        onPress={setTransformMode}
      />
      <ModeButton
        mode="scale"
        label={UI.toolbar.scale}
        pressed={transformMode === "scale"}
        disabled={scaleDisabled}
        onPress={setTransformMode}
      />
      <span
        className="mx-0.5 w-px self-stretch bg-editor-border"
        aria-hidden
      />
      <SpaceButton
        space="world"
        label={UI.toolbar.spaceWorld}
        pressed={transformSpace === "world"}
        onPress={setTransformSpace}
      />
      <SpaceButton
        space="local"
        label={UI.toolbar.spaceLocal}
        pressed={transformSpace === "local"}
        onPress={setTransformSpace}
      />
      <span
        className="mx-0.5 w-px self-stretch bg-editor-border"
        aria-hidden
      />
      <HintedButton
        type="button"
        className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
          snapToGrid
            ? "border-editor-selection bg-editor-panel text-editor-text"
            : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
        }`}
        aria-pressed={snapToGrid}
        aria-label={UI.toolbar.snapToGrid}
        hint={UI.tips.toolbar.snapToGrid}
        onClick={() => {
          toggleSnapToGrid();
        }}
      >
        {UI.toolbar.snapToGrid}
      </HintedButton>
      <HintedButton
        type="button"
        className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
          snapToObjects
            ? "border-editor-selection bg-editor-panel text-editor-text"
            : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
        }`}
        aria-pressed={snapToObjects}
        aria-label={UI.toolbar.snapToObjects}
        hint={UI.tips.toolbar.snapToObjects}
        onClick={() => {
          toggleSnapToObjects();
        }}
      >
        {UI.toolbar.snapToObjects}
      </HintedButton>
    </div>
  );
}