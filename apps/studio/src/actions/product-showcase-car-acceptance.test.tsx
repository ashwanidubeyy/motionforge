import {
  moveLight,
  serializeScene,
  setMaterialColor,
  setObjectTransform,
  type CoreResult,
} from "@motionforge/core";
import {
  validateSceneDocument,
  type SceneDocument,
} from "@motionforge/schema";
import { buildScene } from "@motionforge/runtime";
import { Mesh, MeshStandardMaterial, PointLight, TorusGeometry } from "three";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { HierarchyPanel } from "../components/HierarchyPanel";
import { InspectorPanel } from "../components/InspectorPanel";
import { commitInspectorLight } from "./inspector-edits";
import { applyDocumentReplace } from "./scene-document-write";
import { parseSceneFileText } from "./parse-scene-file-text";
import { undoSceneEdit } from "./scene-command-executor";
import { applyOperations } from "../viewport/scene-sync/apply-operations";
import { diffScenes } from "../viewport/scene-sync/diff-scenes";
import {
  createEditorLightHelperGroup,
  disposeEditorLightHelperGroup,
} from "../viewport/editor-light-helpers";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";

const carJsonPath = join(
  process.cwd(),
  "../../examples/product-showcase/car.json",
);

function readCarJson(): string {
  return readFileSync(carJsonPath, "utf8");
}

function loadCarDocument(): SceneDocument {
  const text = readCarJson();
  const parsed = parseSceneFileText({
    text,
    byteLength: text.length,
    mimeType: "application/json",
    fileName: "car.json",
  });
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) {
    throw new Error("car.json failed to parse");
  }
  return parsed.document;
}

function validatedClone(document: SceneDocument): SceneDocument {
  const checked = validateSceneDocument(document);
  if (!checked.ok) {
    throw new Error(checked.errors.map((error) => error.message).join("\n"));
  }
  return checked.data;
}

function must<T>(result: CoreResult<T>): T {
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  }
  return result.data;
}

