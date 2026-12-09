import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createEmptyScene } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { exportSceneBundle, exportStandaloneWeb } from "../../src/index.js";

describe("@motionforge/exporter", () => {
  it("rejects remote asset URLs by default", async () => {
    const document = createEmptyScene({ name: "export-test" });
    document.assetManifest = [
      { id: "tex-1", uri: "https://example.com/texture.png" },
    ];
    const outputDir = await mkdtemp(path.join(os.tmpdir(), "mf-export-"));
    const result = await exportSceneBundle({
      document,
      outputDir,
      projectRoot: outputDir,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.message).toContain("Remote asset URI rejected");
    }
  });

  it("copies a local asset and rewrites manifest URIs", async () => {
    const projectRoot = await mkdtemp(path.join(os.tmpdir(), "mf-export-root-"));
    const assetsDir = path.join(projectRoot, "assets");
    await mkdir(assetsDir, { recursive: true });
    const texturePath = path.join(assetsDir, "albedo.png");
    await writeFile(texturePath, "png-bytes", "utf8");

    const document = createEmptyScene({ name: "export-test" });
    document.assetManifest = [{ id: "tex-1", uri: "assets/albedo.png" }];

    const outputDir = path.join(projectRoot, "out");
    const result = await exportSceneBundle({
      document,
      outputDir,
      projectRoot,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const sceneJson = await readFile(path.join(outputDir, "scene.json"), "utf8");
      expect(sceneJson).toContain("./assets/tex-1-albedo.png");
      expect(result.manifest.assets).toHaveLength(1);
    }
  });

  it("includes Rapier wasm when physics is enabled", async () => {
    const projectRoot = await mkdtemp(path.join(os.tmpdir(), "mf-export-phys-"));
    const document = createEmptyScene({ name: "export-test" });
    document.physics.enabled = true;
    const outputDir = path.join(projectRoot, "out");
    const result = await exportSceneBundle({
      document,
      outputDir,
      projectRoot,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.manifest.physicsWasmIncluded).toBe(true);
      const wasm = await readFile(
        path.join(outputDir, "chunks", "rapier_wasm3d_bg.wasm"),
      );
      expect(wasm.byteLength).toBeGreaterThan(0);
    }
  });

  it("copies examples/Duck.glb into an export bundle", async () => {
    const repoRoot = join(
      dirname(fileURLToPath(import.meta.url)),
      "../../../..",
    );
    const json = await readFile(
      join(repoRoot, "examples/duck-model/scene.v4.json"),
      "utf8",
    );
    const document = JSON.parse(json) as ReturnType<typeof createEmptyScene>;
    const outputDir = await mkdtemp(path.join(os.tmpdir(), "mf-export-duck-"));
    const result = await exportSceneBundle({
      document,
      outputDir,
      projectRoot: repoRoot,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const sceneJson = await readFile(path.join(outputDir, "scene.json"), "utf8");
      expect(sceneJson).toContain("./assets/asset-duck-glb-Duck.glb");
      const exportedGlb = await readFile(
        path.join(outputDir, "assets", "asset-duck-glb-Duck.glb"),
      );
      expect(exportedGlb.byteLength).toBeGreaterThan(1000);
    }
  });

  it("writes standalone web bundle layout", async () => {
    const projectRoot = await mkdtemp(path.join(os.tmpdir(), "mf-export-web-"));
    const document = createEmptyScene({ name: "export-test" });
    const outputDir = path.join(projectRoot, "out");
    const result = await exportStandaloneWeb({
      document,
      outputDir,
      projectRoot,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const indexPath = result.indexHtmlPath ?? path.join(outputDir, "index.html");
      expect(indexPath).toBe(path.join(outputDir, "index.html"));
      const html = await readFile(indexPath, "utf8");
      expect(html).toContain("chunks/bootstrap.js");
      const manifest = JSON.parse(
        await readFile(path.join(outputDir, "manifest.json"), "utf8"),
      ) as { bundleKind: string };
      expect(manifest.bundleKind).toBe("standalone-web");
    }
  });
});