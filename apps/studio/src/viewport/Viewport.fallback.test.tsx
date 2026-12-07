import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UI } from "../constants/ui";
import { Viewport } from "./Viewport";

describe("Viewport WebGL fallback", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows an unavailable message and does not mount a canvas when WebGL2 is missing", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    const { container } = render(<Viewport />);

    expect(screen.getByText(UI.viewport.webgl2Unavailable)).toBeInTheDocument();
    expect(container.querySelector("canvas")).toBeNull();
  });
});