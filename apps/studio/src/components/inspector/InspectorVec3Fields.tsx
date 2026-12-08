import type { Vec3 } from "@motionforge/schema";
import { formatInspectorNumber, parseInspectorNumber } from "../../inspector/angle-units";
import { InspectorNumberField } from "./InspectorNumberField";

type Axis = keyof Vec3;

export function InspectorVec3Fields({
  title,
  values,
  onCommitAxis,
}: {
  title: string;
  values: Vec3;
  onCommitAxis: (axis: Axis, value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-editor-muted">{title}</p>
      {(["x", "y", "z"] as const).map((axis) => (
        <InspectorNumberField
          key={`${title}-${axis}`}
          label={axis.toUpperCase()}
          documentValue={values[axis]}
          formatDocumentValue={formatInspectorNumber}
          parseInput={parseInspectorNumber}
          valuesMatchDocument={(parsed, docValue) => parsed === docValue}
          onCommit={(parsed) => {
            onCommitAxis(axis, parsed);
          }}
        />
      ))}
    </div>
  );
}