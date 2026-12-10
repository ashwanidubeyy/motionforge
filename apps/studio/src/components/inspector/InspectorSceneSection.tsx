import { createSetBackgroundCommand } from "@motionforge/editor";
import { resolveAssetManifestUri } from "@motionforge/schema";
import { useId, useRef } from "react";
import {
  clearEnvironmentMap,
  commitEnvironmentMapUpload,
} from "../../actions/scene-environment-edits";
import {
  commitInspectorBackground,
  commitInspectorShadows,
  commitInspectorToneMappingExposure,
} from "../../actions/inspector-edits";
import { applyInspectorCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import { useHintProps } from "../../hooks/use-hint-props";
import { formatInspectorNumber, parseInspectorNumber } from "../../inspector/angle-units";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorHexField } from "./InspectorHexField";
import { InspectorNumberField } from "./InspectorNumberField";
import { InspectorSection } from "./InspectorSection";

const buttonClass =
  "rounded border border-editor-border bg-editor-chrome px-2 py-1 text-xs text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus";

function environmentFileLabel(document: ReturnType<typeof useSceneStore.getState>["document"]): string | null {
  const environment = document.settings.environment;
  if (environment === undefined || environment.kind !== "equirect") {
    return null;
  }
  const uri = resolveAssetManifestUri(document.assetManifest, environment.mapAssetId);
  if (uri === undefined) {
    return environment.mapAssetId;
  }
  return uri.split("/").pop() ?? environment.mapAssetId;
}

export function InspectorSceneSection() {
  const document = useSceneStore((state) => state.document);
  const backgroundColor = document.settings.backgroundColor;
  const shadowsEnabled = document.settings.shadows?.enabled ?? true;
  const exposure = document.settings.toneMapping?.exposure ?? 1;
  const envInputId = useId();
  const envInputRef = useRef<HTMLInputElement>(null);
  const shadowsHint = useHintProps(UI.tips.inspector.scene.shadows);
  const envLabelHint = useHintProps(UI.tips.inspector.scene.environmentMap);
  const envFileLabel = environmentFileLabel(document);

  const handleEnvPick = (): void => {
    envInputRef.current?.click();
  };

  const handleEnvFile = (): void => {
    const file = envInputRef.current?.files?.[0];
    if (file === undefined) {
      return;
    }
    void commitEnvironmentMapUpload(file);
    if (envInputRef.current !== null) {
      envInputRef.current.value = "";
    }
  };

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
      <label className="flex items-center gap-2 text-sm text-editor-text">
        <input
          type="checkbox"
          checked={shadowsEnabled}
          onChange={(event) => {
            commitInspectorShadows(event.target.checked);
          }}
          {...shadowsHint}
        />
        {UI.inspector.scene.shadows}
      </label>
      <InspectorNumberField
        label={UI.inspector.scene.exposure}
        hint={UI.tips.inspector.scene.exposure}
        documentValue={exposure}
        formatDocumentValue={formatInspectorNumber}
        parseInput={parseInspectorNumber}
        valuesMatchDocument={(parsed, docValue) => parsed === docValue}
        onCommit={(parsed) => {
          if (parsed <= 0 || parsed > 4) {
            return;
          }
          commitInspectorToneMappingExposure(parsed);
        }}
      />
      <div className="flex flex-col gap-1">
        <label htmlFor={envInputId} className="text-xs text-editor-muted" {...envLabelHint}>
          {UI.inspector.scene.environmentMap}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={envInputId}
            ref={envInputRef}
            type="file"
            accept={UI.inspector.textureMapAccept}
            className="sr-only"
            onChange={handleEnvFile}
          />
          <button type="button" className={buttonClass} onClick={handleEnvPick}>
            {UI.inspector.textureMapUpload}
          </button>
          {envFileLabel !== null ? (
            <span className="max-w-[10rem] truncate text-xs text-editor-muted">
              {envFileLabel}
            </span>
          ) : null}
          {envFileLabel !== null ? (
            <button type="button" className={buttonClass} onClick={clearEnvironmentMap}>
              {UI.inspector.textureMapClear}
            </button>
          ) : null}
        </div>
      </div>
    </InspectorSection>
  );
}