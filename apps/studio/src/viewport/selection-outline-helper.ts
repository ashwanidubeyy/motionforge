import { BoxHelper, Color, type Material, type Object3D } from "three";
import { safeUpdateBoxHelper } from "./selection-outline-math";

function disposeLineMaterial(material: Material | Material[]): void {
  if (Array.isArray(material)) {
    for (const entry of material) {
      entry.dispose();
    }
    return;
  }
  material.dispose();
}

export type SelectionOutlineHandle = {
  update: () => "updated" | "skipped";
  dispose: () => void;
};

export function attachSelectionOutline(
  parent: Object3D,
  target: Object3D,
  colorCss: string,
): SelectionOutlineHandle {
  const helper = new BoxHelper(target, new Color(colorCss).getHex());
  parent.add(helper);
  safeUpdateBoxHelper(helper, target);

  return {
    update: () => {
      const result = safeUpdateBoxHelper(helper, target);
      return result.kind === "updated" ? "updated" : "skipped";
    },
    dispose: () => {
      helper.geometry.dispose();
      disposeLineMaterial(helper.material);
      parent.remove(helper);
    },
  };
}
