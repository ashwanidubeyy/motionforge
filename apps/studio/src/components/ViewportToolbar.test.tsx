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
  it("exposes add buttons by accessible name", () => {
    render(<ViewportToolbar />);
    expect(
      screen.getByRole("button", { name: UI.toolbar.addSphere }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: UI.toolbar.addCube }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: UI.toolbar.addPlane }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: UI.toolbar.addCylinder }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: UI.toolbar.addTorus }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: UI.toolbar.addPointLight }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: UI.toolbar.addSpotLight }),
    ).toBeInTheDocument();
  });

  it("calls the create action once per button click", async () => {
    const user = userEvent.setup();
    const { container } = render(<ViewportToolbar />);
    await user.click(
      within(container).getByRole("button", { name: UI.toolbar.addSphere }),
    );
    expect(addPrimitiveFromToolbar).toHaveBeenCalledWith("sphere");
    await user.click(
      within(container).getByRole("button", { name: UI.toolbar.addCylinder }),
    );
    expect(addPrimitiveFromToolbar).toHaveBeenCalledWith("cylinder");
    await user.click(
      within(container).getByRole("button", { name: UI.toolbar.addPointLight }),
    );
    expect(addLightFromToolbar).toHaveBeenCalledWith("point");
  });
});