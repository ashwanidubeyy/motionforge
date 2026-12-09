import { useEffect, useId, useRef, useState } from "react";
import { UI } from "../../constants/ui";
import { useUiInstructionsStore } from "../../stores/ui-instructions-store";

type InspectorHelpTipProps = {
  text: string;
};

export function InspectorHelpTip({ text }: InspectorHelpTipProps) {
  const instructionsEnabled = useUiInstructionsStore((state) => state.enabled);
  const [open, setOpen] = useState(false);
  const tipId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent): void => {
      const root = rootRef.current;
      if (root === null) {
        return;
      }
      const target = event.target;
      if (target instanceof Node && root.contains(target)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  if (!instructionsEnabled) {
    return null;
  }

  return (
    <span ref={rootRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        className="flex h-4 w-4 items-center justify-center rounded-full border border-editor-border text-[10px] font-semibold leading-none text-editor-muted hover:border-editor-focus hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.help.showTip}
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        {UI.help.icon}
      </button>
      {open ? (
        <span
          id={tipId}
          role="tooltip"
          className="absolute left-0 top-5 z-50 w-56 rounded-md border border-editor-border bg-editor-bg px-2 py-1.5 text-[11px] font-normal normal-case leading-snug tracking-normal text-editor-text shadow-lg"
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}