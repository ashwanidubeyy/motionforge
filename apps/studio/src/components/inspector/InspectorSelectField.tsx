import { useId } from "react";
import { useHintProps } from "../../hooks/use-hint-props";

type InspectorSelectFieldProps = {
  label: string;
  hint?: string;
  documentValue: string;
  options: { value: string; label: string }[];
  onCommit: (value: string) => void;
};

export function InspectorSelectField({
  label,
  hint,
  documentValue,
  options,
  onCommit,
}: InspectorSelectFieldProps) {
  const selectId = useId();
  const hintProps = useHintProps(hint);
  return (
    <label
      htmlFor={selectId}
      className="grid grid-cols-[minmax(0,5rem)_1fr] items-center gap-2 text-xs"
      {...hintProps}
    >
      <span className="truncate text-editor-muted" {...hintProps}>
        {label}
      </span>
      <select
        id={selectId}
        className="w-full rounded border border-editor-border bg-editor-chrome px-2 py-1 text-sm text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        {...hintProps}
        value={documentValue}
        onChange={(event) => {
          const value = event.target.value;
          if (value !== documentValue) {
            onCommit(value);
          }
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}