import path from "node:path";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { deserializeScene } from "@motionforge/core";
import { exportStandaloneWeb } from "./export-standalone-web.js";
import {
  resolveCliInputPath,
  resolveCliOutputPath,
} from "./resolve-cli-path.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const sceneFlag = args.indexOf("--scene");
  const outFlag = args.indexOf("--out");
  if (sceneFlag === -1 || outFlag === -1) {
    throw new Error(
      "Usage: pnpm --filter @motionforge/exporter export -- --scene <path> --out <dir>",
    );
  }
  const scenePath = args[sceneFlag + 1];
  const outputDir = args[outFlag + 1];
  if (scenePath === undefined || outputDir === undefined) {
    throw new Error("Missing --scene or --out value");
  }
  const cwd = process.cwd();
  const sceneAbsolute = resolveCliInputPath(scenePath, cwd);
  if (!existsSync(sceneAbsolute)) {
    throw new Error(
      `Scene file not found: ${scenePath}\n` +
        `(resolved from exporter package cwd: ${cwd}. Use an absolute path, ` +
        `../../examples/... from packages/exporter, or repo-relative examples/... )`,
    );
  }
  const outputAbsolute = resolveCliOutputPath(outputDir, cwd, sceneAbsolute);
  const json = await readFile(sceneAbsolute, "utf8");
  const documentResult = deserializeScene(json);
  if (!documentResult.ok) {
    throw new Error(
      documentResult.errors
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n"),
    );
  }
  const projectRoot = path.resolve(path.dirname(sceneAbsolute));
  const exported = await exportStandaloneWeb({
    document: documentResult.data,
    outputDir: outputAbsolute,
    projectRoot,
  });
  if (!exported.ok) {
    throw new Error(
      exported.errors.map((issue) => `${issue.path}: ${issue.message}`).join("\n"),
    );
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});