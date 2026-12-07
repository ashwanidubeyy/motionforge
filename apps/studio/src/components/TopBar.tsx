import { SceneFileToolbar } from "./SceneFileToolbar";
import { UI } from "../constants/ui";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useSceneStore } from "../stores/scene-store";

export function TopBar() {
  const sceneName = useSceneStore((state) => state.document.metadata.name);
  const isDirty = useSceneDirtyStore((state) => state.isDirty);

  return (
    <header
      className="flex h-11 shrink-0 flex-wrap items-center gap-3 border-b border-editor-border bg-editor-chrome px-4"
      role="banner"
    >
      <span className="text-sm font-semibold tracking-tight text-editor-text">
        {UI.appName}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-editor-muted">
        <span className="truncate" aria-label={UI.topBar.projectNameLabel}>
          {sceneName}
        </span>
        {isDirty ? (
          <span
            className="text-editor-selection"
            aria-label={UI.topBar.unsavedChanges}
            title={UI.topBar.unsavedChanges}
          >
            •
          </span>
        ) : null}
      </span>
      <SceneFileToolbar />
    </header>
  );
}