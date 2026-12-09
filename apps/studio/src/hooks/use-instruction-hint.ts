import { useUiInstructionsStore } from "../stores/ui-instructions-store";

export function useInstructionHint(hint: string): string | undefined {
  const enabled = useUiInstructionsStore((state) => state.enabled);
  if (!enabled || hint.length === 0) {
    return undefined;
  }
  return hint;
}