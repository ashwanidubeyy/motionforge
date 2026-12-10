import { createSetMaterialFieldsCommand } from "@motionforge/editor";
import { readMaterialOpacity } from "@motionforge/runtime";
import type { SceneDocument, StandardMaterial } from "@motionforge/schema";
import { useMemo } from "react";
import {
  commitInspectorMaterialAssignment,
  commitInspectorMaterialFields,
} from "../../actions/inspector-edits";
import { ensureUniqueMaterialForMesh } from "../../actions/material-unique-for-mesh";
import { applyInspectorCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import { formatInspectorNumber, parseInspectorNumber } from "../../inspector/angle-units";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorHexField } from "./InspectorHexField";
import { InspectorNumberField } from "./InspectorNumberField";
import { InspectorRangeField } from "./InspectorRangeField";
import { InspectorSection } from "./InspectorSection";
import { InspectorSelectField } from "./InspectorSelectField";
import { InspectorTextureMapField } from "./InspectorTextureMapField";

function patchMaterial(
  material: StandardMaterial,
  patch: Partial<StandardMaterial>,
): StandardMaterial {
  return { ...material, ...patch };
}

export function InspectorMaterialSection({
  objectId,
  materialId,
  document,
}: {
  objectId: string;
  materialId: string;
  document: SceneDocument;
}) {
  const material = document.materials[materialId];
  const materialOptions = useMemo(() => {
    return Object.values(document.materials)
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => ({
        value: entry.id,
        label: entry.name,
      }));
  }, [document.materials]);

  if (material === undefined) {
    return null;
  }

  const commitFields = (next: StandardMaterial) => {
    commitInspectorMaterialFields(objectId, next);
  };

  const stepFields = (
    patch: (material: StandardMaterial) => StandardMaterial,
  ) => {
    const unique = ensureUniqueMaterialForMesh(objectId);
    if (!unique.ok) {
      return;
    }
    const resolvedMaterialId = unique.data;
    const current =
      useSceneStore.getState().document.materials[resolvedMaterialId];
    if (current === undefined) {
      return;
    }
    const draft = createSetMaterialFieldsCommand(
      useSceneStore.getState().document,
      patch({ ...current, id: resolvedMaterialId }),
    );
    applyInspectorCommand(draft);
  };

  return (
    <InspectorSection title={UI.inspector.materialSection}>
      <p className="text-xs text-editor-muted">{UI.inspector.sharedMaterialHint}</p>
      <InspectorSelectField
        label={UI.inspector.materialAssignment}
        hint={UI.tips.inspector.material.assign}
        documentValue={materialId}
        options={materialOptions}
        onCommit={(value) => {
          commitInspectorMaterialAssignment(objectId, value);
        }}
      />
      <p className="text-sm text-editor-text">{material.name}</p>
      <InspectorHexField
        label={UI.inspector.material.color}
        hint={UI.tips.inspector.material.color}
        pickerHint={UI.tips.inspector.material.colorPicker}
        documentValue={material.color}
        transactionLabel="material-color"
        onCommitText={(hex) => {
          commitFields(patchMaterial(material, { color: hex }));
        }}
        onApplyPicker={(hex) => {
          stepFields((current) => ({ ...current, color: hex }));
        }}
      />
      <InspectorHexField
        label={UI.inspector.material.emissive}
        hint={UI.tips.inspector.material.emissive}
        pickerHint={UI.tips.inspector.material.colorPicker}
        documentValue={material.emissive}
        transactionLabel="material-emissive"
        onCommitText={(hex) => {
          commitFields(patchMaterial(material, { emissive: hex }));
        }}
        onApplyPicker={(hex) => {
          stepFields((current) => ({ ...current, emissive: hex }));
        }}
      />
      <InspectorNumberField
        label={UI.inspector.material.emissiveIntensity}
        hint={UI.tips.inspector.material.emissiveIntensity}
        documentValue={material.emissiveIntensity}
        formatDocumentValue={formatInspectorNumber}
        parseInput={parseInspectorNumber}
        valuesMatchDocument={(parsed, docValue) => parsed === docValue}
        onCommit={(parsed) => {
          if (parsed < 0) {
            return;
          }
          commitFields(patchMaterial(material, { emissiveIntensity: parsed }));
        }}
      />
      <InspectorRangeField
        label={UI.inspector.material.roughness}
        hint={UI.tips.inspector.material.roughness}
        documentValue={material.roughness}
        min={0}
        max={1}
        step={0.01}
        transactionLabel="material-roughness"
        onApply={(value) => {
          stepFields((current) => ({ ...current, roughness: value }));
        }}
      />
      <InspectorRangeField
        label={UI.inspector.material.metalness}
        hint={UI.tips.inspector.material.metalness}
        documentValue={material.metalness}
        min={0}
        max={1}
        step={0.01}
        transactionLabel="material-metalness"
        onApply={(value) => {
          stepFields((current) => ({ ...current, metalness: value }));
        }}
      />
      <InspectorRangeField
        label={UI.inspector.material.opacity}
        hint={UI.tips.inspector.material.opacity}
        documentValue={readMaterialOpacity(material)}
        min={0}
        max={1}
        step={0.01}
        transactionLabel="material-opacity"
        onApply={(value) => {
          stepFields((current) => ({ ...current, opacity: value }));
        }}
      />
      <InspectorTextureMapField
        objectId={objectId}
        materialId={materialId}
        document={document}
        field="mapAssetId"
        label={UI.inspector.material.baseMap}
        hint={UI.tips.inspector.material.textureBaseMap}
        uploadLabel={UI.inspector.textureMapUpload}
        accept={UI.inspector.textureMapAccept}
      />
      <InspectorTextureMapField
        objectId={objectId}
        materialId={materialId}
        document={document}
        field="roughnessMapAssetId"
        label={UI.inspector.material.roughnessMap}
        hint={UI.tips.inspector.material.textureRoughnessMap}
        uploadLabel={UI.inspector.textureMapUpload}
        accept={UI.inspector.textureMapAccept}
      />
      <InspectorTextureMapField
        objectId={objectId}
        materialId={materialId}
        document={document}
        field="metalnessMapAssetId"
        label={UI.inspector.material.metalnessMap}
        hint={UI.tips.inspector.material.textureMetalnessMap}
        uploadLabel={UI.inspector.textureMapUpload}
        accept={UI.inspector.textureMapAccept}
      />
      <InspectorTextureMapField
        objectId={objectId}
        materialId={materialId}
        document={document}
        field="normalMapAssetId"
        label={UI.inspector.material.normalMap}
        hint={UI.tips.inspector.material.textureNormalMap}
        uploadLabel={UI.inspector.textureMapUpload}
        accept={UI.inspector.textureMapAccept}
      />
    </InspectorSection>
  );
}