import { createEmptyScene } from "@motionforge/schema";
import { describe, expect, it, vi } from "vitest";
import { MOTIONFORGE_EXPORT_PATH } from "../constants/motionforge-export";
import { runSceneExport } from "./run-scene-export";

describe("runSceneExport", () => {
  it("downloads a zip when the dev export endpoint succeeds", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "Content-Type": "application/zip" },
      }),
    );
    const appendChild = vi
      .spyOn(document.body, "appendChild")
      .mockImplementation((node) => node);
    const remove = vi.spyOn(HTMLElement.prototype, "remove").mockImplementation(() => undefined);

    const result = await runSceneExport(createEmptyScene({ name: "export" }));
    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      MOTIONFORGE_EXPORT_PATH,
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
    fetchMock.mockRestore();
    appendChild.mockRestore();
    remove.mockRestore();
  });
});