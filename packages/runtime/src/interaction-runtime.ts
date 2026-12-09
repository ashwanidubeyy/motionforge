import { evaluateScrollMap } from "@motionforge/animation";
import type {
  InteractionAction,
  InteractionRule,
  InteractionTriggerKind,
  SceneDocument,
} from "@motionforge/schema";
import type { ClipPlaybackPort } from "./clip-playback-port.js";
import type { ParticleBurstRunner } from "./particle-burst-runner.js";
import type { SceneHandle } from "./scene-handle.js";

export type InteractionEventSource = {
  kind: InteractionTriggerKind;
  targetObjectId?: string;
  scrollProgress?: number;
};

export type InteractionRuntimeOptions = {
  document: SceneDocument;
  handle: SceneHandle;
  playback: ClipPlaybackPort;
  particles: ParticleBurstRunner;
  getScrollProgress?: () => number;
  onAfterAction?: () => void;
};

type PointerRuleIndex = Map<string, InteractionRule[]>;

function rulesForTrigger(
  document: SceneDocument,
  kind: InteractionTriggerKind,
  targetObjectId?: string,
): InteractionRule[] {
  const ordered: InteractionRule[] = [];
  for (const ruleId of document.interactions.ruleOrder) {
    const rule = document.interactions.rules[ruleId];
    if (rule === undefined || !rule.enabled) {
      continue;
    }
    if (rule.trigger.kind !== kind) {
      continue;
    }
    if (
      targetObjectId !== undefined &&
      "targetObjectId" in rule.trigger &&
      rule.trigger.targetObjectId !== targetObjectId
    ) {
      continue;
    }
    ordered.push(rule);
  }
  return ordered;
}

function buildPointerIndex(document: SceneDocument): PointerRuleIndex {
  const index: PointerRuleIndex = new Map();
  const pointerKinds: InteractionTriggerKind[] = [
    "pointerEnter",
    "pointerLeave",
    "click",
    "pointerDown",
    "pointerUp",
  ];
  for (const kind of pointerKinds) {
    for (const rule of rulesForTrigger(document, kind)) {
      if (!("targetObjectId" in rule.trigger)) {
        continue;
      }
      const targetId = rule.trigger.targetObjectId;
      const bucket = index.get(targetId) ?? [];
      bucket.push(rule);
      index.set(targetId, bucket);
    }
  }
  return index;
}

export class InteractionRuntime {
  private document: SceneDocument;

  private readonly handle: SceneHandle;

  private readonly playback: ClipPlaybackPort;

  private readonly particles: ParticleBurstRunner;

  private readonly getScrollProgress: (() => number) | undefined;

  private readonly onAfterAction: (() => void) | undefined;

  private pointerIndex: PointerRuleIndex;

  private scrollListener: (() => void) | null = null;

  private disposed = false;

  constructor(options: InteractionRuntimeOptions) {
    this.document = options.document;
    this.handle = options.handle;
    this.playback = options.playback;
    this.particles = options.particles;
    this.getScrollProgress = options.getScrollProgress;
    this.onAfterAction = options.onAfterAction;
    this.pointerIndex = buildPointerIndex(this.document);
  }

  updateDocument(document: SceneDocument): void {
    if (this.disposed) {
      return;
    }
    this.document = document;
    this.pointerIndex = buildPointerIndex(document);
  }

  mount(): void {
    if (this.disposed) {
      return;
    }
    this.dispatchTrigger({ kind: "sceneLoad" });
    if (this.getScrollProgress !== undefined) {
      this.attachScrollListener();
      this.dispatchScrollRules();
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    if (this.scrollListener !== null && typeof window !== "undefined") {
      window.removeEventListener("scroll", this.scrollListener);
      this.scrollListener = null;
    }
  }

  handlePointerEvent(
    kind: Extract<
      InteractionTriggerKind,
      "pointerEnter" | "pointerLeave" | "click" | "pointerDown" | "pointerUp"
    >,
    targetObjectId: string,
  ): void {
    if (this.disposed) {
      return;
    }
    this.dispatchTrigger({ kind, targetObjectId });
  }

  dispatchSynthetic(event: InteractionEventSource): void {
    if (this.disposed) {
      return;
    }
    this.dispatchTrigger(event);
  }

  private attachScrollListener(): void {
    if (typeof window === "undefined") {
      return;
    }
    this.scrollListener = () => {
      this.dispatchScrollRules();
    };
    window.addEventListener("scroll", this.scrollListener, { passive: true });
  }

  private dispatchScrollRules(): void {
    const progress = this.getScrollProgress?.() ?? 0;
    this.dispatchTrigger({ kind: "scrollProgress", scrollProgress: progress });
  }

  private dispatchTrigger(event: InteractionEventSource): void {
    const rules = rulesForTrigger(
      this.document,
      event.kind,
      event.targetObjectId,
    );
    for (const rule of rules) {
      for (const action of rule.actions) {
        this.executeAction(action, event.scrollProgress);
      }
    }
  }

  private executeAction(
    action: InteractionAction,
    scrollProgress: number | undefined,
  ): void {
    switch (action.kind) {
      case "playClip":
        this.playback.playClip(action.clipId);
        break;
      case "pauseClip":
        this.playback.pauseClip(action.clipId);
        break;
      case "stopClip":
        this.playback.stopClip(action.clipId);
        break;
      case "toggleClip":
        this.playback.toggleClip(action.clipId);
        break;
      case "setObjectVisible":
        this.handle.setObjectVisible(action.objectId, action.visible);
        break;
      case "setActiveCamera": {
        const camera = this.document.cameras[action.cameraId];
        if (camera !== undefined) {
          this.handle.setActiveCamera(camera);
        }
        break;
      }
      case "setClipTime": {
        const progress =
          scrollProgress ??
          this.getScrollProgress?.() ??
          0;
        const time = evaluateScrollMap(progress, action.timeExpression);
        this.playback.setClipTime(action.clipId, time);
        break;
      }
      case "triggerParticleBurst":
        this.particles.triggerBurst(action.systemId);
        break;
      default: {
        const _exhaustive: never = action;
        void _exhaustive;
      }
    }
    this.onAfterAction?.();
  }
}