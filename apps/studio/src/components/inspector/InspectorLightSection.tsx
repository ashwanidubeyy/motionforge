import { createSetLightCommand } from "@motionforge/editor";
import type { SceneLight, Vec3 } from "@motionforge/schema";
import { commitInspectorLight } from "../../actions/inspector-edits";
import { applyInspectorCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import {
  degreesToRadians,
  formatInspectorNumber,
  parseInspectorNumber,
  radiansToDisplayDegrees,
  rotationDegreesMatchDocument,
} from "../../inspector/angle-units";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorHexField } from "./InspectorHexField";
import { InspectorNumberField } from "./InspectorNumberField";
import { InspectorRangeField } from "./InspectorRangeField";
import { InspectorSection } from "./InspectorSection";
import { InspectorVec3Fields } from "./InspectorVec3Fields";

function patchVec3(vector: Vec3, axis: keyof Vec3, value: number): Vec3 {
  if (vector[axis] === value) {
    return vector;
  }
  return { ...vector, [axis]: value };
}

export function InspectorLightSection({ lightId }: { lightId: string }) {
  const light = useSceneStore((state) => state.document.lights[lightId]);
  if (light === undefined) {
    return (
      <p className="p-4 text-sm text-editor-muted">{UI.inspector.missingLight}</p>
    );
  }

  const commit = (next: SceneLight) => {
    commitInspectorLight(next);
  };

  const step = (next: SceneLight) => {
    const draft = createSetLightCommand(
      useSceneStore.getState().document,
      next,
    );
    applyInspectorCommand(draft);
  };

  const readLight = (): SceneLight | undefined => {
    return useSceneStore.getState().document.lights[lightId];
  };

  const patchPosition = (axis: keyof Vec3, value: number) => {
    const current = readLight();
    if (current === undefined || !("position" in current)) {
      return;
    }
    commit({ ...current, position: patchVec3(current.position, axis, value) });
  };

  const patchTarget = (axis: keyof Vec3, value: number) => {
    const current = readLight();
    if (current === undefined || !("target" in current)) {
      return;
    }
    commit({ ...current, target: patchVec3(current.target, axis, value) });
  };

  return (
    <div aria-label={UI.inspector.lightPanelLabel}>
      <InspectorSection title={UI.inspector.lightSection}>
        <p className="text-sm text-editor-text">
          {UI.inspector.lightTypeLabel(light.type)}
        </p>
        <InspectorHexField
          label={UI.inspector.light.color}
          hint={UI.tips.inspector.light.color}
          pickerHint={UI.tips.inspector.material.colorPicker}
          documentValue={light.color}
          transactionLabel="light-color"
          onCommitText={(hex) => {
            const current = readLight();
            if (current === undefined) {
              return;
            }
            commit({ ...current, color: hex });
          }}
          onApplyPicker={(hex) => {
            const current = readLight();
            if (current === undefined) {
              return;
            }
            step({ ...current, color: hex });
          }}
        />
        <InspectorRangeField
          label={UI.inspector.light.intensity}
          hint={UI.tips.inspector.light.intensity}
          documentValue={light.intensity}
          min={0}
          max={20}
          step={0.05}
          transactionLabel="light-intensity"
          onApply={(value) => {
            const current = readLight();
            if (current === undefined) {
              return;
            }
            step({ ...current, intensity: value });
          }}
        />
        {"position" in light ? (
          <InspectorVec3Fields
            title={UI.inspector.light.position}
            vec3Group="lightPosition"
            values={light.position}
            onCommitAxis={patchPosition}
          />
        ) : null}
        {"target" in light ? (
          <InspectorVec3Fields
            title={UI.inspector.light.target}
            vec3Group="lightTarget"
            values={light.target}
            onCommitAxis={patchTarget}
          />
        ) : null}
        {light.type === "point" || light.type === "spot" ? (
          <>
            <InspectorNumberField
              label={UI.inspector.light.distance}
              hint={UI.tips.inspector.light.distance}
              documentValue={light.distance}
              formatDocumentValue={formatInspectorNumber}
              parseInput={parseInspectorNumber}
              valuesMatchDocument={(parsed, docValue) => parsed === docValue}
              onCommit={(parsed) => {
                if (parsed < 0) {
                  return;
                }
                const current = readLight();
                if (current?.type !== "point" && current?.type !== "spot") {
                  return;
                }
                commit({ ...current, distance: parsed });
              }}
            />
            <InspectorNumberField
              label={UI.inspector.light.decay}
              hint={UI.tips.inspector.light.decay}
              documentValue={light.decay}
              formatDocumentValue={formatInspectorNumber}
              parseInput={parseInspectorNumber}
              valuesMatchDocument={(parsed, docValue) => parsed === docValue}
              onCommit={(parsed) => {
                if (parsed < 0) {
                  return;
                }
                const current = readLight();
                if (current?.type !== "point" && current?.type !== "spot") {
                  return;
                }
                commit({ ...current, decay: parsed });
              }}
            />
          </>
        ) : null}
        {light.type === "spot" ? (
          <>
            <InspectorNumberField
              label={UI.inspector.light.angleDegrees}
              hint={UI.tips.inspector.light.angleDegrees}
              documentValue={light.angle}
              formatDocumentValue={radiansToDisplayDegrees}
              parseInput={parseInspectorNumber}
              valuesMatchDocument={rotationDegreesMatchDocument}
              onCommit={(degrees) => {
                const current = readLight();
                if (current?.type !== "spot") {
                  return;
                }
                commit({
                  ...current,
                  angle: degreesToRadians(degrees),
                });
              }}
            />
            <InspectorRangeField
              label={UI.inspector.light.penumbra}
              hint={UI.tips.inspector.light.penumbra}
              documentValue={light.penumbra}
              min={0}
              max={1}
              step={0.01}
              transactionLabel="light-penumbra"
              onApply={(value) => {
                const current = readLight();
                if (current?.type !== "spot") {
                  return;
                }
                step({ ...current, penumbra: value });
              }}
            />
          </>
        ) : null}
      </InspectorSection>
    </div>
  );
}