import { useEffect, useState } from "react";
import { renameSceneFromUi } from "../actions/scene-metadata-edits";
import { useInstructionHint } from "../hooks/use-instruction-hint";
import { SceneFileMenu } from "./SceneFileMenu";
import { UiInstructionsToggle } from "./UiInstructionsToggle";
import { UI } from "../constants/ui";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useSceneStore } from "../stores/scene-store";

export function TopBar() {
  const document = useSceneStore((state) => state.document);
  const sceneName = document.metadata.name;
  const isDirty = useSceneDirtyStore((state) => state.isDirty);
  const [nameDraft, setNameDraft] = useState(sceneName);
  const projectNameHint = useInstructionHint(UI.tips.topBar.projectName);
  const unsavedHint = useInstructionHint(UI.topBar.unsavedChanges);

  useEffect(() => {
    setNameDraft(sceneName);
  }, [sceneName]);

  const commitName = (): void => {
    const trimmed = nameDraft.trim();
    if (trimmed.length === 0 || trimmed === sceneName) {
      setNameDraft(sceneName);
      return;
    }
    const result = renameSceneFromUi(document, trimmed);
    if (!result.ok) {
      setNameDraft(sceneName);
    }
  };

  return (
    <header
      className="flex h-11 shrink-0 items-center gap-3 border-b border-editor-border bg-editor-chrome px-3"
      role="banner"
    >
      <span className="shrink-0 text-sm font-semibold tracking-tight text-editor-text">
        {UI.appName}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <input
          type="text"
          className="min-w-0 max-w-xs truncate rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm text-editor-muted hover:border-editor-border focus:border-editor-focus focus:bg-editor-bg focus:text-editor-text focus:outline-none"
          value={nameDraft}
          aria-label={UI.topBar.projectNameLabel}
          title={projectNameHint}
          onChange={(event) => {
            setNameDraft(event.target.value);
          }}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              setNameDraft(sceneName);
              event.currentTarget.blur();
            }
          }}
        />
        {isDirty ? (
          <span
            className="shrink-0 text-editor-selection"
            aria-label={UI.topBar.unsavedChanges}
            title={unsavedHint}
          >
            •
          </span>
        ) : null}
      </div>
      <UiInstructionsToggle />
      <SceneFileMenu />
    </header>
  );
}