import type { CoreError } from "@motionforge/core";

export function formatSceneErrors(errors: CoreError[]): string {
  return errors.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
}