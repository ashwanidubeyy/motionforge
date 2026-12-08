import { createDefaultScene } from "@motionforge/core";
import { Mesh, Object3D } from "three";
import { describe, expect, it, beforeEach } from "vitest";
import { undoSceneEdit } from "../actions/scene-command-executor";
import { addLightFromToolbar } from "../actions/create-light";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { Vector3 } from "three";
import {
  averageScaleFactor,
  handleLightIntensityScaleDragEnd,
  handleLightPositionDragEnd,
  positionFromObject3D,
} from "./light-position-commit";

function resetStores(document = createDefaultScene()): void {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

describe("handleLightPositionDragEnd", () => {
  beforeEach(() => {
    resetStores();
  });

  it("commits a new light position and supports undo", () => {
    const beforeIds = new Set(
      Object.keys(useSceneStore.getState().document.lights),
    );
    const added = addLightFromToolbar("point");
    expect(added.ok).toBe(true);
    const point = Object.values(useSceneStore.getState().document.lights).find(
      (light) => light.type === "point" && !beforeIds.has(light.id),
    );
    expect(point).toBeDefined();
    if (point === undefined || !("position" in point)) {
      return;
    }
    const originalPosition = { ...point.position };
    const standIn = new Object3D();
    standIn.position.set(4, 2, -3);
    const result = handleLightPositionDragEnd({
      document: useSceneStore.getState().document,
      lightId: point.id,
      object3D: standIn,
    });
    expect(result.kind).toBe("applied");
    const updated = useSceneStore.getState().document.lights[point.id];
    if (updated?.type === "point") {
      expect(updated.position).toEqual({ x: 4, y: 2, z: -3 });
    }
    expect(undoSceneEdit().ok).toBe(true);
    const reverted = useSceneStore.getState().document.lights[point.id];
    if (reverted?.type === "point") {
      expect(reverted.position).toEqual(originalPosition);
    }
  });

  it("maps helper scale drag to light intensity", () => {
    const beforeIds = new Set(
      Object.keys(useSceneStore.getState().document.lights),
    );
    const added = addLightFromToolbar("point");
    expect(added.ok).toBe(true);
    const point = Object.values(useSceneStore.getState().document.lights).find(
      (light) => light.type === "point" && !beforeIds.has(light.id),
    );
    expect(point).toBeDefined();
    if (point === undefined) {
      return;
    }
    const baselineScale = new Vector3(1.4, 1.4, 1.4);
    const baselineIntensity = point.intensity;
    const standIn = new Object3D();
    standIn.scale.set(2.8, 2.8, 2.8);
    expect(averageScaleFactor(baselineScale, standIn.scale)).toBeCloseTo(2);
    const result = handleLightIntensityScaleDragEnd({
      document: useSceneStore.getState().document,
      lightId: point.id,
      object3D: standIn,
      baselineScale,
      baselineIntensity,
    });
    expect(result.kind).toBe("applied");
    expect(useSceneStore.getState().document.lights[point.id]?.intensity).toBe(
      baselineIntensity * 2,
    );
  });

  it("reads helper-local position from an object3D", () => {
    const mesh = new Mesh();
    mesh.position.set(1, 2, 3);
    expect(positionFromObject3D(mesh)).toEqual({ x: 1, y: 2, z: 3 });
  });
});