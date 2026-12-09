import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ExportManifest } from "./export-manifest.js";
import {
  exportSceneBundle,
  type ExportSceneBundleOptions,
  type ExportSceneBundleResult,
} from "./export-scene-bundle.js";

const packageRoot = path.dirname(
  path.dirname(fileURLToPath(import.meta.url)),
);

const STANDALONE_DIST_DIR = path.join(packageRoot, "dist", "standalone");

export type ExportStandaloneWebOptions = ExportSceneBundleOptions;

export type ExportStandaloneWebResult = ExportSceneBundleResult & {
  indexHtmlPath?: string;
};

async function copyStandaloneShell(outputDir: string): Promise<void> {
  const chunksDir = path.join(outputDir, "chunks");
  await mkdir(chunksDir, { recursive: true });
  try {
    await cp(STANDALONE_DIST_DIR, chunksDir, { recursive: true });
    return;
  } catch {
    // Prebuilt bundle missing — copy source template shell.
  }
  const bootstrapSource = path.join(
    packageRoot,
    "standalone",
    "bootstrap.ts",
  );
  const bootstrapOut = path.join(chunksDir, "bootstrap.js");
  const bootstrapText = await readFile(bootstrapSource, "utf8");
  await writeFile(
    bootstrapOut,
    `${bootstrapText}\n`,
    "utf8",
  );
  await cp(
    path.join(packageRoot, "standalone", "styles.css"),
    path.join(outputDir, "styles.css"),
  );
}

async function copyStylesheet(outputDir: string): Promise<void> {
  await cp(
    path.join(packageRoot, "standalone", "styles.css"),
    path.join(outputDir, "styles.css"),
  );
}

export async function exportStandaloneWeb(
  options: ExportStandaloneWebOptions,
): Promise<ExportStandaloneWebResult> {
  await mkdir(options.outputDir, { recursive: true });
  const bundled = await exportSceneBundle({
    ...options,
    document: options.document,
  });
  if (!bundled.ok) {
    return bundled;
  }

  await copyStandaloneShell(options.outputDir);
  await copyStylesheet(options.outputDir);

  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>MotionForge Scene</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./chunks/bootstrap.js"></script>
  </body>
</html>
`;
  const indexHtmlPath = path.join(options.outputDir, "index.html");
  await writeFile(indexHtmlPath, indexHtml, "utf8");

  const manifest: ExportManifest = {
    ...bundled.manifest,
    bundleKind: "standalone-web",
  };
  await writeFile(
    path.join(options.outputDir, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  return {
    ok: true,
    manifest,
    scenePath: bundled.scenePath,
    indexHtmlPath,
  };
}