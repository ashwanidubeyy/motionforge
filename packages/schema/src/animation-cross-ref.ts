import type {
  AnimationClip,
  AnimationKeyframe,
  SceneAnimations,
  TransformTrackProperty,
} from "./animation-schema.js";
import type { CrossRefSceneDocument, ValidationIssue } from "./cross-ref.js";

function isScaleProperty(property: TransformTrackProperty): boolean {
  return property === "scale";
}

function keyframeTimesValid(
  keyframes: AnimationKeyframe[],
  duration: number,
  pathPrefix: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (keyframes.length === 0) {
    return issues;
  }
  const times = keyframes.map((key) => key.time);
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index];
    if (time === undefined || time < 0 || time > duration) {
      issues.push({
        path: `${pathPrefix}.keyframes[${String(index)}].time`,
        message: `Keyframe time must be within [0, ${String(duration)}]`,
      });
    }
  }
  for (let index = 1; index < times.length; index += 1) {
    const previous = times[index - 1];
    const current = times[index];
    if (previous === undefined || current === undefined) {
      continue;
    }
    if (current < previous) {
      issues.push({
        path: `${pathPrefix}.keyframes`,
        message: "Keyframe times must be sorted in non-decreasing order",
      });
      break;
    }
    if (current === previous) {
      issues.push({
        path: `${pathPrefix}.keyframes`,
        message: "Keyframe times must be unique",
      });
      break;
    }
  }
  return issues;
}

function validateClip(
  clipId: string,
  clip: AnimationClip,
  objectIds: Set<string>,
  registerEntityId: (id: string, ownerPath: string) => void,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const clipPath = `animations.clips.${clipId}`;

  registerEntityId(clipId, clipPath);
  if (clip.id !== clipId) {
    issues.push({
      path: `${clipPath}.id`,
      message: "Clip id field must match its record key",
    });
  }

  const trackKeys = Object.keys(clip.tracks);
  const trackPropertySet = new Set<string>();

  for (const trackId of trackKeys) {
    const track = clip.tracks[trackId];
    if (track === undefined) {
      continue;
    }
    const trackPath = `${clipPath}.tracks.${trackId}`;
    registerEntityId(trackId, trackPath);
    if (track.id !== trackId) {
      issues.push({
        path: `${trackPath}.id`,
        message: "Track id field must match its record key",
      });
    }
    if (!objectIds.has(track.targetId)) {
      issues.push({
        path: `${trackPath}.targetId`,
        message: `Unknown target object "${track.targetId}"`,
      });
    }
    const propertyKey = `${track.targetId}:${track.property}`;
    if (trackPropertySet.has(propertyKey)) {
      issues.push({
        path: trackPath,
        message: `Duplicate track for target "${track.targetId}" and property "${track.property}"`,
      });
    }
    trackPropertySet.add(propertyKey);

    const keyframeIds = new Set<string>();
    for (let index = 0; index < track.keyframes.length; index += 1) {
      const keyframe = track.keyframes[index];
      if (keyframe === undefined) {
        continue;
      }
      registerEntityId(keyframe.id, `${trackPath}.keyframes.${keyframe.id}`);
      if (keyframeIds.has(keyframe.id)) {
        issues.push({
          path: `${trackPath}.keyframes[${String(index)}].id`,
          message: `Duplicate keyframe id "${keyframe.id}"`,
        });
      }
      keyframeIds.add(keyframe.id);
      if (isScaleProperty(track.property)) {
        const scale = keyframe.value;
        if (
          typeof scale === "object" &&
          (scale.x === 0 || scale.y === 0 || scale.z === 0)
        ) {
          issues.push({
            path: `${trackPath}.keyframes[${String(index)}].value`,
            message: "Scale keyframe components must be non-zero",
          });
        }
      }
    }

    issues.push(...keyframeTimesValid(track.keyframes, clip.duration, trackPath));
  }

  return issues;
}

function validateAnimationsBlock(
  animations: SceneAnimations,
  objectIds: Set<string>,
  registerEntityId: (id: string, ownerPath: string) => void,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const clipIds = Object.keys(animations.clips);
  const clipIdSet = new Set(clipIds);

  if (clipIds.length !== clipIdSet.size) {
    issues.push({
      path: "animations.clips",
      message: "Clip record contains duplicate keys",
    });
  }

  const orderSet = new Set(animations.clipOrder);
  if (orderSet.size !== animations.clipOrder.length) {
    issues.push({
      path: "animations.clipOrder",
      message: "clipOrder contains duplicate entries",
    });
  }

  for (const orderedId of animations.clipOrder) {
    if (!clipIdSet.has(orderedId)) {
      issues.push({
        path: "animations.clipOrder",
        message: `Unknown clip id "${orderedId}" in clipOrder`,
      });
    }
  }

  for (const clipId of clipIds) {
    if (!animations.clipOrder.includes(clipId)) {
      issues.push({
        path: "animations.clipOrder",
        message: `Clip "${clipId}" is missing from clipOrder`,
      });
    }
    const clip = animations.clips[clipId];
    if (clip !== undefined) {
      issues.push(
        ...validateClip(clipId, clip, objectIds, registerEntityId),
      );
    }
  }

  return issues;
}

export function collectAnimationCrossReferenceIssues(
  document: CrossRefSceneDocument & { animations: SceneAnimations },
  registerEntityId: (id: string, ownerPath: string) => void,
): ValidationIssue[] {
  const objectIds = new Set(Object.keys(document.objects));
  return validateAnimationsBlock(
    document.animations,
    objectIds,
    registerEntityId,
  );
}