import type {
  MeshGeometry,
  MeshObject,
  PerspectiveCamera,
  SceneDocument,
  SceneLight,
  SceneObject,
  StandardMaterial,
  Transform,
} from "@motionforge/schema";

export type UpdateTransformOperation = {
  type: "updateTransform";
  id: string;
  transform: Transform;
};

export type AddObjectOperation = {
  type: "add";
  object: SceneObject;
};

export type RemoveObjectOperation = {
  type: "remove";
  id: string;
};

export type ReplaceObjectOperation = {
  type: "replace";
  object: MeshObject;
};

export type ReparentObjectOperation = {
  type: "reparent";
  id: string;
  parentId: string | null;
};

export type RenameObjectOperation = {
  type: "rename";
  id: string;
  name: string;
};

export type SetVisibleOperation = {
  type: "setVisible";
  id: string;
  visible: boolean;
};

export type ReplaceGeometryOperation = {
  type: "replaceGeometry";
  id: string;
  geometry: MeshGeometry;
};

export type SetObjectMaterialOperation = {
  type: "setObjectMaterial";
  id: string;
  materialId: string;
};

export type UpdateMaterialOperation = {
  type: "updateMaterial";
  material: StandardMaterial;
};

export type AddLightOperation = {
  type: "addLight";
  light: SceneLight;
};

export type RemoveLightOperation = {
  type: "removeLight";
  id: string;
};

export type UpdateLightOperation = {
  type: "updateLight";
  light: SceneLight;
};

export type UpdateCameraOperation = {
  type: "updateCamera";
  camera: PerspectiveCamera;
};

export type SetActiveCameraOperation = {
  type: "setActiveCamera";
  camera: PerspectiveCamera;
};

export type SetBackgroundOperation = {
  type: "setBackground";
  color: string;
};

export type RefreshAssetsOperation = {
  type: "refreshAssets";
};

export type UpdateShadowsOperation = {
  type: "updateShadows";
  enabled: boolean;
};

export type UpdateSceneEnvironmentOperation = {
  type: "updateSceneEnvironment";
};

export type RebuildSceneOperation = {
  type: "rebuild";
};

export type SceneOperation =
  | UpdateTransformOperation
  | AddObjectOperation
  | RemoveObjectOperation
  | ReplaceObjectOperation
  | ReparentObjectOperation
  | RenameObjectOperation
  | SetVisibleOperation
  | ReplaceGeometryOperation
  | SetObjectMaterialOperation
  | UpdateMaterialOperation
  | AddLightOperation
  | RemoveLightOperation
  | UpdateLightOperation
  | UpdateCameraOperation
  | SetActiveCameraOperation
  | SetBackgroundOperation
  | RefreshAssetsOperation
  | UpdateShadowsOperation
  | UpdateSceneEnvironmentOperation
  | RebuildSceneOperation;

function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

function transformsEqual(left: Transform, right: Transform): boolean {
  return stableJson(left) === stableJson(right);
}

function meshGeometryEqual(left: MeshObject, right: MeshObject): boolean {
  return stableJson(left.geometry) === stableJson(right.geometry);
}

function depthOf(
  document: SceneDocument,
  id: string,
  cache: Map<string, number>,
): number {
  const cached = cache.get(id);
  if (cached !== undefined) {
    return cached;
  }
  const object = document.objects[id];
  if (object === undefined || object.parentId === null) {
    cache.set(id, 0);
    return 0;
  }
  const value = depthOf(document, object.parentId, cache) + 1;
  cache.set(id, value);
  return value;
}

function removalOrder(document: SceneDocument, removedIds: string[]): string[] {
  const depthCache = new Map<string, number>();
  return [...removedIds].sort(
    (a, b) =>
      depthOf(document, b, depthCache) - depthOf(document, a, depthCache),
  );
}

function additionOrder(document: SceneDocument, addedIds: string[]): string[] {
  const depthCache = new Map<string, number>();
  return [...addedIds].sort(
    (a, b) =>
      depthOf(document, a, depthCache) - depthOf(document, b, depthCache),
  );
}

function isWholesaleObjectReplace(
  previousIds: Set<string>,
  nextIds: Set<string>,
): boolean {
  if (previousIds.size === 0 || nextIds.size === 0) {
    return false;
  }
  const overlap = [...previousIds].filter((id) => nextIds.has(id)).length;
  return overlap === 0;
}

