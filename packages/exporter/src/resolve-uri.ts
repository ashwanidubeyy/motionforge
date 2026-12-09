import path from "node:path";
import { pathToFileURL } from "node:url";

export type UriResolution =
  | { kind: "remote"; uri: string }
  | { kind: "local"; absolutePath: string; uri: string }
  | { kind: "unsupported"; uri: string; reason: string };

export function resolveSceneAssetUri(
  uri: string,
  projectRoot: string,
): UriResolution {
  if (uri.startsWith("http://") || uri.startsWith("https://")) {
    return { kind: "remote", uri };
  }
  if (uri.startsWith("file:")) {
    const absolutePath = path.normalize(
      decodeURIComponent(new URL(uri).pathname),
    );
    return { kind: "local", absolutePath, uri };
  }
  if (path.isAbsolute(uri)) {
    return { kind: "local", absolutePath: path.normalize(uri), uri };
  }
  const absolutePath = path.normalize(path.join(projectRoot, uri));
  return { kind: "local", absolutePath, uri };
}

export function toRelativeAssetUri(relativePath: string): string {
  const normalized = relativePath.replaceAll("\\", "/");
  if (normalized.startsWith("./") || normalized.startsWith("../")) {
    return normalized;
  }
  return `./${normalized}`;
}

export function fileUriForPath(filePath: string): string {
  return pathToFileURL(filePath).toString();
}