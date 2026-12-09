import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UI } from "../constants/ui";
import { ViewportToolbar } from "./ViewportToolbar";

vi.mock("../actions/create-primitive", () => ({
  addPrimitiveFromToolbar: vi.fn(),
}));

vi.mock("../actions/create-light", () => ({
  addLightFromToolbar: vi.fn(),
}));

import { addLightFromToolbar } from "../actions/create-light";
import { addPrimitiveFromToolbar } from "../actions/create-primitive";

describe("ViewportToolbar", () => {
  it("exposes add actions through the add menu", async () => {
    const user = userEvent.setup();
    const { container } = render(<ViewportToolbar />);
    const summary = screen.getByText(UI.toolbar.addMenu);
    await user.click(summary);
    const menu = within(container);
    expect(menu.getByText(UI.toolbar.addSphere)).toBeInTheDocument();
    expect(menu.getByText(UI.toolbar.addCube)).toBeInTheDocument();
    expect(menu.getByText(UI.toolbar.addPlane)).toBeInTheDocument();
    expect(menu.getByText(UI.toolbar.addCylinder)).toBeInTheDocument();
    expect(menu.getByText(UI.toolbar.addTorus)).toBeInTheDocument();
    expect(menu.getByText(UI.toolbar.addPointLight)).toBeInTheDocument();
    expect(menu.getByText(UI.toolbar.addSpotLight)).toBeInTheDocument();
  });

  it("calls the create action once per menu choice", async () => {
    const user = userEvent.setup();
    const { container } = render(<ViewportToolbar />);
    await user.click(screen.getByText(UI.toolbar.addMenu));
    await user.click(
      within(container).getByRole("button", { name: UI.toolbar.addSphere }),
    );
    expect(addPrimitiveFromToolbar).toHaveBeenCalledWith("sphere");
    await user.click(screen.getByText(UI.toolbar.addMenu));
    await user.click(
      within(container).getByRole("button", { name: UI.toolbar.addCylinder }),
    );
    expect(addPrimitiveFromToolbar).toHaveBeenCalledWith("cylinder");
    await user.click(screen.getByText(UI.toolbar.addMenu));
    await user.click(
      within(container).getByRole("button", { name: UI.toolbar.addPointLight }),
    );
    expect(addLightFromToolbar).toHaveBeenCalledWith("point");
  });
});