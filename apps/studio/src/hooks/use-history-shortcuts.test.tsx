import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, beforeEach } from "vitest";
import { addPrimitiveFromToolbar } from "../actions/create-primitive";
import { undoSceneEdit } from "../actions/scene-command-executor";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { useHistoryShortcuts } from "./use-history-shortcuts";

function resetStores(): void {
  const document = useSceneStore.getState().document;
  useHistoryStore.getState().resetHistory(document);
}

describe("useHistoryShortcuts", () => {
  beforeEach(() => {
    resetStores();
  });

  it("does not undo when focus is in an input", async () => {
    addPrimitiveFromToolbar("sphere");
    expect(useHistoryStore.getState().canUndo()).toBe(true);

    function Host(): null {
      useHistoryShortcuts();
      return null;
    }
    render(
      <div>
        <input data-testid="field" />
        <Host />
      </div>,
    );
    const user = userEvent.setup();
    const field = document.querySelector("[data-testid='field']");
    expect(field).not.toBeNull();
    if (field === null) {
      return;
    }
    await user.click(field);
    await user.keyboard("{Control>}z{/Control}");
    expect(useHistoryStore.getState().canUndo()).toBe(true);

    undoSceneEdit();
    expect(useHistoryStore.getState().canUndo()).toBe(false);
  });
});
