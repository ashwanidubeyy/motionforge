import type { PrimitiveKind, ToolbarLightKind } from "@motionforge/core";
import { addLightFromToolbar } from "../actions/create-light";
import { addPrimitiveFromToolbar } from "../actions/create-primitive";
import { UI } from "../constants/ui";
import { ToolbarDropdown, ToolbarDropdownItem } from "./ToolbarDropdown";

const toolbarButtonClass =
  "rounded-md border border-editor-border bg-editor-chrome px-3 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus";

export function AddObjectMenu() {
  const addPrimitive = (kind: PrimitiveKind): void => {
    addPrimitiveFromToolbar(kind);
  };
  const addLight = (kind: ToolbarLightKind): void => {
    addLightFromToolbar(kind);
  };

  return (
    <ToolbarDropdown
      label={UI.toolbar.addMenu}
      triggerHint={UI.tips.toolbar.addMenu}
      triggerClassName={toolbarButtonClass}
    >
      <ToolbarDropdownItem
        label={UI.toolbar.addSphere}
        hint={UI.tips.toolbar.addSphere}
        onSelect={() => {
          addPrimitive("sphere");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addCube}
        hint={UI.tips.toolbar.addCube}
        onSelect={() => {
          addPrimitive("cube");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addPlane}
        hint={UI.tips.toolbar.addPlane}
        onSelect={() => {
          addPrimitive("plane");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addCylinder}
        hint={UI.tips.toolbar.addCylinder}
        onSelect={() => {
          addPrimitive("cylinder");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addTorus}
        hint={UI.tips.toolbar.addTorus}
        onSelect={() => {
          addPrimitive("torus");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addCone}
        hint={UI.tips.toolbar.addCone}
        onSelect={() => {
          addPrimitive("cone");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addCapsule}
        hint={UI.tips.toolbar.addCapsule}
        onSelect={() => {
          addPrimitive("capsule");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addPointLight}
        hint={UI.tips.toolbar.addPointLight}
        onSelect={() => {
          addLight("point");
        }}
      />
      <ToolbarDropdownItem
        label={UI.toolbar.addSpotLight}
        hint={UI.tips.toolbar.addSpotLight}
        onSelect={() => {
          addLight("spot");
        }}
      />
    </ToolbarDropdown>
  );
}