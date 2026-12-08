import type {
  AnimationClip,
  AnimationKeyframe,
  AnimationTrack,
  EasingKind,
  TransformTrackProperty,
  Vec3,
} from "@motionforge/schema";
import { applyEasing } from "./easing.js";
import { resolveClipTime } from "./resolve-clip-time.js";

export type EvaluatedChannels = {
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
};

export type EvaluatedPose = Record<string, EvaluatedChannels>;

function lerpComponent(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

function lerpVec3(start: Vec3, end: Vec3, t: number): Vec3 {
  return {
    x: lerpComponent(start.x, end.x, t),
    y: lerpComponent(start.y, end.y, t),
    z: lerpComponent(start.z, end.z, t),
  };
}

function sampleTrackValue(
  keyframes: AnimationKeyframe[],
  time: number,
): Vec3 | undefined {
  if (keyframes.length === 0) {
    return undefined;
  }
  const first = keyframes[0];
  if (first === undefined) {
    return undefined;
  }
  if (time <= first.time) {
    return { ...first.value };
  }
  const last = keyframes[keyframes.length - 1];
  if (last === undefined) {
    return undefined;
  }
  if (time >= last.time) {
    return { ...last.value };
  }

  for (let index = 0; index < keyframes.length - 1; index += 1) {
    const current = keyframes[index];
    const next = keyframes[index + 1];
    if (current === undefined || next === undefined) {
      continue;
    }
    if (time < current.time || time > next.time) {
      continue;
    }
    if (time === current.time) {
      return { ...current.value };
    }
    if (current.easing === "hold") {
      return { ...current.value };
    }
    const span = next.time - current.time;
    if (span <= 0) {
      return { ...current.value };
    }
    const rawT = (time - current.time) / span;
    const eased = applyEasing(current.easing, rawT);
    return lerpVec3(current.value, next.value, eased);
  }

  return { ...last.value };
}

function writeChannel(
  target: EvaluatedChannels,
  property: TransformTrackProperty,
  value: Vec3,
): void {
  if (property === "position") {
    target.position = value;
    return;
  }
  if (property === "rotation") {
    target.rotation = value;
    return;
  }
  target.scale = value;
}

function sampleTrack(track: AnimationTrack, time: number): Vec3 | undefined {
  return sampleTrackValue(track.keyframes, time);
}

export function sampleClip(clip: AnimationClip, timeSeconds: number): EvaluatedPose {
  const resolvedTime = resolveClipTime(timeSeconds, clip.duration, clip.loop);
  const pose: EvaluatedPose = {};

  for (const trackId of Object.keys(clip.tracks)) {
    const track = clip.tracks[trackId];
    if (track === undefined) {
      continue;
    }
    const value = sampleTrack(track, resolvedTime);
    if (value === undefined) {
      continue;
    }
    const existing = pose[track.targetId] ?? {};
    writeChannel(existing, track.property, value);
    pose[track.targetId] = existing;
  }

  return pose;
}

export function segmentEasingAt(kind: EasingKind, t: number): number {
  return applyEasing(kind, t);
}