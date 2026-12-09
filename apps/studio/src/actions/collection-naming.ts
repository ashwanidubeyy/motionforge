import type { SceneDocument } from "@motionforge/schema";

const BASE_NAME = "Collection";

export function allocateCollectionName(document: SceneDocument): string {
  const existing = new Set(
    Object.values(document.collections).map((collection) => collection.name),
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