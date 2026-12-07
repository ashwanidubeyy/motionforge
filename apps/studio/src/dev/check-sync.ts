import type { SceneDocument } from "@motionforge/schema";
import { Mesh } from "three";
import type { SceneHandle } from "@motionforge/runtime";

export type SyncCheckResult =
  | { ok: true }
  | { ok: false; mismatches: string[] };

function meshIdsInScene(handle: SceneHandle): Set<string> {
  const ids = new Set<string>();
  handle.scene.traverse((node) => {
    if (node instanceof Mesh) {
      const raw: unknown = node.userData["motionforgeId"];
      if (typeof raw === "string") {
        ids.add(raw);
      }
    }
  });
  return ids;
}

export function checkDocumentHandleSync(
  document: SceneDocument,
  handle: SceneHandle | null,
): SyncCheckResult {
  if (handle === null) {
    return { ok: false, mismatches: ["No active SceneHandle registered"] };
  }

  const mismatches: string[] = [];
  const documentIds = new Set(Object.keys(document.objects));
  const mapIds = new Set(handle.objectMap.keys());
  const sceneMeshIds = meshIdsInScene(handle);

  for (const id of documentIds) {
    if (!mapIds.has(id)) {
      mismatches.push(`Document id "${id}" missing from handle.objectMap`);
    }
    if (!sceneMeshIds.has(id)) {
      mismatches.push(`Document id "${id}" missing from mounted scene meshes`);
    }
  }
  for (const id of mapIds) {
    if (!documentIds.has(id)) {
      mismatches.push(`Handle objectMap id "${id}" missing from document`);
    }
  }
  for (const id of sceneMeshIds) {
    if (!documentIds.has(id)) {
      mismatches.push(`Scene mesh id "${id}" missing from document`);
    }
  }

  if (mapIds.size !== sceneMeshIds.size) {
    mismatches.push(
      `objectMap size (${String(mapIds.size)}) != scene mesh count (${String(sceneMeshIds.size)})`,
    );
  }

  if (mismatches.length > 0) {
    return { ok: false, mismatches };
  }
  return { ok: true };
}