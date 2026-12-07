import type { MeshObject, SceneDocument } from "./scene-schema.js";

export type ValidationIssue = {
  path: string;
  message: string;
};

export function collectCrossReferenceIssues(
  document: SceneDocument,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const objectIds = Object.keys(document.objects);

  if (objectIds.length !== new Set(objectIds).size) {
    issues.push({
      path: "objects",
      message: "Object record contains duplicate keys",
    });
  }

  const objectIdValues = new Set<string>();
  for (const objectId of objectIds) {
    const objectEntry = document.objects[objectId];
    if (objectEntry === undefined) {
      continue;
    }
    if (objectIdValues.has(objectEntry.id)) {
      issues.push({
        path: `objects.${objectEntry.id}.id`,
        message: `Duplicate object id "${objectEntry.id}"`,
      });
    }
    objectIdValues.add(objectEntry.id);
    if (objectEntry.id !== objectId) {
      issues.push({
        path: `objects.${objectId}.id`,
        message: "Object id field must match its record key",
      });
    }
    if (objectEntry.parentId !== null) {
      if (!(objectEntry.parentId in document.objects)) {
        issues.push({
          path: `objects.${objectId}.parentId`,
          message: `Unknown parent object "${objectEntry.parentId}"`,
        });
      }
    }
  }

  const rootIdSet = new Set(document.rootIds);
  if (rootIdSet.size !== document.rootIds.length) {
    issues.push({
      path: "rootIds",
      message: "rootIds contains duplicate entries",
    });
  }

  for (const rootId of document.rootIds) {
    if (!(rootId in document.objects)) {
      issues.push({
        path: "rootIds",
        message: `Unknown root object id "${rootId}"`,
      });
      continue;
    }
    const rootObject = document.objects[rootId];
    if (rootObject !== undefined && rootObject.parentId !== null) {
      issues.push({
        path: `objects.${rootId}.parentId`,
        message: "Root-listed object must have parentId null",
      });
    }
  }

  for (const objectId of objectIds) {
    const objectEntry = document.objects[objectId];
    if (objectEntry === undefined) {
      continue;
    }
    if (objectEntry.parentId === null && !rootIdSet.has(objectId)) {
      issues.push({
        path: `objects.${objectId}`,
        message: "Object with parentId null must appear in rootIds",
      });
    }
  }

  for (const objectId of objectIds) {
    if (hasParentCycle(objectId, document)) {
      issues.push({
        path: `objects.${objectId}.parentId`,
        message: "Parent chain contains a cycle",
      });
    }
  }

  if (!(document.activeCameraId in document.cameras)) {
    issues.push({
      path: "activeCameraId",
      message: `Unknown camera "${document.activeCameraId}"`,
    });
  }

  const cameraIds = Object.keys(document.cameras);
  for (const cameraId of cameraIds) {
    const camera = document.cameras[cameraId];
    if (camera !== undefined && camera.id !== cameraId) {
      issues.push({
        path: `cameras.${cameraId}.id`,
        message: "Camera id field must match its record key",
      });
    }
  }

  const lightIds = Object.keys(document.lights);
  for (const lightId of lightIds) {
    const light = document.lights[lightId];
    if (light !== undefined && light.id !== lightId) {
      issues.push({
        path: `lights.${lightId}.id`,
        message: "Light id field must match its record key",
      });
    }
  }

  return issues;
}

function hasParentCycle(
  startId: string,
  document: SceneDocument,
): boolean {
  const visited = new Set<string>();
  let currentId: string | null = startId;

  while (currentId !== null) {
    if (visited.has(currentId)) {
      return true;
    }
    visited.add(currentId);
    const objectEntry: MeshObject | undefined = document.objects[currentId];
    if (objectEntry === undefined) {
      return false;
    }
    const parentId: string | null = objectEntry.parentId;
    currentId = parentId;
  }

  return false;
}