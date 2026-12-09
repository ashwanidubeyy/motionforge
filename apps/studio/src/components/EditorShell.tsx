import { useEffect } from "react";
import { useGizmoModeShortcuts } from "../hooks/use-gizmo-mode-shortcuts";
import { useHistoryShortcuts } from "../hooks/use-history-shortcuts";
import { useUnsavedBeforeUnload } from "../hooks/use-unsaved-beforeunload";
import { useSelectionEscape } from "../hooks/use-selection-escape";
import { bindPlaybackDocumentSync } from "../playback/bind-playback-document-sync";
import { bindSelectionDocumentSync } from "../selection/selection-document-sync";
import { UI } from "../constants/ui";
import { SidePanel } from "./SidePanel";
import { TimelinePanel } from "./TimelinePanel";
import { TopBar } from "./TopBar";
import { CenterColumn } from "./CenterColumn";
import { HierarchyPanel } from "./HierarchyPanel";
import { InteractionsPanel } from "./InteractionsPanel";
import { InspectorPanel } from "./InspectorPanel";
import { AutosaveBanner } from "./AutosaveBanner";

export function EditorShell() {
  useSelectionEscape();
  useGizmoModeShortcuts();
  useHistoryShortcuts();
  useUnsavedBeforeUnload();

  useEffect(() => {
    const unbindSelection = bindSelectionDocumentSync();
    const unbindPlayback = bindPlaybackDocumentSync();
    return () => {
      unbindSelection();
      unbindPlayback();
    };
  }, []);

  return (
    <div className="grid h-dvh w-full grid-rows-[auto_1fr_auto] overflow-hidden bg-editor-bg text-editor-text">
      <div className="col-span-full">
        <TopBar />
        <AutosaveBanner />
      </div>
      <div className="grid min-h-0 grid-cols-[minmax(var(--panel-side-min),var(--panel-left-width))_1fr_minmax(var(--panel-side-min),var(--panel-right-width))]">
        <SidePanel label={UI.panels.hierarchy} side="left">
          <div className="flex min-h-0 flex-1 flex-col divide-y divide-editor-border">
            <div className="flex min-h-0 flex-1 flex-col">
              <HierarchyPanel />
            </div>
            <div className="flex min-h-0 max-h-[40%] flex-col">
              <InteractionsPanel />
            </div>
          </div>
        </SidePanel>
        <CenterColumn />
        <SidePanel label={UI.panels.inspector} side="right">
          <InspectorPanel />
        </SidePanel>
      </div>
      <TimelinePanel />
    </div>
  );
}