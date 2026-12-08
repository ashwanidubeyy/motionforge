let invalidateViewport: (() => void) | null = null;

export function registerViewportInvalidate(handler: () => void): void {
  invalidateViewport = handler;
}

export function unregisterViewportInvalidate(handler: () => void): void {
  if (invalidateViewport === handler) {
    invalidateViewport = null;
  }
}

export function requestViewportInvalidate(): void {
  invalidateViewport?.();
}