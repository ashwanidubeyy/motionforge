import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  beginSceneTransaction,
  commitSceneTransaction,
  rollbackSceneTransaction,
} from "../../actions/scene-command-executor";
import { hexColorsMatchDocument, normalizeHexColor } from "../../inspector/hex-color";
import { useHintProps } from "../../hooks/use-hint-props";

type InspectorHexFieldProps = {
  label: string;
  hint?: string;
  pickerHint?: string;
  documentValue: string;
  transactionLabel: string;
  onCommitText: (normalizedHex: string) => void;
  onApplyPicker: (normalizedHex: string) => void;
};

export function InspectorHexField({
  label,
  hint,
  pickerHint,
  documentValue,
  transactionLabel,
  onCommitText,
  onApplyPicker,
}: InspectorHexFieldProps) {
  const textId = useId();
  const pickerId = useId();
  const hintProps = useHintProps(hint);
  const pickerHintProps = useHintProps(pickerHint ?? hint);
  const focusedRef = useRef(false);
  const pickerSessionRef = useRef(false);
  const [text, setText] = useState(documentValue);

  const syncFromDocument = useCallback(() => {
    setText(documentValue);
  }, [documentValue]);

  useEffect(() => {
    if (!focusedRef.current) {
      syncFromDocument();
    }
  }, [syncFromDocument]);

  const tryCommitText = () => {
    const normalized = normalizeHexColor(text);
    if (normalized === null) {
      syncFromDocument();
      return;
    }
    if (hexColorsMatchDocument(normalized, documentValue)) {
      syncFromDocument();
      return;
    }
    onCommitText(normalized);
  };

  const finishPickerSession = () => {
    if (!pickerSessionRef.current) {
      return;
    }
    pickerSessionRef.current = false;
    const committed = commitSceneTransaction();
    if (!committed.ok) {
      rollbackSceneTransaction();
      syncFromDocument();
    }
  };

  const applyPickerValue = (raw: string, useTransaction: boolean) => {
    const normalized = normalizeHexColor(raw);
    if (normalized === null) {
      return;
    }
    setText(normalized);
    if (useTransaction) {
      if (!pickerSessionRef.current) {
        const opened = beginSceneTransaction(transactionLabel);
        if (!opened.ok) {
          onCommitText(normalized);
          return;
        }
        pickerSessionRef.current = true;
      }
      onApplyPicker(normalized);
      return;
    }
    onCommitText(normalized);
  };

  return (
    <div className="grid grid-cols-[minmax(0,5rem)_1fr] items-center gap-2 text-xs">
      <span className="truncate text-editor-muted" {...hintProps}>
        {label}
      </span>
      <div className="flex items-center gap-2">
        <input
          id={pickerId}
          type="color"
          className="h-8 w-10 shrink-0 cursor-pointer rounded border border-editor-border bg-editor-chrome p-0.5"
          value={documentValue}
          aria-label={label}
          {...pickerHintProps}
          onInput={(event) => {
            applyPickerValue(event.currentTarget.value, true);
          }}
          onChange={(event) => {
            applyPickerValue(event.currentTarget.value, true);
            finishPickerSession();
          }}
          onBlur={() => {
            finishPickerSession();
          }}
        />
        <input
          id={textId}
          type="text"
          className="min-w-0 flex-1 rounded border border-editor-border bg-editor-chrome px-2 py-1 text-sm text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
          {...hintProps}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onBlur={() => {
            focusedRef.current = false;
            tryCommitText();
          }}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
      </div>
    </div>
  );
}