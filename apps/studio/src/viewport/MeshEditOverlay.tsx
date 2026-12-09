import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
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
import {
  collectUniqueEdgeSegments,
  type MeshEditSelectionMode,
} from "../mesh-edit/mesh-edit-topology";
import { getActiveSceneHandle } from "./scene-bridge-registry";
import { findFirstMesh } from "./mesh-edit-geometry";
import { setMeshEditTargetPickable } from "./mesh-edit-pick-guard";
import { pickClosestEdgeKey } from "./mesh-edit-edge-pick";
import { pickFaceIndex } from "./mesh-edit-face-pick";
import {
  pickClosestVertexIndex,
  setSceneRootsPickable,
} from "./mesh-edit-vertex-pick";

const vertexPointColor = new Color("#fbbf24");
const vertexSelectedColor = new Color("#60a5fa");
const edgeBaseColor = new Color("#a8a29e");
const edgeSelectedColor = new Color("#60a5fa");
const faceHighlightColor = new Color("#60a5fa");

const VERTEX_PICK_RADIUS_PX = 14;
const EDGE_PICK_RADIUS_PX = 12;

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

function readPositionsArray(
  bufferPositions: readonly number[] | null,
  mesh: Mesh,
): Float32Array | null {
  if (bufferPositions !== null) {
    return new Float32Array(bufferPositions);
  }
  const expanded = readExpandedPositionArray(mesh);
  return expanded.length === 0 ? null : expanded;
}

function useMeshEditPickGuard(
  objectId: string,
  selectionMode: MeshEditSelectionMode,
): void {
  useEffect(() => {
    const handle = getActiveSceneHandle();
    if (handle === null) {
      return;
    }
    setSceneRootsPickable(handle.objectMap, false, setMeshEditTargetPickable);
    if (selectionMode === "face") {
      const root = handle.objectMap.get(objectId);
      if (root !== undefined) {
        setMeshEditTargetPickable(root, true);
      }
    }
    return () => {
      setSceneRootsPickable(handle.objectMap, true, setMeshEditTargetPickable);
    };
  }, [objectId, selectionMode]);
}

function useMeshEditPointerPick(
  objectId: string,
  selectionMode: MeshEditSelectionMode,
  bufferPositions: readonly number[] | null,
): void {
  const { camera, gl, invalidate } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const onPointerDown = (event: PointerEvent): void => {
      const edit = useMeshEditStore.getState();
      if (!edit.active || edit.objectId !== objectId) {
        return;
      }
      if (edit.selectionMode !== selectionMode) {
        return;
      }
      const root = getActiveSceneHandle()?.objectMap.get(objectId);
      const mesh = root === undefined ? null : findFirstMesh(root);
      if (mesh === null) {
        return;
      }
      const toggle = event.metaKey === true || event.ctrlKey === true;
      if (selectionMode === "vertex") {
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
        edit.toggleVertex(index, toggle);
        invalidate();
        return;
      }
      if (selectionMode === "edge") {
        const key = pickClosestEdgeKey({
          mesh,
          camera,
          clientX: event.clientX,
          clientY: event.clientY,
          canvas,
          maxDistancePx: EDGE_PICK_RADIUS_PX,
          bufferPositions,
        });
        if (key === null) {
          return;
        }
        event.stopPropagation();
        event.preventDefault();
        edit.toggleEdge(key, toggle);
        invalidate();
        return;
      }
      const faceIndex = pickFaceIndex({
        mesh,
        camera,
        clientX: event.clientX,
        clientY: event.clientY,
        canvas,
      });
      if (faceIndex === null) {
        return;
      }
      event.stopPropagation();
      event.preventDefault();
      edit.toggleFace(faceIndex, toggle);
      invalidate();
    };
    canvas.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [objectId, selectionMode, bufferPositions, camera, gl, invalidate]);
}

