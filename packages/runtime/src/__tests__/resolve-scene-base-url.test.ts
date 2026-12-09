import { createEmptyScene } from "@motionforge/schema";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveDocumentAssetUri } from "../resolve-scene-asset-uri.js";
import { resolveSceneDocumentBaseUrl } from "../scene-asset-hydrator.js";

describe("resolveSceneDocumentBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("resolves repo-relative manifest URIs against the page origin", () => {
    vi.stubGlobal("window", {
      location: {
        origin: "http://localhost:5173",
        href: "http://localhost:5173/",
      },
    });
    const document = createEmptyScene({ name: "base-url" });
    document.assetManifest = [
      { id: "duck", uri: "examples/Duck.glb", kind: "model" },
    ];
    const baseUrl = resolveSceneDocumentBaseUrl(document);
    expect(baseUrl).toBe("http://localhost:5173/");
    const resolved = resolveDocumentAssetUri(document, "duck", baseUrl);
    expect(resolved).toBe("http://localhost:5173/examples/Duck.glb");
  });
});