import { createDefaultScene, createLightObject } from "@motionforge/core";
import { validateSceneDocument } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { addLightFromToolbar } from "./create-light";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";

function resetStores(document = createDefaultScene()): void {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

describe("createLightObject", () => {
  it("builds point and spot lights that pass schema validation", () => {
    const point = createLightObject("point");
    expect(point.type).toBe("point");
    const spot = createLightObject("spot");
    expect(spot.type).toBe("spot");
    const document = createDefaultScene();
    document.lights[point.id] = point;
    document.lights[spot.id] = spot;
    expect(validateSceneDocument(document).ok).toBe(true);
  });
});

describe("addLightFromToolbar", () => {
  it("adds a point light through the command executor", () => {
    resetStores();
    const before = Object.keys(useSceneStore.getState().document.lights).length;
    const result = addLightFromToolbar("point");
    expect(result.ok).toBe(true);
    const lights = useSceneStore.getState().document.lights;
    expect(Object.keys(lights).length).toBe(before + 1);
    const added = Object.values(lights).find((light) => light.type === "point");
    expect(added?.type).toBe("point");
    expect(useHistoryStore.getState().canUndo()).toBe(true);
  });
});