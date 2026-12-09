import { createSetSceneNameCommand } from "@motionforge/editor";
import type { SceneDocument } from "@motionforge/schema";
import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import { executeSceneCommand } from "./scene-command-executor";

export function renameSceneFromUi(
  document: SceneDocument,
  name: string,
): CoreResult<SceneDocument> {
  const draft = createSetSceneNameCommand(document, name);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}