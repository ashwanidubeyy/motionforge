import type { InteractionRuntime } from "@motionforge/runtime";

let activeInteractionRuntime: InteractionRuntime | null = null;

export function setActiveInteractionRuntime(
  runtime: InteractionRuntime | null,
): void {
  activeInteractionRuntime = runtime;
}

export function getActiveInteractionRuntime(): InteractionRuntime | null {
  return activeInteractionRuntime;
}