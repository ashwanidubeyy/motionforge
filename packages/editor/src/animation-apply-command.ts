import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type {
  AnimationClip,
  AnimationKeyframe,
  AnimationTrack,
  ClipLoopMode,
  SceneDocument,
} from "@motionforge/schema";
import type { EditorCommand } from "./command-types.js";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function issue<T>(path: string, message: string): CoreResult<T> {
  return coreErr([{ path, message }]);
}

function requireClip(
  document: SceneDocument,
  clipId: string,
): CoreResult<AnimationClip> {
  const clip = document.animations.clips[clipId];
  if (clip === undefined) {
    return issue(`animations.clips.${clipId}`, "Unknown clip id");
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
    return issue(
      `animations.clips.${clipId}.tracks.${trackId}`,
      "Unknown track id",
    );
  }
  return coreOk(track);
}

function keyframeTimesWithinDuration(
  clip: AnimationClip,
  duration: number,
): boolean {
  for (const trackId of Object.keys(clip.tracks)) {
    const track = clip.tracks[trackId];
    if (track === undefined) {
      continue;
    }
    for (const keyframe of track.keyframes) {
      if (keyframe.time > duration) {
        return false;
      }
    }
  }
  return true;
}

function writeClipOrder(document: SceneDocument, order: string[]): void {
  document.animations = {
    ...document.animations,
    clipOrder: [...order],
  };
}

function writeClip(document: SceneDocument, clip: AnimationClip): void {
  document.animations = {
    ...document.animations,
    clips: {
      ...document.animations.clips,
      [clip.id]: clone(clip),
    },
  };
}

function deleteClip(document: SceneDocument, clipId: string): void {
  const nextClips = { ...document.animations.clips };
  delete nextClips[clipId];
  document.animations = {
    ...document.animations,
    clips: nextClips,
  };
}

function writeTrack(
  document: SceneDocument,
  clipId: string,
  track: AnimationTrack,
): void {
  const clip = document.animations.clips[clipId];
  if (clip === undefined) {
    return;
  }
  writeClip(document, {
    ...clip,
    tracks: { ...clip.tracks, [track.id]: clone(track) },
  });
}

function deleteTrack(
  document: SceneDocument,
  clipId: string,
  trackId: string,
): void {
  const clip = document.animations.clips[clipId];
  if (clip === undefined) {
    return;
  }
  const nextTracks = { ...clip.tracks };
  delete nextTracks[trackId];
  writeClip(document, { ...clip, tracks: nextTracks });
}

function writeKeyframes(
  document: SceneDocument,
  clipId: string,
  trackId: string,
  keyframes: AnimationKeyframe[],
): void {
  const trackResult = requireTrack(document, clipId, trackId);
  if (!trackResult.ok) {
    return;
  }
  const sorted = keyframes
    .map((keyframe) => clone(keyframe))
    .sort((left, right) => left.time - right.time);
  writeTrack(document, clipId, {
    ...trackResult.data,
    keyframes: sorted,
  });
}

export function applyAnimationCommand(
  document: SceneDocument,
  command: EditorCommand,
  direction: "do" | "undo",
): CoreResult<SceneDocument> | null {
  switch (command.type) {
    case "createClip": {
      if (direction === "do") {
        writeClip(document, command.clip);
        writeClipOrder(document, command.clipOrderAfter);
      } else {
        deleteClip(document, command.clip.id);
        writeClipOrder(document, command.clipOrderBefore);
      }
      return coreOk(document);
    }
    case "deleteClip": {
      if (direction === "do") {
        deleteClip(document, command.clip.id);
        writeClipOrder(document, command.clipOrderAfter);
      } else {
        writeClip(document, command.clip);
        writeClipOrder(document, command.clipOrderBefore);
      }
      return coreOk(document);
    }
    case "renameClip": {
      const clipResult = requireClip(document, command.clipId);
      if (!clipResult.ok) {
        return coreErr(clipResult.errors);
      }
      const name = direction === "do" ? command.after : command.before;
      writeClip(document, { ...clipResult.data, name });
      return coreOk(document);
    }
    case "setClipDuration": {
      const clipResult = requireClip(document, command.clipId);
      if (!clipResult.ok) {
        return coreErr(clipResult.errors);
      }
      const duration = direction === "do" ? command.after : command.before;
      const nextClip = { ...clipResult.data, duration };
      if (!keyframeTimesWithinDuration(nextClip, duration)) {
        return issue(
          `animations.clips.${command.clipId}.duration`,
          "Duration cannot be shorter than an existing keyframe time",
        );
      }
      writeClip(document, nextClip);
      return coreOk(document);
    }
    case "setClipLoop": {
      const clipResult = requireClip(document, command.clipId);
      if (!clipResult.ok) {
        return coreErr(clipResult.errors);
      }
      const loop: ClipLoopMode =
        direction === "do" ? command.after : command.before;
      writeClip(document, { ...clipResult.data, loop });
      return coreOk(document);
    }
    case "addTrack": {
      if (direction === "do") {
        writeTrack(document, command.clipId, command.track);
      } else {
        deleteTrack(document, command.clipId, command.track.id);
      }
      return coreOk(document);
    }
    case "deleteTrack": {
      if (direction === "do") {
        deleteTrack(document, command.clipId, command.track.id);
      } else {
        writeTrack(document, command.clipId, command.track);
      }
      return coreOk(document);
    }
    case "addKeyframe": {
      const trackResult = requireTrack(document, command.clipId, command.trackId);
      if (!trackResult.ok) {
        return trackResult;
      }
      const keyframes =
        direction === "do"
          ? [...trackResult.data.keyframes, clone(command.keyframe)]
          : trackResult.data.keyframes.filter(
              (entry) => entry.id !== command.keyframe.id,
            );
      writeKeyframes(document, command.clipId, command.trackId, keyframes);
      return coreOk(document);
    }
    case "updateKeyframe": {
      const trackResult = requireTrack(document, command.clipId, command.trackId);
      if (!trackResult.ok) {
        return trackResult;
      }
      const replacement =
        direction === "do" ? command.after : command.before;
      const keyframes = trackResult.data.keyframes.map((entry) =>
        entry.id === command.keyframeId ? clone(replacement) : entry,
      );
      writeKeyframes(document, command.clipId, command.trackId, keyframes);
      return coreOk(document);
    }
    case "deleteKeyframe": {
      const trackResult = requireTrack(document, command.clipId, command.trackId);
      if (!trackResult.ok) {
        return trackResult;
      }
      const keyframes =
        direction === "do"
          ? trackResult.data.keyframes.filter(
              (entry) => entry.id !== command.keyframe.id,
            )
          : [...trackResult.data.keyframes, clone(command.keyframe)];
      writeKeyframes(document, command.clipId, command.trackId, keyframes);
      return coreOk(document);
    }
    default:
      return null;
  }
}
