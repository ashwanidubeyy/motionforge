import { createDefaultScene, serializeScene } from "@motionforge/core";
import type { SceneDocument, SceneLight } from "@motionforge/schema";
import { buildScene } from "@motionforge/runtime";
import { Mesh, Scene } from "three";
import { describe, expect, it, vi } from "vitest";
import {
  EDITOR_LIGHT_HELPER_ROOT_NAME,
  EDITOR_ONLY_USER_DATA_KEY,
  createEditorLightHelperGroup,
  disposeEditorLightHelperGroup,
  editorLightHelperBasicMaterial,
  editorLightHelperName,
  lightSelectionFromObject,
} from "./editor-light-helpers";

function documentWithPointLight(): SceneDocument {
  const document = createDefaultScene();
  const id = "light-point-helper";
  const point: SceneLight = {
    id,
    type: "point",
    color: "#ffffff",
    intensity: 1,
    position: { x: 2, y: 3, z: 4 },
    distance: 0,
    decay: 2,
  };
  return {
    ...document,
    lights: {
      ...document.lights,
      [id]: point,
    },
  };
}

describe("editor light helpers", () => {
  it("colors helper meshes from the document light color", () => {
    const document = documentWithPointLight();
    const pointLight = document.lights["light-point-helper"];
    expect(pointLight).toBeDefined();
    if (pointLight === undefined) {
      return;
    }
    document.lights["light-point-helper"] = {
      ...pointLight,
      color: "#eb0000",
    };
    const group = createEditorLightHelperGroup(document.lights);
    const point = group.getObjectByName(
      editorLightHelperName("light-point-helper"),
    );
    expect(point).toBeInstanceOf(Mesh);
    if (!(point instanceof Mesh)) {
      disposeEditorLightHelperGroup(group);
      return;
    }
    expect(editorLightHelperBasicMaterial(point).color.getHexString()).toBe(
      "eb0000",
    );
    disposeEditorLightHelperGroup(group);
  });

  it("reads a light selection from a helper mesh", () => {
    const document = createDefaultScene();
    const group = createEditorLightHelperGroup(document.lights);
    const directional = Object.values(document.lights).find(
      (light) => light.type === "directional",
    );
    expect(directional).toBeDefined();
    if (directional === undefined) {
      disposeEditorLightHelperGroup(group);
      return;
    }
    const mesh = group.getObjectByName(editorLightHelperName(directional.id));
    expect(mesh).toBeInstanceOf(Mesh);
    if (mesh === undefined) {
      disposeEditorLightHelperGroup(group);
      return;
    }
    expect(lightSelectionFromObject(mesh)).toEqual({
      kind: "light",
      id: directional.id,
    });
    disposeEditorLightHelperGroup(group);
  });

  it("stays outside the document scene and serialized JSON", () => {
    const document = documentWithPointLight();
    const serializedBefore = serializeScene(document);
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const helpers = createEditorLightHelperGroup(document.lights);
    const editorRoot = new Scene();
    editorRoot.add(helpers);

    const ambient = Object.values(document.lights).find(
      (light) => light.type === "ambient",
    );
    expect(ambient).toBeDefined();
    if (ambient !== undefined) {
      expect(
        helpers.getObjectByName(editorLightHelperName(ambient.id)),
      ).toBeUndefined();
    }

    const point = helpers.getObjectByName(
      editorLightHelperName("light-point-helper"),
    );
    expect(point).toBeInstanceOf(Mesh);
    expect(point?.position.x).toBe(2);
    expect(point?.position.y).toBe(3);
    expect(point?.position.z).toBe(4);
    expect(point?.userData[EDITOR_ONLY_USER_DATA_KEY]).toBe(true);
    expect(helpers.parent).toBe(editorRoot);
    expect(built.data.scene.children.includes(helpers)).toBe(false);
    expect(
      built.data.scene.getObjectByName(EDITOR_LIGHT_HELPER_ROOT_NAME),
    ).toBeUndefined();

    let leaked = false;
    built.data.scene.traverse((object) => {
      if (object.userData[EDITOR_ONLY_USER_DATA_KEY] === true) {
        leaked = true;
      }
      if (object.name.startsWith("editor-light-helper")) {
        leaked = true;
      }
    });
    expect(leaked).toBe(false);

    const serializedAfter = serializeScene(document);
    expect(serializedBefore.ok).toBe(true);
    expect(serializedAfter.ok).toBe(true);
    if (!serializedBefore.ok || !serializedAfter.ok) {
      disposeEditorLightHelperGroup(helpers);
      built.data.dispose();
      return;
    }
    expect(serializedAfter.data).toBe(serializedBefore.data);
    expect(serializedAfter.data.includes("motionforgeEditorOnly")).toBe(false);
    expect(serializedAfter.data.includes("editor-light-helper")).toBe(false);
    expect(serializedAfter.data.includes(EDITOR_LIGHT_HELPER_ROOT_NAME)).toBe(
      false,
    );

    expect(point).toBeInstanceOf(Mesh);
    if (!(point instanceof Mesh)) {
      disposeEditorLightHelperGroup(helpers);
      built.data.dispose();
      return;
    }
    const geometryDispose = vi.spyOn(point.geometry, "dispose");
    disposeEditorLightHelperGroup(helpers);
    expect(helpers.children).toHaveLength(0);
    expect(geometryDispose).toHaveBeenCalled();
    built.data.dispose();
  });
});
