import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const exampleRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(exampleRoot, "../..");

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@motionforge/animation": path.join(
        repoRoot,
        "packages/animation/src/index.ts",
      ),
      "@motionforge/core": path.join(repoRoot, "packages/core/src/index.ts"),
      "@motionforge/react": path.join(repoRoot, "packages/react/src/index.ts"),
      "@motionforge/runtime": path.join(
        repoRoot,
        "packages/runtime/src/index.ts",
      ),
      "@motionforge/schema/fixtures": path.join(
        repoRoot,
        "packages/schema/src/fixtures/index.ts",
      ),
      "@motionforge/schema": path.join(
        repoRoot,
        "packages/schema/src/index.ts",
      ),
    },
  },
  server: {
    port: 5175,
    strictPort: true,
  },
});