export function diffScenes(
  previous: SceneDocument,
  next: SceneDocument,
): SceneOperation[] {
  const previousIds = new Set(Object.keys(previous.objects));
  const nextIds = new Set(Object.keys(next.objects));

  if (isWholesaleObjectReplace(previousIds, nextIds)) {
    return [{ type: "rebuild" }];
  }

  const operations: SceneOperation[] = [];
  const removed: string[] = [];
  const added: string[] = [];

  for (const id of previousIds) {
    if (!nextIds.has(id)) {
      removed.push(id);
      continue;
    }
    const prevObject = previous.objects[id];
    const nextObject = next.objects[id];
    if (
      prevObject !== undefined &&
      nextObject !== undefined &&
      prevObject.type !== nextObject.type
    ) {
      removed.push(id);
      added.push(id);
      continue;
    }
    if (
      prevObject !== undefined &&
      nextObject !== undefined &&
      prevObject.type === "model" &&
      nextObject.type === "model"
    ) {
      const prevModel = stableJson({
        assetId: prevObject.assetId,
        materialId: prevObject.materialId,
        materialOverrides: prevObject.materialOverrides,
      });
      const nextModel = stableJson({
        assetId: nextObject.assetId,
        materialId: nextObject.materialId,
        materialOverrides: nextObject.materialOverrides,
      });
      if (prevModel !== nextModel) {
        removed.push(id);
        added.push(id);
      }
    }
  }
  for (const id of nextIds) {
    if (!previousIds.has(id)) {
      added.push(id);
    }
  }

  for (const id of removalOrder(previous, removed)) {
    operations.push({ type: "remove", id });
  }

  for (const id of Object.keys(previous.lights)) {
    const prevLight = previous.lights[id];
    const nextLight = next.lights[id];
    if (
      prevLight !== undefined &&
      (nextLight === undefined || nextLight.type !== prevLight.type)
    ) {
      operations.push({ type: "removeLight", id });
    }
  }

  for (const id of Object.keys(next.materials)) {
    const nextMaterial = next.materials[id];
    const prevMaterial = previous.materials[id];
    if (
      nextMaterial !== undefined &&
      stableJson(prevMaterial) !== stableJson(nextMaterial)
    ) {
      operations.push({ type: "updateMaterial", material: nextMaterial });
    }
  }

  for (const id of additionOrder(next, added)) {
    const object = next.objects[id];
    if (object !== undefined) {
      operations.push({ type: "add", object });
    }
  }

  for (const id of Object.keys(next.lights)) {
    const nextLight = next.lights[id];
    const prevLight = previous.lights[id];
    if (nextLight === undefined) {
      continue;
    }
    if (prevLight === undefined || prevLight.type !== nextLight.type) {
      operations.push({ type: "addLight", light: nextLight });
    }
  }

  for (const id of nextIds) {
    if (!previousIds.has(id)) {
      continue;
    }
    const prevObject = previous.objects[id];
    const nextObject = next.objects[id];
    if (
      prevObject === undefined ||
      nextObject === undefined ||
      prevObject.type !== nextObject.type
    ) {
      continue;
    }
    if (prevObject.parentId !== nextObject.parentId) {
      operations.push({
        type: "reparent",
        id,
        parentId: nextObject.parentId,
      });
    }
    if (prevObject.name !== nextObject.name) {
      operations.push({ type: "rename", id, name: nextObject.name });
    }
    if (prevObject.visible !== nextObject.visible) {
      operations.push({
        type: "setVisible",
        id,
        visible: nextObject.visible,
      });
    }
    if (prevObject.type === "mesh" && nextObject.type === "mesh") {
      if (!meshGeometryEqual(prevObject, nextObject)) {
        operations.push({
          type: "replaceGeometry",
          id,
          geometry: nextObject.geometry,
        });
      }
      if (prevObject.materialId !== nextObject.materialId) {
        operations.push({
          type: "setObjectMaterial",
          id,
          materialId: nextObject.materialId,
        });
      }
    }
    if (!transformsEqual(prevObject.transform, nextObject.transform)) {
      operations.push({
        type: "updateTransform",
        id,
        transform: nextObject.transform,
      });
    }
  }

  for (const id of Object.keys(next.lights)) {
    const nextLight = next.lights[id];
    const prevLight = previous.lights[id];
    if (
      nextLight === undefined ||
      prevLight === undefined ||
      nextLight.type !== prevLight.type
    ) {
      continue;
    }
    if (stableJson(prevLight) !== stableJson(nextLight)) {
      operations.push({ type: "updateLight", light: nextLight });
    }
  }

  if (previous.activeCameraId === next.activeCameraId) {
    const camera = next.cameras[next.activeCameraId];
    const prevCamera = previous.cameras[previous.activeCameraId];
    if (camera !== undefined && stableJson(prevCamera) !== stableJson(camera)) {
      operations.push({ type: "updateCamera", camera });
    }
  } else {
    const camera = next.cameras[next.activeCameraId];
    if (camera !== undefined) {
      operations.push({ type: "setActiveCamera", camera });
    }
  }

  if (previous.settings.backgroundColor !== next.settings.backgroundColor) {
    operations.push({
      type: "setBackground",
      color: next.settings.backgroundColor,
    });
  }

  if (stableJson(previous.assetManifest) !== stableJson(next.assetManifest)) {
    operations.push({ type: "refreshAssets" });
  }

  const previousEnvironment =
    "environment" in previous.settings
      ? previous.settings.environment
      : undefined;
  const nextEnvironment =
    "environment" in next.settings ? next.settings.environment : undefined;
  if (stableJson(previousEnvironment) !== stableJson(nextEnvironment)) {
    operations.push({ type: "updateSceneEnvironment" });
  }

  const previousShadows = previous.settings.shadows?.enabled ?? true;
  const nextShadows = next.settings.shadows?.enabled ?? true;
  if (previousShadows !== nextShadows) {
    operations.push({ type: "updateShadows", enabled: nextShadows });
  }

  return operations;
}
