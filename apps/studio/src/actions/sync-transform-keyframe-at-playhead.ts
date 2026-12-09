import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  createAddKeyframeCommand,
  createAddTrackCommand,
  createUpdateKeyframeCommand,
  findTrackForTargetProperty,
  keyframeVec3FromTransform,
  type CommandDraft,
} from "@motionforge/editor";
import type {
  AnimationKeyframe,
  Transform,
  TransformTrackProperty,
} from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import { runSceneTransactionStep } from "./scene-command-executor";

function createId(): string {
  return crypto.randomUUID();
}

export function syncTransformPropertyKeyframeAtPlayhead(input: {
  clipId: string;
  objectId: string;
  time: number;
  property: TransformTrackProperty;
  transform: Transform;
}): CoreResult<void> {
  const working = useSceneStore.getState().document;
  const objectEntry = working.objects[input.objectId];
  const activeClip = working.animations.clips[input.clipId];
  if (objectEntry === undefined || activeClip === undefined) {
    return coreErr([{ path: "timeline", message: "Missing object or clip" }]);
  }
  if (input.time < 0 || input.time > activeClip.duration) {
    return coreErr([
      {
        path: "timeline",
        message: `Playhead must be within 0–${String(activeClip.duration)}s`,
      },
    ]);
  }

  const existingTrack = findTrackForTargetProperty(
    activeClip,
    input.objectId,
    input.property,
  );
  const trackId = existingTrack?.id ?? createId();

  if (existingTrack === undefined) {
    const trackDraft = createAddTrackCommand(working, input.clipId, {
      id: trackId,
      targetId: input.objectId,
      property: input.property,
      keyframes: [],
    });
    if (!trackDraft.ok) {
      return coreErr(trackDraft.errors);
    }
    const trackStepped = runSceneTransactionStep(trackDraft.data);
    if (!trackStepped.ok) {
      return coreErr(trackStepped.errors);
    }
  }

  const docAfterTrack = useSceneStore.getState().document;
  const track = docAfterTrack.animations.clips[input.clipId]?.tracks[trackId];
  if (track === undefined) {
    return coreErr([{ path: "timeline", message: "Track missing after add" }]);
  }

  const nextValue = keyframeVec3FromTransform(input.property, input.transform);
  const existingKeyframe = track.keyframes.find(
    (entry) => entry.time === input.time,
  );

  let draft: CoreResult<CommandDraft>;
  if (existingKeyframe !== undefined) {
    draft = createUpdateKeyframeCommand(
      docAfterTrack,
      input.clipId,
      trackId,
      existingKeyframe.id,
      { ...existingKeyframe, value: nextValue },
    );
  } else {
    const keyframe: AnimationKeyframe = {
      id: createId(),
      time: input.time,
      value: nextValue,
      easing: "linear",
    };
    draft = createAddKeyframeCommand(
      docAfterTrack,
      input.clipId,
      trackId,
      keyframe,
    );
  }

  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  const stepped = runSceneTransactionStep(draft.data);
  if (!stepped.ok) {
    return coreErr(stepped.errors);
  }
  return coreOk(undefined);
}