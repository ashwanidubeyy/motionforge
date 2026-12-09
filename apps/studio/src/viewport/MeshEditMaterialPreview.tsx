import { useEffect } from "react";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { useSceneStore } from "../stores/scene-store";
import { requestViewportInvalidate } from "../playback/viewport-invalidate-registry";
import {
  clearMeshEditMaterialPreview,
  syncMeshEditMaterialPreview,
} from "./mesh-edit-material-preview";

function meshGeometryRevision(
  objectId: string | null,
  document: ReturnType<typeof useSceneStore.getState>["document"],
): string {
  if (objectId === null) {
    return "";
  }
  const object = document.objects[objectId];
  if (object?.type !== "mesh") {
    return "";
  }
  if (object.geometry.type === "buffer") {
    return `buffer:${String(object.geometry.positions.length)}`;
  }
  return object.geometry.type;
}

export function MeshEditMaterialPreview() {
  const active = useMeshEditStore((state) => state.active);
  const objectId = useMeshEditStore((state) => state.objectId);
  const geometryRevision = useSceneStore((state) =>
    meshGeometryRevision(objectId, state.document),
  );

  useEffect(() => {
    if (active && objectId !== null) {
      syncMeshEditMaterialPreview(objectId);
      requestViewportInvalidate();
      return () => {
        clearMeshEditMaterialPreview();
        requestViewportInvalidate();
      };
    }
    clearMeshEditMaterialPreview();
    requestViewportInvalidate();
    return undefined;
  }, [active, objectId, geometryRevision]);

  return null;
}