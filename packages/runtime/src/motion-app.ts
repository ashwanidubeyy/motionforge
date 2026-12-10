import { deserializeScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import type RAPIER from "@dimforge/rapier3d-compat";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WebGLRenderer } from "three";
import { buildScene } from "./scene-manager.js";
import type { SceneHandle } from "./scene-handle.js";
import {
  resolveSceneDocumentBaseUrl,
  SceneAssetHydrationController,
} from "./scene-asset-hydrator.js";
import {
  applyDocumentEnvironment,
  createSceneEnvironmentState,
  disposeSceneEnvironmentState,
  type SceneEnvironmentState,
} from "./scene-environment.js";
import { applyRendererPresentation } from "./scene-renderer-settings.js";
import { resolveDocumentAssetUri } from "./resolve-scene-asset-uri.js";
import { RuntimeSceneHandle } from "./scene-handle.js";
import {
  advanceAppClipPlayback,
  createAppClipPlaybackPort,
  createEmptyAppClipPlaybackState,
} from "./app-clip-playback.js";
import {
  createSceneRuntimeExtensions,
  type SceneRuntimeExtensions,
} from "./scene-runtime-extensions.js";

export type MotionForgeAppError = {
  path: string;
  message: string;
};

export type MotionForgeRenderHost = {
  renderer: WebGLRenderer;
  invalidate: () => void;
};

export type CreateMotionForgeAppOptions = {
  loadRapier?: () => Promise<typeof RAPIER>;
  getScrollProgress?: () => number;
  enableOrbitControls?: boolean;
  pixelRatioMax?: number;
  onError?: (errors: MotionForgeAppError[]) => void;
  onReady?: () => void;
};

export type MotionForgeApp = {
  loadJson: (text: string) => Promise<boolean>;
  loadDocument: (document: SceneDocument) => Promise<boolean>;
  mount: (container: HTMLElement) => void;
  unmount: () => void;
  attachRenderHost: (host: MotionForgeRenderHost) => Promise<void>;
  detachRenderHost: () => void;
  getHandle: () => SceneHandle | null;
  getDocument: () => SceneDocument | null;
  setScrollProgress: (progress: number) => void;
  playClip: (clipId?: string) => void;
  pauseClip: () => void;
  stopClip: () => void;
  resize: (width?: number, height?: number) => void;
  tick: (deltaSeconds: number, timestampMs: number) => void;
  render: () => void;
  handlePointerEvent: (
    kind:
      | "pointerEnter"
      | "pointerLeave"
      | "click"
      | "pointerDown"
      | "pointerUp",
    targetObjectId: string,
  ) => void;
  dispose: () => void;
};

function webGL2Available(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  try {
    const probe = document.createElement("canvas");
    return probe.getContext("webgl2") !== null;
  } catch {
    return false;
  }
}

