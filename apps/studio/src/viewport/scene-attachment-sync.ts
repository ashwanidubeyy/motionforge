let syncHandler: (() => void) | null = null;
let detachHandler: (() => void) | null = null;

export function registerSceneAttachmentSync(handler: () => void): void {
  syncHandler = handler;
}

export function registerTransformControlsDetach(handler: () => void): void {
  detachHandler = handler;
}

export function unregisterSceneAttachmentSync(): void {
  syncHandler = null;
  detachHandler = null;
}

export function detachTransformControls(): void {
  detachHandler?.();
}

export function syncSceneAttachments(): void {
  syncHandler?.();
}
