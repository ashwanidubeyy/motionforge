import { useEffect } from "react";
import { useGizmoModeShortcuts } from "../hooks/use-gizmo-mode-shortcuts";
import { useMeshEditLifecycle } from "../hooks/use-mesh-edit-lifecycle";
import { useMeshEditShortcuts } from "../hooks/use-mesh-edit-shortcuts";
import { useTransformArrowShortcuts } from "../hooks/use-transform-arrow-shortcuts";
import { useHistoryShortcuts } from "../hooks/use-history-shortcuts";
import { useUnsavedBeforeUnload } from "../hooks/use-unsaved-beforeunload";
import { useSelectionEscape } from "../hooks/use-selection-escape";
import { bindPlaybackDocumentSync } from "../playback/bind-playback-document-sync";
import { bindSelectionDocumentSync } from "../selection/selection-document-sync";
import { usePanelLayout } from "../hooks/use-panel-layout";
import { UI } from "../constants/ui";
import { PanelResizeHandle } from "./PanelResizeHandle";
import { SidePanel } from "./SidePanel";
import { TimelinePanel } from "./TimelinePanel";
import { TopBar } from "./TopBar";
import { CenterColumn } from "./CenterColumn";
import { HierarchyPanel } from "./HierarchyPanel";
import { InteractionsPanel } from "./InteractionsPanel";
import { InspectorPanel } from "./InspectorPanel";
import { AutosaveBanner } from "./AutosaveBanner";

export function EditorShell() {
  const { resizeLeft, resizeRight } = usePanelLayout();
  useSelectionEscape();
  useGizmoModeShortcuts();
  useTransformArrowShortcuts();
  useMeshEditLifecycle();
  useMeshEditShortcuts();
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
      <div className="flex min-h-0 min-w-0 overflow-hidden">
        <SidePanel label={UI.panels.hierarchy} side="left">
          <div className="flex min-h-0 flex-1 flex-col divide-y divide-editor-border overflow-hidden">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <HierarchyPanel />
            </div>
            <div className="flex min-h-0 max-h-[40%] min-w-0 flex-col overflow-hidden">
              <InteractionsPanel />
            </div>
          </div>
        </SidePanel>
        <PanelResizeHandle side="left" onDrag={resizeLeft} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <CenterColumn />
        </div>
        <PanelResizeHandle side="right" onDrag={resizeRight} />
        <SidePanel label={UI.panels.inspector} side="right">
          <InspectorPanel />
        </SidePanel>
      </div>
      <TimelinePanel />
    </div>
  );
}