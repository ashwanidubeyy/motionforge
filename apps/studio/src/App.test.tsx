import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { UI } from "./constants/ui";

describe("Studio shell", () => {
  it("renders top bar, panel placeholders, and viewport empty state", () => {
    render(<App />);

    expect(screen.getByRole("banner")).toHaveTextContent(UI.appName);
    expect(screen.getByLabelText(UI.panels.hierarchy)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.panels.viewport)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.panels.inspector)).toBeInTheDocument();
    expect(screen.getByLabelText(UI.panels.timeline)).toBeInTheDocument();
    expect(screen.getByText(UI.viewportEmpty)).toBeInTheDocument();
    expect(screen.getAllByText(UI.panels.hierarchy).length).toBeGreaterThan(0);
  });
});