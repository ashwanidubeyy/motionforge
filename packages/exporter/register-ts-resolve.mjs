// Workspace packages use TypeScript `from "./file.js"` specifiers; Node strip-types
// does not map those to `.ts` on disk. This hook rewrites relative `.js` → `.ts`
// when a matching source file exists (see hooks/resolve-ts-extension.mjs).
import { register } from "node:module";

register("./hooks/resolve-ts-extension.mjs", import.meta.url);