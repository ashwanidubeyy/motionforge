import { UI } from "../constants/ui";

export function ViewportPlaceholder() {
  return (
    <main
      className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center bg-editor-viewport"
      aria-label={UI.panels.viewport}
    >
      <p className="max-w-md px-6 text-center text-sm text-editor-muted">
        {UI.panels.viewport}
      </p>
      <p className="mt-2 max-w-md px-6 text-center text-xs text-editor-muted/80">
        {UI.viewportEmpty}
      </p>
    </main>
  );
}