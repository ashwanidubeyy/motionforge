import { describe, expect, it } from "vitest";
import { portableTextureAssetUri } from "../asset-manifest.js";

describe("portableTextureAssetUri", () => {
  it("builds stable relative paths", () => {
    expect(portableTextureAssetUri("tex-1", "Albedo Map.png")).toBe(
      "./assets/tex-1-Albedo-Map.png",
    );
  });
});