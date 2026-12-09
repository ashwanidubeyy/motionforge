import { zipSync } from "fflate";
import { serializeScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { createExportManifest } from "./export-manifest.js";

export type BrowserZipExportInput = {
  document: SceneDocument;
  indexHtml: string;
  stylesCss: string;
  bootstrapJs: string;
  includePhysicsWasm: boolean;
  wasmBytes?: Uint8Array;
};

export function createStandaloneZipBytes(
  input: BrowserZipExportInput,
): Uint8Array {
  const serialized = serializeScene(input.document);
  if (!serialized.ok) {
    throw new Error(
      serialized.errors.map((issue) => issue.message).join("\n"),
    );
  }
  const encoder = new TextEncoder();
  const files: Record<string, Uint8Array> = {
    "index.html": encoder.encode(input.indexHtml),
    "scene.json": encoder.encode(serialized.data),
    "styles.css": encoder.encode(input.stylesCss),
    "chunks/bootstrap.js": encoder.encode(input.bootstrapJs),
    "manifest.json": encoder.encode(
      `${JSON.stringify(
        createExportManifest({
          assets: [],
          physicsWasmIncluded: input.includePhysicsWasm,
          bundleKind: "standalone-web",
        }),
        null,
        2,
      )}\n`,
    ),
  };
  if (input.includePhysicsWasm && input.wasmBytes !== undefined) {
    files[`chunks/rapier_wasm3d_bg.wasm`] = input.wasmBytes;
  }
  return zipSync(files);
}