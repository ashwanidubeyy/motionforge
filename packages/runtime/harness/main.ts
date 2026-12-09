import { deserializeScene, serializeScene } from "@motionforge/core";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import type { SceneDocument } from "@motionforge/schema";
import {
  createMotionForgeApp,
  type MotionForgeApp,
  type MotionForgeAppError,
} from "../src/motion-app.js";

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

let app: MotionForgeApp | null = null;

function setStatus(text: string): void {
  statusEl.textContent = text;
}

function setSceneInfo(text: string): void {
  sceneInfoEl.textContent = text;
}

function formatErrors(title: string, errors: MotionForgeAppError[]): string {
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

function firstClipId(document: SceneDocument): string | null {
  return document.animations.clipOrder[0] ?? null;
}

function setTransportEnabled(enabled: boolean): void {
  playBtn.disabled = !enabled;
  pauseBtn.disabled = !enabled;
  stopBtn.disabled = !enabled;
}

function updateSceneInfoFromApp(): void {
  const handle = app?.getHandle();
  if (handle === null || handle === undefined) {
    setSceneInfo("—");
    return;
  }
  const camera = handle.getDocumentCamera();
  setSceneInfo(
    `objects: ${handle.objectMap.size}\ncamera: ${camera.id}\nfov: ${camera.fov}`,
  );
}

const motionApp = createMotionForgeApp({
  enableOrbitControls: true,
  loadRapier: () =>
    import("@dimforge/rapier3d-compat").then((module) => module.default),
  onError: (errors) => {
    showMessage(formatErrors("MotionForge app error", errors));
    setStatus("Error");
    setSceneInfo("—");
    setTransportEnabled(false);
  },
  onReady: () => {
    updateSceneInfoFromApp();
    setStatus("Scene loaded");
    hideMessage();
  },
});

app = motionApp;
motionApp.mount(viewportHost);

async function loadFromJson(jsonText: string): Promise<void> {
  hideMessage();
  setSceneInfo("—");
  const ok = await motionApp.loadJson(jsonText);
  if (!ok) {
    return;
  }
  const document = motionApp.getDocument();
  setTransportEnabled(
    document !== null && firstClipId(document) !== null,
  );
  updateSceneInfoFromApp();
  setStatus("Scene loaded");
  hideMessage();
}

function defaultFixtureJson(): string | null {
  const loaded = deserializeScene(JSON.stringify(sceneWithPrimitivesFixture));
  if (!loaded.ok) {
    showMessage(formatErrors("Shared fixture is invalid", loaded.errors));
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
  motionApp.playClip();
});

pauseBtn.addEventListener("click", () => {
  motionApp.pauseClip();
});

stopBtn.addEventListener("click", () => {
  motionApp.stopClip();
  playheadLabel.textContent = "0.00s";
});

const onLoadClick = (): void => {
  const text = jsonInput.value.trim();
  if (text.length === 0) {
    showMessage("Paste JSON or choose a .json file, then click Load.");
    setStatus("No input");
    return;
  }
  void loadFromJson(text);
};

const onFileChange = (): void => {
  const file = fileInput.files?.[0];
  if (file === undefined) {
    return;
  }
  readFileAsText(file)
    .then((text) => {
      jsonInput.value = text;
      return loadFromJson(text);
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
  motionApp.dispose();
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
  void loadFromJson(initialJson);
}