import {
  addPrimitiveToScene,
  createDefaultScene,
  removeObjectFromScene,
  setObjectTransform,
  setSceneBackgroundColor,
} from "@motionforge/core";
import { buildScene, type SceneHandle } from "@motionforge/runtime";
import type { SceneDocument } from "@motionforge/schema";
import { BufferGeometry, Mesh } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyOperations } from "./apply-operations";
import { diffScenes } from "./diff-scenes";

function build(document: SceneDocument): SceneHandle {
  const built = buildScene(document);
  expect(built.ok).toBe(true);
  if (!built.ok) {
    throw new Error("build failed");
  }
  return built.data;
}

function assertMatchesDocument(
  handle: SceneHandle,
  document: SceneDocument,
): void {
  const fresh = build(document);
  expect(handle.objectMap.size).toBe(fresh.objectMap.size);
  for (const [id, freshObject] of fresh.objectMap.entries()) {
    const patched = handle.getObject(id);
    expect(patched).toBeDefined();
    if (patched === undefined) {
      continue;
    }
    expect(patched.name).toBe(freshObject.name);
    expect(patched.visible).toBe(freshObject.visible);
    if (patched instanceof Mesh && freshObject instanceof Mesh) {
      expect(patched.position.x).toBeCloseTo(freshObject.position.x);
      const patchedGeometry = patched.geometry as BufferGeometry;
      const freshGeometry = freshObject.geometry as BufferGeometry;
      expect(patchedGeometry.type).toBe(freshGeometry.type);
    }
    const documentObject = document.objects[id];
    if (documentObject !== undefined) {
      if (documentObject.parentId === null) {
        expect(patched.parent).toBe(handle.scene);
      } else {
        expect(patched.parent).toBe(handle.getObject(documentObject.parentId));
      }
    }
  }
  fresh.dispose();
}

function sync(
  handle: SceneHandle,
  previous: SceneDocument,
  next: SceneDocument,
): SceneHandle {
  return applyOperations(handle, diffScenes(previous, next), {
    document: next,
    rebuild: build,
  });
}

describe("applyOperations", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("patches add, transform, and remove without rebuilding", () => {
    let previous = createDefaultScene();
    let handle = build(previous);

    const added = addPrimitiveToScene(previous, "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    handle = sync(handle, previous, added.data);
    previous = added.data;
    assertMatchesDocument(handle, previous);

    const objectId = Object.keys(previous.objects)[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      handle.dispose();
      return;
    }
    const mesh = handle.getObject(objectId);
    expect(mesh instanceof Mesh).toBe(true);
    if (!(mesh instanceof Mesh)) {
      handle.dispose();
      return;
    }
    const geometry = mesh.geometry as BufferGeometry;
    const disposeSpy = vi.spyOn(geometry, "dispose");

    const moved = setObjectTransform(previous, objectId, {
      ...previous.objects[objectId]!.transform,
      position: { x: 2, y: 0.5, z: -1 },
    });
    expect(moved.ok).toBe(true);
    if (!moved.ok) {
      handle.dispose();
      return;
    }
    handle = sync(handle, previous, moved.data);
    expect(disposeSpy).not.toHaveBeenCalled();
    expect((handle.getObject(objectId) as Mesh).geometry).toBe(geometry);
    previous = moved.data;
    assertMatchesDocument(handle, previous);

    const removed = removeObjectFromScene(previous, objectId);
    expect(removed.ok).toBe(true);
    if (!removed.ok) {
      handle.dispose();
      return;
    }
    handle = sync(handle, previous, removed.data);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    assertMatchesDocument(handle, removed.data);
    handle.dispose();
  });

  it("patches background color without disposing the handle", () => {
    const previous = createDefaultScene();
    const handle = build(previous);
    const disposeSpy = vi.spyOn(handle, "dispose");
    const rebuild = vi.fn(build);
    const next = setSceneBackgroundColor(previous, "#223344");
    expect(next.ok).toBe(true);
    if (!next.ok) {
      handle.dispose();
      return;
    }
    const patched = applyOperations(handle, diffScenes(previous, next.data), {
      document: next.data,
      rebuild,
    });
    expect(rebuild).not.toHaveBeenCalled();
    expect(disposeSpy).not.toHaveBeenCalled();
    expect(patched).toBe(handle);
    assertMatchesDocument(patched, next.data);
    patched.dispose();
  });
});
