import type { IncomingMessage } from "node:http";
import { deserializeScene } from "@motionforge/core";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { zipSync } from "fflate";
import type { Connect, Plugin } from "vite";
import { isMotionforgeExportPath } from "./src/constants/motionforge-export";

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

type StudioTextureAssetPayload = {
  assetId: string;
  portableUri: string;
  fileName: string;
  base64: string;
};

function absolutePathForPortableUri(
  stagingRoot: string,
  portableUri: string,
): string {
  const normalized = portableUri.replaceAll("\\", "/");
  const relative = normalized.startsWith("./")
    ? normalized.slice(2)
    : normalized;
  return path.join(stagingRoot, relative);
}

async function stageStudioTextureAssets(
  projectRoot: string,
  assets: StudioTextureAssetPayload[],
): Promise<string> {
  const stagingRoot = path.join(
    projectRoot,
    ".motionforge-export-staging",
    `${Date.now()}`,
  );
  await mkdir(stagingRoot, { recursive: true });
  for (const asset of assets) {
    const absolute = absolutePathForPortableUri(
      stagingRoot,
      asset.portableUri,
    );
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, Buffer.from(asset.base64, "base64"));
  }
  return stagingRoot;
}

function requestPathname(url: string | undefined): string {
  if (url === undefined) {
    return "";
  }
  const query = url.indexOf("?");
  return query === -1 ? url : url.slice(0, query);
}

async function zipStandaloneOutput(outputDir: string): Promise<Uint8Array> {
  const entries = [
    "index.html",
    "scene.json",
    "manifest.json",
    "styles.css",
    path.join("chunks", "bootstrap.js"),
    path.join("chunks", "rapier_wasm3d_bg.wasm"),
  ];
  const files: Record<string, Uint8Array> = {};
  for (const entry of entries) {
    const absolute = path.join(outputDir, entry);
    try {
      const bytes = await readFile(absolute);
      files[entry.replaceAll("\\", "/")] = new Uint8Array(bytes);
    } catch {
      // optional files (wasm, styles) may be absent
    }
  }
  return zipSync(files);
}

export function createMotionforgeExportHandler(
  projectRoot: string,
): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const pathname = requestPathname(req.url);
    if (!isMotionforgeExportPath(pathname)) {
      next();
      return;
    }
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("Allow", "POST");
      res.end("Method Not Allowed");
      return;
    }
    try {
      const body = await readBody(req);
      const payload = JSON.parse(body) as {
        sceneJson?: string;
        studioTextureAssets?: StudioTextureAssetPayload[];
      };
      if (typeof payload.sceneJson !== "string") {
        res.statusCode = 400;
        res.end("Missing sceneJson");
        return;
      }
      const deserialized = deserializeScene(payload.sceneJson);
      if (!deserialized.ok) {
        res.statusCode = 400;
        res.end(
          deserialized.errors
            .map((issue) => `${issue.path}: ${issue.message}`)
            .join("\n"),
        );
        return;
      }
      const outputDir = path.join(
        projectRoot,
        ".motionforge-export-cache",
        `${Date.now()}`,
      );
      const { exportStandaloneWeb } = await import("@motionforge/exporter");
      const studioAssets = payload.studioTextureAssets ?? [];
      const assetProjectRoot =
        studioAssets.length > 0
          ? await stageStudioTextureAssets(projectRoot, studioAssets)
          : projectRoot;
      const exported = await exportStandaloneWeb({
        document: deserialized.data,
        outputDir,
        projectRoot: assetProjectRoot,
      });
      if (!exported.ok) {
        res.statusCode = 400;
        res.end(
          exported.errors
            .map((issue) => `${issue.path}: ${issue.message}`)
            .join("\n"),
        );
        return;
      }
      const zipBytes = await zipStandaloneOutput(outputDir);
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/zip");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="motionforge-standalone.zip"',
      );
      res.end(Buffer.from(zipBytes));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      res.statusCode = 500;
      res.end(message);
    }
  };
}

export function motionforgeExportPlugin(projectRoot: string): Plugin {
  const handler = createMotionforgeExportHandler(projectRoot);
  return {
    name: "motionforge-export",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}