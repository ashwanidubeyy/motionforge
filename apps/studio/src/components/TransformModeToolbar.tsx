import { UI } from "../constants/ui";
import { HintedButton } from "./HintedButton";
import { useSelectionStore } from "../stores/selection-store";
import {
  useViewportStore,
  type TransformGizmoMode,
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

export function TransformModeToolbar() {
  const transformMode = useViewportStore((state) => state.transformMode);
  const setTransformMode = useViewportStore((state) => state.setTransformMode);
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
    </div>
  );
}