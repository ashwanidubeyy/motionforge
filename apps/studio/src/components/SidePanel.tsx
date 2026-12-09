import type { ReactNode } from "react";

type SidePanelProps = {
  label: string;
  side: "left" | "right";
  children?: ReactNode;
};

export function SidePanel({ label, side, children }: SidePanelProps) {
  const sideClass =
    side === "left"
      ? "border-r border-editor-border"
      : "border-l border-editor-border";

  return (
    <aside
      className={`flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-editor-panel ${sideClass} ${
        side === "left"
          ? "w-[var(--panel-left-width)]"
          : "w-[var(--panel-right-width)]"
      } max-w-[var(--panel-side-max)] min-w-[var(--panel-side-min)]`}
      aria-label={label}
    >
      <div className="shrink-0 border-b border-editor-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-editor-muted">
        {label}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </aside>
  );
}