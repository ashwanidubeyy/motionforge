import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

type InspectorNumberFieldProps = {
  label: string;
  documentValue: number;
  formatDocumentValue: (value: number) => string;
  parseInput: (text: string) => number | null;
  valuesMatchDocument: (parsed: number, documentValue: number) => boolean;
  onCommit: (parsed: number) => void;
  disabled?: boolean;
};

export function InspectorNumberField({
  label,
  documentValue,
  formatDocumentValue,
  parseInput,
  valuesMatchDocument,
  onCommit,
  disabled = false,
}: InspectorNumberFieldProps) {
  const inputId = useId();
  const focusedRef = useRef(false);
  const [text, setText] = useState(() => formatDocumentValue(documentValue));

  const syncFromDocument = useCallback(() => {
    setText(formatDocumentValue(documentValue));
  }, [documentValue, formatDocumentValue]);

  useEffect(() => {
    if (!focusedRef.current) {
      syncFromDocument();
    }
  }, [syncFromDocument]);

  const tryCommit = () => {
    const formatted = formatDocumentValue(documentValue);
    if (text.trim() === formatted) {
      return;
    }
    const parsed = parseInput(text);
    if (parsed === null) {
      syncFromDocument();
      return;
    }
    if (valuesMatchDocument(parsed, documentValue)) {
      syncFromDocument();
      return;
    }
    onCommit(parsed);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  };

  return (
    <label
      htmlFor={inputId}
      className="grid grid-cols-[minmax(0,4.5rem)_1fr] items-center gap-2 text-xs"
    >
      <span className="truncate text-editor-muted">{label}</span>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        className="w-full rounded border border-editor-border bg-editor-chrome px-2 py-1 text-sm text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          tryCommit();
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled}
      />
    </label>
  );
}