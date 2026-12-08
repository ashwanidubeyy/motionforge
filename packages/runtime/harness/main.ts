import { deserializeScene, serializeScene } from "@motionforge/core";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WebGLRenderer } from "three";
import { sampleClip } from "@motionforge/animation";
import type { SceneDocument } from "@motionforge/schema";
import {
  applyEvaluatedPose,
  buildScene,
  restoreRestPose,
  type BuildSceneError,
  type SceneHandle,
} from "@motionforge/runtime";
import { formatSceneInfoFromHandle } from "./scene-info.js";

type LoadError = {
  path: string;
  message: string;
};

function requiredElement<T extends Element>(
  selector: string,
  label: string,
): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Harness markup is missing ${label}`);
  }
  return element;
}

const viewportHost = requiredElement<HTMLDivElement>(
  "#viewport-host",
  "#viewport-host",
);
const messageLayer = requiredElement<HTMLDivElement>(
  "#message-layer",
  "#message-layer",
);
const jsonInput = requiredElement<HTMLTextAreaElement>(
  "#json-input",
  "#json-input",
);
const loadBtn = requiredElement<HTMLButtonElement>("#load-btn", "#load-btn");
const fileInput = requiredElement<HTMLInputElement>(
  "#file-input",
  "#file-input",
);
const statusEl = requiredElement<HTMLParagraphElement>("#status", "#status");
const sceneInfoEl = requiredElement<HTMLPreElement>("#scene-info", "#scene-info");
const playBtn = requiredElement<HTMLButtonElement>("#play-btn", "#play-btn");
const pauseBtn = requiredElement<HTMLButtonElement>("#pause-btn", "#pause-btn");
const stopBtn = requiredElement<HTMLButtonElement>("#stop-btn", "#stop-btn");
const playheadLabel = requiredElement<HTMLSpanElement>(
  "#playhead-label",
  "#playhead-label",
);

let sceneHandle: SceneHandle | null = null;
let renderer: WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let resizeObserver: ResizeObserver | null = null;
let lastSuccessfulJson: string | null = null;
let pendingRestoreCanvas: HTMLCanvasElement | null = null;
let loadedDocument: SceneDocument | null = null;
let playbackTime = 0;
let playbackRaf = 0;
let playbackLastTimestamp = 0;

let onControlsChange: (() => void) | null = null;
let onContextLost: ((event: Event) => void) | null = null;
let onContextRestored: (() => void) | null = null;
let onResizeObserved: (() => void) | null = null;

function setStatus(text: string): void {
  statusEl.textContent = text;
}

function setSceneInfo(text: string): void {
  sceneInfoEl.textContent = text;
}

function formatErrors(title: string, errors: LoadError[]): string {
  const lines = errors.map((issue) => `${issue.path}: ${issue.message}`);
  return `${title}\n\n${lines.join("\n")}`;
}

function showMessage(text: string): void {
  messageLayer.textContent = text;
  messageLayer.hidden = false;
}

function hideMessage(): void {
  messageLayer.hidden = true;
  messageLayer.textContent = "";
}

function webGL2Available(): boolean {
  try {
    const probe = document.createElement("canvas");
    return probe.getContext("webgl2") !== null;
  } catch {
    return false;
  }
}

function firstClipId(document: SceneDocument): string | null {
  return document.animations.clipOrder[0] ?? null;
}

function updatePlayheadLabel(): void {
  playheadLabel.textContent = `${playbackTime.toFixed(2)}s`;
}

function stopPlaybackLoop(): void {
  if (playbackRaf !== 0) {
    cancelAnimationFrame(playbackRaf);
    playbackRaf = 0;
  }
}

function applyHarnessPlaybackFrame(): void {
  if (sceneHandle === null || loadedDocument === null) {
    return;
  }
  const clipId = firstClipId(loadedDocument);
  if (clipId === null) {
    return;
  }
  const clip = loadedDocument.animations.clips[clipId];
  if (clip === undefined) {
    return;
  }
  const sample = sampleClip(clip, playbackTime);
  applyEvaluatedPose(sceneHandle, loadedDocument, sample);
  updatePlayheadLabel();
  requestRender();
}

function tickPlayback(timestamp: number): void {
  if (sceneHandle === null || loadedDocument === null) {
    return;
  }
  const clipId = firstClipId(loadedDocument);
  const clip = clipId === null ? undefined : loadedDocument.animations.clips[clipId];
  if (clip === undefined) {
    stopPlaybackLoop();
    return;
  }
  const delta = playbackLastTimestamp === 0 ? 0 : (timestamp - playbackLastTimestamp) / 1000;
  playbackLastTimestamp = timestamp;
  playbackTime += delta;
  if (clip.loop === "none" && playbackTime >= clip.duration) {
    playbackTime = clip.duration;
    applyHarnessPlaybackFrame();
    stopPlaybackLoop();
    return;
  }
  applyHarnessPlaybackFrame();
  playbackRaf = requestAnimationFrame(tickPlayback);
}

function setTransportEnabled(enabled: boolean): void {
  playBtn.disabled = !enabled;
  pauseBtn.disabled = !enabled;
  stopBtn.disabled = !enabled;
}

function requestRender(): void {
  if (sceneHandle === null || renderer === null) {
    return;
  }
  renderer.render(sceneHandle.scene, sceneHandle.camera);
}

function removeCanvasListeners(canvas: HTMLCanvasElement): void {
  if (onContextLost !== null) {
    canvas.removeEventListener("webglcontextlost", onContextLost);
  }
  if (onContextRestored !== null) {
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
  }
}

function disposeWebGlSession(options: { keepCanvasForRestore: boolean }): void {
  if (controls !== null && onControlsChange !== null) {
    controls.removeEventListener("change", onControlsChange);
    controls.dispose();
    controls = null;
  }

  if (resizeObserver !== null && onResizeObserved !== null) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }

  stopPlaybackLoop();
  loadedDocument = null;
  playbackTime = 0;
  playbackLastTimestamp = 0;
  setTransportEnabled(false);
  sceneHandle?.dispose();
  sceneHandle = null;

  if (renderer !== null) {
    const canvas = renderer.domElement;
    if (!options.keepCanvasForRestore) {
      removeCanvasListeners(canvas);
    }
    renderer.dispose();
    renderer = null;
    if (options.keepCanvasForRestore) {
      pendingRestoreCanvas = canvas;
    } else {
      canvas.remove();
      pendingRestoreCanvas = null;
    }
  }

  if (!options.keepCanvasForRestore) {
    onControlsChange = null;
    onContextLost = null;
    onContextRestored = null;
    onResizeObserved = null;
  }
}

function updateViewportSize(): void {
  if (sceneHandle === null || renderer === null) {
    return;
  }
  const width = viewportHost.clientWidth;
  const height = viewportHost.clientHeight;
  if (width <= 0 || height <= 0) {
    return;
  }
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  sceneHandle.setAspect(width / height);
  requestRender();
}

function attachRenderer(handle: SceneHandle): void {
  disposeWebGlSession({ keepCanvasForRestore: false });

  if (pendingRestoreCanvas !== null) {
    pendingRestoreCanvas.remove();
    pendingRestoreCanvas = null;
  }

  renderer = new WebGLRenderer({
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  viewportHost.appendChild(canvas);

  onContextLost = (event: Event): void => {
    event.preventDefault();
    disposeWebGlSession({ keepCanvasForRestore: true });
    showMessage(
      "WebGL context was lost.\n\nWaiting for the browser to restore the context…",
    );
    setStatus("Context lost");
    setSceneInfo("—");
  };

  onContextRestored = (): void => {
    hideMessage();
    if (pendingRestoreCanvas !== null) {
      removeCanvasListeners(pendingRestoreCanvas);
      pendingRestoreCanvas.remove();
      pendingRestoreCanvas = null;
    }
    onContextLost = null;
    onContextRestored = null;

    const json = lastSuccessfulJson;
    if (json === null) {
      showMessage("Context restored but there is no scene JSON to reload.");
      setStatus("Restore without scene");
      return;
    }
    loadFromJson(json);
  };

  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  controls = new OrbitControls(handle.camera, canvas);
  controls.enableDamping = false;
  onControlsChange = (): void => {
    requestRender();
  };
  controls.addEventListener("change", onControlsChange);

  sceneHandle = handle;

  onResizeObserved = (): void => {
    updateViewportSize();
  };
  resizeObserver = new ResizeObserver(onResizeObserved);
  resizeObserver.observe(viewportHost);

  setSceneInfo(formatSceneInfoFromHandle(handle));
  updateViewportSize();
  setStatus("Scene loaded");
  hideMessage();
}

function loadFromJson(jsonText: string): void {
  disposeWebGlSession({ keepCanvasForRestore: false });
  if (pendingRestoreCanvas !== null) {
    removeCanvasListeners(pendingRestoreCanvas);
    pendingRestoreCanvas.remove();
    pendingRestoreCanvas = null;
  }
  hideMessage();
  setSceneInfo("—");

  if (!webGL2Available()) {
    showMessage(
      "WebGL2 is not available in this browser or GPU.\n\nTry another browser or enable hardware acceleration.",
    );
    setStatus("WebGL2 unavailable");
    return;
  }

  const deserialized = deserializeScene(jsonText);
  if (!deserialized.ok) {
    showMessage(formatErrors("Deserialize failed", deserialized.errors));
    setStatus("Deserialize error");
    return;
  }

  const built = buildScene(deserialized.data);
  if (!built.ok) {
    showMessage(formatErrors("Build scene failed", built.errors));
    setStatus("Build error");
    return;
  }

  lastSuccessfulJson = jsonText;
  loadedDocument = deserialized.data;
  playbackTime = 0;
  playbackLastTimestamp = 0;
  updatePlayheadLabel();
  setTransportEnabled(firstClipId(loadedDocument) !== null);
  attachRenderer(built.data);
  requestRender();
}

function defaultFixtureJson(): string | null {
  const loaded = deserializeScene(JSON.stringify(sceneWithPrimitivesFixture));
  if (!loaded.ok) {
    const errors: BuildSceneError[] = loaded.errors.map((issue) => ({
      path: issue.path,
      message: issue.message,
    }));
    showMessage(formatErrors("Shared fixture is invalid", errors));
    setStatus("Fixture error");
    return null;
  }
  const serialized = serializeScene(loaded.data);
  if (!serialized.ok) {
    showMessage(formatErrors("Could not serialize fixture", serialized.errors));
    setStatus("Fixture error");
    return null;
  }
  return serialized.data;
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Expected text file"));
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Failed to read file"));
    };
    reader.readAsText(file);
  });
}

playBtn.addEventListener("click", () => {
  if (sceneHandle === null || loadedDocument === null) {
    return;
  }
  stopPlaybackLoop();
  playbackLastTimestamp = 0;
  playbackRaf = requestAnimationFrame(tickPlayback);
});

pauseBtn.addEventListener("click", () => {
  stopPlaybackLoop();
});

stopBtn.addEventListener("click", () => {
  stopPlaybackLoop();
  playbackTime = 0;
  if (sceneHandle !== null && loadedDocument !== null) {
    restoreRestPose(sceneHandle, loadedDocument, Object.keys(loadedDocument.objects));
    updatePlayheadLabel();
    requestRender();
  }
});

const onLoadClick = (): void => {
  const text = jsonInput.value.trim();
  if (text.length === 0) {
    showMessage("Paste JSON or choose a .json file, then click Load.");
    setStatus("No input");
    return;
  }
  loadFromJson(text);
};

const onFileChange = (): void => {
  const file = fileInput.files?.[0];
  if (file === undefined) {
    return;
  }
  readFileAsText(file)
    .then((text) => {
      jsonInput.value = text;
      loadFromJson(text);
    })
    .catch(() => {
      showMessage("Could not read the selected file.");
      setStatus("File read error");
    })
    .finally(() => {
      fileInput.value = "";
    });
};

function shutdownHarness(): void {
  disposeWebGlSession({ keepCanvasForRestore: false });
  if (pendingRestoreCanvas !== null) {
    removeCanvasListeners(pendingRestoreCanvas);
    pendingRestoreCanvas.remove();
    pendingRestoreCanvas = null;
  }
  loadBtn.removeEventListener("click", onLoadClick);
  fileInput.removeEventListener("change", onFileChange);
  window.removeEventListener("pagehide", shutdownHarness);
}

loadBtn.addEventListener("click", onLoadClick);
fileInput.addEventListener("change", onFileChange);
window.addEventListener("pagehide", shutdownHarness);

const initialJson = defaultFixtureJson();
if (initialJson !== null) {
  jsonInput.value = initialJson;
  loadFromJson(initialJson);
}