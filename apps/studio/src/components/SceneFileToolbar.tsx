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

export function SceneFileToolbar() {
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

  const handleNewScene = (): void => {
    clearMessage();
    resetSceneWithConfirmation(document);
  };

  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label={UI.sceneFiles.toolbarLabel}>
      <button
        type="button"
        className="rounded-md border border-editor-border bg-editor-chrome px-2 py-1 text-xs font-medium text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        onClick={handleDownload}
      >
        {UI.sceneFiles.downloadJson}
      </button>
      <button
        type="button"
        disabled={exporting}
        className="rounded-md border border-editor-border bg-editor-chrome px-2 py-1 text-xs font-medium text-editor-text hover:border-editor-focus disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        onClick={handleExport}
      >
        {UI.sceneFiles.exportBundle}
      </button>
      <button
        type="button"
        className="rounded-md border border-editor-border bg-editor-chrome px-2 py-1 text-xs font-medium text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        onClick={handleOpenClick}
      >
        {UI.sceneFiles.openJson}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label={UI.sceneFiles.openJson}
        onChange={handleFileChange}
      />
      <button
        type="button"
        className="rounded-md border border-editor-border bg-editor-chrome px-2 py-1 text-xs font-medium text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        onClick={handleNewScene}
      >
        {UI.sceneFiles.newScene}
      </button>
    </div>
  );
}