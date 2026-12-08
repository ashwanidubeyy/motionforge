import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type {
  AnimationClip,
  AnimationKeyframe,
  AnimationTrack,
  ClipLoopMode,
  SceneDocument,
  Transform,
  TransformTrackProperty,
  Vec3,
} from "@motionforge/schema";
import { animationIdTaken } from "./animation-entity.js";
import type { CommandDraft } from "./command-types.js";

function fail<T>(path: string, message: string): CoreResult<T> {
  return coreErr([{ path, message }]);
}

function failCommand(path: string, message: string): CoreResult<CommandDraft> {
  return fail(path, message);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function requireClip(
  document: SceneDocument,
  clipId: string,
): CoreResult<AnimationClip> {
  const clip = document.animations.clips[clipId];
  if (clip === undefined) {
    return fail(`animations.clips.${clipId}`, "Unknown clip id");
  }
  return coreOk(clip);
}

function requireTrack(
  document: SceneDocument,
  clipId: string,
  trackId: string,
): CoreResult<AnimationTrack> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  const track = clipResult.data.tracks[trackId];
  if (track === undefined) {
    return fail(
      `animations.clips.${clipId}.tracks.${trackId}`,
      "Unknown track id",
    );
  }
  return coreOk(track);
}

export function createCreateClipCommand(
  document: SceneDocument,
  clip: AnimationClip,
): CoreResult<CommandDraft> {
  if (document.animations.clips[clip.id] !== undefined) {
    return failCommand(`animations.clips.${clip.id}`, "Clip id already exists");
  }
  if (animationIdTaken(document, clip.id)) {
    return failCommand(`animations.clips.${clip.id}`, "Id already used in scene");
  }
  return coreOk({
    type: "createClip",
    clip: clone(clip),
    clipOrderBefore: [...document.animations.clipOrder],
    clipOrderAfter: [...document.animations.clipOrder, clip.id],
  });
}

export function createDeleteClipCommand(
  document: SceneDocument,
  clipId: string,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  return coreOk({
    type: "deleteClip",
    clip: clone(clipResult.data),
    clipOrderBefore: [...document.animations.clipOrder],
    clipOrderAfter: document.animations.clipOrder.filter((id) => id !== clipId),
  });
}

export function createRenameClipCommand(
  document: SceneDocument,
  clipId: string,
  name: string,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  return coreOk({
    type: "renameClip",
    clipId,
    before: clipResult.data.name,
    after: name,
  });
}

export function createSetClipDurationCommand(
  document: SceneDocument,
  clipId: string,
  duration: number,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  for (const track of Object.values(clipResult.data.tracks)) {
    for (const keyframe of track.keyframes) {
      if (keyframe.time > duration) {
        return failCommand(
          `animations.clips.${clipId}.duration`,
          "Duration cannot be shorter than an existing keyframe time",
        );
      }
    }
  }
  return coreOk({
    type: "setClipDuration",
    clipId,
    before: clipResult.data.duration,
    after: duration,
  });
}

export function createSetClipLoopCommand(
  document: SceneDocument,
  clipId: string,
  loop: ClipLoopMode,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  return coreOk({
    type: "setClipLoop",
    clipId,
    before: clipResult.data.loop,
    after: loop,
  });
}

export function createAddTrackCommand(
  document: SceneDocument,
  clipId: string,
  track: AnimationTrack,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  if (clipResult.data.tracks[track.id] !== undefined) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${track.id}`,
      "Track id already exists",
    );
  }
  if (!(track.targetId in document.objects)) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${track.id}.targetId`,
      "Unknown target object",
    );
  }
  const duplicate = Object.values(clipResult.data.tracks).some(
    (existing) =>
      existing.targetId === track.targetId &&
      existing.property === track.property,
  );
  if (duplicate) {
    return failCommand(
      `animations.clips.${clipId}.tracks`,
      "Track already exists for target and property",
    );
  }
  if (animationIdTaken(document, track.id)) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${track.id}`,
      "Id already used in scene",
    );
  }
  return coreOk({
    type: "addTrack",
    clipId,
    track: clone(track),
  });
}

export function createDeleteTrackCommand(
  document: SceneDocument,
  clipId: string,
  trackId: string,
): CoreResult<CommandDraft> {
  const trackResult = requireTrack(document, clipId, trackId);
  if (!trackResult.ok) {
    return trackResult;
  }
  return coreOk({
    type: "deleteTrack",
    clipId,
    track: clone(trackResult.data),
  });
}

export function createAddKeyframeCommand(
  document: SceneDocument,
  clipId: string,
  trackId: string,
  keyframe: AnimationKeyframe,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  const trackResult = requireTrack(document, clipId, trackId);
  if (!trackResult.ok) {
    return trackResult;
  }
  if (keyframe.time < 0 || keyframe.time > clipResult.data.duration) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${trackId}.keyframes`,
      "Keyframe time must be within clip duration",
    );
  }
  if (trackResult.data.keyframes.some((entry) => entry.id === keyframe.id)) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${trackId}.keyframes`,
      "Keyframe id already exists",
    );
  }
  if (animationIdTaken(document, keyframe.id)) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${trackId}.keyframes`,
      "Id already used in scene",
    );
  }
  return coreOk({
    type: "addKeyframe",
    clipId,
    trackId,
    keyframe: clone(keyframe),
  });
}

export function createUpdateKeyframeCommand(
  document: SceneDocument,
  clipId: string,
  trackId: string,
  keyframeId: string,
  after: AnimationKeyframe,
): CoreResult<CommandDraft> {
  const clipResult = requireClip(document, clipId);
  if (!clipResult.ok) {
    return coreErr(clipResult.errors);
  }
  const trackResult = requireTrack(document, clipId, trackId);
  if (!trackResult.ok) {
    return trackResult;
  }
  const before = trackResult.data.keyframes.find(
    (entry) => entry.id === keyframeId,
  );
  if (before === undefined) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${trackId}.keyframes`,
      "Unknown keyframe id",
    );
  }
  if (after.time < 0 || after.time > clipResult.data.duration) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${trackId}.keyframes`,
      "Keyframe time must be within clip duration",
    );
  }
  return coreOk({
    type: "updateKeyframe",
    clipId,
    trackId,
    keyframeId,
    before: clone(before),
    after: clone(after),
  });
}

export function createDeleteKeyframeCommand(
  document: SceneDocument,
  clipId: string,
  trackId: string,
  keyframeId: string,
): CoreResult<CommandDraft> {
  const trackResult = requireTrack(document, clipId, trackId);
  if (!trackResult.ok) {
    return trackResult;
  }
  const keyframe = trackResult.data.keyframes.find(
    (entry) => entry.id === keyframeId,
  );
  if (keyframe === undefined) {
    return failCommand(
      `animations.clips.${clipId}.tracks.${trackId}.keyframes`,
      "Unknown keyframe id",
    );
  }
  return coreOk({
    type: "deleteKeyframe",
    clipId,
    trackId,
    keyframe: clone(keyframe),
  });
}

export function findTrackForTargetProperty(
  clip: AnimationClip,
  targetId: string,
  property: TransformTrackProperty,
): AnimationTrack | undefined {
  return Object.values(clip.tracks).find(
    (track) => track.targetId === targetId && track.property === property,
  );
}

export function keyframeVec3FromTransform(
  property: TransformTrackProperty,
  transform: Transform,
): Vec3 {
  if (property === "position") {
    return { ...transform.position };
  }
  if (property === "rotation") {
    return { ...transform.rotation };
  }
  return { ...transform.scale };
}