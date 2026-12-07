import { UI } from "../constants/ui";
import { SidePanel } from "./SidePanel";
import { TimelinePanel } from "./TimelinePanel";
import { TopBar } from "./TopBar";
import { ViewportPlaceholder } from "./ViewportPlaceholder";

export function EditorShell() {
  return (
    <div className="grid h-dvh w-full grid-rows-[auto_1fr_auto] overflow-hidden bg-editor-bg text-editor-text">
      <div className="col-span-full">
        <TopBar />
      </div>
      <div className="grid min-h-0 grid-cols-[minmax(var(--panel-side-min),var(--panel-left-width))_1fr_minmax(var(--panel-side-min),var(--panel-right-width))]">
        <SidePanel label={UI.panels.hierarchy} side="left" />
        <ViewportPlaceholder />
        <SidePanel label={UI.panels.inspector} side="right" />
      </div>
      <TimelinePanel />
    </div>
  );
}