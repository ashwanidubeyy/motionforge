import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createAddInteractionCommand } from "@motionforge/editor";
import { createEmptyScene } from "@motionforge/schema";
import { executeSceneCommand } from "../actions/scene-command-executor";
import { InteractionsPanel } from "./InteractionsPanel";
import { useSceneStore } from "../stores/scene-store";
import { useHistoryStore } from "../stores/history-store";

describe("InteractionsPanel", () => {
  it("adds a rule without leaving interaction preview document unchanged on mount", () => {
    const document = createEmptyScene({ name: "panel" });
    useSceneStore.setState({ document });
    useHistoryStore.getState().resetHistory(document);
    render(<InteractionsPanel />);
    expect(screen.getByText("No interaction rules yet.")).toBeInTheDocument();
  });

  it("commits add interaction through scene command executor", () => {
    const document = createEmptyScene({ name: "panel-add" });
    const clipId = crypto.randomUUID();
    document.animations.clips[clipId] = {
      id: clipId,
      name: "Clip",
      duration: 1,
      loop: "none",
      tracks: {},
    };
    document.animations.clipOrder = [clipId];
    const objectId = crypto.randomUUID();
    const materialId = Object.keys(document.materials)[0];
    if (materialId === undefined) {
      throw new Error("missing material");
    }
    document.objects[objectId] = {
      id: objectId,
      name: "Cube",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId,
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = [objectId];
    useSceneStore.setState({ document });
    useHistoryStore.getState().resetHistory(document);
    render(<InteractionsPanel />);
    const draft = createAddInteractionCommand(document, {
      id: crypto.randomUUID(),
      name: "Test rule",
      enabled: true,
      trigger: { kind: "click", targetObjectId: objectId },
      actions: [{ kind: "playClip", clipId }],
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const committed = executeSceneCommand(draft.data);
    expect(committed.ok).toBe(true);
    expect(useSceneStore.getState().document.interactions.ruleOrder.length).toBe(
      1,
    );
  });
});