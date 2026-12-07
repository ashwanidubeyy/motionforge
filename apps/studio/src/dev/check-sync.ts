import type { SceneDocument } from "@motionforge/schema";
import type { SceneHandle } from "@motionforge/runtime";
import {
  meshIdsReachableFromSceneRoot,
  objectIdsForDocument,
} from "../viewport/scene-sync-verification";

export type SyncCheckPayload = {
  selectedObjectId: string | null;
};

export type SyncCheckResult =
  | ({ ok: true } & SyncCheckPayload)
  | ({ ok: false; mismatches: string[] } & SyncCheckPayload);

export function checkDocumentHandleSync(
  document: SceneDocument,
  handle: SceneHandle | null,
  selectedObjectId: string | null,
): SyncCheckResult {
  if (handle === null) {
    return {
      ok: false,
      mismatches: ["No active SceneHandle registered"],
      selectedObjectId,
    };
  }

  const mismatches: string[] = [];
  const documentIds = objectIdsForDocument(document);
  const mapIds = new Set(handle.objectMap.keys());
  const sceneMeshIds = meshIdsReachableFromSceneRoot(handle.scene);

  if (documentIds.size > 0 && mapIds.size === 0) {
    mismatches.push(
      "Document has objects but handle.objectMap is empty (handle may be disposed or bridge desynced)",
    );
  }

  for (const id of documentIds) {
    if (!mapIds.has(id)) {
      mismatches.push(`Document id "${id}" missing from handle.objectMap`);
    }
    if (!sceneMeshIds.has(id)) {
      mismatches.push(
        `Document id "${id}" missing from meshes under handle.scene`,
      );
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
    return { ok: false, mismatches, selectedObjectId };
  }
  return { ok: true, selectedObjectId };
}