import { collectAnimationCrossReferenceIssues } from "./animation-cross-ref.js";
import { collectInteractionCrossReferenceIssues } from "./interaction-cross-ref.js";
import type { SceneAnimations } from "./animation-schema.js";
import type { SceneEffects } from "./effects-schema.js";
import type { SceneInteractions } from "./interaction-schema.js";
import type { SceneDocumentV2 } from "./scene-schema-v2.js";
import type { SceneObject } from "./scene-schema.js";
import type { SceneSettingsV4 } from "./scene-settings-v4.js";

export type CrossRefSceneDocument = Omit<
  SceneDocumentV2,
  "schemaVersion" | "settings" | "objects"
> & {
  schemaVersion: 2 | 3 | 4;
  settings: SceneDocumentV2["settings"] | SceneSettingsV4;
  objects: Record<string, SceneObject>;
  animations?: SceneAnimations;
  interactions?: SceneInteractions;
  effects?: SceneEffects;
  collections?: Record<string, { id: string; name: string }>;
};

export type ValidationIssue = {
  path: string;
  message: string;
};

export function collectCrossReferenceIssues(
  document: CrossRefSceneDocument,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const collections = document.collections ?? {};
  const objectIds = Object.keys(document.objects);

  if (objectIds.length !== new Set(objectIds).size) {
    issues.push({
      path: "objects",
      message: "Object record contains duplicate keys",
    });
  }

  const entityIdOwners = new Map<string, string>();

  const registerEntityId = (id: string, ownerPath: string): void => {
    const existing = entityIdOwners.get(id);
    if (existing !== undefined && existing !== ownerPath) {
      issues.push({
        path: ownerPath,
        message: `Id "${id}" is already used by ${existing}`,
      });
      return;
    }
    if (existing === undefined) {
      entityIdOwners.set(id, ownerPath);
    }
  };

  const objectIdValues = new Set<string>();
  for (const objectId of objectIds) {
    registerEntityId(objectId, `objects.${objectId}`);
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
    const collectionId = objectEntry.collectionId;
    if (collectionId !== undefined && collectionId !== null) {
      if (!(collectionId in collections)) {
        issues.push({
          path: `objects.${objectId}.collectionId`,
          message: `Unknown collection "${collectionId}"`,
        });
      }
    }
    if (objectEntry.type === "mesh") {
      if (!(objectEntry.materialId in document.materials)) {
        issues.push({
          path: `objects.${objectId}.materialId`,
          message: `Unknown material "${objectEntry.materialId}"`,
        });
      }
    }
    if (objectEntry.type === "model") {
      const assetIds = new Set(document.assetManifest.map((entry) => entry.id));
      if (!assetIds.has(objectEntry.assetId)) {
        issues.push({
          path: `objects.${objectId}.assetId`,
          message: `Unknown asset "${objectEntry.assetId}"`,
        });
      }
      if (
        objectEntry.materialId !== undefined &&
        !(objectEntry.materialId in document.materials)
      ) {
        issues.push({
          path: `objects.${objectId}.materialId`,
          message: `Unknown material "${objectEntry.materialId}"`,
        });
      }
      for (const [index, override] of (
        objectEntry.materialOverrides ?? []
      ).entries()) {
        if (!(override.materialId in document.materials)) {
          issues.push({
            path: `objects.${objectId}.materialOverrides.${String(index)}.materialId`,
            message: `Unknown material "${override.materialId}"`,
          });
        }
      }
    }
  }

  const materialIds = Object.keys(document.materials);
  const materialIdValues = new Set<string>();
  for (const materialKey of materialIds) {
    registerEntityId(materialKey, `materials.${materialKey}`);
    const material = document.materials[materialKey];
    if (material === undefined) {
      continue;
    }
    if (materialIdValues.has(material.id)) {
      issues.push({
        path: `materials.${material.id}.id`,
        message: `Duplicate material id "${material.id}"`,
      });
    }
    materialIdValues.add(material.id);
    if (material.id !== materialKey) {
      issues.push({
        path: `materials.${materialKey}.id`,
        message: "Material id field must match its record key",
      });
    }
    const assetIds = new Set(document.assetManifest.map((entry) => entry.id));
    const materialMapFields = [
      "mapAssetId",
      "roughnessMapAssetId",
      "metalnessMapAssetId",
      "normalMapAssetId",
    ] as const;
    for (const field of materialMapFields) {
      const assetId = material[field];
      if (assetId !== undefined && !assetIds.has(assetId)) {
        issues.push({
          path: `materials.${materialKey}.${field}`,
          message: `Unknown asset "${assetId}"`,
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
    registerEntityId(cameraId, `cameras.${cameraId}`);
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
    registerEntityId(lightId, `lights.${lightId}`);
    const light = document.lights[lightId];
    if (light !== undefined && light.id !== lightId) {
      issues.push({
        path: `lights.${lightId}.id`,
        message: "Light id field must match its record key",
      });
    }
  }

  const objectIdSet = new Set(objectIds);
  const cameraIdSet = new Set(cameraIds);

  if ("animations" in document && document.animations !== undefined) {
    issues.push(
      ...collectAnimationCrossReferenceIssues(
        document as CrossRefSceneDocument & { animations: SceneAnimations },
        registerEntityId,
      ),
    );
  }

  if (
    document.schemaVersion === 4 &&
    document.interactions !== undefined &&
    document.effects !== undefined &&
    document.animations !== undefined
  ) {
    issues.push(
      ...collectInteractionCrossReferenceIssues(
        document.interactions,
        document.animations,
        document.effects,
        objectIdSet,
        cameraIdSet,
        registerEntityId,
      ),
    );
  }

  const settings = document.settings;
  if (
    document.schemaVersion === 4 &&
    "environment" in settings &&
    settings.environment !== undefined &&
    settings.environment.kind === "equirect"
  ) {
    const assetIds = new Set(document.assetManifest.map((entry) => entry.id));
    if (!assetIds.has(settings.environment.mapAssetId)) {
      issues.push({
        path: "settings.environment.mapAssetId",
        message: `Unknown asset "${settings.environment.mapAssetId}"`,
      });
    }
  }

  return issues;
}

function hasParentCycle(
  startId: string,
  document: CrossRefSceneDocument,
): boolean {
  const visited = new Set<string>();
  let currentId: string | null = startId;

  while (currentId !== null) {
    if (visited.has(currentId)) {
      return true;
    }
    visited.add(currentId);
    const objectEntry: SceneObject | undefined = document.objects[currentId];
    if (objectEntry === undefined) {
      return false;
    }
    currentId = objectEntry.parentId;
  }

  return false;
}