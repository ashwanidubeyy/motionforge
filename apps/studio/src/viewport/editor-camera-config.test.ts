import { createDefaultScene, setCameraFov } from "@motionforge/core";
import { describe, expect, it } from "vitest";
import { resolveEditorCameraConfig } from "./editor-camera-config";

describe("resolveEditorCameraConfig", () => {
  it("keeps the editor camera snapshot until the document-replace epoch changes", () => {
    const document = createDefaultScene();
    const first = resolveEditorCameraConfig(0, document, null);
    const edited = setCameraFov(document, document.activeCameraId, 80);
    expect(edited.ok).toBe(true);
    if (!edited.ok) {
      return;
    }
    const held = resolveEditorCameraConfig(0, edited.data, first);
    expect(held).toBe(first);
    expect(held.config.fov).not.toBe(80);
    const replaced = resolveEditorCameraConfig(1, edited.data, held);
    expect(replaced).not.toBe(first);
    expect(replaced.config.fov).toBe(80);
    expect(replaced.config.position).toEqual([
      edited.data.cameras[edited.data.activeCameraId]?.position.x,
      edited.data.cameras[edited.data.activeCameraId]?.position.y,
      edited.data.cameras[edited.data.activeCameraId]?.position.z,
    ]);
  });
});
