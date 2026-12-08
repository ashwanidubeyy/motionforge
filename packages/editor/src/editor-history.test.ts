import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createDefaultScene } from "@motionforge/core";
import {
  DEFAULT_MATERIAL_ID,
  type GroupObject,
  type MeshObject,
  type PerspectiveCamera,
  type SceneDocument,
  type SceneLight,
  type Transform,
} from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import {
  beginTransaction,
  commitTransaction,
  createAddCameraCommand,
  createAddLightCommand,
  createAddObjectCommand,
  createDeleteCommand,
  createEditorHistory,
  createGroupObjectsCommand,
  createRenameCommand,
  createSetBackgroundCommand,
  createSetCameraCommand,
  createSetGeometryCommand,
  createSetLightCommand,
  createSetMaterialAssignmentCommand,
  createSetMaterialFieldsCommand,
  createSetParentCommand,
  createSetTransformCommand,
  createSetVisibleCommand,
  execute,
  redo,
  rollbackTransaction,
  undo,
  type CommandDraft,
  type EditorHistory,
} from "./index.js";

const ORIGINAL = "2020-01-01T00:00:00.000Z";
const EDITED = "2020-01-02T00:00:00.000Z";

const identity: Transform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

function scene(): SceneDocument {
  return createDefaultScene({
    idGenerator: () => "unused",
    clock: () => ORIGINAL,
  });
}

function mesh(id: string, parentId: string | null = null): MeshObject {
  return {
    id,
    name: id,
    type: "mesh",
    parentId,
    visible: true,
    materialId: DEFAULT_MATERIAL_ID,
    geometry: { type: "box", width: 1, height: 1, depth: 1 },
    transform: identity,
  };
}

function historyFrom(
  document: SceneDocument,
  clock: () => string = () => EDITED,
): EditorHistory {
  return createEditorHistory(document, clock);
}

function run(history: EditorHistory, draft: CommandDraft): EditorHistory {
  const result = execute(history, draft);
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  }
  return result.data;
}

function draft<T>(
  result: { ok: true; data: T } | { ok: false; errors: { message: string }[] },
): T {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  }
  return result.data;
}

