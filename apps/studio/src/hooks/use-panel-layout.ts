import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "motionforge.studio.panelWidths";

const DEFAULT_LEFT_PX = 240;
const DEFAULT_RIGHT_PX = 280;
const MIN_PX = 160;
const MAX_PX = 480;

type PanelWidths = {
  left: number;
  right: number;
};

function readStoredWidths(): PanelWidths {
  if (typeof window === "undefined") {
    return { left: DEFAULT_LEFT_PX, right: DEFAULT_RIGHT_PX };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return { left: DEFAULT_LEFT_PX, right: DEFAULT_RIGHT_PX };
    }
    const parsed = JSON.parse(raw) as PanelWidths;
    const left =
      typeof parsed.left === "number"
        ? Math.min(MAX_PX, Math.max(MIN_PX, parsed.left))
        : DEFAULT_LEFT_PX;
    const right =
      typeof parsed.right === "number"
        ? Math.min(MAX_PX, Math.max(MIN_PX, parsed.right))
        : DEFAULT_RIGHT_PX;
    return { left, right };
  } catch {
    return { left: DEFAULT_LEFT_PX, right: DEFAULT_RIGHT_PX };
  }
}

function clampWidth(value: number): number {
  return Math.min(MAX_PX, Math.max(MIN_PX, value));
}

export function usePanelLayout(): {
  leftWidthPx: number;
  rightWidthPx: number;
  resizeLeft: (deltaPx: number) => void;
  resizeRight: (deltaPx: number) => void;
} {
  const [widths, setWidths] = useState<PanelWidths>(() => readStoredWidths());

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--panel-left-width", `${String(widths.left)}px`);
    root.style.setProperty("--panel-right-width", `${String(widths.right)}px`);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(widths));
  }, [widths]);

  const resizeLeft = useCallback((deltaPx: number) => {
    setWidths((previous) => ({
      ...previous,
      left: clampWidth(previous.left + deltaPx),
    }));
  }, []);

  const resizeRight = useCallback((deltaPx: number) => {
    setWidths((previous) => ({
      ...previous,
      right: clampWidth(previous.right - deltaPx),
    }));
  }, []);

  return {
    leftWidthPx: widths.left,
    rightWidthPx: widths.right,
    resizeLeft,
    resizeRight,
  };
}