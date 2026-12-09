import type { AlignAxis, AlignMode } from "../alignment/align-math";
import {
  alignHierarchyObjects,
  distributeHierarchyObjects,
} from "../actions/align-distribute";
import { reportSceneActionError } from "../actions/report-scene-action-error";
import { UI } from "../constants/ui";
import { ToolbarDropdown, ToolbarDropdownItem } from "./ToolbarDropdown";

const triggerClass =
  "rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text enabled:hover:bg-editor-chrome/80 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus";

export function HierarchyAlignMenu({
  objectIds,
  disabled,
}: {
  objectIds: string[];
  disabled: boolean;
}) {
  const align = (axis: AlignAxis, mode: AlignMode): void => {
    reportSceneActionError(alignHierarchyObjects(objectIds, axis, mode));
  };
  const distribute = (axis: AlignAxis): void => {
    reportSceneActionError(distributeHierarchyObjects(objectIds, axis));
  };

  return (
    <ToolbarDropdown
      label={UI.hierarchy.alignMenu}
      triggerHint={UI.tips.hierarchy.alignMenu}
      triggerClassName={triggerClass}
      panelClassName="min-w-44"
      align="left"
      detailsClassName={disabled ? "pointer-events-none opacity-40" : "relative"}
    >
      <ToolbarDropdownItem
        label={UI.hierarchy.alignXMin}
        hint={UI.tips.hierarchy.alignXMin}
        onSelect={() => {
          align("x", "min");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignXCenter}
        hint={UI.tips.hierarchy.alignXCenter}
        onSelect={() => {
          align("x", "center");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignXMax}
        hint={UI.tips.hierarchy.alignXMax}
        onSelect={() => {
          align("x", "max");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignYMin}
        hint={UI.tips.hierarchy.alignYMin}
        onSelect={() => {
          align("y", "min");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignYCenter}
        hint={UI.tips.hierarchy.alignYCenter}
        onSelect={() => {
          align("y", "center");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignYMax}
        hint={UI.tips.hierarchy.alignYMax}
        onSelect={() => {
          align("y", "max");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignZMin}
        hint={UI.tips.hierarchy.alignZMin}
        onSelect={() => {
          align("z", "min");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignZCenter}
        hint={UI.tips.hierarchy.alignZCenter}
        onSelect={() => {
          align("z", "center");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.alignZMax}
        hint={UI.tips.hierarchy.alignZMax}
        onSelect={() => {
          align("z", "max");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.distributeX}
        hint={UI.tips.hierarchy.distributeX}
        onSelect={() => {
          distribute("x");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.distributeY}
        hint={UI.tips.hierarchy.distributeY}
        onSelect={() => {
          distribute("y");
        }}
      />
      <ToolbarDropdownItem
        label={UI.hierarchy.distributeZ}
        hint={UI.tips.hierarchy.distributeZ}
        onSelect={() => {
          distribute("z");
        }}
      />
    </ToolbarDropdown>
  );
}