import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { Mesh, BoxGeometry, MeshBasicMaterial } from "three";
import { describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { applyLocalTransformToObject3D } from "../viewport/object-transform-io";
import { handleTransformDragEnd } from "./transform-commit-guard";

describe("handleTransformDragEnd", () => {
  it("returns a revert instruction and UI message when validation fails", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const mesh = new Mesh(
      new BoxGeometry(),
      new MeshBasicMaterial(),
    );
    const saved = added.data.objects[objectId]?.transform;
    expect(saved).toBeDefined();
    if (saved === undefined) {
      return;
    }
    mesh.position.set(
      saved.position.x,
      saved.position.y,
      saved.position.z,
    );
    const invalid = {
      ...saved,
      scale: { x: 0, y: 1, z: 1 },
    };
    applyLocalTransformToObject3D(mesh, invalid);

    const result = handleTransformDragEnd({
      document: added.data,
      objectId,
      object3D: mesh,
      proposed: invalid,
    });
    expect(result.kind).toBe("reverted");
    if (result.kind !== "reverted") {
      return;
    }
    expect(result.message).toBe(UI.transform.invalidCommit);
    expect(result.revertTransform).toEqual(saved);
    expect(mesh.scale.x).toBe(saved.scale.x);
  });
});