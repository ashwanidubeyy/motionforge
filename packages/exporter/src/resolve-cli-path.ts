import { existsSync } from "node:fs";
import path from "node:path";

export function findWorkspaceRoot(startDir: string): string | null {
  let dir = path.resolve(startDir);
  while (true) {
    if (existsSync(path.join(dir, "pnpm-workspace.yaml"))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return null;
    }
    dir = parent;
  }
}

export function resolveCliInputPath(
  userPath: string,
  cwd: string,
): string {
  if (path.isAbsolute(userPath)) {
    return userPath;
  }
  const fromCwd = path.resolve(cwd, userPath);
  if (existsSync(fromCwd)) {
    return fromCwd;
  }
  const workspaceRoot = findWorkspaceRoot(cwd);
  if (workspaceRoot !== null) {
    const fromRoot = path.resolve(workspaceRoot, userPath);
    if (existsSync(fromRoot)) {
      return fromRoot;
    }
  }
  return fromCwd;
}

export function resolveCliOutputPath(
  userPath: string,
  cwd: string,
  sceneAbsolute: string,
): string {
  if (path.isAbsolute(userPath)) {
    return userPath;
  }
  const workspaceRoot = findWorkspaceRoot(cwd);
  if (
    workspaceRoot !== null &&
    sceneAbsolute.startsWith(`${workspaceRoot}${path.sep}`)
  ) {
    return path.resolve(workspaceRoot, userPath);
  }
  return path.resolve(cwd, userPath);
}