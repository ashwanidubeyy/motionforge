import { forwardRef } from "react";

export const TimelinePlayhead = forwardRef<HTMLDivElement>(
  function TimelinePlayhead(_props, ref) {
    return (
      <div
        ref={ref}
        className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 -translate-x-1/2 bg-editor-focus shadow-[0_0_8px_rgb(96_165_250/0.85)]"
      />
    );
  },
);