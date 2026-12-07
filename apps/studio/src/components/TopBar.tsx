import { UI } from "../constants/ui";

export function TopBar() {
  return (
    <header
      className="flex h-11 shrink-0 items-center gap-4 border-b border-editor-border bg-editor-chrome px-4"
      role="banner"
    >
      <span className="text-sm font-semibold tracking-tight text-editor-text">
        {UI.appName}
      </span>
      <span
        className="truncate text-sm text-editor-muted"
        aria-label="Project name"
      >
        {UI.projectName}
      </span>
    </header>
  );
}