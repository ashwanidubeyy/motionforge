import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useInstructionHint } from "../hooks/use-instruction-hint";

type ToolbarDropdownProps = {
  label: string;
  triggerHint?: string;
  triggerClassName: string;
  panelClassName?: string;
  detailsClassName?: string;
  align?: "left" | "right";
  children: ReactNode;
};

function closeDetails(details: HTMLDetailsElement | null): void {
  if (details !== null) {
    details.open = false;
  }
}

export function ToolbarDropdown({
  label,
  triggerHint,
  triggerClassName,
  panelClassName = "min-w-40",
  detailsClassName = "relative",
  align = "left",
  children,
}: ToolbarDropdownProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const triggerTitle = useInstructionHint(triggerHint ?? "");

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      const root = detailsRef.current;
      if (root === null || !root.open) {
        return;
      }
      const target = event.target;
      if (target instanceof Node && root.contains(target)) {
        return;
      }
      closeDetails(root);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const panelAlign = align === "right" ? "right-0" : "left-0";

  return (
    <details ref={detailsRef} className={detailsClassName}>
      <summary
        className={`${triggerClassName} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
        title={triggerHint !== undefined ? triggerTitle : undefined}
      >
        {label}
      </summary>
      <div
        className={`absolute ${panelAlign} top-full z-40 mt-1 rounded-md border border-editor-border bg-editor-panel py-1 shadow-lg ${panelClassName}`}
      >
        {children}
      </div>
    </details>
  );
}

type ToolbarDropdownItemProps = {
  label: string;
  hint?: string;
  onSelect: () => void;
  disabled?: boolean;
};

export function ToolbarDropdownItem({
  label,
  hint,
  onSelect,
  disabled = false,
}: ToolbarDropdownItemProps) {
  const itemTitle = useInstructionHint(hint ?? "");
  return (
    <button
      type="button"
      disabled={disabled}
      title={hint !== undefined ? itemTitle : undefined}
      className="block w-full px-3 py-1.5 text-left text-xs hover:bg-editor-chrome disabled:opacity-50"
      onClick={(event) => {
        onSelect();
        const details = event.currentTarget.closest("details");
        closeDetails(details);
      }}
    >
      {label}
    </button>
  );
}