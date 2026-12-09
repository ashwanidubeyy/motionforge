import { createHash } from "node:crypto";
import { cp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { serializeScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { collectAssetRefs } from "./collect-asset-uris.js";
import {
  createExportManifest,
  type ExportManifest,
  type ExportManifestAsset,
} from "./export-manifest.js";
import {
  RAPIER_WASM_EXPORT_NAME,
  RAPIER_WASM_SOURCE_PATH,
} from "./rapier-wasm-path.js";
import { exportGltfWithBundledSidecars } from "./rewrite-gltf-uris.js";
import { resolveSceneAssetUri, toRelativeAssetUri } from "./resolve-uri.js";

export type ExportSceneBundleOptions = {
  document: SceneDocument;
  outputDir: string;
  projectRoot: string;
  allowRemoteAssets?: boolean;
};

export type ExportSceneBundleResult =
  | { ok: true; manifest: ExportManifest; scenePath: string }
  | { ok: false; errors: Array<{ path: string; message: string }> };

async function sha256File(filePath: string): Promise<string> {
  const bytes = await readFile(filePath);
  return createHash("sha256").update(bytes).digest("hex");
}

function rewriteDocumentAssetUris(
  document: SceneDocument,
  uriByManifestId: Map<string, string>,
): SceneDocument {
  const assetManifest = document.assetManifest.map((entry) => {
    const rewritten = uriByManifestId.get(entry.id);
  return rewritten === undefined
      ? entry
      : { ...entry, uri: rewritten };
  });
  return {
    ...document,
    assetManifest,
  };
}

export async function exportSceneBundle(
  options: ExportSceneBundleOptions,
): Promise<ExportSceneBundleResult> {
  const allowRemoteAssets = options.allowRemoteAssets ?? false;
  const assetsDir = path.join(options.outputDir, "assets");
  await mkdir(assetsDir, { recursive: true });

  const collected = collectAssetRefs(options.document);
  const manifestAssets: ExportManifestAsset[] = [];
  const uriByManifestId = new Map<string, string>();
  const errors: Array<{ path: string; message: string }> = [];

  for (const ref of collected) {
    const resolved = resolveSceneAssetUri(ref.uri, options.projectRoot);
    if (resolved.kind === "remote") {
      if (!allowRemoteAssets) {
        errors.push({
          path: `assetManifest.${ref.id}`,
          message: `Remote asset URI rejected: ${ref.uri}`,
        });
        continue;
      }
      continue;
    }
    if (resolved.kind === "unsupported") {
      errors.push({
        path: `assetManifest.${ref.id}`,
        message: resolved.reason,
      });
      continue;
    }
    let fileStat;
    try {
      fileStat = await stat(resolved.absolutePath);
    } catch {
      errors.push({
        path: `assetManifest.${ref.id}`,
        message: `Missing local asset file: ${resolved.absolutePath}`,
      });
      continue;
    }
    if (!fileStat.isFile()) {
      errors.push({
        path: `assetManifest.${ref.id}`,
        message: `Asset path is not a file: ${resolved.absolutePath}`,
      });
      continue;
    }
    const baseName = path.basename(resolved.absolutePath);
    const exportFileName = `${ref.id}-${baseName}`;
    const exportAbsolute = path.join(assetsDir, exportFileName);
    const exportRelative = toRelativeAssetUri(
      path.posix.join("assets", exportFileName),
    );
    if (resolved.absolutePath.toLowerCase().endsWith(".gltf")) {
      const sidecarPaths = await exportGltfWithBundledSidecars({
        sourceGltfAbsolutePath: resolved.absolutePath,
        exportGltfAbsolutePath: exportAbsolute,
        assetsDirAbsolute: assetsDir,
        assetId: ref.id,
      });
      for (const sidecarPath of sidecarPaths) {
        const sidecarRelative = toRelativeAssetUri(
          path.posix.join("assets", path.basename(sidecarPath)),
        );
        manifestAssets.push({
          id: `${ref.id}:${path.basename(sidecarPath)}`,
          exportPath: sidecarRelative,
          sourceUri: path.relative(options.projectRoot, sidecarPath),
          sha256: await sha256File(sidecarPath),
        });
      }
    } else {
      await cp(resolved.absolutePath, exportAbsolute);
    }
    const sha256 = await sha256File(exportAbsolute);
    manifestAssets.push({
      id: ref.id,
      exportPath: exportRelative,
      sourceUri: ref.uri,
      sha256,
    });
    if (options.document.assetManifest.some((entry) => entry.id === ref.id)) {
      uriByManifestId.set(ref.id, exportRelative);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  let physicsWasmIncluded = false;
  if (options.document.physics.enabled) {
    const wasmTarget = path.join(options.outputDir, "chunks", RAPIER_WASM_EXPORT_NAME);
    await mkdir(path.dirname(wasmTarget), { recursive: true });
    await cp(RAPIER_WASM_SOURCE_PATH, wasmTarget);
    physicsWasmIncluded = true;
  }

  const rewritten = rewriteDocumentAssetUris(options.document, uriByManifestId);
  const serialized = serializeScene(rewritten);
  if (!serialized.ok) {
    return { ok: false, errors: serialized.errors };
  }
  const scenePath = path.join(options.outputDir, "scene.json");
  await writeFile(scenePath, serialized.data, "utf8");

  const manifest = createExportManifest({
    assets: manifestAssets,
    physicsWasmIncluded,
    bundleKind: "folder",
  });
  await writeFile(
    path.join(options.outputDir, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  return { ok: true, manifest, scenePath };
}