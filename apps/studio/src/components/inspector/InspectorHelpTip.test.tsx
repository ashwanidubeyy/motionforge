import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../../constants/ui";
import { useUiInstructionsStore } from "../../stores/ui-instructions-store";
import { InspectorHelpTip } from "./InspectorHelpTip";

beforeEach(() => {
  useUiInstructionsStore.setState({ enabled: true });
});

describe("InspectorHelpTip", () => {
  it("closes when pointer down occurs outside the tip", () => {
    render(
      <div>
        <InspectorHelpTip text="Bloom strength help" />
        <button type="button">Outside</button>
      </div>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: UI.help.showTip }),
    );
    expect(screen.getByRole("tooltip")).toHaveTextContent("Bloom strength help");
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});