import {
  addPrimitiveToScene,
  createDefaultScene,
} from "@motionforge/core";
import {
  createSetGeometryCommand,
  execute,
  createEditorHistory,
  undo,
} from "@motionforge/editor";
import { describe, expect, it, beforeEach } from "vitest";
import { degreesToRadians } from "../inspector/angle-units";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { undoSceneEdit } from "./scene-command-executor";
import { DEFAULT_MATERIAL_ID } from "@motionforge/schema";
import {
  commitInspectorBackground,
  commitInspectorCamera,
  commitInspectorGeometry,
  commitInspectorLight,
  commitInspectorMaterialFields,
  commitInspectorTransform,
} from "./inspector-edits";

function resetStores(document: ReturnType<typeof createDefaultScene>) {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

beforeEach(() => {
  resetStores(createDefaultScene());
});

describe("inspector-edits", () => {
  it("commits transform in radians and supports undo", () => {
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
    resetStores(added.data);
    const object = added.data.objects[objectId];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    const next = {
      ...object.transform,
      rotation: {
        ...object.transform.rotation,
        x: degreesToRadians(45),
      },
    };
    const applied = commitInspectorTransform(objectId, next);
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.data.objects[objectId]?.transform.rotation.x).toBeCloseTo(
      degreesToRadians(45),
      10,
    );
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(
      useSceneStore.getState().document.objects[objectId]?.transform.rotation.x,
    ).toBe(0);
  });

  it("rejects cylinder height that is not positive", () => {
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
    resetStores(added.data);
    const mesh = added.data.objects[objectId];
    expect(mesh?.type).toBe("mesh");
    if (mesh === undefined || mesh.type !== "mesh") {
      return;
    }
    const invalid = commitInspectorGeometry(objectId, {
      type: "cylinder",
      radiusTop: 1,
      radiusBottom: 1,
      height: 0,
      radialSegments: 12,
      heightSegments: 1,
    });
    expect(invalid.ok).toBe(false);
  });

  it("commits valid geometry through editor history", () => {
    let document = createDefaultScene();
    const parent = addPrimitiveToScene(document, "cube", { name: "Block" });
    expect(parent.ok).toBe(true);
    if (!parent.ok) {
      return;
    }
    document = parent.data;
    const objectId = document.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const object = document.objects[objectId];
    expect(object?.type).toBe("mesh");
    if (object === undefined || object.type !== "mesh") {
      return;
    }
    resetStores(document);
    expect(object.geometry.type).toBe("box");
    const taller = {
      ...object.geometry,
      height:
        object.geometry.type === "box" ? object.geometry.height + 1 : 1,
    };
    const applied = commitInspectorGeometry(objectId, taller);
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    const history = useHistoryStore.getState().history;
    const draft = createSetGeometryCommand(document, objectId, taller);
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const stepped = execute(createEditorHistory(document), draft.data);
    expect(stepped.ok).toBe(true);
    if (!stepped.ok) {
      return;
    }
    const reverted = undo(stepped.data);
    expect(reverted.ok).toBe(true);
    void history;
  });

  it("skips transform commit when unchanged", () => {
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
    const object = added.data.objects[objectId];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    resetStores(added.data);
    const beforeUndo = useHistoryStore.getState().canUndo();
    const result = commitInspectorTransform(objectId, object.transform);
    expect(result.ok).toBe(true);
    expect(useHistoryStore.getState().canUndo()).toBe(beforeUndo);
  });

  it("commits material fields on a sole mesh user and undoes them", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds.find(
      (id) => added.data.objects[id]?.type === "mesh",
    );
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const material = added.data.materials[DEFAULT_MATERIAL_ID];
    expect(material).toBeDefined();
    if (material === undefined) {
      return;
    }
    resetStores(added.data);
    const applied = commitInspectorMaterialFields(objectId, {
      ...material,
      color: "#112233",
    });
    expect(applied.ok).toBe(true);
    expect(
      useSceneStore.getState().document.materials[DEFAULT_MATERIAL_ID]?.color,
    ).toBe("#112233");
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(
      useSceneStore.getState().document.materials[DEFAULT_MATERIAL_ID]?.color,
    ).toBe(material.color);
  });

  it("clones shared material when one mesh is edited", () => {
    const withCube = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    const withCylinder = addPrimitiveToScene(withCube.data, "cylinder");
    expect(withCylinder.ok).toBe(true);
    if (!withCylinder.ok) {
      return;
    }
    const cylinderId = withCylinder.data.rootIds.find((id) => {
      const object = withCylinder.data.objects[id];
      return object?.type === "mesh" && object.geometry.type === "cylinder";
    });
    expect(cylinderId).toBeDefined();
    if (cylinderId === undefined) {
      return;
    }
    const defaultColor =
      withCylinder.data.materials[DEFAULT_MATERIAL_ID]?.color;
    expect(defaultColor).toBeDefined();
    if (defaultColor === undefined) {
      return;
    }
    const material = withCylinder.data.materials[DEFAULT_MATERIAL_ID];
    expect(material).toBeDefined();
    if (material === undefined) {
      return;
    }
    resetStores(withCylinder.data);
    const applied = commitInspectorMaterialFields(cylinderId, {
      ...material,
      color: "#ec9393",
    });
    expect(applied.ok).toBe(true);
    const next = useSceneStore.getState().document;
    expect(next.materials[DEFAULT_MATERIAL_ID]?.color).toBe(defaultColor);
    const cylinderObject = next.objects[cylinderId];
    expect(cylinderObject?.type).toBe("mesh");
    if (cylinderObject?.type !== "mesh") {
      return;
    }
    const assignedId = cylinderObject.materialId;
    expect(assignedId).not.toBe(DEFAULT_MATERIAL_ID);
    expect(next.materials[assignedId]?.color).toBe("#ec9393");
  });

  it("commits scene background and undoes it", () => {
    const document = createDefaultScene();
    const before = document.settings.backgroundColor;
    resetStores(document);
    const applied = commitInspectorBackground("#aabbcc");
    expect(applied.ok).toBe(true);
    expect(useSceneStore.getState().document.settings.backgroundColor).toBe(
      "#aabbcc",
    );
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.settings.backgroundColor).toBe(
      before,
    );
  });

  it("resyncs the editor camera when the active document camera changes", () => {
    const document = createDefaultScene();
    const cameraId = document.activeCameraId;
    const camera = document.cameras[cameraId];
    expect(camera).toBeDefined();
    if (camera === undefined) {
      return;
    }
    const epochBefore = useSceneStore.getState().editorCameraEpoch;
    resetStores(document);
    const applied = commitInspectorCamera({
      ...camera,
      fov: camera.fov + 15,
    });
    expect(applied.ok).toBe(true);
    expect(useSceneStore.getState().editorCameraEpoch).toBe(epochBefore + 1);
  });

  it("commits light position and undoes it", () => {
    const document = createDefaultScene();
    const lightId = Object.keys(document.lights).find((id) => {
      const light = document.lights[id];
      return light !== undefined && "position" in light;
    });
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    const light = document.lights[lightId];
    expect(light).toBeDefined();
    if (light === undefined || !("position" in light)) {
      return;
    }
    resetStores(document);
    const moved = {
      ...light,
      position: {
        x: light.position.x + 1,
        y: light.position.y,
        z: light.position.z - 2,
      },
    };
    const applied = commitInspectorLight(moved);
    expect(applied.ok).toBe(true);
    const stored = useSceneStore.getState().document.lights[lightId];
    if (stored !== undefined && "position" in stored) {
      expect(stored.position).toEqual(moved.position);
    }
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    const restored = useSceneStore.getState().document.lights[lightId];
    if (restored !== undefined && "position" in restored) {
      expect(restored.position).toEqual(light.position);
    }
  });

  it("commits light intensity and undoes it", () => {
    const document = createDefaultScene();
    const lightId = Object.keys(document.lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    const light = document.lights[lightId];
    expect(light).toBeDefined();
    if (light === undefined) {
      return;
    }
    resetStores(document);
    const applied = commitInspectorLight({ ...light, intensity: light.intensity + 2 });
    expect(applied.ok).toBe(true);
    expect(useSceneStore.getState().document.lights[lightId]?.intensity).toBe(
      light.intensity + 2,
    );
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.lights[lightId]?.intensity).toBe(
      light.intensity,
    );
  });
});