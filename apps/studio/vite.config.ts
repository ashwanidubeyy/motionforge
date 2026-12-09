import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { motionforgeExportPlugin } from "./vite-export-plugin";

const studioRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss(), motionforgeExportPlugin(studioRoot)],
  server: {
    port: 5173,
    strictPort: true,
  },
});