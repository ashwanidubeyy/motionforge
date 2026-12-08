import { coreErr, type CoreResult } from "@motionforge/core";
import {
  createAddKeyframeCommand,
  createAddTrackCommand,
  createCreateClipCommand,
  createDeleteClipCommand,
  createDeleteKeyframeCommand,
  createRenameClipCommand,
  createSetClipDurationCommand,
  createSetClipLoopCommand,
  createUpdateKeyframeCommand,
  findTrackForTargetProperty,
  keyframeVec3FromTransform,
  type CommandDraft,
} from "@motionforge/editor";
import type {
  AnimationClip,
  AnimationKeyframe,
  EasingKind,
  SceneDocument,
  TransformTrackProperty,
} from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import {
  beginSceneTransaction,
  commitSceneTransaction,
  executeSceneCommand,
  rollbackSceneTransaction,
  runSceneTransactionStep,
} from "./scene-command-executor";

function createId(): string {
  return crypto.randomUUID();
}

export function commitAnimationCommand(
  draft: CommandDraft,
): CoreResult<SceneDocument> {
  return executeSceneCommand(draft);
}

function clipIsEmpty(clip: AnimationClip): boolean {
  return Object.keys(clip.tracks).length === 0;
}

export function findEmptyClip(document: SceneDocument): string | null {
  for (const clipId of document.animations.clipOrder) {
    const clip = document.animations.clips[clipId];
    if (clip !== undefined && clipIsEmpty(clip)) {
      return clipId;
    }
  }
  return null;
}

export function createClipCommand(document: SceneDocument): CommandDraft {
  const id = createId();
  const number = document.animations.clipOrder.length + 1;
  const clip: AnimationClip = {
    id,
    name: `Clip ${String(number)}`,
    duration: 5,
    loop: "none",
    tracks: {},
  };
  const draft = createCreateClipCommand(document, clip);
  if (!draft.ok) {
    throw new Error(draft.errors[0]?.message ?? "create clip failed");
  }
  return draft.data;
}

export function addClipToScene(document: SceneDocument): CoreResult<SceneDocument> {
  return commitAnimationCommand(createClipCommand(document));
}

export function addKeyframesAtPlayhead(input: {
  clipId: string;
  objectId: string;
  time: number;
}): CoreResult<SceneDocument> {
  const opened = beginSceneTransaction("Add keyframe");
  if (!opened.ok) {
    return coreErr(opened.errors);
  }

  const properties: TransformTrackProperty[] = [
    "position",
    "rotation",
    "scale",
  ];

  for (const property of properties) {
    const working = useSceneStore.getState().document;
    const objectEntry = working.objects[input.objectId];
    const activeClip = working.animations.clips[input.clipId];
    if (objectEntry === undefined || activeClip === undefined) {
      rollbackSceneTransaction();
      return coreErr([{ path: "timeline", message: "Missing object or clip" }]);
    }
    if (input.time < 0 || input.time > activeClip.duration) {
      rollbackSceneTransaction();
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
      property,
    );
    const trackId = existingTrack?.id ?? createId();

    if (existingTrack === undefined) {
      const trackDraft = createAddTrackCommand(working, input.clipId, {
        id: trackId,
        targetId: input.objectId,
        property,
        keyframes: [],
      });
      if (!trackDraft.ok) {
        rollbackSceneTransaction();
        return coreErr(trackDraft.errors);
      }
      const trackStepped = runSceneTransactionStep(trackDraft.data);
      if (!trackStepped.ok) {
        rollbackSceneTransaction();
        return trackStepped;
      }
    }

    const docAfterTrack = useSceneStore.getState().document;
    const track =
      docAfterTrack.animations.clips[input.clipId]?.tracks[trackId];
    if (track === undefined) {
      rollbackSceneTransaction();
      return coreErr([{ path: "timeline", message: "Track missing after add" }]);
    }

    const objectTransform =
      docAfterTrack.objects[input.objectId]?.transform ?? objectEntry.transform;
    const nextValue = keyframeVec3FromTransform(property, objectTransform);
    const existingKeyframe = track.keyframes.find(
      (entry) => entry.time === input.time,
    );

    if (existingKeyframe !== undefined) {
      const updateDraft = createUpdateKeyframeCommand(
        docAfterTrack,
        input.clipId,
        trackId,
        existingKeyframe.id,
        { ...existingKeyframe, value: nextValue },
      );
      if (!updateDraft.ok) {
        rollbackSceneTransaction();
        return coreErr(updateDraft.errors);
      }
      const updateStepped = runSceneTransactionStep(updateDraft.data);
      if (!updateStepped.ok) {
        rollbackSceneTransaction();
        return updateStepped;
      }
      continue;
    }

    const keyframe: AnimationKeyframe = {
      id: createId(),
      time: input.time,
      value: nextValue,
      easing: "linear",
    };
    const keyDraft = createAddKeyframeCommand(
      docAfterTrack,
      input.clipId,
      trackId,
      keyframe,
    );
    if (!keyDraft.ok) {
      rollbackSceneTransaction();
      return coreErr(keyDraft.errors);
    }
    const keyStepped = runSceneTransactionStep(keyDraft.data);
    if (!keyStepped.ok) {
      rollbackSceneTransaction();
      return keyStepped;
    }
  }

  return commitSceneTransaction();
}

