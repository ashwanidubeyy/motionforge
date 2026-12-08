import {
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
  defaultFactoryDeps,
} from "@motionforge/core";
import {
  beginTransaction,
  commitTransaction,
  createAddObjectCommand,
  createEditorHistory,
  createSetTransformCommand,
  execute,
} from "@motionforge/editor";
import { describe, expect, it, beforeEach } from "vitest";
import { addLightFromToolbar } from "./create-light";
import { addPrimitiveFromToolbar } from "./create-primitive";
import {
  executeSceneCommand,
  redoSceneEdit,
  undoSceneEdit,
} from "./scene-command-executor";
import { applyDocumentReplace } from "./scene-document-write";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";

const ORIGINAL = "2020-01-01T00:00:00.000Z";

function resetStores(document = createDefaultScene()): void {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

describe("scene command executor", () => {
  beforeEach(() => {
    resetStores();
  });

  it("undoes a toolbar primitive add", () => {
    const beforeCount = Object.keys(
      useSceneStore.getState().document.objects,
    ).length;
    const added = addPrimitiveFromToolbar("sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    expect(Object.keys(useSceneStore.getState().document.objects).length).toBe(
      beforeCount + 1,
    );
    expect(useHistoryStore.getState().canUndo()).toBe(true);

    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(Object.keys(useSceneStore.getState().document.objects).length).toBe(
      beforeCount,
    );
    expect(useHistoryStore.getState().canUndo()).toBe(false);
    expect(useHistoryStore.getState().canRedo()).toBe(true);
  });

  it("undoes toolbar adds for cylinder, torus, point, and spot", () => {
    const kinds = [
      () => addPrimitiveFromToolbar("cylinder"),
      () => addPrimitiveFromToolbar("torus"),
      () => addLightFromToolbar("point"),
      () => addLightFromToolbar("spot"),
    ] as const;
    for (const add of kinds) {
      resetStores();
      const objectsBefore = Object.keys(
        useSceneStore.getState().document.objects,
      ).length;
      const lightsBefore = Object.keys(
        useSceneStore.getState().document.lights,
      ).length;
      const added = add();
      expect(added.ok).toBe(true);
      const objectsAfter = Object.keys(
        useSceneStore.getState().document.objects,
      ).length;
      const lightsAfter = Object.keys(
        useSceneStore.getState().document.lights,
      ).length;
      expect(objectsAfter + lightsAfter).toBe(
        objectsBefore + lightsBefore + 1,
      );
      expect(undoSceneEdit().ok).toBe(true);
      expect(Object.keys(useSceneStore.getState().document.objects).length).toBe(
        objectsBefore,
      );
      expect(Object.keys(useSceneStore.getState().document.lights).length).toBe(
        lightsBefore,
      );
    }
  });

  it("redoes after undo and clears redo on a new primitive", () => {
    addPrimitiveFromToolbar("cube");
    undoSceneEdit();
    expect(useHistoryStore.getState().canRedo()).toBe(true);

    const redone = redoSceneEdit();
    expect(redone.ok).toBe(true);
    expect(Object.keys(useSceneStore.getState().document.objects).length).toBe(
      1,
    );

    undoSceneEdit();
    addPrimitiveFromToolbar("plane");
    expect(useHistoryStore.getState().canRedo()).toBe(false);
  });

  it("undoes one coalesced gizmo-style transform transaction in one step", () => {
    const seeded = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(seeded.ok).toBe(true);
    if (!seeded.ok) {
      return;
    }
    const objectId = seeded.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    resetStores(seeded.data);

    let history = useHistoryStore.getState().history;
    const opened = beginTransaction(history, "gizmo");
    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }
    history = opened.data;
    useHistoryStore.setState({ history });

    for (let step = 1; step <= 20; step += 1) {
      const draft = createSetTransformCommand(history.document, objectId, {
        position: { x: step, y: 0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      });
      expect(draft.ok).toBe(true);
      if (!draft.ok) {
        return;
      }
      const stepped = execute(history, draft.data);
      expect(stepped.ok).toBe(true);
      if (!stepped.ok) {
        return;
      }
      history = stepped.data;
      useSceneStore.getState().setDocument(history.document);
    }
    useHistoryStore.setState({ history });

    const committed = commitTransaction(useHistoryStore.getState().history);
    expect(committed.ok).toBe(true);
    if (!committed.ok) {
      return;
    }
    useHistoryStore.setState({ history: committed.data });
    useSceneStore.getState().setDocument(committed.data.document);

    expect(
      committed.data.document.objects[objectId]?.transform.position.x,
    ).toBe(20);
    expect(committed.data.undo).toHaveLength(1);
    expect(committed.data.undo[0]?.commands).toHaveLength(1);

    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(
      useSceneStore.getState().document.objects[objectId]?.transform.position.x,
    ).toBe(0);
  });

  it("clears undo and redo stacks on document replace", () => {
    addPrimitiveFromToolbar("sphere");
    expect(useHistoryStore.getState().canUndo()).toBe(true);

    applyDocumentReplace(createDefaultScene());
    expect(useHistoryStore.getState().canUndo()).toBe(false);
    expect(useHistoryStore.getState().canRedo()).toBe(false);

    const undoAfterReplace = undoSceneEdit();
    expect(undoAfterReplace.ok).toBe(false);
  });

  it("restores metadata.updatedAt on undo after a primitive add", () => {
    const document = createDefaultScene({
      ...defaultFactoryDeps,
      clock: () => ORIGINAL,
    });
    resetStores(document);
    useHistoryStore.setState({
      history: createEditorHistory(document, () => "2020-01-02T00:00:00.000Z"),
    });

    const object = createPrimitiveObject("cube", { name: "Cube" });
    const draft = createAddObjectCommand(document, object);
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const added = executeSceneCommand(draft.data);
    expect(added.ok).toBe(true);
    expect(useSceneStore.getState().document.metadata.updatedAt).toBe(
      "2020-01-02T00:00:00.000Z",
    );

    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.metadata.updatedAt).toBe(ORIGINAL);
  });
});
