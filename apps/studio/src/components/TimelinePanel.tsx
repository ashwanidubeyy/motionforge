import { UI } from "../constants/ui";

export function TimelinePanel() {
  return (
    <footer
      className="flex h-[var(--timeline-bar-height)] shrink-0 items-center border-t border-editor-border bg-editor-panel px-4"
      aria-label={UI.panels.timeline}
    >
      <span className="text-xs text-editor-muted">{UI.panels.timeline}</span>
    </footer>
  );
}