export function updateKeyframeEasing(input: {
  document: SceneDocument;
  clipId: string;
  trackId: string;
  keyframeId: string;
  easing: EasingKind;
}): CoreResult<SceneDocument> {
  const track = input.document.animations.clips[input.clipId]?.tracks[input.trackId];
  const keyframe = track?.keyframes.find((entry) => entry.id === input.keyframeId);
  if (keyframe === undefined) {
    return coreErr([{ path: "timeline", message: "Unknown keyframe" }]);
  }
  const draft = createUpdateKeyframeCommand(
    input.document,
    input.clipId,
    input.trackId,
    input.keyframeId,
    { ...keyframe, easing: input.easing },
  );
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function moveKeyframeTimeStep(input: {
  document: SceneDocument;
  clipId: string;
  trackId: string;
  keyframe: AnimationKeyframe;
  time: number;
}): CoreResult<SceneDocument> {
  const draft = createUpdateKeyframeCommand(
    input.document,
    input.clipId,
    input.trackId,
    input.keyframe.id,
    { ...input.keyframe, time: input.time },
  );
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return runSceneTransactionStep(draft.data);
}

export function beginKeyframeDrag(): CoreResult<void> {
  return beginSceneTransaction("Move keyframe");
}

export function commitKeyframeDrag(): CoreResult<SceneDocument> {
  return commitSceneTransaction();
}

export function deleteKeyframeFromUi(input: {
  document: SceneDocument;
  clipId: string;
  trackId: string;
  keyframeId: string;
}): CoreResult<SceneDocument> {
  const draft = createDeleteKeyframeCommand(
    input.document,
    input.clipId,
    input.trackId,
    input.keyframeId,
  );
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function setClipDurationFromUi(
  document: SceneDocument,
  clipId: string,
  duration: number,
): CoreResult<SceneDocument> {
  const draft = createSetClipDurationCommand(document, clipId, duration);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function setClipLoopFromUi(
  document: SceneDocument,
  clipId: string,
  loop: "none" | "repeat",
): CoreResult<SceneDocument> {
  const draft = createSetClipLoopCommand(document, clipId, loop);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function renameClipFromUi(
  document: SceneDocument,
  clipId: string,
  name: string,
): CoreResult<SceneDocument> {
  const draft = createRenameClipCommand(document, clipId, name);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function deleteClipFromUi(
  document: SceneDocument,
  clipId: string,
): CoreResult<SceneDocument> {
  const draft = createDeleteClipCommand(document, clipId);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}