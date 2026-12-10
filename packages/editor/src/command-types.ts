import type {
  AnimationClip,
  AnimationKeyframe,
  AnimationTrack,
  AssetManifestEntry,
  ClipLoopMode,
  EnvironmentSettings,
  GroupObject,
  MeshGeometry,
  PerspectiveCamera,
  SceneLight,
  SceneCollection,
  SceneObject,
  ShadowSettings,
  StandardMaterial,
  ToneMappingSettings,
  Transform,
  Vec3,
} from "@motionforge/schema";
import type { RemovedAnimationTrack } from "./animation-entity.js";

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
        removedAnimationTracks: RemovedAnimationTrack[];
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

export type UngroupChildParent = {
  id: string;
  parentIdBefore: string;
  parentIdAfter: string | null;
};

export type UngroupObjectsCommand = Stamped & {
  type: "ungroupObjects";
  groupId: string;
  group: GroupObject;
  children: UngroupChildParent[];
  rootIdsBefore: string[];
  rootIdsAfter: string[];
};

export type DuplicateObjectsCommand = Stamped & {
  type: "duplicateObjects";
  objects: SceneObject[];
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

export type AddMaterialAndAssignCommand = Stamped & {
  type: "addMaterialAndAssign";
  objectId: string;
  beforeMaterialId: string;
  material: StandardMaterial;
};

export type UpsertAssetManifestEntryCommand = Stamped & {
  type: "upsertAssetManifestEntry";
  before: AssetManifestEntry | null;
  after: AssetManifestEntry;
};

export type RemoveAssetManifestEntryCommand = Stamped & {
  type: "removeAssetManifestEntry";
  entry: AssetManifestEntry;
};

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

export type SetLockedCommand = Stamped & {
  type: "setLocked";
  objectId: string;
  before: boolean;
  after: boolean;
};

export type ObjectTransformChange = {
  objectId: string;
  before: Transform;
  after: Transform;
};

export type ApplyObjectTransformsCommand = Stamped & {
  type: "applyObjectTransforms";
  changes: ObjectTransformChange[];
};

export type SetPivotOffsetCommand = Stamped & {
  type: "setPivotOffset";
  objectId: string;
  before: Vec3 | null;
  after: Vec3 | null;
};

export type AddCollectionCommand = Stamped & {
  type: "addCollection";
  collection: SceneCollection;
};

export type RenameCollectionCommand = Stamped & {
  type: "renameCollection";
  collectionId: string;
  before: string;
  after: string;
};

export type DeleteCollectionCommand = Stamped & {
  type: "deleteCollection";
  collectionId: string;
  collection: SceneCollection;
  clearedObjectIds: { objectId: string; before: string | null }[];
};

export type SetObjectCollectionCommand = Stamped & {
  type: "setObjectCollection";
  objectId: string;
  before: string | null;
  after: string | null;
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

export type SetShadowsCommand = Stamped & {
  type: "setShadows";
  before: ShadowSettings;
  after: ShadowSettings;
};

export type SetToneMappingCommand = Stamped & {
  type: "setToneMapping";
  after: ToneMappingSettings;
  before: ToneMappingSettings;
};

export type SetEnvironmentCommand = Stamped & {
  type: "setEnvironment";
  before: EnvironmentSettings | undefined;
  after: EnvironmentSettings | undefined;
};

export type SetSceneNameCommand = Stamped & {
  type: "setSceneName";
  before: string;
  after: string;
};

export type CreateClipCommand = Stamped & {
  type: "createClip";
  clip: AnimationClip;
  clipOrderBefore: string[];
  clipOrderAfter: string[];
};

export type DeleteClipCommand = Stamped & {
  type: "deleteClip";
  clip: AnimationClip;
  clipOrderBefore: string[];
  clipOrderAfter: string[];
};

export type RenameClipCommand = Stamped & {
  type: "renameClip";
  clipId: string;
  before: string;
  after: string;
};

export type SetClipDurationCommand = Stamped & {
  type: "setClipDuration";
  clipId: string;
  before: number;
  after: number;
};

export type SetClipLoopCommand = Stamped & {
  type: "setClipLoop";
  clipId: string;
  before: ClipLoopMode;
  after: ClipLoopMode;
};

export type AddTrackCommand = Stamped & {
  type: "addTrack";
  clipId: string;
  track: AnimationTrack;
};

export type DeleteTrackCommand = Stamped & {
  type: "deleteTrack";
  clipId: string;
  track: AnimationTrack;
};

export type AddKeyframeCommand = Stamped & {
  type: "addKeyframe";
  clipId: string;
  trackId: string;
  keyframe: AnimationKeyframe;
};

export type UpdateKeyframeCommand = Stamped & {
  type: "updateKeyframe";
  clipId: string;
  trackId: string;
  keyframeId: string;
  before: AnimationKeyframe;
  after: AnimationKeyframe;
};

export type DeleteKeyframeCommand = Stamped & {
  type: "deleteKeyframe";
  clipId: string;
  trackId: string;
  keyframe: AnimationKeyframe;
};

import type { Milestone4Command } from "./m4-command-types.js";

export type EditorCommand =
  | AddObjectCommand
  | DeleteObjectCommand
  | SetTransformCommand
  | RenameCommand
  | GroupObjectsCommand
  | UngroupObjectsCommand
  | DuplicateObjectsCommand
  | SetMaterialCommand
  | AddMaterialAndAssignCommand
  | UpsertAssetManifestEntryCommand
  | RemoveAssetManifestEntryCommand
  | SetCameraCommand
  | SetParentCommand
  | SetVisibleCommand
  | SetLockedCommand
  | ApplyObjectTransformsCommand
  | SetPivotOffsetCommand
  | AddCollectionCommand
  | RenameCollectionCommand
  | DeleteCollectionCommand
  | SetObjectCollectionCommand
  | SetGeometryCommand
  | SetLightCommand
  | SetBackgroundCommand
  | SetShadowsCommand
  | SetToneMappingCommand
  | SetEnvironmentCommand
  | SetSceneNameCommand
  | CreateClipCommand
  | DeleteClipCommand
  | RenameClipCommand
  | SetClipDurationCommand
  | SetClipLoopCommand
  | AddTrackCommand
  | DeleteTrackCommand
  | AddKeyframeCommand
  | UpdateKeyframeCommand
  | DeleteKeyframeCommand
  | Milestone4Command;

export type CommandDraft = EditorCommand extends infer Command
  ? Command extends EditorCommand
    ? Omit<Command, "updatedAt">
    : never
  : never;
