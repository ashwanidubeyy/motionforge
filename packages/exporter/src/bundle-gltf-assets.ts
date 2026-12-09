import { cp, readFile } from "node:fs/promises";
import path from "node:path";

type GltfJson = {
  buffers?: Array<{ uri?: string }>;
  images?: Array<{ uri?: string }>;
};

export type BundledGltfSidecar = {
  sourceAbsolutePath: string;
  exportRelativePath: string;
};

function isExternalUri(uri: string): boolean {
  if (uri.length === 0) {
    return false;
  }
  if (
    uri.startsWith("data:") ||
    uri.startsWith("http://") ||
    uri.startsWith("https://")
  ) {
    return false;
  }
  return true;
}

export function collectGltfSidecarUris(
  gltf: GltfJson,
): string[] {
  const uris: string[] = [];
  for (const buffer of gltf.buffers ?? []) {
    if (buffer.uri !== undefined && isExternalUri(buffer.uri)) {
      uris.push(buffer.uri);
    }
  }
  for (const image of gltf.images ?? []) {
    if (image.uri !== undefined && isExternalUri(image.uri)) {
      uris.push(image.uri);
    }
  }
  return uris;
}

export async function bundleGltfSidecars(options: {
  gltfAbsolutePath: string;
  assetsDirAbsolute: string;
  assetId: string;
}): Promise<BundledGltfSidecar[]> {
  const text = await readFile(options.gltfAbsolutePath, "utf8");
  const gltf = JSON.parse(text) as GltfJson;
  const gltfDir = path.dirname(options.gltfAbsolutePath);
  const bundled: BundledGltfSidecar[] = [];

  for (const relativeUri of collectGltfSidecarUris(gltf)) {
    const sourceAbsolutePath = path.normalize(
      path.join(gltfDir, decodeURIComponent(relativeUri)),
    );
    const baseName = path.basename(sourceAbsolutePath);
    const exportFileName = `${options.assetId}-gltf-${baseName}`;
    const exportAbsolute = path.join(options.assetsDirAbsolute, exportFileName);
    await cp(sourceAbsolutePath, exportAbsolute);
    bundled.push({
      sourceAbsolutePath,
      exportRelativePath: path.posix.join("assets", exportFileName),
    });
  }

  return bundled;
}