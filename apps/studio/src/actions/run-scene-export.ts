import { serializeScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { collectStudioTextureExportPayloads } from "../assets/uploaded-texture-registry";
import { MOTIONFORGE_EXPORT_PATH } from "../constants/motionforge-export";

export type RunSceneExportResult =
  | { ok: true; byteLength: number }
  | { ok: false; errors: Array<{ path: string; message: string }> };

function triggerZipDownload(bytes: ArrayBuffer, filename: string): void {
  const blob = new Blob([bytes], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function runSceneExport(
  document: SceneDocument,
): Promise<RunSceneExportResult> {
  const serialized = serializeScene(document);
  if (!serialized.ok) {
    return { ok: false, errors: serialized.errors };
  }
  const studioTextureAssets = collectStudioTextureExportPayloads(document);
  const response = await fetch(MOTIONFORGE_EXPORT_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sceneJson: serialized.data,
      studioTextureAssets,
    }),
  });
  if (!response.ok) {
    const message = await response.text();
    return {
      ok: false,
      errors: [{ path: "export", message: message || response.statusText }],
    };
  }
  const zipBuffer = await response.arrayBuffer();
  const safeName = document.metadata.name
    .trim()
    .replaceAll(/[^\w.-]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
  const filename =
    safeName.length > 0
      ? `${safeName}-standalone.zip`
      : "motionforge-standalone.zip";
  triggerZipDownload(zipBuffer, filename);
  return { ok: true, byteLength: zipBuffer.byteLength };
}