import {
  addPrimitiveToScene,
  createDefaultScene,
  setObjectVisible,
} from "@motionforge/core";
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

  it("patches a visibility edit when object ids already match", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const id = Object.keys(added.data.objects)[0];
    expect(id).toBeDefined();
    if (id === undefined) {
      return;
    }
    const hidden = setObjectVisible(added.data, id, false);
    expect(hidden.ok).toBe(true);
    if (!hidden.ok) {
      return;
    }
    const built = buildScene(added.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const plan = planDocumentSync({
      syncedDocument: added.data,
      nextDocument: hidden.data,
      editorCameraEpoch: 1,
      previousEpoch: 1,
      handle: built.data,
      deferWhileGizmoPointer: false,
    });
    expect(plan.kind).toBe("patch");
    if (plan.kind === "patch") {
      expect(
        plan.operations.some((operation) => operation.type === "setVisible"),
      ).toBe(true);
      expect(
        plan.operations.some((operation) => operation.type === "rebuild"),
      ).toBe(false);
    }
    built.data.dispose();
  });
});
