import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { BoxGeometry, BoxHelper, Mesh, MeshBasicMaterial } from "three";
import { describe, expect, it } from "vitest";
import { handleTransformDragEnd } from "../transform/transform-commit-guard";
import { attachSelectionOutline } from "./selection-outline-helper";
import {
  boundingSphereRadiusFinite,
  bufferGeometryPositionsFinite,
  safeUpdateBoxHelper,
} from "./selection-outline-math";
import { Group } from "three";
import { sanitizeObject3DTransformForDrag } from "./transform-drag-sanitize";

describe("selection outline safety", () => {
  it("skips update for non-finite target scale without poisoning helper geometry", () => {
    const values = [Number.NaN, Number.POSITIVE_INFINITY];
    for (const scaleX of values) {
      const mesh = new Mesh(
        new BoxGeometry(1, 1, 1),
        new MeshBasicMaterial(),
      );
      mesh.scale.set(scaleX, 1, 1);
      mesh.updateMatrixWorld(true);
      const helper = new BoxHelper(mesh, 0xff0000);
      helper.update();
      const result = safeUpdateBoxHelper(helper, mesh);
      expect(result.kind).not.toBe("updated");
      helper.geometry.dispose();
    }
  });

  it("stays finite after sanitize then update for bad scale input", () => {
    const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    mesh.scale.set(Number.NaN, 1, 1);
    sanitizeObject3DTransformForDrag(mesh);
    const helper = new BoxHelper(mesh, 0xff0000);
    const result = safeUpdateBoxHelper(helper, mesh);
    expect(result.kind).toBe("updated");
    expect(bufferGeometryPositionsFinite(helper.geometry)).toBe(true);
    expect(boundingSphereRadiusFinite(helper.geometry)).toBe(true);
    helper.geometry.dispose();
  });

  it("attachSelectionOutline update stays finite after sanitize on bad scale", () => {
    const parent = new Group();
    const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    mesh.scale.set(Number.NaN, 1, 1);
    sanitizeObject3DTransformForDrag(mesh);
    const handle = attachSelectionOutline(parent, mesh, "#5b9aff");
    const result = handle.update();
    expect(result).toBe("updated");
    const helper = parent.children[0] as BoxHelper;
    expect(bufferGeometryPositionsFinite(helper.geometry)).toBe(true);
    expect(boundingSphereRadiusFinite(helper.geometry)).toBe(true);
    handle.dispose();
  });

  it("after revert, helper bounding sphere is finite", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    const saved = added.data.objects[objectId]?.transform;
    expect(saved).toBeDefined();
    if (saved === undefined) {
      return;
    }
    mesh.scale.set(0, 1, 1);
    const invalid = { ...saved, scale: { x: 0, y: 1, z: 1 } };
    const guard = handleTransformDragEnd({
      document: added.data,
      objectId,
      object3D: mesh,
      proposed: invalid,
    });
    expect(guard.kind).toBe("reverted");
    sanitizeObject3DTransformForDrag(mesh);
    const helper = new BoxHelper(mesh, 0xffffff);
    safeUpdateBoxHelper(helper, mesh);
    expect(boundingSphereRadiusFinite(helper.geometry)).toBe(true);
    helper.geometry.dispose();
  });
});