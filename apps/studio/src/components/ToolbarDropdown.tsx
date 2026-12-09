import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useInstructionHint } from "../hooks/use-instruction-hint";

const ToolbarDropdownCloseContext = createContext<(() => void) | null>(null);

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

type PanelAnchor = {
  top: number;
  left: number;
};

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
  const summaryRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelAnchor, setPanelAnchor] = useState<PanelAnchor | null>(null);
  const triggerTitle = useInstructionHint(triggerHint ?? "");

  const updatePanelAnchor = useCallback((): void => {
    const summary = summaryRef.current;
    if (summary === null) {
      setPanelAnchor(null);
      return;
    }
    const rect = summary.getBoundingClientRect();
    const margin = 4;
    const panel = panelRef.current;
    const panelWidth = panel?.offsetWidth ?? 0;
    const viewportPad = 8;
    let left =
      align === "right" ? rect.right - panelWidth : rect.left;
    const maxLeft = window.innerWidth - panelWidth - viewportPad;
    if (left > maxLeft) {
      left = Math.max(viewportPad, maxLeft);
    }
    if (left < viewportPad) {
      left = viewportPad;
    }
    setPanelAnchor((previous) => {
      const next = {
        top: rect.bottom + margin,
        left,
      };
      if (
        previous !== null &&
        previous.top === next.top &&
        previous.left === next.left
      ) {
        return previous;
      }
      return next;
    });
  }, [align]);

  useEffect(() => {
    const details = detailsRef.current;
    if (details === null) {
      return;
    }
    const onToggle = (): void => {
      if (!details.open) {
        setPanelAnchor(null);
        return;
      }
      updatePanelAnchor();
      requestAnimationFrame(() => {
        if (details.open) {
          updatePanelAnchor();
        }
      });
    };
    details.addEventListener("toggle", onToggle);
    return () => {
      details.removeEventListener("toggle", onToggle);
    };
  }, [updatePanelAnchor]);

  useEffect(() => {
    if (panelAnchor === null) {
      return;
    }
    const onLayout = (): void => {
      const details = detailsRef.current;
      if (details !== null && details.open) {
        updatePanelAnchor();
      }
    };
    window.addEventListener("resize", onLayout);
    window.addEventListener("scroll", onLayout, true);
    return () => {
      window.removeEventListener("resize", onLayout);
      window.removeEventListener("scroll", onLayout, true);
    };
  }, [panelAnchor, updatePanelAnchor]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent): void => {
      const root = detailsRef.current;
      if (root === null || !root.open) {
        return;
      }
      const target = event.target;
      if (target instanceof Node) {
        if (root.contains(target)) {
          return;
        }
        if (panelRef.current?.contains(target) === true) {
          return;
        }
      }
      closeDetails(root);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const closeMenu = useCallback((): void => {
    closeDetails(detailsRef.current);
  }, []);

  const panel =
    panelAnchor === null
      ? null
      : createPortal(
          <ToolbarDropdownCloseContext.Provider value={closeMenu}>
            <div
              ref={panelRef}
              className={`fixed z-[100] rounded-md border border-editor-border bg-editor-panel py-1 text-editor-text shadow-lg ${panelClassName}`}
              style={{ top: panelAnchor.top, left: panelAnchor.left }}
              onPointerDown={(event) => {
                event.stopPropagation();
              }}
            >
              {children}
            </div>
          </ToolbarDropdownCloseContext.Provider>,
          document.body,
        );

  return (
    <>
      <details ref={detailsRef} className={detailsClassName}>
        <summary
          ref={summaryRef}
          className={`${triggerClassName} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
          title={triggerHint !== undefined ? triggerTitle : undefined}
        >
          {label}
        </summary>
      </details>
      {panel}
    </>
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
  const closeMenu = useContext(ToolbarDropdownCloseContext);
  const itemTitle = useInstructionHint(hint ?? "");
  return (
    <button
      type="button"
      disabled={disabled}
      title={hint !== undefined ? itemTitle : undefined}
      className="block w-full px-3 py-1.5 text-left text-xs hover:bg-editor-chrome disabled:opacity-50"
      onClick={() => {
        onSelect();
        closeMenu?.();
      }}
    >
      {label}
    </button>
  );
}