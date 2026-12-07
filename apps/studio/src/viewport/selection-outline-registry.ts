let refreshHandler: (() => void) | null = null;
let rebuildHandler: (() => void) | null = null;

export function registerSelectionOutlineRefresh(handler: () => void): void {
  refreshHandler = handler;
}

export function registerSelectionOutlineRebuild(handler: () => void): void {
  rebuildHandler = handler;
}

export function unregisterSelectionOutlineRegistry(): void {
  refreshHandler = null;
  rebuildHandler = null;
}

export function refreshSelectionOutline(): void {
  refreshHandler?.();
}

export function rebuildSelectionOutline(): void {
  rebuildHandler?.();
}