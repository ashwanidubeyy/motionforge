export const INTERACTION_TRIGGER_KINDS = [
  "sceneLoad",
  "pointerEnter",
  "pointerLeave",
  "click",
  "pointerDown",
  "pointerUp",
  "scrollProgress",
] as const;

export type InteractionTriggerKind = (typeof INTERACTION_TRIGGER_KINDS)[number];

export const INTERACTION_ACTION_KINDS = [
  "playClip",
  "pauseClip",
  "stopClip",
  "toggleClip",
  "setObjectVisible",
  "setActiveCamera",
  "setClipTime",
  "triggerParticleBurst",
] as const;

export type InteractionActionKind = (typeof INTERACTION_ACTION_KINDS)[number];

export const SCROLL_MAP_SOURCES = ["page"] as const;

export type ScrollMapSource = (typeof SCROLL_MAP_SOURCES)[number];