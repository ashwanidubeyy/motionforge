import userEvent from "@testing-library/user-event";
import { render, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { useViewportStore } from "../stores/viewport-store";
import { TransformModeToolbar } from "./TransformModeToolbar";

describe("TransformModeToolbar", () => {
  beforeEach(() => {
    useViewportStore.setState({
      transformMode: "translate",
      setTransformMode: useViewportStore.getState().setTransformMode,
    });
  });

  it("toggles aria-pressed for the active mode button", async () => {
    const user = userEvent.setup();
    const view = render(<TransformModeToolbar />);
    const queries = within(view.container);
    const rotate = queries.getByRole("button", { name: UI.toolbar.rotate });
    expect(
      queries.getByRole("button", { name: UI.toolbar.translate }),
    ).toHaveAttribute("aria-pressed", "true");
    await user.click(rotate);
    expect(rotate).toHaveAttribute("aria-pressed", "true");
    expect(
      queries.getByRole("button", { name: UI.toolbar.translate }),
    ).toHaveAttribute("aria-pressed", "false");
  });
});