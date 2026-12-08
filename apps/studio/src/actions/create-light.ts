import {
  createLightObject,
  type CoreResult,
  type ToolbarLightKind,
} from "@motionforge/core";
import { createAddLightCommand } from "@motionforge/editor";
import type { SceneDocument } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import { executeSceneCommand } from "./scene-command-executor";

export function addLightFromToolbar(
  kind: ToolbarLightKind,
): CoreResult<SceneDocument> {
  const current = useSceneStore.getState().document;
  const light = createLightObject(kind);
  const draft = createAddLightCommand(current, light);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}