function MeshEditVertexPoints({
  objectId,
  vertexIndices,
  bufferPositions,
}: {
  objectId: string;
  vertexIndices: readonly number[];
  bufferPositions: readonly number[] | null;
}) {
  const { invalidate } = useThree();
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
  const geometrySyncKey =
    bufferPositions === null ? "" : bufferPositions.join(",");

  useEffect(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const mesh = root === undefined ? null : findFirstMesh(root);
    if (mesh === null) {
      return;
    }
    const positions = readPositionsArray(bufferPositions, mesh);
    if (positions === null) {
      return;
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

  if (pointsObject === null) {
    return null;
  }

  return <primitive object={pointsObject} />;
}

function MeshEditEdgeLines({
  objectId,
  selectedEdgeKeys,
  bufferPositions,
}: {
  objectId: string;
  selectedEdgeKeys: readonly string[];
  bufferPositions: readonly number[] | null;
}) {
  const [linesObject, setLinesObject] = useState<LineSegments | null>(null);
  const linesRef = useRef<LineSegments | null>(null);
  const geometryRef = useRef<BufferGeometry | null>(null);
  const selectionKey = useMemo(() => selectedEdgeKeys.join(","), [selectedEdgeKeys]);
  const selectedSet = useMemo(() => new Set(selectedEdgeKeys), [selectionKey]);
  const geometrySyncKey =
    bufferPositions === null ? "" : bufferPositions.join(",");

  useEffect(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const mesh = root === undefined ? null : findFirstMesh(root);
    if (mesh === null) {
      return;
    }
    const positions = readPositionsArray(bufferPositions, mesh);
    if (positions === null) {
      return;
    }
    const positionList = [...positions];
    const segments = collectUniqueEdgeSegments(positionList);
    const linePositions = new Float32Array(segments.length * 6);
    const lineColors = new Float32Array(segments.length * 6);
    segments.forEach((segment, segmentIndex) => {
      const base = segmentIndex * 6;
      const read = (vertexIndex: number, offset: number): void => {
        const vertexBase = vertexIndex * 3;
        linePositions[offset] = positionList[vertexBase] ?? 0;
        linePositions[offset + 1] = positionList[vertexBase + 1] ?? 0;
        linePositions[offset + 2] = positionList[vertexBase + 2] ?? 0;
      };
      read(segment.vertexIndexA, base);
      read(segment.vertexIndexB, base + 3);
      const color = selectedSet.has(segment.key)
        ? edgeSelectedColor
        : edgeBaseColor;
      for (let channel = 0; channel < 6; channel += 3) {
        lineColors[base + channel] = color.r;
        lineColors[base + channel + 1] = color.g;
        lineColors[base + channel + 2] = color.b;
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(linePositions, 3));
    geometry.setAttribute("color", new BufferAttribute(lineColors, 3));
    const material = new LineBasicMaterial({
      vertexColors: true,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    const lines = new LineSegments(geometry, material);
    lines.frustumCulled = false;
    lines.renderOrder = 10_000;
    lines.matrixAutoUpdate = false;
    lines.raycast = () => {
      return;
    };
    geometryRef.current = geometry;
    linesRef.current = lines;
    setLinesObject(lines);

    return () => {
      linesRef.current = null;
      geometry.dispose();
      material.dispose();
      geometryRef.current = null;
      setLinesObject(null);
    };
  }, [objectId, geometrySyncKey, bufferPositions, selectionKey, selectedSet]);

  useFrame(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const mesh = root === undefined ? null : findFirstMesh(root);
    const lines = linesRef.current;
    if (mesh === null || lines === null) {
      return;
    }
    mesh.updateWorldMatrix(true, false);
    lines.matrix.copy(mesh.matrixWorld);
    lines.matrixWorld.copy(mesh.matrixWorld);
  });

  if (linesObject === null) {
    return null;
  }

  return <primitive object={linesObject} />;
}

function MeshEditFaceHighlight({
  objectId,
  faceIndices,
  bufferPositions,
}: {
  objectId: string;
  faceIndices: readonly number[];
  bufferPositions: readonly number[] | null;
}) {
  const [meshObject, setMeshObject] = useState<Mesh | null>(null);
  const meshRef = useRef<Mesh | null>(null);
  const faceKey = useMemo(() => faceIndices.join(","), [faceIndices]);
  const geometrySyncKey =
    bufferPositions === null ? "" : bufferPositions.join(",");

  useEffect(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const sceneMesh = root === undefined ? null : findFirstMesh(root);
    if (sceneMesh === null) {
      return;
    }
    const positions = readPositionsArray(bufferPositions, sceneMesh);
    if (positions === null) {
      return;
    }
    const positionList = [...positions];

    const buildGeometry = (indices: readonly number[]): BufferGeometry => {
      const verts = new Float32Array(indices.length * 9);
      indices.forEach((faceIndex, writeIndex) => {
        const readBase = faceIndex * 3;
        const writeBase = writeIndex * 9;
        for (let corner = 0; corner < 3; corner += 1) {
          const vertexIndex = readBase + corner;
          const vertexBase = vertexIndex * 3;
          const out = writeBase + corner * 3;
          verts[out] = positionList[vertexBase] ?? 0;
          verts[out + 1] = positionList[vertexBase + 1] ?? 0;
          verts[out + 2] = positionList[vertexBase + 2] ?? 0;
        }
      });
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(verts, 3));
      geometry.computeVertexNormals();
      return geometry;
    };

    const geometry = buildGeometry(faceIndices);
    const material = new MeshBasicMaterial({
      color: faceHighlightColor,
      transparent: true,
      opacity: 0.42,
      depthTest: true,
      depthWrite: false,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const highlight = new Mesh(geometry, material);
    highlight.frustumCulled = false;
    highlight.renderOrder = 9_999;
    highlight.matrixAutoUpdate = false;
    highlight.raycast = () => {
      return;
    };
    meshRef.current = highlight;
    setMeshObject(highlight);

    return () => {
      meshRef.current = null;
      geometry.dispose();
      material.dispose();
      setMeshObject(null);
    };
  }, [objectId, faceKey, geometrySyncKey, bufferPositions, faceIndices]);

  useFrame(() => {
    const root = getActiveSceneHandle()?.objectMap.get(objectId);
    const sceneMesh = root === undefined ? null : findFirstMesh(root);
    const highlight = meshRef.current;
    if (sceneMesh === null || highlight === null) {
      return;
    }
    sceneMesh.updateWorldMatrix(true, false);
    highlight.matrix.copy(sceneMesh.matrixWorld);
    highlight.matrixWorld.copy(sceneMesh.matrixWorld);
  });

  if (meshObject === null || faceIndices.length === 0) {
    return null;
  }

  return <primitive object={meshObject} />;
}

function MeshEditVisuals({
  objectId,
  selectionMode,
  vertexIndices,
  selectedEdgeKeys,
  selectedFaceIndices,
  bufferPositions,
}: {
  objectId: string;
  selectionMode: MeshEditSelectionMode;
  vertexIndices: readonly number[];
  selectedEdgeKeys: readonly string[];
  selectedFaceIndices: readonly number[];
  bufferPositions: readonly number[] | null;
}) {
  useMeshEditPickGuard(objectId, selectionMode);
  useMeshEditPointerPick(objectId, selectionMode, bufferPositions);

  if (selectionMode === "vertex") {
    return (
      <MeshEditVertexPoints
        objectId={objectId}
        vertexIndices={vertexIndices}
        bufferPositions={bufferPositions}
      />
    );
  }
  if (selectionMode === "edge") {
    return (
      <MeshEditEdgeLines
        objectId={objectId}
        selectedEdgeKeys={selectedEdgeKeys}
        bufferPositions={bufferPositions}
      />
    );
  }
  return (
    <>
      <MeshEditFaceHighlight
        objectId={objectId}
        faceIndices={selectedFaceIndices}
        bufferPositions={bufferPositions}
      />
    </>
  );
}

export function MeshEditOverlay() {
  const active = useMeshEditStore((state) => state.active);
  const objectId = useMeshEditStore((state) => state.objectId);
  const selectionMode = useMeshEditStore((state) => state.selectionMode);
  const vertexIndices = useMeshEditStore(
    (state) => state.selectedVertexIndices,
  );
  const selectedEdgeKeys = useMeshEditStore((state) => state.selectedEdgeKeys);
  const selectedFaceIndices = useMeshEditStore(
    (state) => state.selectedFaceIndices,
  );
  const playbackMode = usePlaybackStore((state) => state.mode);
  const selectedId = useSelectionStore((state) =>
    objectIdOfSelection(state.selection),
  );
  const bufferPositions = useSceneStore((state) => {
    if (objectId === null) {
      return null;
    }
    const object = state.document.objects[objectId];
    if (object?.type !== "mesh" || !isBufferMeshGeometry(object.geometry)) {
      return null;
    }
    return object.geometry.positions;
  });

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
    <MeshEditVisuals
      objectId={objectId}
      selectionMode={selectionMode}
      vertexIndices={vertexIndices}
      selectedEdgeKeys={selectedEdgeKeys}
      selectedFaceIndices={selectedFaceIndices}
      bufferPositions={bufferPositions}
    />
  );
}