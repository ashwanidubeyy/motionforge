import type { Camera, Mesh } from "three";
import { Raycaster, Vector2 } from "three";
import { faceIndexFromRaycastFaceIndex } from "../mesh-edit/mesh-edit-topology";

const ndcScratch = new Vector2();

export function pickFaceIndex(params: {
  mesh: Mesh;
  camera: Camera;
  clientX: number;
  clientY: number;
  canvas: HTMLElement;
}): number | null {
  const rect = params.canvas.getBoundingClientRect();
  ndcScratch.x = ((params.clientX - rect.left) / rect.width) * 2 - 1;
  ndcScratch.y = -((params.clientY - rect.top) / rect.height) * 2 + 1;
  const raycaster = new Raycaster();
  raycaster.setFromCamera(ndcScratch, params.camera);
  params.mesh.updateWorldMatrix(true, false);
  const hits = raycaster.intersectObject(params.mesh, false);
  if (hits.length === 0) {
    return null;
  }
  return faceIndexFromRaycastFaceIndex(hits[0]?.faceIndex);
}