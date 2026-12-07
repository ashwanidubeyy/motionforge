let gizmoPointerActive = false;

export function setGizmoPointerActive(active: boolean): void {
  gizmoPointerActive = active;
}

export function isGizmoPointerActive(): boolean {
  return gizmoPointerActive;
}