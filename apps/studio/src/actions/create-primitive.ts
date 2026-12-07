import {
  addObjectToScene,
  createPrimitiveObject,
  type CoreResult,
  type PrimitiveKind,
} from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import { allocatePrimitiveName } from "./primitive-naming";
import { defaultTransformForPrimitive } from "./primitive-placement";

export function createPrimitiveInDocument(
  document: SceneDocument,
  kind: PrimitiveKind,
): CoreResult<SceneDocument> {
  const name = allocatePrimitiveName(document, kind);
  const transform = defaultTransformForPrimitive(kind);
  const object = createPrimitiveObject(kind, { name, transform });
  return addObjectToScene(document, object);
}

export function addPrimitiveFromToolbar(kind: PrimitiveKind): CoreResult<SceneDocument> {
  const current = useSceneStore.getState().document;
  const result = createPrimitiveInDocument(current, kind);
  if (result.ok) {
    useSceneStore.getState().setDocument(result.data);
  }
  return result;
}