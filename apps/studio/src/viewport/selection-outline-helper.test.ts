import {
  BoxGeometry,
  BoxHelper,
  Group,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
} from "three";
import { describe, expect, it, vi } from "vitest";
import { attachSelectionOutline } from "./selection-outline-helper";

describe("attachSelectionOutline", () => {
  it("disposes helper geometry and material on dispose", () => {
    const parent = new Group();
    const mesh = new Mesh(
      new BoxGeometry(1, 1, 1),
      new MeshBasicMaterial(),
    );
    const handle = attachSelectionOutline(parent, mesh, "#5b9aff");
    const child = parent.children[0];
    expect(child).toBeInstanceOf(BoxHelper);
    if (!(child instanceof BoxHelper)) {
      return;
    }
    const helper = child;
    const geometryDispose = vi.spyOn(helper.geometry, "dispose");
    const material = helper.material;
    expect(material).toBeInstanceOf(LineBasicMaterial);
    if (!(material instanceof LineBasicMaterial)) {
      return;
    }
    const materialDispose = vi.spyOn(material, "dispose");
    handle.dispose();
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).toHaveBeenCalledTimes(1);
    expect(parent.children.length).toBe(0);
  });
});