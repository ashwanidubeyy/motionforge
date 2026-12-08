import type {
  GroupObject,
  MeshGeometry,
  PerspectiveCamera,
  SceneLight,
  SceneObject,
  StandardMaterial,
  Transform,
} from "@motionforge/schema";

export type UpdatedAtSpan = {
  before: string;
  after: string;
};

type Stamped = {
  updatedAt: UpdatedAtSpan;
};

export type AddObjectCommand = Stamped &
  (
    | {
        type: "addObject";
        entity: "object";
        object: SceneObject;
        rootIdsBefore: string[];
        rootIdsAfter: string[];
      }
    | {
        type: "addObject";
        entity: "light";
        light: SceneLight;
      }
    | {
        type: "addObject";
        entity: "camera";
        camera: PerspectiveCamera;
      }
  );

export type DeleteObjectCommand = Stamped &
  (
    | {
        type: "deleteObject";
        entity: "object";
        objects: SceneObject[];
        rootIdsBefore: string[];
        rootIdsAfter: string[];
      }
    | {
        type: "deleteObject";
        entity: "light";
        light: SceneLight;
      }
    | {
        type: "deleteObject";
        entity: "camera";
        camera: PerspectiveCamera;
        activeCameraIdBefore: string;
        activeCameraIdAfter: string;
      }
  );

export type SetTransformCommand = Stamped & {
  type: "setTransform";
  objectId: string;
  before: Transform;
  after: Transform;
};

export type RenameCommand = Stamped & {
  type: "rename";
  objectId: string;
  before: string;
  after: string;
};

export type GroupMemberParent = {
  id: string;
  parentIdBefore: string | null;
};

export type GroupObjectsCommand = Stamped & {
  type: "groupObjects";
  group: GroupObject;
  members: GroupMemberParent[];
  rootIdsBefore: string[];
  rootIdsAfter: string[];
};

export type SetMaterialCommand = Stamped &
  (
    | {
        type: "setMaterial";
        kind: "assign";
        objectId: string;
        before: string;
        after: string;
      }
    | {
        type: "setMaterial";
        kind: "fields";
        materialId: string;
        before: StandardMaterial;
        after: StandardMaterial;
      }
  );

export type SetCameraCommand = Stamped & {
  type: "setCamera";
  cameraId: string;
  before: PerspectiveCamera;
  after: PerspectiveCamera;
  activeCameraIdBefore: string;
  activeCameraIdAfter: string;
};

export type SetParentCommand = Stamped & {
  type: "setParent";
  objectId: string;
  parentIdBefore: string | null;
  parentIdAfter: string | null;
  rootIdsBefore: string[];
  rootIdsAfter: string[];
};

export type SetVisibleCommand = Stamped & {
  type: "setVisible";
  objectId: string;
  before: boolean;
  after: boolean;
};

export type SetGeometryCommand = Stamped & {
  type: "setGeometry";
  objectId: string;
  before: MeshGeometry;
  after: MeshGeometry;
};

export type SetLightCommand = Stamped & {
  type: "setLight";
  lightId: string;
  before: SceneLight;
  after: SceneLight;
};

export type SetBackgroundCommand = Stamped & {
  type: "setBackground";
  before: string;
  after: string;
};

export type EditorCommand =
  | AddObjectCommand
  | DeleteObjectCommand
  | SetTransformCommand
  | RenameCommand
  | GroupObjectsCommand
  | SetMaterialCommand
  | SetCameraCommand
  | SetParentCommand
  | SetVisibleCommand
  | SetGeometryCommand
  | SetLightCommand
  | SetBackgroundCommand;

export type CommandDraft = EditorCommand extends infer Command
  ? Command extends EditorCommand
    ? Omit<Command, "updatedAt">
    : never
  : never;
