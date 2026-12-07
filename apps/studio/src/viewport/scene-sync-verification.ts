import type { SceneDocument } from "@motionforge/schema";
import type { Scene } from "three";
import { Mesh } from "three";

export function objectIdsForDocument(document: SceneDocument): Set<string> {
  return new Set(Object.keys(document.objects));
}

export function meshIdsReachableFromSceneRoot(scene: Scene): Set<string> {
  const ids = new Set<string>();
  scene.traverse((node) => {
    if (node instanceof Mesh) {
      const raw: unknown = node.userData["motionforgeId"];
      if (typeof raw === "string") {
        ids.add(raw);
      }
    }
  });
  return ids;
}