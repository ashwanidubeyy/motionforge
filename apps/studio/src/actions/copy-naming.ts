import type { SceneDocument } from "@motionforge/schema";

export function allocateCopyName(
  document: SceneDocument,
  baseName: string,
): string {
  const existing = new Set(
    Object.values(document.objects).map((object) => object.name),
  );
  const candidate = `${baseName} copy`;
  if (!existing.has(candidate)) {
    return candidate;
  }
  let index = 2;
  while (existing.has(`${candidate} ${String(index)}`)) {
    index += 1;
  }
  return `${candidate} ${String(index)}`;
}