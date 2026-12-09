import { createReadStream, existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import type { Plugin } from "vite";

function contentTypeForFile(filePath: string): string | undefined {
  if (filePath.endsWith(".glb")) {
    return "model/gltf-binary";
  }
  if (filePath.endsWith(".gltf")) {
    return "model/gltf+json";
  }
  if (filePath.endsWith(".png")) {
    return "image/png";
  }
  if (filePath.endsWith(".jpg") || filePath.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  return undefined;
}

export function serveRepoExamplesPlugin(examplesDir: string): Plugin {
  const root = normalize(examplesDir);

  return {
    name: "motionforge-serve-examples",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split("?")[0] ?? "";
        if (!pathname.startsWith("/examples/")) {
          next();
          return;
        }
        const relative = decodeURIComponent(pathname.slice("/examples/".length));
        const absolute = normalize(join(root, relative));
        if (!absolute.startsWith(root) || !existsSync(absolute)) {
          next();
          return;
        }
        const fileStat = statSync(absolute);
        if (!fileStat.isFile()) {
          next();
          return;
        }
        const type = contentTypeForFile(absolute);
        if (type !== undefined) {
          res.setHeader("Content-Type", type);
        }
        createReadStream(absolute).pipe(res);
      });
    },
  };
}