import {
  createAddInteractionCommand,
  createDeleteInteractionCommand,
  createSetInteractionEnabledCommand,
  createUpdateInteractionCommand,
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
import { HintedButton } from "./HintedButton";
import { InspectorHelpTip } from "./inspector/InspectorHelpTip";
import { useInstructionHint } from "../hooks/use-instruction-hint";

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
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden text-xs">
      <div className="flex shrink-0 items-center gap-1.5 border-b border-editor-border px-3 py-2">
        <span className="text-xs font-medium uppercase tracking-wide text-editor-muted">
          {UI.interactions.panelTitle}
        </span>
        <InspectorHelpTip text={UI.help.interactions} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-3">
      <HintedButton
        type="button"
        className="rounded-md border border-editor-border bg-editor-chrome px-2 py-1.5 text-left font-medium hover:border-editor-focus"
        hint={UI.tips.interactions.addRule}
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
      </HintedButton>
      {rules.length === 0 ? (
        <p className="text-editor-muted">{UI.interactions.empty}</p>
      ) : null}
      {rules.map((rule) => (
        <RuleCard key={rule.id} rule={rule} />
      ))}
      </div>
    </div>
  );
}

function RuleCard({ rule }: { rule: InteractionRule }) {
  const document = useSceneStore((state) => state.document);
  const enabledHint = useInstructionHint(UI.tips.interactions.ruleEnabled);
  const ruleNameHint = useInstructionHint(UI.tips.interactions.ruleName);

  const commitName = (name: string): void => {
    const trimmed = name.trim();
    if (trimmed.length === 0 || trimmed === rule.name) {
      return;
    }
    const draft = createUpdateInteractionCommand(document, {
      ...rule,
      name: trimmed,
    });
    if (draft.ok) {
      executeSceneCommand(draft.data);
    }
  };

  return (
    <div className="rounded-md border border-editor-border bg-editor-chrome p-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <input
          className="min-w-0 flex-1 rounded border border-editor-border bg-editor-bg px-2 py-1"
          defaultValue={rule.name}
          key={rule.name}
          aria-label={UI.interactions.ruleName}
          title={ruleNameHint}
          onBlur={(event) => {
            commitName(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
        />
        <label className="flex items-center gap-1" title={enabledHint}>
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
      <HintedButton
        type="button"
        className="mt-2 text-editor-danger hover:underline"
        hint={UI.tips.interactions.deleteRule}
        onClick={() => {
          const draft = createDeleteInteractionCommand(document, rule.id);
          if (draft.ok) {
            executeSceneCommand(draft.data);
          }
        }}
      >
        {UI.interactions.deleteRule}
      </HintedButton>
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