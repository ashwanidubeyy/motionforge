import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";

export function ViewportFeedbackBanner() {
  const message = useViewportFeedbackStore((state) => state.message);

  if (message === null) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute bottom-3 left-1/2 z-10 max-w-md -translate-x-1/2 rounded-md border border-editor-border bg-editor-panel px-4 py-2 text-sm text-editor-text shadow-lg"
      role="status"
    >
      {message}
    </div>
  );
}