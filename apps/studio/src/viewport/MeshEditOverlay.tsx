import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
} from "three";
import { usePlaybackStore } from "../stores/playback-store";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import {
  objectIdOfSelection,
  useSelectionStore,
} from "../stores/selection-store";
import { isInteractionPreviewActive } from "../stores/viewport-store";
import { useSceneStore } from "../stores/scene-store";
import {
  isBufferMeshGeometry,
  readExpandedPositionArray,
} from "../mesh-edit/bake-mesh-geometry";
import { getActiveSceneHandle } from "./scene-bridge-registry";
import { findFirstMesh } from "./mesh-edit-geometry";
import { setMeshEditTargetPickable } from "./mesh-edit-pick-guard";
import {
  pickClosestVertexIndex,
  setSceneRootsPickable,
} from "./mesh-edit-vertex-pick";

const vertexPointColor = new Color("#fbbf24");
const vertexSelectedColor = new Color("#60a5fa");
const VERTEX_PICK_RADIUS_PX = 14;

function writeVertexColors(
  colors: BufferAttribute,
  selected: ReadonlySet<number>,
): void {
  const count = colors.count;
  for (let index = 0; index < count; index += 1) {
    const color = selected.has(index) ? vertexSelectedColor : vertexPointColor;
    colors.setXYZ(index, color.r, color.g, color.b);
  }
  colors.needsUpdate = true;
}

function MeshEditPoints({
  objectId,
  vertexIndices,
}: {
  objectId: string;
  vertexIndices: readonly number[];
}) {
  const { camera, gl, invalidate, raycaster } = useThree();
  const [pointsObject, setPointsObject] = useState<Points | null>(null);
  const pointsRef = useRef<Points | null>(null);
  const geometryRef = useRef<BufferGeometry | null>(null);
  const vertexSelectionKey = useMemo(
    () => vertexIndices.join(","),
    [vertexIndices],
  );
  const selectedSet = useMemo(
    () => new Set(vertexIndices),
    [vertexSelectionKey],
  );
  const bufferPositions = useSceneStore((state) => {
    const object = state.document.objects[objectId];
    if (object?.type !== "mesh" || !isBufferMeshGeometry(object.geometry)) {
      return null;
    }
    return object.geometry.positions;
  });
  const geometrySyncKey =
    bufferPositions === null ? "" : bufferPositions.join(",");

  useEffect(() => {
    const previousThreshold = raycaster.params.Points.threshold;
    raycaster.params.Points.threshold = 0.2;
    return () => {
      raycaster.params.Points.threshold = previousThreshold;
    };
  }, [raycaster]);

  useEffect(() => {
    const handle = getActiveSceneHandle();
    if (handle === null) {
      return;
    }
    setSceneRootsPickable(handle.objectMap, false, setMeshEditTargetPickable);
    return () => {
      setSceneRootsPickable(handle.objectMap, true, setMeshEditTargetPickable);
    };
  }, [objectId]);

  useEffect(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const mesh = root === undefined ? null : findFirstMesh(root);
    if (mesh === null) {
      return;
    }
    let positions: Float32Array;
    if (bufferPositions !== null) {
      positions = new Float32Array(bufferPositions);
    } else {
      positions = readExpandedPositionArray(mesh);
      if (positions.length === 0) {
        return;
      }
    }
    const count = positions.length / 3;
    const colors = new BufferAttribute(new Float32Array(count * 3), 3);
    writeVertexColors(colors, selectedSet);

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("color", colors);
    const material = new PointsMaterial({
      size: 10,
      sizeAttenuation: false,
      vertexColors: true,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 10_000;
    points.matrixAutoUpdate = false;
    points.raycast = () => {
      return;
    };
    geometryRef.current = geometry;
    pointsRef.current = points;
    setPointsObject(points);

    return () => {
      pointsRef.current = null;
      geometry.dispose();
      material.dispose();
      geometryRef.current = null;
      setPointsObject(null);
    };
  }, [objectId, geometrySyncKey, bufferPositions]);

  useEffect(() => {
    const geometry = geometryRef.current;
    if (geometry === null) {
      return;
    }
    const colors = geometry.getAttribute("color");
    if (!(colors instanceof BufferAttribute)) {
      return;
    }
    writeVertexColors(colors, selectedSet);
    invalidate();
  }, [vertexSelectionKey, selectedSet, invalidate]);

  useFrame(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const mesh = root === undefined ? null : findFirstMesh(root);
    const points = pointsRef.current;
    if (mesh === null || points === null) {
      return;
    }
    mesh.updateWorldMatrix(true, false);
    points.matrix.copy(mesh.matrixWorld);
    points.matrixWorld.copy(mesh.matrixWorld);
  });

  useEffect(() => {
    const canvas = gl.domElement;
    const onPointerDown = (event: PointerEvent): void => {
      if (!useMeshEditStore.getState().active) {
        return;
      }
      if (useMeshEditStore.getState().objectId !== objectId) {
        return;
      }
      const root = getActiveSceneHandle()?.objectMap.get(objectId);
      const mesh = root === undefined ? null : findFirstMesh(root);
      if (mesh === null) {
        return;
      }
      const index = pickClosestVertexIndex({
        mesh,
        camera,
        clientX: event.clientX,
        clientY: event.clientY,
        canvas,
        maxDistancePx: VERTEX_PICK_RADIUS_PX,
      });
      if (index === null) {
        return;
      }
      event.stopPropagation();
      event.preventDefault();
      const toggle = event.metaKey === true || event.ctrlKey === true;
      useMeshEditStore.getState().toggleVertex(index, toggle);
      invalidate();
    };
    canvas.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [objectId, camera, gl, invalidate]);

  if (pointsObject === null) {
    return null;
  }

  return <primitive object={pointsObject} />;
}

export function MeshEditOverlay() {
  const active = useMeshEditStore((state) => state.active);
  const objectId = useMeshEditStore((state) => state.objectId);
  const vertexIndices = useMeshEditStore(
    (state) => state.selectedVertexIndices,
  );
  const playbackMode = usePlaybackStore((state) => state.mode);
  const selectedId = useSelectionStore((state) =>
    objectIdOfSelection(state.selection),
  );

  if (
    !active ||
    objectId === null ||
    playbackMode !== "editing" ||
    isInteractionPreviewActive()
  ) {
    return null;
  }

  if (selectedId !== objectId) {
    return null;
  }

  return (
    <MeshEditPoints objectId={objectId} vertexIndices={vertexIndices} />
  );
}