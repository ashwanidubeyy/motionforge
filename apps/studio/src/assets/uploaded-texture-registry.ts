import {
  portableTextureAssetUri,
  resolveAssetManifestUri,
  type SceneDocument,
} from "@motionforge/schema";

type RegistryEntry = {
  blobUrl: string;
  bytes: ArrayBuffer;
  fileName: string;
  portableUri: string;
};

const entries = new Map<string, RegistryEntry>();

const SESSION_TEXTURE_STORAGE_KEY = "motionforge.uploadedTextures.v1";

type PersistedTextureEntry = {
  base64: string;
  fileName: string;
  portableUri: string;
  mimeType: string;
};

function revokeEntry(entry: RegistryEntry): void {
  URL.revokeObjectURL(entry.blobUrl);
}

function inferImageMimeType(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "jpg" || extension === "jpeg") {
    return "image/jpeg";
  }
  if (extension === "webp") {
    return "image/webp";
  }
  return "image/png";
}

function readSessionTextureStore(): Record<string, PersistedTextureEntry> {
  if (typeof sessionStorage === "undefined") {
    return {};
  }
  const raw = sessionStorage.getItem(SESSION_TEXTURE_STORAGE_KEY);
  if (raw === null || raw.length === 0) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== "object") {
      return {};
    }
    return parsed as Record<string, PersistedTextureEntry>;
  } catch {
    return {};
  }
}

function writeSessionTextureStore(
  store: Record<string, PersistedTextureEntry>,
): void {
  if (typeof sessionStorage === "undefined") {
    return;
  }
  sessionStorage.setItem(SESSION_TEXTURE_STORAGE_KEY, JSON.stringify(store));
}

function persistEntryToSession(assetId: string, entry: RegistryEntry, mimeType: string): void {
  const store = readSessionTextureStore();
  store[assetId] = {
    base64: bufferToBase64(entry.bytes),
    fileName: entry.fileName,
    portableUri: entry.portableUri,
    mimeType,
  };
  writeSessionTextureStore(store);
}

function removeEntryFromSession(assetId: string): void {
  const store = readSessionTextureStore();
  if (!(assetId in store)) {
    return;
  }
  delete store[assetId];
  writeSessionTextureStore(store);
}

function registerEntryFromBytes(
  assetId: string,
  bytes: ArrayBuffer,
  fileName: string,
  portableUri: string,
  mimeType: string,
): void {
  const existing = entries.get(assetId);
  if (existing !== undefined) {
    revokeEntry(existing);
  }
  const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
  entries.set(assetId, {
    blobUrl,
    bytes,
    fileName,
    portableUri,
  });
}

export type RegisteredTextureUpload = {
  assetId: string;
  portableUri: string;
};

export async function registerTextureUpload(
  file: File,
  assetId?: string,
): Promise<RegisteredTextureUpload> {
  const resolvedId =
    assetId ?? `texture-${crypto.randomUUID()}`;
  const existing = entries.get(resolvedId);
  if (existing !== undefined) {
    revokeEntry(existing);
    entries.delete(resolvedId);
  }
  const bytes = await file.arrayBuffer();
  const mimeType =
    file.type.length > 0 ? file.type : inferImageMimeType(file.name);
  const portableUri = portableTextureAssetUri(resolvedId, file.name);
  registerEntryFromBytes(resolvedId, bytes, file.name, portableUri, mimeType);
  const stored = entries.get(resolvedId);
  if (stored !== undefined) {
    persistEntryToSession(resolvedId, stored, mimeType);
  }
  return { assetId: resolvedId, portableUri };
}

export function restoreUploadedTexturesForDocument(
  document: SceneDocument,
): void {
  const store = readSessionTextureStore();
  for (const manifestEntry of document.assetManifest) {
    if (entries.has(manifestEntry.id)) {
      continue;
    }
    const persisted = store[manifestEntry.id];
    if (persisted === undefined) {
      continue;
    }
    if (persisted.portableUri !== manifestEntry.uri) {
      continue;
    }
    const binary = atob(persisted.base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    registerEntryFromBytes(
      manifestEntry.id,
      bytes.buffer,
      persisted.fileName,
      persisted.portableUri,
      persisted.mimeType,
    );
  }
}

export function resolveUploadedTextureBlobUrl(assetId: string): string | undefined {
  return entries.get(assetId)?.blobUrl;
}

export function releaseUploadedTexture(assetId: string): void {
  const existing = entries.get(assetId);
  if (existing === undefined) {
    return;
  }
  revokeEntry(existing);
  entries.delete(assetId);
  removeEntryFromSession(assetId);
}

export function studioResolveAssetUri(
  document: SceneDocument,
  assetId: string,
  baseUrl?: string,
): string | undefined {
  const blobUrl = resolveUploadedTextureBlobUrl(assetId);
  if (blobUrl !== undefined) {
    return blobUrl;
  }
  const manifestUri = resolveAssetManifestUri(document.assetManifest, assetId);
  if (manifestUri === undefined) {
    return undefined;
  }
  if (
    manifestUri.startsWith("http://") ||
    manifestUri.startsWith("https://") ||
    manifestUri.startsWith("data:") ||
    manifestUri.startsWith("blob:")
  ) {
    return manifestUri;
  }
  if (manifestUri.startsWith("file:")) {
    return manifestUri;
  }
  if (baseUrl === undefined || baseUrl.length === 0) {
    return manifestUri;
  }
  try {
    return new URL(manifestUri, baseUrl).toString();
  } catch {
    return manifestUri;
  }
}

export type StudioExportAssetPayload = {
  assetId: string;
  portableUri: string;
  fileName: string;
  base64: string;
};

export function collectStudioTextureExportPayloads(
  document: SceneDocument,
): StudioExportAssetPayload[] {
  const payloads: StudioExportAssetPayload[] = [];
  for (const manifestEntry of document.assetManifest) {
    const registryEntry = entries.get(manifestEntry.id);
    if (registryEntry === undefined) {
      continue;
    }
    if (manifestEntry.uri !== registryEntry.portableUri) {
      continue;
    }
    payloads.push({
      assetId: manifestEntry.id,
      portableUri: registryEntry.portableUri,
      fileName: registryEntry.fileName,
      base64: bufferToBase64(registryEntry.bytes),
    });
  }
  return payloads;
}

function bufferToBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let binary = "";
  for (let index = 0; index < view.length; index += 1) {
    binary += String.fromCharCode(view[index] ?? 0);
  }
  return btoa(binary);
}