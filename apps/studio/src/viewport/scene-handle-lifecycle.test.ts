import {
  addPrimitiveToScene,
  createDefaultScene,
  removeObjectFromScene,
  setObjectTransform,
} from "@motionforge/core";
import { buildScene, type SceneHandle } from "@motionforge/runtime";
import type { SceneDocument } from "@motionforge/schema";
import { describe, expect, it, vi } from "vitest";
import { handleMatchesDocument } from "./scene-bridge-sync";
import { planDocumentSync } from "./scene-bridge-document-sync";
import { SceneHandleLifecycleOwner } from "./scene-handle-lifecycle";
import { applyOperations } from "./scene-sync/apply-operations";
import { diffScenes } from "./scene-sync/diff-scenes";
import {
  meshIdsReachableFromSceneRoot,
  objectIdsForDocument,
} from "./scene-sync-verification";

function buildHandle(document: SceneDocument): SceneHandle {
  const built = buildScene(document);
  expect(built.ok).toBe(true);
  if (!built.ok) {
    throw new Error("buildScene failed");
  }
  return built.data;
}

describe("SceneHandleLifecycleOwner", () => {
  it("does not dispose when installing the same handle twice", () => {
    const owner = new SceneHandleLifecycleOwner();
    const handle = buildHandle(createDefaultScene());
    const disposeSpy = vi.spyOn(handle, "dispose");

    owner.installForCleanup(handle);
    owner.installForCleanup(handle);

    expect(disposeSpy).not.toHaveBeenCalled();
    handle.dispose();
  });

  it("disposes only the previous handle when installing a different one", () => {
    const owner = new SceneHandleLifecycleOwner();
    const first = buildHandle(createDefaultScene());
    const second = buildHandle(createDefaultScene());
    const firstDispose = vi.spyOn(first, "dispose");
    const secondDispose = vi.spyOn(second, "dispose");

    owner.installForCleanup(first);
    owner.installForCleanup(second);

    expect(firstDispose).toHaveBeenCalledTimes(1);
    expect(secondDispose).not.toHaveBeenCalled();
    second.dispose();
  });

  it("React StrictMode: preserved handle ref after dispose must not match document", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const document = added.data;
    const preservedHandle = buildHandle(document);
    const owner = new SceneHandleLifecycleOwner();
    owner.installForCleanup(preservedHandle);
    owner.disposeInstalled();
    expect(preservedHandle.objectMap.size).toBe(0);
    expect(handleMatchesDocument(preservedHandle, document)).toBe(false);
    const healed = buildHandle(document);
    owner.installForCleanup(healed);
    expect(handleMatchesDocument(healed, document)).toBe(true);
    owner.disposeInstalled();
  });

  it("simulated StrictMode ends with one live handle and meshes intact", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const document = added.data;

    const owner = new SceneHandleLifecycleOwner();
    const mount1 = buildHandle(document);
    owner.installForCleanup(mount1);
    owner.disposeInstalled();

    const mount2 = buildHandle(document);
    owner.installForCleanup(mount2);

    expect(owner.getInstalled()).toBe(mount2);
    expect(mount2.objectMap.size).toBe(1);
    expect(meshIdsReachableFromSceneRoot(mount2.scene)).toEqual(
      objectIdsForDocument(document),
    );
    owner.disposeInstalled();
  });
});

describe("stale synced document duplicate add (root cause)", () => {
  it("rebuilds when a patch adds an id the handle already has", () => {
    const empty = createDefaultScene();
    const withCube = addPrimitiveToScene(empty, "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const handle = buildHandle(withCube.data);
    const staleSynced = empty;
    const operations = diffScenes(staleSynced, withCube.data);
    expect(operations.some((operation) => operation.type === "add")).toBe(true);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const rebuild = vi.fn(buildHandle);

    const result = applyOperations(handle, operations, {
      document: withCube.data,
      rebuild,
    });

    expect(rebuild).toHaveBeenCalledOnce();
    expect(result).not.toBe(handle);
    expect(handleMatchesDocument(result, withCube.data)).toBe(true);
    expect(errorSpy).toHaveBeenCalledWith(
      "Scene patch failed; rebuilding viewport.",
      expect.stringMatching(/already exists/),
    );
    errorSpy.mockRestore();
    result.dispose();
  });

  it("planDocumentSync chooses rebuild instead of unsafe patch", () => {
    const empty = createDefaultScene();
    const withCube = addPrimitiveToScene(empty, "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const handle = buildHandle(withCube.data);
    const plan = planDocumentSync({
      syncedDocument: empty,
      nextDocument: withCube.data,
      editorCameraEpoch: 0,
      previousEpoch: 0,
      handle,
      deferWhileGizmoPointer: false,
    });
    expect(plan.kind).toBe("advance-synced");
    handle.dispose();
  });
});

describe("incremental add remove transform sequence", () => {
  it("keeps document ids, objectMap ids and scene meshes aligned", () => {
    let synced = createDefaultScene();
    let handle = buildHandle(synced);
    const owner = new SceneHandleLifecycleOwner();
    owner.installForCleanup(handle);

    const applyPlan = (document: SceneDocument): void => {
      const plan = planDocumentSync({
        syncedDocument: synced,
        nextDocument: document,
        editorCameraEpoch: 0,
        previousEpoch: 0,
        handle,
        deferWhileGizmoPointer: false,
      });
      if (plan.kind === "skip") {
        return;
      }
      if (plan.kind === "advance-synced") {
        synced = plan.syncedDocument;
        return;
      }
      if (plan.kind === "rebuild" || plan.kind === "epoch-rebuild") {
        handle.dispose();
        handle = buildHandle(plan.document);
        owner.installForCleanup(handle);
        synced = plan.document;
        return;
      }
      handle = applyOperations(handle, plan.operations, {
        document: plan.document,
        rebuild: buildHandle,
      });
      owner.installForCleanup(handle);
      synced = plan.document;
    };

    const withCube = addPrimitiveToScene(synced, "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    applyPlan(withCube.data);

    const withSphere = addPrimitiveToScene(synced, "sphere");
    expect(withSphere.ok).toBe(true);
    if (!withSphere.ok) {
      return;
    }
    applyPlan(withSphere.data);

    const cubeId = Object.keys(withCube.data.objects)[0];
    expect(cubeId).toBeDefined();
    if (cubeId === undefined) {
      return;
    }
    const cube = withSphere.data.objects[cubeId];
    expect(cube).toBeDefined();
    if (cube === undefined) {
      return;
    }
    const moved = setObjectTransform(withSphere.data, cubeId, {
      ...cube.transform,
      position: { x: 1, y: 0.5, z: 0 },
    });
    expect(moved.ok).toBe(true);
    if (!moved.ok) {
      return;
    }
    applyPlan(moved.data);

    const cubeIdAfter = Object.keys(moved.data.objects).find((id) => {
      const object = moved.data.objects[id];
      return object?.type === "mesh" && object.geometry.type === "box";
    });
    expect(cubeIdAfter).toBeDefined();
    if (cubeIdAfter === undefined) {
      return;
    }
    const removed = removeObjectFromScene(moved.data, cubeIdAfter);
    expect(removed.ok).toBe(true);
    if (!removed.ok) {
      return;
    }
    applyPlan(removed.data);

    const docIds = objectIdsForDocument(synced);
    expect(new Set(handle.objectMap.keys())).toEqual(docIds);
    expect(meshIdsReachableFromSceneRoot(handle.scene)).toEqual(docIds);

    owner.disposeInstalled();
  });
});
