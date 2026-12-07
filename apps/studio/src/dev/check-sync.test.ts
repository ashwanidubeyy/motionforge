import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { buildScene } from "@motionforge/runtime";
import { describe, expect, it } from "vitest";
import { checkDocumentHandleSync } from "./check-sync";

describe("checkDocumentHandleSync", () => {
  it("reports when document has objects but the active handle is empty", () => {
    const withCube = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const built = buildScene(createDefaultScene());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const result = checkDocumentHandleSync(withCube.data, built.data, null);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.mismatches.some((line) => line.includes("missing from handle.objectMap")),
    ).toBe(true);
    built.data.dispose();
  });

  it("passes when document, objectMap and scene meshes match", () => {
    const withCube = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const built = buildScene(withCube.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const result = checkDocumentHandleSync(withCube.data, built.data, null);
    expect(result.ok).toBe(true);
    built.data.dispose();
  });

  it("detects a disposed handle with a non-empty document", () => {
    const withCube = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const built = buildScene(withCube.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    built.data.dispose();
    const result = checkDocumentHandleSync(withCube.data, built.data, null);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.mismatches.some((line) => line.includes("objectMap is empty")),
    ).toBe(true);
  });

  it("reproduces empty-viewport desync then passes after a fresh handle is built", () => {
    const withCube = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const disposed = buildScene(withCube.data);
    expect(disposed.ok).toBe(true);
    if (!disposed.ok) {
      return;
    }
    disposed.data.dispose();
    const broken = checkDocumentHandleSync(withCube.data, disposed.data, null);
    expect(broken.ok).toBe(false);

    const healed = buildScene(withCube.data);
    expect(healed.ok).toBe(true);
    if (!healed.ok) {
      return;
    }
    const fixed = checkDocumentHandleSync(withCube.data, healed.data, null);
    expect(fixed.ok).toBe(true);
    healed.data.dispose();
  });
});