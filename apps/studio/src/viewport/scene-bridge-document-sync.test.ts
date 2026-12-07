import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { buildScene } from "@motionforge/runtime";
import { describe, expect, it } from "vitest";
import { planDocumentSync } from "./scene-bridge-document-sync";

describe("planDocumentSync", () => {
  it("advances sync when the handle already matches the next document but synced lags", () => {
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
    const plan = planDocumentSync({
      syncedDocument: empty,
      nextDocument: withCube.data,
      editorCameraEpoch: 0,
      previousEpoch: 0,
      handle: built.data,
      deferWhileGizmoPointer: false,
    });
    expect(plan.kind).toBe("advance-synced");
    built.data.dispose();
  });
});