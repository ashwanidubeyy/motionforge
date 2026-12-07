import { UI } from "../constants/ui";
import {
  useViewportStore,
  type TransformGizmoMode,
} from "../stores/viewport-store";

function ModeButton({
  mode,
  label,
  pressed,
  onPress,
}: {
  mode: TransformGizmoMode;
  label: string;
  pressed: boolean;
  onPress: (mode: TransformGizmoMode) => void;
}) {
  return (
    <button
      type="button"
      className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
        pressed
          ? "border-editor-selection bg-editor-panel text-editor-text"
          : "border-editor-border bg-editor-chrome text-editor-text hover:border-editor-focus"
      }`}
      aria-pressed={pressed}
      aria-label={label}
      onClick={() => {
        onPress(mode);
      }}
    >
      {label}
    </button>
  );
}

export function TransformModeToolbar() {
  const transformMode = useViewportStore((state) => state.transformMode);
  const setTransformMode = useViewportStore((state) => state.setTransformMode);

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
        onPress={setTransformMode}
      />
      <ModeButton
        mode="scale"
        label={UI.toolbar.scale}
        pressed={transformMode === "scale"}
        onPress={setTransformMode}
      />
    </div>
  );
}