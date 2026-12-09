import { createSetBackgroundCommand } from "@motionforge/editor";
import { commitInspectorBackground } from "../../actions/inspector-edits";
import { applyInspectorCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorHexField } from "./InspectorHexField";
import { InspectorSection } from "./InspectorSection";

export function InspectorSceneSection() {
  const backgroundColor = useSceneStore(
    (state) => state.document.settings.backgroundColor,
  );

  return (
    <InspectorSection title={UI.inspector.sceneSection}>
      <InspectorHexField
        label={UI.inspector.scene.background}
        hint={UI.tips.inspector.scene.background}
        pickerHint={UI.tips.inspector.material.colorPicker}
        documentValue={backgroundColor}
        transactionLabel="scene-background"
        onCommitText={(hex) => {
          commitInspectorBackground(hex);
        }}
        onApplyPicker={(hex) => {
          const draft = createSetBackgroundCommand(
            useSceneStore.getState().document,
            hex,
          );
          applyInspectorCommand(draft);
        }}
      />
    </InspectorSection>
  );
}