import type { Camera, Mesh } from "three";
import { Vector3 } from "three";
import {
  collectUniqueEdgeSegments,
  type MeshEditEdgeSegment,
} from "../mesh-edit/mesh-edit-topology";

const worldA = new Vector3();
const worldB = new Vector3();

function projectToScreen(
  local: Vector3,
  mesh: Mesh,
  camera: Camera,
  rect: DOMRect,
): { x: number; y: number } {
  mesh.localToWorld(local);
  local.project(camera);
  return {
    x: (local.x * 0.5 + 0.5) * rect.width,
    y: (-local.y * 0.5 + 0.5) * rect.height,
  };
}

function distancePointToSegmentPx(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const apx = px - ax;
  const apy = py - ay;
  const abLenSq = abx * abx + aby * aby;
  const t =
    abLenSq === 0 ? 0 : Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  return Math.hypot(px - cx, py - cy);
}

function distanceToEdgeSegmentPx(
  mesh: Mesh,
  camera: Camera,
  rect: DOMRect,
  clickX: number,
  clickY: number,
  segment: MeshEditEdgeSegment,
  positions: { getX: (index: number) => number; getY: (index: number) => number; getZ: (index: number) => number },
): number {
  worldA.set(
    positions.getX(segment.vertexIndexA),
    positions.getY(segment.vertexIndexA),
    positions.getZ(segment.vertexIndexA),
  );
  worldB.set(
    positions.getX(segment.vertexIndexB),
    positions.getY(segment.vertexIndexB),
    positions.getZ(segment.vertexIndexB),
  );
  const screenA = projectToScreen(worldA, mesh, camera, rect);
  const screenB = projectToScreen(worldB, mesh, camera, rect);
  return distancePointToSegmentPx(
    clickX,
    clickY,
    screenA.x,
    screenA.y,
    screenB.x,
    screenB.y,
  );
}

export function pickClosestEdgeKey(params: {
  mesh: Mesh;
  camera: Camera;
  clientX: number;
  clientY: number;
  canvas: HTMLElement;
  maxDistancePx: number;
  bufferPositions: readonly number[] | null;
}): string | null {
  const rect = params.canvas.getBoundingClientRect();
  const clickX = params.clientX - rect.left;
  const clickY = params.clientY - rect.top;
  params.mesh.updateWorldMatrix(true, false);

  const attribute = params.mesh.geometry.attributes.position;
  let positionsArray: readonly number[] | null = params.bufferPositions;
  const readAttribute =
    positionsArray === null && attribute !== undefined
      ? {
          getX: (index: number) => attribute.getX(index),
          getY: (index: number) => attribute.getY(index),
          getZ: (index: number) => attribute.getZ(index),
        }
      : null;

  if (positionsArray === null && readAttribute === null) {
    return null;
  }

  const positionList =
    positionsArray ??
    (() => {
      const count = attribute?.count ?? 0;
      const list: number[] = new Array(count * 3);
      for (let index = 0; index < count; index += 1) {
        list[index * 3] = attribute?.getX(index) ?? 0;
        list[index * 3 + 1] = attribute?.getY(index) ?? 0;
        list[index * 3 + 2] = attribute?.getZ(index) ?? 0;
      }
      return list;
    })();

  const segments = collectUniqueEdgeSegments(positionList);
  const positionReaders =
    readAttribute ??
    {
      getX: (index: number) => positionList[index * 3] ?? 0,
      getY: (index: number) => positionList[index * 3 + 1] ?? 0,
      getZ: (index: number) => positionList[index * 3 + 2] ?? 0,
    };

  let bestKey: string | null = null;
  let bestDistance = params.maxDistancePx;
  for (const segment of segments) {
    const distance = distanceToEdgeSegmentPx(
      params.mesh,
      params.camera,
      rect,
      clickX,
      clickY,
      segment,
      positionReaders,
    );
    if (distance > bestDistance) {
      continue;
    }
    bestDistance = distance;
    bestKey = segment.key;
  }
  return bestKey;
}