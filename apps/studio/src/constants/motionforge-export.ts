export const MOTIONFORGE_EXPORT_PATH = "/motionforge/export";

/** @deprecated Dev-only alias; middleware accepts both paths. */
export const MOTIONFORGE_EXPORT_PATH_LEGACY = "/__motionforge/export";

export function isMotionforgeExportPath(pathname: string): boolean {
  return (
    pathname === MOTIONFORGE_EXPORT_PATH ||
    pathname === MOTIONFORGE_EXPORT_PATH_LEGACY
  );
}