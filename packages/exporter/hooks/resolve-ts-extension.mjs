import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export async function resolve(specifier, context, nextResolve) {
  const isRelative =
    specifier.startsWith("./") || specifier.startsWith("../");
  if (isRelative && specifier.endsWith(".js")) {
    const parentPath = fileURLToPath(context.parentURL);
    const tsPath = join(dirname(parentPath), `${specifier.slice(0, -3)}.ts`);
    if (existsSync(tsPath)) {
      return nextResolve(`${specifier.slice(0, -3)}.ts`, context);
    }
  }
  return nextResolve(specifier, context);
}