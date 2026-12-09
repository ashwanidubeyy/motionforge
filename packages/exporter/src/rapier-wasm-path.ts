import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

const rapierEntry = require.resolve("@dimforge/rapier3d-compat");

export const RAPIER_WASM_SOURCE_PATH = path.join(
  path.dirname(rapierEntry),
  "rapier_wasm3d_bg.wasm",
);

export const RAPIER_WASM_EXPORT_NAME = "rapier_wasm3d_bg.wasm";