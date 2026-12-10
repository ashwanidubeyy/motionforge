import {
  applyDocumentEnvironment,
  applyRendererPresentation,
  createSceneEnvironmentState,
  disposeSceneEnvironmentState,
  readShadowsEnabled,
  resolveSceneDocumentBaseUrl,
  type SceneEnvironmentState,
} from "@motionforge/runtime";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  restoreUploadedTexturesForDocument,
  studioResolveAssetUri,
} from "../assets/uploaded-texture-registry";
import { useSceneStore } from "../stores/scene-store";
import { getActiveSceneHandle } from "./scene-bridge-registry";

export function ViewportPresentationSync() {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const document = useSceneStore((state) => state.document);
  const environmentStateRef = useRef<SceneEnvironmentState | null>(null);

  useEffect(() => {
    applyRendererPresentation(gl, document.settings);
    invalidate();
  }, [document.settings, gl, invalidate]);

  useEffect(() => {
    const enabled = readShadowsEnabled(document.settings);
    const handle = getActiveSceneHandle();
    handle?.applyShadowSettings(enabled);
    invalidate();
  }, [document.settings.shadows, invalidate]);

  useEffect(() => {
    if (environmentStateRef.current === null) {
      environmentStateRef.current = createSceneEnvironmentState(gl);
    }
    const state = environmentStateRef.current;
    const handle = getActiveSceneHandle();
    if (handle === null) {
      return;
    }
    restoreUploadedTexturesForDocument(document);
    void applyDocumentEnvironment(
      handle.scene,
      document,
      state,
      (doc, assetId, baseUrl) => studioResolveAssetUri(doc, assetId, baseUrl),
      resolveSceneDocumentBaseUrl(document),
    ).then(() => {
      invalidate();
    });
    return () => undefined;
  }, [
    document,
    document.settings.environment,
    document.assetManifest,
    gl,
    invalidate,
  ]);

  useEffect(() => {
    return () => {
      if (environmentStateRef.current !== null) {
        disposeSceneEnvironmentState(environmentStateRef.current);
        environmentStateRef.current = null;
      }
    };
  }, []);

  return null;
}