import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { motionforgeExportPlugin } from "./vite-export-plugin";
import { serveRepoExamplesPlugin } from "./vite-examples-static";

const studioRoot = path.dirname(fileURLToPath(import.meta.url));
const repoExamplesDir = path.join(studioRoot, "../../examples");

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    serveRepoExamplesPlugin(repoExamplesDir),
    motionforgeExportPlugin(studioRoot),
  ],
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      allow: [path.join(studioRoot, "../..")],
    },
  },
});