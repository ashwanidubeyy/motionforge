import { useEffect } from "react";
import { useGizmoModeShortcuts } from "../hooks/use-gizmo-mode-shortcuts";
import { useHistoryShortcuts } from "../hooks/use-history-shortcuts";
import { useUnsavedBeforeUnload } from "../hooks/use-unsaved-beforeunload";
import { useSelectionEscape } from "../hooks/use-selection-escape";
import { bindSelectionDocumentSync } from "../selection/selection-document-sync";
import { UI } from "../constants/ui";
import { SidePanel } from "./SidePanel";
import { TimelinePanel } from "./TimelinePanel";
import { TopBar } from "./TopBar";
import { CenterColumn } from "./CenterColumn";
import { HierarchyPanel } from "./HierarchyPanel";

export function EditorShell() {
  useSelectionEscape();
  useGizmoModeShortcuts();
  useHistoryShortcuts();
  useUnsavedBeforeUnload();

  useEffect(() => {
    return bindSelectionDocumentSync();
  }, []);

  return (
    <div className="grid h-dvh w-full grid-rows-[auto_1fr_auto] overflow-hidden bg-editor-bg text-editor-text">
      <div className="col-span-full">
        <TopBar />
      </div>
      <div className="grid min-h-0 grid-cols-[minmax(var(--panel-side-min),var(--panel-left-width))_1fr_minmax(var(--panel-side-min),var(--panel-right-width))]">
        <SidePanel label={UI.panels.hierarchy} side="left">
          <HierarchyPanel />
        </SidePanel>
        <CenterColumn />
        <SidePanel label={UI.panels.inspector} side="right">
          <p className="p-4 text-sm text-editor-muted">{UI.panels.inspector}</p>
        </SidePanel>
      </div>
      <TimelinePanel />
    </div>
  );
}