export function createMotionForgeApp(
  options: CreateMotionForgeAppOptions = {},
): MotionForgeApp {
  const pixelRatioMax = options.pixelRatioMax ?? 2;
  let documentState: SceneDocument | null = null;
  let handle: SceneHandle | null = null;
  let extensions: SceneRuntimeExtensions | null = null;
  let extensionsPromise: Promise<void> | null = null;
  let scrollProgress = 0;

  let container: HTMLElement | null = null;
  let ownedRenderer: WebGLRenderer | null = null;
  let renderHost: MotionForgeRenderHost | null = null;
  let controls: OrbitControls | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let rafId = 0;
  let lastJson: string | null = null;
  let pendingRestoreCanvas: HTMLCanvasElement | null = null;
  let assetHydration: SceneAssetHydrationController | null = null;
  let environmentState: SceneEnvironmentState | null = null;

  const playbackState = createEmptyAppClipPlaybackState();
  const playbackDeps = {
    getHandle: () => handle,
    getDocument: () => documentState,
    onFrame: () => {
      requestRender();
    },
  };
  const playbackPort = createAppClipPlaybackPort(playbackState, playbackDeps);

  let onControlsChange: (() => void) | null = null;
  let onContextLost: ((event: Event) => void) | null = null;
  let onContextRestored: (() => void) | null = null;
  let onResizeObserved: (() => void) | null = null;

  const reportError = (errors: MotionForgeAppError[]): void => {
    options.onError?.(errors);
  };

  const activeRenderer = (): WebGLRenderer | null => {
    return renderHost?.renderer ?? ownedRenderer;
  };

  const requestRender = (): void => {
    if (renderHost !== null) {
      renderHost.invalidate();
      return;
    }
    renderFrame();
  };

  const syncRendererPresentation = (): void => {
    const renderer = activeRenderer();
    if (renderer !== null && documentState !== null) {
      applyRendererPresentation(renderer, documentState.settings);
    }
  };

  const renderFrame = (): void => {
    const renderer = activeRenderer();
    if (renderer === null || handle === null) {
      return;
    }
    syncRendererPresentation();
    if (extensions !== null) {
      extensions.render(renderer, handle);
      return;
    }
    renderer.render(handle.scene, handle.camera);
  };

  const disposeExtensions = (): void => {
    extensions?.dispose();
    extensions = null;
    extensionsPromise = null;
  };

  const disposeControls = (): void => {
    if (controls !== null && onControlsChange !== null) {
      controls.removeEventListener("change", onControlsChange);
      controls.dispose();
      controls = null;
      onControlsChange = null;
    }
  };

  const removeCanvasListeners = (canvas: HTMLCanvasElement): void => {
    if (onContextLost !== null) {
      canvas.removeEventListener("webglcontextlost", onContextLost);
    }
    if (onContextRestored !== null) {
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
    }
  };

  const disposeOwnedRenderer = (keepCanvasForRestore: boolean): void => {
    disposeControls();
    if (resizeObserver !== null) {
      resizeObserver.disconnect();
      resizeObserver = null;
      onResizeObserved = null;
    }
    stopLoop();
    if (ownedRenderer !== null) {
      const canvas = ownedRenderer.domElement;
      if (!keepCanvasForRestore) {
        removeCanvasListeners(canvas);
      }
      ownedRenderer.dispose();
      ownedRenderer = null;
      if (keepCanvasForRestore) {
        pendingRestoreCanvas = canvas;
      } else {
        canvas.remove();
        pendingRestoreCanvas = null;
      }
    }
  };

  const teardownScene = (): void => {
    assetHydration?.cancel();
    assetHydration = null;
    if (environmentState !== null) {
      disposeSceneEnvironmentState(environmentState);
      environmentState = null;
    }
    disposeExtensions();
    playbackState.activeClipId = null;
    playbackState.playing = false;
    playbackState.timeSeconds = 0;
    handle?.dispose();
    handle = null;
    documentState = null;
  };

  const resolveScrollProgress = (): number => {
    return options.getScrollProgress?.() ?? scrollProgress;
  };

  const ensureExtensions = async (): Promise<void> => {
    if (documentState === null || handle === null) {
      return;
    }
    if (extensions !== null) {
      return;
    }
    if (extensionsPromise !== null) {
      await extensionsPromise;
      return;
    }

    extensionsPromise = (async () => {
      const snapshotDocument = documentState;
      const snapshotHandle = handle;
      if (snapshotDocument === null || snapshotHandle === null) {
        return;
      }
      const renderer = activeRenderer();
      let rapierModule: typeof RAPIER | undefined;
      if (snapshotDocument.physics.enabled && options.loadRapier !== undefined) {
        rapierModule = await options.loadRapier();
      }
      const created = await createSceneRuntimeExtensions({
        document: snapshotDocument,
        handle: snapshotHandle,
        playback: playbackPort,
        rapier: rapierModule,
        renderer: renderer ?? undefined,
        getScrollProgress: resolveScrollProgress,
        onInvalidate: requestRender,
      });
      snapshotHandle.addDisposeHook(() => {
        created.dispose();
      });
      extensions = created;
      if (renderer !== null && container !== null) {
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (width > 0 && height > 0) {
          extensions.resizePostProcessing(width, height);
        }
      }
    })();

    try {
      await extensionsPromise;
      options.onReady?.();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to init runtime extensions";
      reportError([{ path: "extensions", message }]);
    } finally {
      extensionsPromise = null;
    }
  };

  const attachOrbitControls = (): void => {
    if (!options.enableOrbitControls || handle === null) {
      return;
    }
    const renderer = activeRenderer();
    if (renderer === null) {
      return;
    }
    disposeControls();
    controls = new OrbitControls(handle.camera, renderer.domElement);
    controls.enableDamping = false;
    onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener("change", onControlsChange);
  };

  const updateViewportSize = (width?: number, height?: number): void => {
    const renderer = activeRenderer();
    if (handle === null) {
      return;
    }
    const resolvedWidth =
      width ??
      container?.clientWidth ??
      renderer?.domElement.clientWidth ??
      0;
    const resolvedHeight =
      height ??
      container?.clientHeight ??
      renderer?.domElement.clientHeight ??
      0;
    if (resolvedWidth <= 0 || resolvedHeight <= 0) {
      return;
    }
    const aspect = resolvedWidth / resolvedHeight;
    handle.setAspect(aspect);
    extensions?.resizePostProcessing(resolvedWidth, resolvedHeight);
    if (renderer !== null && renderHost === null) {
      renderer.setSize(resolvedWidth, resolvedHeight, false);
      renderer.setPixelRatio(
        Math.min(
          typeof window !== "undefined" ? window.devicePixelRatio : 1,
          pixelRatioMax,
        ),
      );
    }
    requestRender();
  };

  const ensureOwnedRenderer = (): boolean => {
    if (ownedRenderer !== null || container === null) {
      return ownedRenderer !== null;
    }
    if (!webGL2Available()) {
      reportError([
        {
          path: "webgl",
          message: "WebGL2 is not available in this environment",
        },
      ]);
      return false;
    }

    ownedRenderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
    });
    const canvas = ownedRenderer.domElement;
    container.appendChild(canvas);

    onContextLost = (event: Event): void => {
      event.preventDefault();
      disposeOwnedRenderer(true);
      disposeExtensions();
      handle?.dispose();
      handle = null;
    };

    onContextRestored = (): void => {
      if (pendingRestoreCanvas !== null) {
        removeCanvasListeners(pendingRestoreCanvas);
        pendingRestoreCanvas.remove();
        pendingRestoreCanvas = null;
      }
      onContextLost = null;
      onContextRestored = null;
      const json = lastJson;
      if (json !== null) {
        void loadJson(json);
      }
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    onResizeObserved = () => {
      updateViewportSize();
    };
    resizeObserver = new ResizeObserver(onResizeObserved);
    resizeObserver.observe(container);

    return true;
  };

  const tickLoop = (timestampMs: number): void => {
    const previous = tickLoop as typeof tickLoop & { last?: number };
    const last = previous.last ?? timestampMs;
    previous.last = timestampMs;
    const delta = (timestampMs - last) / 1000;
    app.tick(delta, timestampMs);
    rafId = requestAnimationFrame(tickLoop);
  };

  const startLoop = (): void => {
    if (renderHost !== null || ownedRenderer === null) {
      return;
    }
    if (rafId !== 0) {
      return;
    }
    rafId = requestAnimationFrame(tickLoop);
  };

  const stopLoop = (): void => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    const tickLoopWithLast = tickLoop as typeof tickLoop & { last?: number };
    tickLoopWithLast.last = undefined;
  };

  const loadDocument = async (document: SceneDocument): Promise<boolean> => {
    teardownScene();
    const built = buildScene(document);
    if (!built.ok) {
      reportError(built.errors);
      return false;
    }
    documentState = document;
    handle = built.data;
    playbackState.activeClipId = document.animations.clipOrder[0] ?? null;
    playbackState.playing = false;
    playbackState.timeSeconds = 0;
    await ensureExtensions();
    if (handle instanceof RuntimeSceneHandle) {
      assetHydration?.cancel();
      assetHydration = new SceneAssetHydrationController();
      const hydration = assetHydration;
      const hydrated = await hydration.hydrate(document, handle, {
        baseUrl: resolveSceneDocumentBaseUrl(document),
      });
      if (handle !== built.data) {
        return false;
      }
      if (!hydrated.ok) {
        reportError(hydrated.errors);
        teardownScene();
        return false;
      }
      const renderer = activeRenderer();
      if (renderer !== null) {
        if (environmentState === null) {
          environmentState = createSceneEnvironmentState(renderer);
        }
        const environmentError = await applyDocumentEnvironment(
          handle.scene,
          document,
          environmentState,
          resolveDocumentAssetUri,
          resolveSceneDocumentBaseUrl(document),
        );
        if (environmentError !== null) {
          reportError([
            {
              path: "settings.environment",
              message: environmentError,
            },
          ]);
        }
      }
    }
    syncRendererPresentation();
    attachOrbitControls();
    updateViewportSize();
    requestRender();
    return true;
  };

  const loadJson = async (text: string): Promise<boolean> => {
    const deserialized = deserializeScene(text);
    if (!deserialized.ok) {
      reportError(deserialized.errors);
      return false;
    }
    lastJson = text;
    return loadDocument(deserialized.data);
  };

  const app: MotionForgeApp = {
    loadJson,
    loadDocument,
    mount(mountContainer) {
      container = mountContainer;
      if (!ensureOwnedRenderer()) {
        return;
      }
      void ensureExtensions();
      attachOrbitControls();
      updateViewportSize();
      startLoop();
    },
    unmount() {
      stopLoop();
      disposeOwnedRenderer(false);
      container = null;
    },
    async attachRenderHost(host) {
      renderHost = host;
      stopLoop();
      await ensureExtensions();
      syncRendererPresentation();
      attachOrbitControls();
      updateViewportSize();
    },
    detachRenderHost() {
      renderHost = null;
      disposeControls();
    },
    getHandle: () => handle,
    getDocument: () => documentState,
    setScrollProgress(progress) {
      scrollProgress = Math.min(1, Math.max(0, progress));
      extensions?.interaction.dispatchSynthetic({
        kind: "scrollProgress",
        scrollProgress,
      });
      requestRender();
    },
    playClip(clipId) {
      const resolved =
        clipId ?? documentState?.animations.clipOrder[0] ?? null;
      if (resolved === null) {
        return;
      }
      playbackPort.playClip(resolved);
      if (ownedRenderer !== null) {
        startLoop();
      }
    },
    pauseClip() {
      const clipId = playbackState.activeClipId;
      if (clipId === null) {
        return;
      }
      playbackPort.pauseClip(clipId);
    },
    stopClip() {
      const clipId = playbackState.activeClipId;
      if (clipId === null) {
        return;
      }
      playbackPort.stopClip(clipId);
    },
    resize(width, height) {
      updateViewportSize(width, height);
    },
    tick(deltaSeconds, timestampMs) {
      if (handle === null || documentState === null) {
        return;
      }
      advanceAppClipPlayback(playbackState, playbackDeps, deltaSeconds);
      const nowSeconds = timestampMs / 1000;
      extensions?.step(deltaSeconds, nowSeconds);
      renderFrame();
    },
    render() {
      renderFrame();
    },
    handlePointerEvent(kind, targetObjectId) {
      extensions?.interaction.handlePointerEvent(kind, targetObjectId);
      requestRender();
    },
    dispose() {
      stopLoop();
      renderHost = null;
      disposeOwnedRenderer(false);
      teardownScene();
      container = null;
      lastJson = null;
    },
  };

  return app;
}