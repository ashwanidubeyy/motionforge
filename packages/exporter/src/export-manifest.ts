import { SCHEMA_VERSION } from "@motionforge/schema";

export const MOTIONFORGE_EXPORT_VERSION = "0.0.0";

export type ExportManifestAsset = {
  id: string;
  exportPath: string;
  sourceUri: string;
  sha256: string;
};

export type ExportManifest = {
  motionforgeVersion: string;
  schemaVersion: number;
  exportedAt: string;
  physicsWasmIncluded: boolean;
  assets: ExportManifestAsset[];
  bundleKind: "folder" | "standalone-web";
};

export function createExportManifest(options: {
  assets: ExportManifestAsset[];
  physicsWasmIncluded: boolean;
  bundleKind: ExportManifest["bundleKind"];
}): ExportManifest {
  return {
    motionforgeVersion: MOTIONFORGE_EXPORT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    physicsWasmIncluded: options.physicsWasmIncluded,
    assets: options.assets,
    bundleKind: options.bundleKind,
  };
}