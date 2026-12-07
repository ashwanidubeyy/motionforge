const MAX_FILENAME_LENGTH = 120;

export function sanitizeSceneFilename(sceneName: string): string {
  const trimmed = sceneName.trim();
  if (trimmed.length === 0) {
    return "scene";
  }
  const safe = trimmed
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (safe.length === 0) {
    return "scene";
  }
  return safe.slice(0, MAX_FILENAME_LENGTH);
}