import type {
  AnimationTrack,
  SceneDocument,
} from "@motionforge/schema";

export type RemovedAnimationTrack = {
  clipId: string;
  trackId: string;
  track: AnimationTrack;
};

export function animationIdTaken(document: SceneDocument, id: string): boolean {
  for (const clipId of Object.keys(document.animations.clips)) {
    if (clipId === id) {
      return true;
    }
    const clip = document.animations.clips[clipId];
    if (clip === undefined) {
      continue;
    }
    if (clip.id === id) {
      return true;
    }
    for (const trackId of Object.keys(clip.tracks)) {
      if (trackId === id) {
        return true;
      }
      const track = clip.tracks[trackId];
      if (track === undefined) {
        continue;
      }
      if (track.id === id) {
        return true;
      }
      for (const keyframe of track.keyframes) {
        if (keyframe.id === id) {
          return true;
        }
      }
    }
  }
  return false;
}

export function collectRemovedTracksForObjectIds(
  document: SceneDocument,
  objectIds: ReadonlySet<string>,
): RemovedAnimationTrack[] {
  const removed: RemovedAnimationTrack[] = [];
  for (const clipId of Object.keys(document.animations.clips)) {
    const clip = document.animations.clips[clipId];
    if (clip === undefined) {
      continue;
    }
    for (const trackId of Object.keys(clip.tracks)) {
      const track = clip.tracks[trackId];
      if (track === undefined) {
        continue;
      }
      if (objectIds.has(track.targetId)) {
        removed.push({ clipId, trackId, track: structuredClone(track) });
      }
    }
  }
  return removed;
}

export function removeTracksFromDocument(
  document: SceneDocument,
  tracks: RemovedAnimationTrack[],
): void {
  for (const entry of tracks) {
    const clip = document.animations.clips[entry.clipId];
    if (clip === undefined) {
      continue;
    }
    const nextTracks = { ...clip.tracks };
    delete nextTracks[entry.trackId];
    document.animations.clips[entry.clipId] = {
      ...clip,
      tracks: nextTracks,
    };
  }
}

export function restoreTracksOnDocument(
  document: SceneDocument,
  tracks: RemovedAnimationTrack[],
): void {
  for (const entry of tracks) {
    const clip = document.animations.clips[entry.clipId];
    if (clip === undefined) {
      continue;
    }
    document.animations.clips[entry.clipId] = {
      ...clip,
      tracks: {
        ...clip.tracks,
        [entry.trackId]: structuredClone(entry.track),
      },
    };
  }
}