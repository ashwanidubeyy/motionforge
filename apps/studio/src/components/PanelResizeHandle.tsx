import {
  useCallback,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { UI } from "../constants/ui";
import { useInstructionHint } from "../hooks/use-instruction-hint";

type PanelResizeHandleProps = {
  side: "left" | "right";
  onDrag: (deltaPx: number) => void;
};

export function PanelResizeHandle({ side, onDrag }: PanelResizeHandleProps) {
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const resizeHint = useInstructionHint(
    side === "left"
      ? UI.tips.layout.resizeLeftPanel
      : UI.tips.layout.resizeRightPanel,
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      draggingRef.current = true;
      lastXRef.current = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) {
        return;
      }
      const delta = event.clientX - lastXRef.current;
      lastXRef.current = event.clientX;
      onDrag(delta);
    },
    [onDrag],
  );

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      draggingRef.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
    },
    [],
  );

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={
        side === "left" ? UI.layout.resizeLeftPanel : UI.layout.resizeRightPanel
      }
      title={resizeHint}
      className="w-1 shrink-0 cursor-col-resize bg-editor-border/60 hover:bg-editor-focus/40 active:bg-editor-focus/60"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    />
  );
}