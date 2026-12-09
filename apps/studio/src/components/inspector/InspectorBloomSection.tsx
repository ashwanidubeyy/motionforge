import { createSetBloomCommand } from "@motionforge/editor";
import type { BloomSettings } from "@motionforge/schema";
import { formatInspectorNumber, parseInspectorNumber } from "../../inspector/angle-units";
import { executeSceneCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import { useSceneStore } from "../../stores/scene-store";
import { useHintProps } from "../../hooks/use-hint-props";
import { InspectorNumberField } from "./InspectorNumberField";
import { InspectorSection } from "./InspectorSection";

const defaultBloom = (): BloomSettings => ({
  enabled: true,
  strength: 1,
  threshold: 0.85,
  radius: 0.4,
});

export function InspectorBloomSection() {
  const document = useSceneStore((state) => state.document);
  const bloom = document.settings.postProcessing?.bloom ?? null;
  const bloomEnabledHint = useHintProps(UI.tips.inspector.bloom.enabled);

  const commitBloom = (next: BloomSettings | null): void => {
    const draft = createSetBloomCommand(document, next);
    if (draft.ok) {
      executeSceneCommand(draft.data);
    }
  };

  return (
    <InspectorSection
      title={UI.inspector.bloomSection}
      helpText={UI.help.bloom}
      defaultCollapsed
    >
      <label className="flex items-center gap-2 text-xs" {...bloomEnabledHint}>
        <input
          type="checkbox"
          checked={bloom?.enabled ?? false}
          {...bloomEnabledHint}
          onChange={(event) => {
            if (!event.target.checked) {
              commitBloom(null);
              return;
            }
            commitBloom({ ...(bloom ?? defaultBloom()), enabled: true });
          }}
        />
        <span>{UI.inspector.bloom.enabled}</span>
      </label>
      {bloom !== null ? (
        <>
          <InspectorNumberField
            label={UI.inspector.bloom.strength}
            hint={UI.tips.inspector.bloom.strength}
            documentValue={bloom.strength}
            formatDocumentValue={formatInspectorNumber}
            parseInput={parseInspectorNumber}
            valuesMatchDocument={(parsed, docValue) => parsed === docValue}
            onCommit={(value) => {
              commitBloom({ ...bloom, strength: value });
            }}
          />
          <InspectorNumberField
            label={UI.inspector.bloom.threshold}
            hint={UI.tips.inspector.bloom.threshold}
            documentValue={bloom.threshold}
            formatDocumentValue={formatInspectorNumber}
            parseInput={parseInspectorNumber}
            valuesMatchDocument={(parsed, docValue) => parsed === docValue}
            onCommit={(value) => {
              commitBloom({ ...bloom, threshold: value });
            }}
          />
          <InspectorNumberField
            label={UI.inspector.bloom.radius}
            hint={UI.tips.inspector.bloom.radius}
            documentValue={bloom.radius}
            formatDocumentValue={formatInspectorNumber}
            parseInput={parseInspectorNumber}
            valuesMatchDocument={(parsed, docValue) => parsed === docValue}
            onCommit={(value) => {
              commitBloom({ ...bloom, radius: value });
            }}
          />
        </>
      ) : null}
    </InspectorSection>
  );
}