function resetStores(document: SceneDocument): void {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

beforeEach(() => {
  useSelectionStore.setState({
    selection: null,
    selections: [],
    select: useSelectionStore.getState().select,
    clear: useSelectionStore.getState().clear,
  });
});

describe("product showcase car.json (Studio acceptance)", () => {
  it("loads through parseSceneFileText with expected scene entities", () => {
    const document = loadCarDocument();
    expect(document.activeCameraId).toBe("camera-main");
    expect(document.cameras["camera-main"]?.fov).toBe(40);
    expect(document.lights["light-ambient"]?.type).toBe("ambient");
    expect(document.lights["light-key"]?.type).toBe("directional");
    expect(document.lights["light-blue"]?.type).toBe("point");
    expect(document.lights["light-purple"]?.type).toBe("point");
    expect(document.materials["material-neon"]?.emissiveIntensity).toBe(2.5);
    expect(document.rootIds).toEqual(["platform", "car-body", "neon-ring"]);
    expect(document.objects["car-cabin"]?.parentId).toBe("car-body");
  });

  it("builds in the runtime handle with palette materials and point lights", () => {
    const document = loadCarDocument();
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const ring = built.data.getObject("neon-ring");
    expect(ring).toBeInstanceOf(Mesh);
    if (!(ring instanceof Mesh) || !(ring.material instanceof MeshStandardMaterial)) {
      built.data.dispose();
      throw new Error("expected neon ring mesh");
    }
    expect(ring.material.emissive.getHexString()).toBe("176bff");
    if (ring.geometry instanceof TorusGeometry) {
      expect(ring.geometry.parameters.radialSegments).toBe(12);
      expect(ring.geometry.parameters.tubularSegments).toBe(64);
    }
    const blue = built.data.getLight("light-blue");
    expect(blue).toBeInstanceOf(PointLight);
    built.data.dispose();
  });

  it("applyDocumentReplace installs the document for editing", () => {
    const document = loadCarDocument();
    useSelectionStore.getState().select({ kind: "object", id: "platform" });
    applyDocumentReplace(document);
    expect(useSceneStore.getState().document.metadata.name).toBe(
      "Neon Product Showcase",
    );
    expect(useSelectionStore.getState().selection).toBeNull();
  });

  it("patches showcase edits without full rebuild", () => {
    let previous = loadCarDocument();
    const built = buildScene(previous);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    let handle = built.data;

    const sync = (next: SceneDocument): void => {
      const operations = diffScenes(previous, next);
      expect(operations.some((operation) => operation.type === "rebuild")).toBe(
        false,
      );
      handle = applyOperations(handle, operations, {
        document: next,
        rebuild: (document) => {
          const fresh = buildScene(document);
          if (!fresh.ok) {
            throw new Error("rebuild failed");
          }
          return fresh.data;
        },
      });
      previous = next;
    };

    sync(validatedClone(must(setMaterialColor(previous, "material-neon", "#2288ff"))));
    const ring = handle.getObject("neon-ring");
    if (!(ring instanceof Mesh) || !(ring.material instanceof MeshStandardMaterial)) {
      handle.dispose();
      throw new Error("expected neon ring after patch");
    }
    expect(ring.material.color.getHexString()).toBe("2288ff");

    sync(
      validatedClone(
        must(moveLight(previous, "light-blue", { x: -3.5, y: 3.5, z: 2.5 })),
      ),
    );
    const blue = handle.getLight("light-blue");
    expect(blue).toBeInstanceOf(PointLight);
    if (blue instanceof PointLight) {
      expect(blue.position.x).toBeCloseTo(-3.5);
    }

    sync(
      validatedClone(
        must(
          setObjectTransform(previous, "car-body", {
            position: { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0.35, z: 0 },
            scale: { x: 1, y: 1, z: 1 },
          }),
        ),
      ),
    );
    handle.dispose();
  });

  it("renders hierarchy and inspector for showcase selections", () => {
    const document = loadCarDocument();
    resetStores(document);
    render(<HierarchyPanel />);
    expect(screen.getByText(/Display Platform/)).toBeInTheDocument();
    expect(screen.getByText(/Neon Ring/)).toBeInTheDocument();
    expect(screen.getByText(/Car Cabin/)).toBeInTheDocument();
    expect(screen.getByText(/point 1/)).toBeInTheDocument();
    expect(screen.getByText(/point 2/)).toBeInTheDocument();
    expect(screen.getByText(/perspective/)).toBeInTheDocument();

    useSelectionStore.getState().select({ kind: "light", id: "light-blue" });
    render(<InspectorPanel />);
    expect(screen.getByText(UI.inspector.lightSection)).toBeInTheDocument();
    cleanup();

    useSelectionStore.getState().select({ kind: "object", id: "neon-ring" });
    render(<InspectorPanel />);
    expect(
      screen.getByRole("heading", { name: UI.inspector.materialSection }),
    ).toBeInTheDocument();
  });

  it("commits point-light intensity via inspector and undoes", () => {
    const document = loadCarDocument();
    const light = document.lights["light-blue"];
    expect(light).toBeDefined();
    if (light === undefined) {
      return;
    }
    resetStores(document);
    const applied = commitInspectorLight({
      ...light,
      intensity: light.intensity + 5,
    });
    expect(applied.ok).toBe(true);
    expect(
      useSceneStore.getState().document.lights["light-blue"]?.intensity,
    ).toBe(light.intensity + 5);
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(
      useSceneStore.getState().document.lights["light-blue"]?.intensity,
    ).toBe(light.intensity);
  });

  it("creates editor light helpers for blue and purple points only", () => {
    const document = loadCarDocument();
    const group = createEditorLightHelperGroup(document.lights);
    expect(
      group.getObjectByName("editor-light-helper:light-blue"),
    ).toBeDefined();
    expect(
      group.getObjectByName("editor-light-helper:light-purple"),
    ).toBeDefined();
    expect(
      group.getObjectByName("editor-light-helper:light-ambient"),
    ).toBeUndefined();
    disposeEditorLightHelperGroup(group);
  });

  it("round-trips serialize after Open JSON path", () => {
    const document = loadCarDocument();
    const first = serializeScene(document);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    const reloaded = parseSceneFileText({
      text: first.data,
      byteLength: first.data.length,
      mimeType: "application/json",
      fileName: "car-roundtrip.json",
    });
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) {
      return;
    }
    const second = serializeScene(reloaded.document);
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }
    expect(second.data).toBe(first.data);
  });
});