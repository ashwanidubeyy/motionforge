import {
  createAddInteractionCommand,
  createDeleteInteractionCommand,
  createSetInteractionEnabledCommand,
} from "@motionforge/editor";
import {
  INTERACTION_ACTION_KINDS,
  INTERACTION_TRIGGER_KINDS,
  type InteractionAction,
  type InteractionRule,
  type InteractionTrigger,
} from "@motionforge/schema";
import { executeSceneCommand } from "../actions/scene-command-executor";
import { UI } from "../constants/ui";
import { useSceneStore } from "../stores/scene-store";

function createRuleId(): string {
  return crypto.randomUUID();
}

function defaultRule(document: ReturnType<typeof useSceneStore.getState>["document"]): InteractionRule {
  const firstClipId = document.animations.clipOrder[0] ?? "clip";
  const firstObjectId =
    document.rootIds[0] ?? Object.keys(document.objects)[0] ?? "object";
  return {
    id: createRuleId(),
    name: UI.interactions.defaultRuleName,
    enabled: true,
    trigger: { kind: "click", targetObjectId: firstObjectId },
    actions: [{ kind: "playClip", clipId: firstClipId }],
  };
}

export function InteractionsPanel() {
  const ruleOrder = useSceneStore((state) => state.document.interactions.ruleOrder);
  const rulesRecord = useSceneStore((state) => state.document.interactions.rules);
  const rules = ruleOrder
    .map((id) => rulesRecord[id])
    .filter((rule): rule is InteractionRule => rule !== undefined);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 text-xs">
      <button
        type="button"
        className="rounded-md border border-editor-border bg-editor-chrome px-2 py-1.5 text-left font-medium hover:border-editor-focus"
        onClick={() => {
          const current = useSceneStore.getState().document;
          const draft = createAddInteractionCommand(
            current,
            defaultRule(current),
          );
          if (draft.ok) {
            executeSceneCommand(draft.data);
          }
        }}
      >
        {UI.interactions.addRule}
      </button>
      {rules.length === 0 ? (
        <p className="text-editor-muted">{UI.interactions.empty}</p>
      ) : null}
      {rules.map((rule) => (
        <RuleCard key={rule.id} rule={rule} />
      ))}
    </div>
  );
}

function RuleCard({ rule }: { rule: InteractionRule }) {
  const document = useSceneStore((state) => state.document);

  return (
    <div className="rounded-md border border-editor-border bg-editor-chrome p-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <input
          className="min-w-0 flex-1 rounded border border-editor-border bg-editor-bg px-2 py-1"
          value={rule.name}
          readOnly
          aria-label={UI.interactions.ruleName}
        />
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={rule.enabled}
            onChange={(event) => {
              const draft = createSetInteractionEnabledCommand(
                document,
                rule.id,
                event.target.checked,
              );
              if (draft.ok) {
                executeSceneCommand(draft.data);
              }
            }}
          />
          <span>{UI.interactions.enabled}</span>
        </label>
      </div>
      <p className="text-editor-muted">
        {UI.interactions.triggerLabel(rule.trigger.kind)}
      </p>
      <p className="text-editor-muted">
        {UI.interactions.actionSummary(rule.actions)}
      </p>
      <button
        type="button"
        className="mt-2 text-editor-danger hover:underline"
        onClick={() => {
          const draft = createDeleteInteractionCommand(document, rule.id);
          if (draft.ok) {
            executeSceneCommand(draft.data);
          }
        }}
      >
        {UI.interactions.deleteRule}
      </button>
    </div>
  );
}

export function interactionRegistryOptions(): {
  triggers: typeof INTERACTION_TRIGGER_KINDS;
  actions: typeof INTERACTION_ACTION_KINDS;
} {
  return {
    triggers: INTERACTION_TRIGGER_KINDS,
    actions: INTERACTION_ACTION_KINDS,
  };
}

export function formatTrigger(trigger: InteractionTrigger): string {
  return trigger.kind;
}

export function formatAction(action: InteractionAction): string {
  return action.kind;
}