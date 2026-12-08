import type { SceneDocument } from "@motionforge/schema";

const BASE_NAME = "Group";

export function allocateGroupName(document: SceneDocument): string {
  const existing = new Set(
    Object.values(document.objects).map((object) => object.name),
  );
  if (!existing.has(BASE_NAME)) {
    return BASE_NAME;
  }
  let index = 2;
  while (existing.has(`${BASE_NAME} ${String(index)}`)) {
    index += 1;
  }
  return `${BASE_NAME} ${String(index)}`;
}
