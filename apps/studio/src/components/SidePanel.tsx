type SidePanelProps = {
  label: string;
  side: "left" | "right";
};

export function SidePanel({ label, side }: SidePanelProps) {
  const sideClass =
    side === "left"
      ? "border-r border-editor-border"
      : "border-l border-editor-border";

  return (
    <aside
      className={`flex min-h-0 min-w-0 flex-col bg-editor-panel ${sideClass} ${
        side === "left"
          ? "w-[var(--panel-left-width)]"
          : "w-[var(--panel-right-width)]"
      } max-w-[var(--panel-side-max)] min-w-[var(--panel-side-min)]`}
      aria-label={label}
    >
      <div className="shrink-0 border-b border-editor-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-editor-muted">
        {label}
      </div>
      <p className="p-4 text-sm text-editor-muted">{label}</p>
    </aside>
  );
}