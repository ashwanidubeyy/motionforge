import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const packageRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  build: {
    outDir: path.join(packageRoot, "dist", "standalone"),
    emptyOutDir: true,
    rollupOptions: {
      input: path.join(packageRoot, "standalone", "bootstrap.ts"),
      output: {
        entryFileNames: "bootstrap.js",
        format: "es",
      },
    },
  },
  resolve: {
    alias: {
      "@motionforge/runtime": path.join(
        packageRoot,
        "../runtime/src/index.ts",
      ),
      "@motionforge/core": path.join(packageRoot, "../core/src/index.ts"),
      "@motionforge/schema": path.join(packageRoot, "../schema/src/index.ts"),
      "@motionforge/animation": path.join(
        packageRoot,
        "../animation/src/index.ts",
      ),
    },
  },
});