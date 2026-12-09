import { cp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { collectGltfSidecarUris } from "./bundle-gltf-assets.js";

type GltfJson = {
  buffers?: Array<{ uri?: string }>;
  images?: Array<{ uri?: string }>;
};

function sidecarExportFileName(assetId: string, sourceAbsolutePath: string): string {
  return `${assetId}-gltf-${path.basename(sourceAbsolutePath)}`;
}

export async function exportGltfWithBundledSidecars(options: {
  sourceGltfAbsolutePath: string;
  exportGltfAbsolutePath: string;
  assetsDirAbsolute: string;
  assetId: string;
}): Promise<string[]> {
  const text = await readFile(options.sourceGltfAbsolutePath, "utf8");
  const gltf = JSON.parse(text) as GltfJson;
  const gltfDir = path.dirname(options.sourceGltfAbsolutePath);
  const sidecarUris = collectGltfSidecarUris(gltf);
  const exportedSidecarPaths: string[] = [];

  for (const relativeUri of sidecarUris) {
    const sourceAbsolutePath = path.normalize(
      path.join(gltfDir, decodeURIComponent(relativeUri)),
    );
    const exportFileName = sidecarExportFileName(
      options.assetId,
      sourceAbsolutePath,
    );
    const exportAbsolute = path.join(options.assetsDirAbsolute, exportFileName);
    await cp(sourceAbsolutePath, exportAbsolute);
    exportedSidecarPaths.push(exportAbsolute);
    const rewrittenUri = `./${exportFileName}`;
    if (gltf.buffers !== undefined) {
      for (const buffer of gltf.buffers) {
        if (buffer.uri === relativeUri) {
          buffer.uri = rewrittenUri;
        }
      }
    }
    if (gltf.images !== undefined) {
      for (const image of gltf.images) {
        if (image.uri === relativeUri) {
          image.uri = rewrittenUri;
        }
      }
    }
  }

  await writeFile(
    options.exportGltfAbsolutePath,
    `${JSON.stringify(gltf)}\n`,
    "utf8",
  );
  return exportedSidecarPaths;
}