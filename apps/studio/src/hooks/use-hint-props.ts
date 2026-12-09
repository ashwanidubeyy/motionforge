import { useInstructionHint } from "./use-instruction-hint";

export function useHintProps(hint: string | undefined): { title?: string } {
  const resolved = useInstructionHint(hint ?? "");
  if (resolved === undefined) {
    return {};
  }
  return { title: resolved };
}