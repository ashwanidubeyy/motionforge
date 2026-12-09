import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToolbarDropdown, ToolbarDropdownItem } from "./ToolbarDropdown";

describe("ToolbarDropdown", () => {
  it("closes when pointer down occurs outside the menu", () => {
    render(
      <div>
        <ToolbarDropdown label="Menu" triggerClassName="btn">
          <ToolbarDropdownItem label="Item" onSelect={() => {}} />
        </ToolbarDropdown>
        <button type="button">Outside</button>
      </div>,
    );
    const summary = screen.getByText("Menu");
    fireEvent.click(summary);
    const details = summary.parentElement;
    expect(details).toBeInstanceOf(HTMLDetailsElement);
    expect((details as HTMLDetailsElement).open).toBe(true);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect((details as HTMLDetailsElement).open).toBe(false);
  });
});