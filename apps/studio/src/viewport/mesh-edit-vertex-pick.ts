import type { Camera, Mesh, Object3D } from "three";
import { Vector3 } from "three";

const vertexWorldScratch = new Vector3();

export function pickClosestVertexIndex(params: {
  mesh: Mesh;
  camera: Camera;
  clientX: number;
  clientY: number;
  canvas: HTMLElement;
  maxDistancePx: number;
}): number | null {
  const rect = params.canvas.getBoundingClientRect();
  const clickX = params.clientX - rect.left;
  const clickY = params.clientY - rect.top;
  const positions = params.mesh.geometry.attributes.position;
  if (positions === undefined) {
    return null;
  }
  params.mesh.updateWorldMatrix(true, false);
  let bestIndex: number | null = null;
  let bestDistance = params.maxDistancePx;
  for (let index = 0; index < positions.count; index += 1) {
    vertexWorldScratch.fromBufferAttribute(positions, index);
    params.mesh.localToWorld(vertexWorldScratch);
    vertexWorldScratch.project(params.camera);
    const screenX = (vertexWorldScratch.x * 0.5 + 0.5) * rect.width;
    const screenY = (-vertexWorldScratch.y * 0.5 + 0.5) * rect.height;
    const distance = Math.hypot(screenX - clickX, screenY - clickY);
    if (distance > bestDistance) {
      continue;
    }
    bestDistance = distance;
    bestIndex = index;
  }
  return bestIndex;
}

export function setSceneRootsPickable(
  objectMap: ReadonlyMap<string, Object3D>,
  pickable: boolean,
  setRootPickable: (root: Object3D, enabled: boolean) => void,
): void {
  for (const root of objectMap.values()) {
    setRootPickable(root, pickable);
  }
}