describe("editor commands", () => {
  it("adds, undoes, and redoes an object, a light, and a camera", () => {
    let history = historyFrom(scene());
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("box-a"))),
    );
    history = run(
      history,
      draft(
        createAddLightCommand(history.document, {
          id: "light-point",
          type: "point",
          color: "#ffffff",
          intensity: 3,
          position: { x: 1, y: 2, z: 3 },
          distance: 0,
          decay: 2,
        }),
      ),
    );
    const camera: PerspectiveCamera = {
      id: "camera-alt",
      type: "perspective",
      fov: 35,
      near: 0.2,
      far: 200,
      position: { x: 1, y: 1, z: 1 },
      target: { x: 0, y: 0, z: 0 },
    };
    history = run(
      history,
      draft(createAddCameraCommand(history.document, camera)),
    );
    expect(history.document.objects["box-a"]?.type).toBe("mesh");
    expect(history.document.lights["light-point"]?.type).toBe("point");
    expect(history.document.cameras["camera-alt"]?.fov).toBe(35);
    expect(history.undo).toHaveLength(3);

    const undoneCamera = undo(history);
    expect(undoneCamera.ok).toBe(true);
    if (!undoneCamera.ok) {
      return;
    }
    expect(undoneCamera.data.document.cameras["camera-alt"]).toBeUndefined();
    const redone = redo(undoneCamera.data);
    expect(redone.ok).toBe(true);
    if (!redone.ok) {
      return;
    }
    expect(redone.data.document.cameras["camera-alt"]?.fov).toBe(35);
  });

  it("deletes a light and restores it with the previous updatedAt", () => {
    let history = historyFrom(scene());
    const lightId = Object.keys(history.document.lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    const removed = history.document.lights[lightId];
    history = run(history, draft(createDeleteCommand(history.document, lightId)));
    expect(history.document.lights[lightId]).toBeUndefined();
    expect(history.undo[0]?.commands[0]?.type).toBe("deleteObject");
    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.document.lights[lightId]).toEqual(removed);
    expect(undone.data.document.metadata.updatedAt).toBe(ORIGINAL);
  });

  it("restores a deleted subtree and rootIds, and refuses the last camera", () => {
    let history = historyFrom(scene());
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("parent"))),
    );
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("child", "parent"))),
    );
    const rootIdsBeforeDelete = [...history.document.rootIds];
    history = run(
      history,
      draft(createDeleteCommand(history.document, "parent")),
    );
    expect(history.document.objects.parent).toBeUndefined();
    expect(history.document.objects.child).toBeUndefined();
    expect(history.document.rootIds).not.toContain("parent");
    expect(history.document.rootIds).not.toContain("child");

    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.document.objects.parent?.type).toBe("mesh");
    expect(undone.data.document.objects.child?.type).toBe("mesh");
    if (undone.data.document.objects.child?.type === "mesh") {
      expect(undone.data.document.objects.child.parentId).toBe("parent");
    }
    expect(undone.data.document.rootIds).toEqual(rootIdsBeforeDelete);

    const empty = scene();
    const lastCamera = createDeleteCommand(empty, empty.activeCameraId);
    expect(lastCamera.ok).toBe(false);
    if (!lastCamera.ok) {
      expect(lastCamera.errors[0]?.message).toBe(
        "Cannot delete the last camera",
      );
    }
  });

  it("switches the active camera inside the same delete command", () => {
    let history = historyFrom(scene());
    const removedId = history.document.activeCameraId;
    history = run(
      history,
      draft(
        createAddCameraCommand(history.document, {
          id: "camera-keep",
          type: "perspective",
          fov: 40,
          near: 0.1,
          far: 100,
          position: { x: 0, y: 0, z: 1 },
          target: { x: 0, y: 0, z: 0 },
        }),
      ),
    );
    history = run(
      history,
      draft(createDeleteCommand(history.document, removedId)),
    );
    expect(history.document.activeCameraId).toBe("camera-keep");
    expect(history.undo[history.undo.length - 1]?.commands).toHaveLength(1);
    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.document.activeCameraId).toBe(removedId);
    expect(undone.data.document.cameras[removedId]).toBeDefined();
  });

  it("round-trips transform, rename, visible, geometry, parent, material, light, camera, and background", () => {
    let history = historyFrom(scene());
    const withBody = structuredClone(history.document);
    const defaultMaterial = withBody.materials[DEFAULT_MATERIAL_ID];
    expect(defaultMaterial).toBeDefined();
    if (defaultMaterial === undefined) {
      return;
    }
    withBody.materials["material-body"] = {
      ...defaultMaterial,
      id: "material-body",
      name: "Body",
      color: "#3a4a7a",
    };
    history = historyFrom(withBody);
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("body"))),
    );
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("wheel"))),
    );
    const before = structuredClone(history.document);

    history = run(
      history,
      draft(
        createSetTransformCommand(history.document, "body", {
          ...identity,
          position: { x: 2, y: 0, z: 0 },
        }),
      ),
    );
    history = run(
      history,
      draft(createRenameCommand(history.document, "body", "Car Body")),
    );
    history = run(
      history,
      draft(createSetVisibleCommand(history.document, "wheel", false)),
    );
    history = run(
      history,
      draft(
        createSetGeometryCommand(history.document, "wheel", {
          type: "sphere",
          radius: 0.4,
        }),
      ),
    );
    history = run(
      history,
      draft(createSetParentCommand(history.document, "wheel", "body")),
    );
    history = run(
      history,
      draft(
        createSetMaterialAssignmentCommand(
          history.document,
          "body",
          "material-body",
        ),
      ),
    );
    const bodyMaterial = history.document.materials["material-body"];
    expect(bodyMaterial).toBeDefined();
    if (bodyMaterial === undefined) {
      return;
    }
    history = run(
      history,
      draft(
        createSetMaterialFieldsCommand(history.document, {
          ...bodyMaterial,
          color: "#15151c",
        }),
      ),
    );
    const directionalId = Object.keys(history.document.lights).find((id) => {
      return history.document.lights[id]?.type === "directional";
    });
    expect(directionalId).toBeDefined();
    if (directionalId === undefined) {
      return;
    }
    const directional = history.document.lights[directionalId];
    expect(directional?.type).toBe("directional");
    if (directional?.type !== "directional") {
      return;
    }
    const moved: SceneLight = {
      ...directional,
      intensity: 4,
      position: { x: 1, y: 2, z: 3 },
    };
    history = run(
      history,
      draft(createSetLightCommand(history.document, moved)),
    );
    const activeCamera =
      history.document.cameras[history.document.activeCameraId];
    expect(activeCamera).toBeDefined();
    if (activeCamera === undefined) {
      return;
    }
    history = run(
      history,
      draft(
        createSetCameraCommand(history.document, { ...activeCamera, fov: 22 }),
      ),
    );
    history = run(
      history,
      draft(createSetBackgroundCommand(history.document, "#102030")),
    );

    expect(history.document.objects.body?.name).toBe("Car Body");
    expect(history.document.objects.wheel?.visible).toBe(false);
    expect(history.document.objects.wheel?.parentId).toBe("body");
    expect(history.document.rootIds).not.toContain("wheel");
    expect(history.document.settings.backgroundColor).toBe("#102030");
    expect(history.document.metadata.updatedAt).toBe(EDITED);

    let current = history;
    for (let index = 0; index < 10; index += 1) {
      const step = undo(current);
      expect(step.ok).toBe(true);
      if (!step.ok) {
        return;
      }
      current = step.data;
    }
    expect(current.undo).toHaveLength(2);
    expect(current.document.objects.body?.name).toBe("body");
    expect(current.document.objects.wheel?.visible).toBe(true);
    expect(current.document.objects.wheel?.parentId).toBeNull();
    expect(current.document.rootIds).toContain("wheel");
    expect(current.document.settings.backgroundColor).toBe(
      before.settings.backgroundColor,
    );
    expect(current.document.materials["material-body"]?.color).toBe("#3a4a7a");
    expect(current.document.objects.body?.type).toBe("mesh");
    if (current.document.objects.body?.type === "mesh") {
      expect(current.document.objects.body.materialId).toBe(
        DEFAULT_MATERIAL_ID,
      );
      expect(current.document.objects.body.transform.position).toEqual({
        x: 0,
        y: 0,
        z: 0,
      });
    }
    expect(current.document.lights[directionalId]?.intensity).toBe(
      directional.intensity,
    );
    expect(current.document.cameras[current.document.activeCameraId]?.fov).toBe(
      before.cameras[before.activeCameraId]?.fov,
    );
  });

  it("groups objects as one command and one undo restores parents and rootIds", () => {
    let history = historyFrom(scene());
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("left"))),
    );
    history = run(
      history,
      draft(createAddObjectCommand(history.document, mesh("right"))),
    );
    const rootIdsBefore = [...history.document.rootIds];
    const group: GroupObject = {
      id: "car-group",
      name: "Car",
      type: "group",
      parentId: null,
      visible: true,
      transform: identity,
    };
    history = run(
      history,
      draft(
        createGroupObjectsCommand(history.document, group, ["left", "right"]),
      ),
    );
    const entry = history.undo[history.undo.length - 1];
    expect(entry?.commands).toHaveLength(1);
    expect(entry?.commands[0]?.type).toBe("groupObjects");
    expect(history.document.objects["car-group"]?.type).toBe("group");
    expect(history.document.objects.left?.parentId).toBe("car-group");
    expect(history.document.objects.right?.parentId).toBe("car-group");
    expect(history.document.rootIds).toContain("car-group");
    expect(history.document.rootIds).not.toContain("left");

    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.document.objects["car-group"]).toBeUndefined();
    expect(undone.data.document.objects.left?.parentId).toBeNull();
    expect(undone.data.document.objects.right?.parentId).toBeNull();
    expect(undone.data.document.rootIds).toEqual(rootIdsBefore);
  });

  it("restores metadata.updatedAt on undo and does not stamp a new time on redo", () => {
    let calls = 0;
    const clock = (): string => {
      calls += 1;
      return EDITED;
    };
    let history = historyFrom(scene(), clock);
    history = run(
      history,
      draft(createSetBackgroundCommand(history.document, "#112233")),
    );
    expect(calls).toBe(1);
    expect(history.document.metadata.updatedAt).toBe(EDITED);
    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(calls).toBe(1);
    expect(undone.data.document.metadata.updatedAt).toBe(ORIGINAL);
    expect(undone.data.document.settings.backgroundColor).toBe("#1a1a1a");
    const redone = redo(undone.data);
    expect(redone.ok).toBe(true);
    if (!redone.ok) {
      return;
    }
    expect(calls).toBe(1);
    expect(redone.data.document.metadata.updatedAt).toBe(EDITED);
    expect(redone.data.document.settings.backgroundColor).toBe("#112233");
  });

  it("clears redo after a new command and after a committed transaction", () => {
    let history = historyFrom(scene());
    history = run(
      history,
      draft(createSetBackgroundCommand(history.document, "#010101")),
    );
    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.redo).toHaveLength(1);
    history = run(
      undone.data,
      draft(createSetBackgroundCommand(undone.data.document, "#020202")),
    );
    expect(history.redo).toHaveLength(0);
    const nothing = redo(history);
    expect(nothing.ok).toBe(false);

    history = run(
      history,
      draft(createSetBackgroundCommand(history.document, "#030303")),
    );
    const undoneAgain = undo(history);
    expect(undoneAgain.ok).toBe(true);
    if (!undoneAgain.ok) {
      return;
    }
    const opened = beginTransaction(undoneAgain.data, "slider");
    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }
    history = run(
      opened.data,
      draft(createSetBackgroundCommand(opened.data.document, "#040404")),
    );
    const committed = commitTransaction(history);
    expect(committed.ok).toBe(true);
    if (!committed.ok) {
      return;
    }
    expect(committed.data.redo).toHaveLength(0);
    expect(committed.data.transaction).toBeNull();
  });

  it("coalesces a 20-step transaction into one history entry and rollback restores updatedAt", () => {
    let step = 0;
    const clock = (): string => {
      step += 1;
      return `2020-02-01T00:00:${String(step).padStart(2, "0")}.000Z`;
    };
    const started = scene();
    let history = historyFrom(started, clock);
    const directionalId = Object.keys(history.document.lights).find((id) => {
      return history.document.lights[id]?.type === "directional";
    });
    expect(directionalId).toBeDefined();
    if (directionalId === undefined) {
      return;
    }
    const opened = beginTransaction(history, "intensity");
    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }
    history = opened.data;
    for (let intensity = 1; intensity <= 20; intensity += 1) {
      const light = history.document.lights[directionalId];
      expect(light?.type).toBe("directional");
      if (light?.type !== "directional") {
        return;
      }
      history = run(
        history,
        draft(createSetLightCommand(history.document, { ...light, intensity })),
      );
    }
    expect(history.undo).toHaveLength(0);
    expect(history.transaction?.commands).toHaveLength(1);
    expect(history.document.lights[directionalId]?.intensity).toBe(20);
    const committed = commitTransaction(history);
    expect(committed.ok).toBe(true);
    if (!committed.ok) {
      return;
    }
    expect(committed.data.undo).toHaveLength(1);
    expect(committed.data.undo[0]?.commands).toHaveLength(1);
    expect(committed.data.undo[0]?.commands[0]?.type).toBe("setLight");
    const restored = undo(committed.data);
    expect(restored.ok).toBe(true);
    if (!restored.ok) {
      return;
    }
    expect(restored.data.document).toEqual(started);
    expect(restored.data.document.metadata.updatedAt).toBe(ORIGINAL);

    const again = beginTransaction(committed.data, "cancel");
    expect(again.ok).toBe(true);
    if (!again.ok) {
      return;
    }
    const edited = run(
      again.data,
      draft(createSetBackgroundCommand(again.data.document, "#abcdef")),
    );
    const rolled = rollbackTransaction(edited);
    expect(rolled.ok).toBe(true);
    if (!rolled.ok) {
      return;
    }
    expect(rolled.data.document).toEqual(committed.data.document);
    expect(rolled.data.document.metadata.updatedAt).toBe(
      committed.data.document.metadata.updatedAt,
    );
    expect(rolled.data.undo).toHaveLength(1);
  });

  it("does not import react, three, or runtime", () => {
    const sourceDir = fileURLToPath(new URL(".", import.meta.url));
    const files = readdirSync(sourceDir).filter(
      (name) => name.endsWith(".ts") && !name.endsWith(".test.ts"),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const name of files) {
      const source = readFileSync(join(sourceDir, name), "utf8");
      expect(source).not.toMatch(/from ["']react["']/);
      expect(source).not.toMatch(/from ["']react-dom["']/);
      expect(source).not.toMatch(/from ["']three["']/);
      expect(source).not.toMatch(/from ["']@motionforge\/runtime["']/);
      expect(source).not.toMatch(/from ["']@react-three\//);
      expect(source).not.toContain("touchMetadata");
    }
  });
});
