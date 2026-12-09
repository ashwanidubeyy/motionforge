import type { MaterialTextureMapAssetField, SceneDocument } from "@motionforge/schema";
import { resolveAssetManifestUri } from "@motionforge/schema";
import { useId, useRef } from "react";
import {
  clearMaterialTextureMap,
  commitMaterialTextureUpload,
} from "../../actions/material-texture-edits";
import { UI } from "../../constants/ui";
import { useHintProps } from "../../hooks/use-hint-props";

const buttonClass =
  "rounded border border-editor-border bg-editor-chrome px-2 py-1 text-xs text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus";

function textureFileLabel(
  document: SceneDocument,
  assetId: string | undefined,
): string | null {
  if (typeof assetId !== "string" || assetId.length === 0) {
    return null;
  }
  const uri = resolveAssetManifestUri(document.assetManifest, assetId);
  if (uri === undefined) {
    return assetId;
  }
  const segment = uri.split("/").pop();
  return segment ?? assetId;
}

export function InspectorTextureMapField({
  objectId,
  materialId,
  document,
  field,
  label,
  hint,
  uploadLabel,
  accept,
}: {
  objectId: string;
  materialId: string;
  document: SceneDocument;
  field: MaterialTextureMapAssetField;
  label: string;
  hint: string;
  uploadLabel: string;
  accept: string;
}) {
  const inputId = useId();
  const labelHintProps = useHintProps(hint);
  const inputRef = useRef<HTMLInputElement>(null);
  const material = document.materials[materialId];
  const assetId = material?.[field];
  const fileLabel = textureFileLabel(document, assetId);

  const handlePick = (): void => {
    inputRef.current?.click();
  };

  const handleFileChange = (): void => {
    const input = inputRef.current;
    const file = input?.files?.[0];
    if (file === undefined) {
      return;
    }
    void commitMaterialTextureUpload(objectId, field, file);
    if (input !== null) {
      input.value = "";
    }
  };

  const handleClear = (): void => {
    clearMaterialTextureMap(objectId, field);
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-xs text-editor-muted" {...labelHintProps}>
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={handleFileChange}
        />
        <button type="button" className={buttonClass} onClick={handlePick}>
          {uploadLabel}
        </button>
        {fileLabel !== null ? (
          <span className="max-w-[10rem] truncate text-xs text-editor-muted">
            {fileLabel}
          </span>
        ) : null}
        {fileLabel !== null ? (
          <button type="button" className={buttonClass} onClick={handleClear}>
            {UI.inspector.textureMapClear}
          </button>
        ) : null}
      </div>
    </div>
  );
}