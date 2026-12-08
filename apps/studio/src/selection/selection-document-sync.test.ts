import {
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
  removeObjectFromScene,
  addObjectToScene,
} from "@motionforge/core";
import { beforeEach, describe, expect, it } from "vitest";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import {
  bindSelectionDocumentSync,
  pruneSelectionToDocument,
  shouldClearSelectionForDocument,
} from "./selection-document-sync";

const emptySlice = { objects: {}, lights: {}, cameras: {} };

describe("shouldClearSelectionForDocument", () => {
  it("is false when nothing is selected", () => {
    expect(shouldClearSelectionForDocument(emptySlice, null)).toBe(false);
  });

  it("is true when the selected light or camera is missing", () => {
    expect(
      shouldClearSelectionForDocument(emptySlice, {
        kind: "light",
        id: "sun",
      }),
    ).toBe(true);
    expect(
      shouldClearSelectionForDocument(emptySlice, {
        kind: "camera",
        id: "cam",
      }),
    ).toBe(true);
  });
});

describe("bindSelectionDocumentSync", () => {
  beforeEach(() => {
    useSelectionStore.setState({
      selection: null,
      selections: [],
      select: useSelectionStore.getState().select,
      clear: useSelectionStore.getState().clear,
    });
    useSceneStore.setState({
      document: createDefaultScene(),
      setDocument: useSceneStore.getState().setDocument,
    });
  });

  it("clears selection when the selected object is removed", () => {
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
    useSceneStore.getState().setDocument(added.data);
    useSelectionStore.getState().select({ kind: "object", id: objectId });
    const unbind = bindSelectionDocumentSync();
    const removed = removeObjectFromScene(added.data, objectId);
    expect(removed.ok).toBe(true);
    if (!removed.ok) {
      unbind();
      return;
    }
    useSceneStore.getState().setDocument(removed.data);
    expect(useSelectionStore.getState().selection).toBeNull();
    unbind();
  });

  it("keeps selection when an object is replaced with the same id", () => {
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
    const object = added.data.objects[objectId];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    useSceneStore.getState().setDocument(added.data);
    useSelectionStore.getState().select({ kind: "object", id: objectId });
    const unbind = bindSelectionDocumentSync();
    const boxAdded = addPrimitiveToScene(added.data, "cube", {
      name: "Geometry donor",
    });
    expect(boxAdded.ok).toBe(true);
    if (!boxAdded.ok) {
      unbind();
      return;
    }
    const donorId = boxAdded.data.rootIds.find((id) => id !== objectId);
    expect(donorId).toBeDefined();
    if (donorId === undefined) {
      unbind();
      return;
    }
    const donor = boxAdded.data.objects[donorId];
    expect(donor).toBeDefined();
    if (donor === undefined) {
      unbind();
      return;
    }
    if (object.type !== "mesh" || donor.type !== "mesh") {
      throw new Error("expected mesh objects");
    }
    const updated = {
      ...boxAdded.data,
      objects: {
        ...boxAdded.data.objects,
        [objectId]: {
          ...object,
          name: "Replaced mesh",
          geometry: donor.geometry,
        },
      },
    };
    useSceneStore.getState().setDocument(updated);
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: objectId,
    });
    unbind();
  });

  it("clears selection when loading a document that lacks the selected id", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "plane");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    useSceneStore.getState().setDocument(added.data);
    useSelectionStore.getState().select({ kind: "object", id: objectId });
    const unbind = bindSelectionDocumentSync();
    useSceneStore.getState().setDocument(createDefaultScene());
    expect(useSelectionStore.getState().selection).toBeNull();
    unbind();
  });

  it("keeps selection when adding a child does not remove the selected root", () => {
    const withRoot = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withRoot.ok).toBe(true);
    if (!withRoot.ok) {
      return;
    }
    const rootId = withRoot.data.rootIds[0];
    expect(rootId).toBeDefined();
    if (rootId === undefined) {
      return;
    }
    const child = createPrimitiveObject("sphere", { name: "Child", parentId: rootId });
    const withChild = addObjectToScene(withRoot.data, child);
    expect(withChild.ok).toBe(true);
    if (!withChild.ok) {
      return;
    }
    useSceneStore.getState().setDocument(withRoot.data);
    useSelectionStore.getState().select({ kind: "object", id: rootId });
    const unbind = bindSelectionDocumentSync();
    useSceneStore.getState().setDocument(withChild.data);
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: rootId,
    });
    unbind();
  });

  it("drops a light selection when that light is removed", () => {
    const document = createDefaultScene();
    const lightId = Object.keys(document.lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    useSelectionStore.getState().select({ kind: "light", id: lightId });
    const lights = { ...document.lights };
    delete lights[lightId];
    pruneSelectionToDocument({ ...document, lights });
    expect(useSelectionStore.getState().selection).toBeNull();
    expect(useSelectionStore.getState().selections).toEqual([]);
  });

  it("keeps a light selection when an object is removed", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    const lightId = Object.keys(added.data.lights)[0];
    expect(objectId).toBeDefined();
    expect(lightId).toBeDefined();
    if (objectId === undefined || lightId === undefined) {
      return;
    }
    useSelectionStore.getState().select({ kind: "light", id: lightId });
    const removed = removeObjectFromScene(added.data, objectId);
    expect(removed.ok).toBe(true);
    if (!removed.ok) {
      return;
    }
    pruneSelectionToDocument(removed.data);
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "light",
      id: lightId,
    });
  });

  it("drops a camera selection when that camera is gone", () => {
    const document = createDefaultScene();
    const cameraId = document.activeCameraId;
    useSelectionStore.getState().select({ kind: "camera", id: cameraId });
    pruneSelectionToDocument({ ...document, cameras: {} });
    expect(useSelectionStore.getState().selection).toBeNull();
  });

  it("keeps a camera selection when a light is removed", () => {
    const document = createDefaultScene();
    const cameraId = document.activeCameraId;
    const lightId = Object.keys(document.lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    useSelectionStore.getState().select({ kind: "camera", id: cameraId });
    const lights = { ...document.lights };
    delete lights[lightId];
    pruneSelectionToDocument({ ...document, lights });
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "camera",
      id: cameraId,
    });
  });
});