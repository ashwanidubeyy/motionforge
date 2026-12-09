import { useEffect, useId, useRef, useState } from "react";
import {
  beginSceneTransaction,
  commitSceneTransaction,
  rollbackSceneTransaction,
} from "../../actions/scene-command-executor";
import { useHintProps } from "../../hooks/use-hint-props";

type InspectorRangeFieldProps = {
  label: string;
  hint?: string;
  documentValue: number;
  min: number;
  max: number;
  step: number;
  transactionLabel: string;
  onApply: (value: number) => void;
};

export function InspectorRangeField({
  label,
  hint,
  documentValue,
  min,
  max,
  step,
  transactionLabel,
  onApply,
}: InspectorRangeFieldProps) {
  const inputId = useId();
  const hintProps = useHintProps(hint);
  const draggingRef = useRef(false);
  const [preview, setPreview] = useState<number | null>(null);

  useEffect(() => {
    if (!draggingRef.current) {
      setPreview(null);
    }
  }, [documentValue]);

  const finishDrag = () => {
    if (!draggingRef.current) {
      return;
    }
    draggingRef.current = false;
    commitSceneTransaction();
    setPreview(null);
  };

  const cancelDrag = () => {
    if (!draggingRef.current) {
      return;
    }
    draggingRef.current = false;
    rollbackSceneTransaction();
    setPreview(null);
  };

  const startDrag = () => {
    if (draggingRef.current) {
      return;
    }
    const opened = beginSceneTransaction(transactionLabel);
    if (!opened.ok) {
      return;
    }
    draggingRef.current = true;
  };

  return (
    <label
      htmlFor={inputId}
      className="grid grid-cols-[minmax(0,5rem)_1fr] items-center gap-2 text-xs"
      {...hintProps}
    >
      <span className="truncate text-editor-muted" {...hintProps}>
        {label}
      </span>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        className="w-full accent-editor-focus"
        {...hintProps}
        value={preview ?? documentValue}
        onPointerDown={startDrag}
        onPointerUp={finishDrag}
        onPointerCancel={cancelDrag}
        onChange={(event) => {
          const value = Number(event.target.value);
          setPreview(value);
          if (draggingRef.current) {
            onApply(value);
          }
        }}
      />
    </label>
  );
}