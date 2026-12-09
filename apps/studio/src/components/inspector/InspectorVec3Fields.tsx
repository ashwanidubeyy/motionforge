import type { Vec3 } from "@motionforge/schema";
import { formatInspectorNumber, parseInspectorNumber } from "../../inspector/angle-units";
import {
  vec3GroupAxisHint,
  type Vec3HintGroup,
} from "../../inspector/field-hints";
import { useHintProps } from "../../hooks/use-hint-props";
import { InspectorNumberField } from "./InspectorNumberField";

type Axis = keyof Vec3;

export function InspectorVec3Fields({
  title,
  values,
  vec3Group,
  onCommitAxis,
}: {
  title: string;
  values: Vec3;
  vec3Group: Vec3HintGroup;
  onCommitAxis: (axis: Axis, value: number) => void;
}) {
  const groupHintProps = useHintProps(
    title.length > 0 ? `Edit ${title} per axis.` : undefined,
  );

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-editor-muted" {...groupHintProps}>
        {title}
      </p>
      {(["x", "y", "z"] as const).map((axis) => (
        <InspectorNumberField
          key={`${title}-${axis}`}
          label={axis.toUpperCase()}
          hint={vec3GroupAxisHint(vec3Group, axis)}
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