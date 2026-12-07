import {
  DEFAULT_MATERIAL_ID,
  createEmptyScene,
  validateSceneDocument,
  type MeshGeometry,
  type MeshObject,
  type SceneDocument,
  type Transform,
} from "@motionforge/schema";

export type IdGenerator = () => string;

export type Clock = () => string;

export type FactoryDeps = {
  idGenerator: IdGenerator;
  clock: Clock;
};

export type PrimitiveKind = "sphere" | "cube" | "plane";

export type CreatePrimitiveObjectOptions = {
  name: string;
  parentId?: string | null;
  transform?: Transform;
  visible?: boolean;
};

const defaultTransform: Transform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

export const defaultFactoryDeps: FactoryDeps = {
  idGenerator: () => crypto.randomUUID(),
  clock: () => new Date().toISOString(),
};

function geometryForKind(kind: PrimitiveKind): MeshGeometry {
  if (kind === "sphere") {
    return { type: "sphere", radius: 0.5 };
  }
  if (kind === "cube") {
    return { type: "box", width: 1, height: 1, depth: 1 };
  }
  return { type: "plane", width: 10, height: 10 };
}

export function createDefaultScene(
  deps: FactoryDeps = defaultFactoryDeps,
): SceneDocument {
  const base = createEmptyScene({ name: "Untitled Scene" });
  const timestamp = deps.clock();
  const document: SceneDocument = {
    ...base,
    metadata: {
      ...base.metadata,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  };

  const validated = validateSceneDocument(document);
  if (!validated.ok) {
    throw new Error("createDefaultScene produced an invalid document");
  }

  return validated.data;
}

export function createPrimitiveObject(
  kind: PrimitiveKind,
  options: CreatePrimitiveObjectOptions,
  deps: FactoryDeps = defaultFactoryDeps,
): MeshObject {
  const id = deps.idGenerator();
  const parentId = options.parentId === undefined ? null : options.parentId;
  const transform = options.transform ?? defaultTransform;

  const mesh: MeshObject = {
    id,
    name: options.name,
    parentId,
    type: "mesh",
    materialId: DEFAULT_MATERIAL_ID,
    geometry: geometryForKind(kind),
    transform: {
      position: { ...transform.position },
      rotation: { ...transform.rotation },
      scale: { ...transform.scale },
    },
    visible: options.visible ?? true,
  };

  return mesh;
}