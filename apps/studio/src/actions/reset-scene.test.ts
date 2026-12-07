import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSceneStore } from "../stores/scene-store";
import { resetSceneWithConfirmation } from "./reset-scene";

beforeEach(() => {
  useSceneStore.setState({
    document: createDefaultScene(),
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
});

describe("resetSceneWithConfirmation", () => {
  it("does not reset when confirm is cancelled", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    useSceneStore.setState({ document: added.data });
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const changed = resetSceneWithConfirmation(added.data);
    expect(changed).toBe(false);
    expect(useSceneStore.getState().document.rootIds.length).toBe(1);
  });

  it("resets without confirm when the scene is empty", () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    const changed = resetSceneWithConfirmation(createDefaultScene());
    expect(changed).toBe(true);
    expect(confirmSpy).not.toHaveBeenCalled();
  });
});