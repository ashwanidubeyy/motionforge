import type { AnimationClip, SceneAnimations } from "@motionforge/schema";

export function clipOptionLabel(
  animations: SceneAnimations,
  clipId: string,
): string {
  const clip: AnimationClip | undefined = animations.clips[clipId];
  if (clip === undefined) {
    return clipId;
  }
  const sameNameIds = animations.clipOrder.filter((id) => {
    const entry = animations.clips[id];
    return entry?.name === clip.name;
  });
  if (sameNameIds.length <= 1) {
    return clip.name;
  }
  const index = sameNameIds.indexOf(clipId) + 1;
  return `${clip.name} (${String(index)})`;
}