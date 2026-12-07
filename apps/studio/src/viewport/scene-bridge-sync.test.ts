import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { buildScene } from "@motionforge/runtime";
import { describe, expect, it } from "vitest";
import { diffScenes } from "./scene-sync/diff-scenes";
import {
  handleMatchesDocument,
  operationsAreTransformOnly,
  operationsNeedFullRebuild,
} from "./scene-bridge-sync";

describe("scene-bridge-sync", () => {
  it("detects when handle ids match the synced document", () => {
    const document = createDefaultScene();
    const added = addPrimitiveToScene(document, "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const built = buildScene(added.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    expect(handleMatchesDocument(built.data, added.data)).toBe(true);
    built.data.dispose();
  });

  it("allows patch when adding to an empty synced scene that matches the handle", () => {
    const empty = createDefaultScene();
    const built = buildScene(empty);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const withCube = addPrimitiveToScene(empty, "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const operations = diffScenes(empty, withCube.data);
    expect(
      operationsNeedFullRebuild(built.data, empty, operations),
    ).toBe(false);
    built.data.dispose();
  });

  it("requires rebuild when add ops target ids already on the handle", () => {
    const empty = createDefaultScene();
    const withCube = addPrimitiveToScene(empty, "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const built = buildScene(withCube.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const operations = diffScenes(empty, withCube.data);
    expect(operationsAreTransformOnly(operations)).toBe(false);
    expect(
      operationsNeedFullRebuild(built.data, empty, operations),
    ).toBe(true);
    built.data.dispose();
  });
});