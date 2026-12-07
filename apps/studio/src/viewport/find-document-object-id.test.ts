import { Group, Mesh, Object3D } from "three";
import { describe, expect, it } from "vitest";
import { findDocumentObjectId } from "./find-document-object-id";

describe("findDocumentObjectId", () => {
  it("returns the id when the mesh has userData.motionforgeId", () => {
    const mesh = new Mesh();
    mesh.userData.motionforgeId = "mesh-root";
    expect(findDocumentObjectId(mesh)).toBe("mesh-root");
  });

  it("walks up the parent chain from a child mesh", () => {
    const parent = new Object3D();
    parent.userData.motionforgeId = "parent-id";
    const child = new Mesh();
    parent.add(child);
    expect(findDocumentObjectId(child)).toBe("parent-id");
  });

  it("returns null when no ancestor carries motionforgeId", () => {
    const group = new Group();
    const mesh = new Mesh();
    group.add(mesh);
    expect(findDocumentObjectId(mesh)).toBeNull();
  });
});