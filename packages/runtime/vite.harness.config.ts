import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const packageRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(packageRoot, "harness"),
  build: {
    outDir: path.join(packageRoot, "harness-dist"),
    emptyOutDir: true,
  },
  server: {
    port: 5174,
    strictPort: true,
  },
});