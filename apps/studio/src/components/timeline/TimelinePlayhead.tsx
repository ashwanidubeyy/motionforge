import { forwardRef, type CSSProperties } from "react";

type TimelinePlayheadProps = {
  style?: CSSProperties;
};

export const TimelinePlayhead = forwardRef<HTMLDivElement, TimelinePlayheadProps>(
  function TimelinePlayhead({ style }, ref) {
    return (
      <div
        ref={ref}
        style={style}
        className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 -translate-x-1/2 bg-editor-focus shadow-[0_0_8px_rgb(96_165_250/0.85)]"
      />
    );
  },
);