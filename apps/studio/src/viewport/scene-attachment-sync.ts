let syncHandler: (() => void) | null = null;

export function registerSceneAttachmentSync(handler: () => void): void {
  syncHandler = handler;
}

export function unregisterSceneAttachmentSync(): void {
  syncHandler = null;
}

export function syncSceneAttachments(): void {
  syncHandler?.();
}
