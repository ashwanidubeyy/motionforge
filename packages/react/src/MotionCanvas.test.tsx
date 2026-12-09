import { createEmptyScene } from "@motionforge/schema";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MOTION_CANVAS_ROOT_ATTR } from "./motion-canvas-layout.js";
import { MotionCanvas } from "./MotionCanvas.js";

vi.mock("./load-scene-document.js", () => ({
  loadSceneDocument: vi.fn((scene: unknown) => {
    if (scene === "{bad") {
      return Promise.resolve({
        ok: false as const,
        errors: [{ path: "json", message: "Invalid JSON" }],
      });
    }
    const document = createEmptyScene({ name: "test" });
    return Promise.resolve({ ok: true as const, document });
  }),
}));

vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="r3f-canvas">{children}</div>
  ),
  useFrame: () => undefined,
  useThree: () => ({
    invalidate: vi.fn(),
    gl: {},
    size: { width: 640, height: 480 },
    setFrameloop: vi.fn(),
  }),
}));

vi.mock("@motionforge/runtime", async () => {
  const actual = await vi.importActual<typeof import("@motionforge/runtime")>(
    "@motionforge/runtime",
  );
  return {
    ...actual,
    createMotionForgeApp: () => ({
      attachRenderHost: () => Promise.resolve(),
      loadDocument: () => Promise.resolve(true),
      dispose: () => undefined,
      getHandle: () => ({
        scene: { type: "Scene" },
      }),
      tick: () => undefined,
      resize: vi.fn(),
      handlePointerEvent: () => undefined,
    }),
  };
});

describe("MotionCanvas", () => {
  it("renders loading state then canvas for a document", async () => {
    const { container } = render(
      <MotionCanvas scene={createEmptyScene({ name: "test" })} className="mf-canvas" />,
    );
    expect(
      container.querySelector(`[${MOTION_CANVAS_ROOT_ATTR}]`),
    ).not.toBeNull();
    await waitFor(() => {
      expect(screen.getByTestId("r3f-canvas")).toBeTruthy();
    });
  });

  it("applies full-size root layout when responsive", async () => {
    const { container } = render(
      <MotionCanvas scene={createEmptyScene({ name: "test" })} responsive />,
    );
    await waitFor(() => {
      const root = container.querySelector(`[${MOTION_CANVAS_ROOT_ATTR}]`);
      expect(root).not.toBeNull();
      const style = (root as HTMLElement).style;
      expect(style.width).toBe("100%");
      expect(style.height).toBe("100%");
    });
  });

  it("invokes onError for invalid json string", async () => {
    const onError = vi.fn();
    render(<MotionCanvas scene="{bad" onError={onError} />);
    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
    });
  });
});