import { useRef, useState } from "react";
import { formatSceneErrors } from "../actions/format-scene-errors";
import { parseSceneFileText } from "../actions/parse-scene-file-text";
import { prepareSceneDownload } from "../actions/prepare-scene-download";
import { applyDocumentReplace } from "../actions/scene-document-write";
import { resetSceneWithConfirmation } from "../actions/reset-scene";
import { runSceneExport } from "../actions/run-scene-export";
import { triggerBrowserDownload } from "../actions/trigger-browser-download";
import { UI } from "../constants/ui";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useSceneStore } from "../stores/scene-store";
import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";
import { ToolbarDropdown, ToolbarDropdownItem } from "./ToolbarDropdown";

const menuButtonClass =
  "rounded-md border border-editor-border bg-editor-chrome px-2.5 py-1 text-xs font-medium text-editor-text hover:border-editor-focus";

export function SceneFileMenu() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exporting, setExporting] = useState(false);
  const document = useSceneStore((state) => state.document);
  const showMessage = useViewportFeedbackStore((state) => state.showMessage);
  const clearMessage = useViewportFeedbackStore((state) => state.clearMessage);
  const markClean = useSceneDirtyStore((state) => state.markCleanFromDocument);

  const handleExport = (): void => {
    if (exporting) {
      return;
    }
    clearMessage();
    setExporting(true);
    showMessage(UI.sceneFiles.exportInProgress);
    void runSceneExport(document)
      .then((result) => {
        if (!result.ok) {
          showMessage(
            `${UI.sceneFiles.exportFailed}\n\n${formatSceneErrors(result.errors)}`,
          );
          return;
        }
        clearMessage();
        showMessage(UI.sceneFiles.exportSucceeded);
      })
      .finally(() => {
        setExporting(false);
      });
  };

  const handleDownload = (): void => {
    clearMessage();
    const prepared = prepareSceneDownload(document);
    if (!prepared.ok) {
      showMessage(formatSceneErrors(prepared.errors));
      return;
    }
    triggerBrowserDownload(prepared.filename, prepared.text);
    markClean(document);
  };

  const handleOpenClick = (): void => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (): void => {
    clearMessage();
    const input = fileInputRef.current;
    const file = input?.files?.[0];
    if (file === undefined) {
      return;
    }
    void file.text().then((text) => {
      const parsed = parseSceneFileText({
        text,
        byteLength: file.size,
        mimeType: file.type,
        fileName: file.name,
      });
      if (!parsed.ok) {
        showMessage(formatSceneErrors(parsed.errors));
        return;
      }
      applyDocumentReplace(parsed.document);
    });
    if (input !== null) {
      input.value = "";
    }
  };

  return (
    <>
      <ToolbarDropdown
        label={UI.sceneFiles.menuLabel}
        triggerHint={UI.tips.topBar.sceneMenu}
        triggerClassName={menuButtonClass}
        detailsClassName="relative ml-auto"
        panelClassName="min-w-44"
        align="right"
      >
        <ToolbarDropdownItem
          label={UI.sceneFiles.downloadJson}
          hint={UI.tips.sceneFiles.downloadJson}
          onSelect={handleDownload}
        />
        <ToolbarDropdownItem
          label={UI.sceneFiles.exportBundle}
          hint={UI.tips.sceneFiles.exportBundle}
          disabled={exporting}
          onSelect={handleExport}
        />
        <ToolbarDropdownItem
          label={UI.sceneFiles.openJson}
          hint={UI.tips.sceneFiles.openJson}
          onSelect={handleOpenClick}
        />
        <ToolbarDropdownItem
          label={UI.sceneFiles.newScene}
          hint={UI.tips.sceneFiles.newScene}
          onSelect={() => {
            clearMessage();
            resetSceneWithConfirmation(document);
          }}
        />
      </ToolbarDropdown>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label={UI.sceneFiles.openJson}
        onChange={handleFileChange}
      />
    </>
  );
}