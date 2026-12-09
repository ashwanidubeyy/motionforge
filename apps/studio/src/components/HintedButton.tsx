import type { ButtonHTMLAttributes } from "react";
import { useInstructionHint } from "../hooks/use-instruction-hint";

type HintedButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  hint: string;
};

export function HintedButton({
  hint,
  title,
  ...props
}: HintedButtonProps) {
  const resolved = useInstructionHint(hint);
  return <button {...props} title={resolved ?? title} />;
}