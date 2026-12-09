import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { useUiInstructionsStore } from "../stores/ui-instructions-store";
import { UiInstructionsToggle } from "./UiInstructionsToggle";

beforeEach(() => {
  useUiInstructionsStore.setState({ enabled: true });
});

describe("UiInstructionsToggle", () => {
  it("toggles tips on and off", async () => {
    const user = userEvent.setup();
    render(<UiInstructionsToggle />);
    expect(
      screen.getByRole("button", { name: UI.topBar.instructionsOn }),
    ).toHaveAttribute("aria-pressed", "true");
    await user.click(
      screen.getByRole("button", { name: UI.topBar.instructionsOn }),
    );
    expect(
      screen.getByRole("button", { name: UI.topBar.instructionsOff }),
    ).toHaveAttribute("aria-pressed", "false");
  });
});