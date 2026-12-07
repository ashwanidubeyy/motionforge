import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { UI } from "./constants/ui";

describe("Studio shell", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders top bar, panel placeholders, and viewport region", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    render(<App />);

    expect(screen.getByRole("banner")).toHaveTextContent(UI.appName);
    expect(screen.getByLabelText(UI.panels.hierarchy)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.viewport.ariaLabel)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.panels.inspector)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.panels.timeline)).toBeInTheDocument();
    expect(screen.getByText(UI.viewport.webgl2Unavailable)).toBeInTheDocument();
    expect(screen.getByText(UI.hierarchy.empty)).toBeInTheDocument();
    expect(screen.getAllByText(UI.panels.hierarchy).length).toBeGreaterThan(0);
  });
});