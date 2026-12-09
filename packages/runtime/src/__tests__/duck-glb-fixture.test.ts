import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deserializeScene } from "@motionforge/core";
import { Mesh } from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { loadGltfSceneFromFileUri } from "./node/load-gltf-from-file.js";
import { hydrateSceneAssets } from "../scene-asset-hydrator.js";
import { buildScene } from "../scene-manager.js";
import { RuntimeSceneHandle } from "../scene-handle.js";

const repoRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);

const duckScenePath = join(repoRoot, "examples/duck-model/scene.v4.json");

const repoBaseUrl = pathToFileURL(join(repoRoot, "package.json")).href;

function countMeshes(root: { traverse: (fn: (node: unknown) => void) => void }): number {
  let count = 0;
  root.traverse((node) => {
    if (node instanceof Mesh) {
      count += 1;
    }
  });
  return count;
}

beforeAll(() => {
  if (typeof globalThis.self === "undefined") {
    Object.defineProperty(globalThis, "self", { value: globalThis });
  }
});

describe("examples/Duck.glb fixture", () => {
  it("validates the duck-model scene document", () => {
    const json = readFileSync(duckScenePath, "utf8");
    const result = deserializeScene(json);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.objects["obj-duck"]?.type).toBe("model");
    expect(result.data.assetManifest[0]?.uri).toBe("examples/Duck.glb");
  });

  it("hydrates the Khronos Duck GLB in Node", async () => {
    const json = readFileSync(duckScenePath, "utf8");
    const loaded = deserializeScene(json);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }

    const built = buildScene(loaded.data);
    expect(built.ok).toBe(true);
    if (!built.ok || !(built.data instanceof RuntimeSceneHandle)) {
      return;
    }

    const hydrated = await hydrateSceneAssets(loaded.data, built.data, {
      baseUrl: repoBaseUrl,
      loadGltf: (uri) => loadGltfSceneFromFileUri(uri),
    });
    if (!hydrated.ok) {
      throw new Error(JSON.stringify(hydrated.errors, null, 2));
    }

    const duckRoot = built.data.getObject("obj-duck");
    expect(duckRoot).toBeDefined();
    expect(duckRoot?.userData.motionforgeModelPending).toBeUndefined();
    expect(countMeshes(duckRoot ?? { traverse: () => {} })).toBeGreaterThan(0);
  }, 30_000);
});