import {
  addPrimitiveToScene,
  createDefaultScene,
  moveLight,
  removeObjectFromScene,
  renameObject,
  setCameraFov,
  setLightIntensity,
  setMaterialColor,
  setObjectTransform,
  setObjectVisible,
  setSceneBackgroundColor,
  type CoreResult,
} from "@motionforge/core";
import { buildScene, type SceneHandle } from "@motionforge/runtime";
import {
  validateSceneDocument,
  type SceneDocument,
  type SceneLight,
} from "@motionforge/schema";
import {
  Color,
  DirectionalLight,
  Light,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  SpotLight,
  Vector3,
} from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyOperations } from "./apply-operations";
import { diffScenes, type SceneOperation } from "./diff-scenes";

function must<T>(result: CoreResult<T>): T {
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  }
  return result.data;
}

function build(document: SceneDocument): SceneHandle {
  const built = buildScene(document);
  if (!built.ok) {
    throw new Error(built.errors.map((error) => error.message).join("\n"));
  }
  return built.data;
}

function validatedClone(document: SceneDocument): SceneDocument {
  const checked = validateSceneDocument(document);
  if (!checked.ok) {
    throw new Error(checked.errors.map((error) => error.message).join("\n"));
  }
  return checked.data;
}

function objectId(document: SceneDocument): string {
  const id = Object.keys(document.objects)[0];
  if (id === undefined) {
    throw new Error("expected an object");
  }
  return id;
}

function lightIdOf(document: SceneDocument, type: SceneLight["type"]): string {
  const id = Object.keys(document.lights).find(
    (key) => document.lights[key]?.type === type,
  );
  if (id === undefined) {
    throw new Error(`expected a ${type} light`);
  }
  return id;
}

function worldPosition(object: {
  getWorldPosition: (target: Vector3) => Vector3;
}): {
  x: number;
  y: number;
  z: number;
} {
  const vector = new Vector3();
  object.getWorldPosition(vector);
  return { x: vector.x, y: vector.y, z: vector.z };
}

function expectVec(
  actual: { x: number; y: number; z: number },
  expected: { x: number; y: number; z: number },
): void {
  expect(actual.x).toBeCloseTo(expected.x);
  expect(actual.y).toBeCloseTo(expected.y);
  expect(actual.z).toBeCloseTo(expected.z);
}

function geometrySignature(geometry: object): string {
  const record = geometry as Record<string, unknown>;
  const type = typeof record.type === "string" ? record.type : "";
  return `${type}:${JSON.stringify(record.parameters ?? null)}`;
}

function userDataString(userData: object, key: string): string | undefined {
  const value = (userData as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

function backgroundHex(handle: SceneHandle): string | null {
  if (handle.scene.background instanceof Color) {
    return handle.scene.background.getHexString();
  }
  return null;
}

function expectHandlesMatch(
  handle: SceneHandle,
  document: SceneDocument,
): void {
  const fresh = build(document);
  try {
    expect([...handle.objectMap.keys()].sort()).toEqual(
      [...fresh.objectMap.keys()].sort(),
    );
    for (const [id, freshObject] of fresh.objectMap) {
      const patched = handle.getObject(id);
      expect(patched).toBeDefined();
      if (patched === undefined) {
        continue;
      }
      expect(patched.name).toBe(freshObject.name);
      expect(patched.visible).toBe(freshObject.visible);
      expectVec(patched.position, freshObject.position);
      expect(patched.quaternion.x).toBeCloseTo(freshObject.quaternion.x, 5);
      expect(patched.quaternion.y).toBeCloseTo(freshObject.quaternion.y, 5);
      expect(patched.quaternion.z).toBeCloseTo(freshObject.quaternion.z, 5);
      expect(patched.quaternion.w).toBeCloseTo(freshObject.quaternion.w, 5);
      expectVec(patched.scale, freshObject.scale);
      const documentObject = document.objects[id];
      if (documentObject?.parentId === null) {
        expect(patched.parent).toBe(handle.scene);
      } else if (documentObject !== undefined) {
        expect(patched.parent).toBe(handle.getObject(documentObject.parentId));
      }
      if (patched instanceof Mesh && freshObject instanceof Mesh) {
        expect(geometrySignature(patched.geometry as object)).toBe(
          geometrySignature(freshObject.geometry as object),
        );
        expect(
          userDataString(patched.userData as object, "motionforgeMaterialId"),
        ).toBe(
          userDataString(
            freshObject.userData as object,
            "motionforgeMaterialId",
          ),
        );
        if (
          patched.material instanceof MeshStandardMaterial &&
          freshObject.material instanceof MeshStandardMaterial
        ) {
          expect(patched.material.color.getHexString()).toBe(
            freshObject.material.color.getHexString(),
          );
          expect(patched.material.emissive.getHexString()).toBe(
            freshObject.material.emissive.getHexString(),
          );
          expect(patched.material.emissiveIntensity).toBe(
            freshObject.material.emissiveIntensity,
          );
          expect(patched.material.roughness).toBe(
            freshObject.material.roughness,
          );
          expect(patched.material.metalness).toBe(
            freshObject.material.metalness,
          );
        }
      }
    }
    for (const id of Object.keys(document.lights)) {
      const patchedLight = handle.getLight(id);
      const freshLight = fresh.getLight(id);
      expect(patchedLight).toBeDefined();
      expect(freshLight).toBeDefined();
      if (patchedLight === undefined || freshLight === undefined) {
        continue;
      }
      expect(patchedLight.type).toBe(freshLight.type);
      expect(patchedLight.intensity).toBeCloseTo(freshLight.intensity);
      expect(patchedLight.color.getHexString()).toBe(
        freshLight.color.getHexString(),
      );
      expectVec(worldPosition(patchedLight), worldPosition(freshLight));
      if (
        patchedLight instanceof PointLight &&
        freshLight instanceof PointLight
      ) {
        expect(patchedLight.distance).toBeCloseTo(freshLight.distance);
        expect(patchedLight.decay).toBeCloseTo(freshLight.decay);
      }
      if (
        patchedLight instanceof DirectionalLight &&
        freshLight instanceof DirectionalLight
      ) {
        expectVec(
          worldPosition(patchedLight.target),
          worldPosition(freshLight.target),
        );
        expect(patchedLight.target.parent).toBe(handle.scene);
      }
      if (
        patchedLight instanceof SpotLight &&
        freshLight instanceof SpotLight
      ) {
        expect(patchedLight.distance).toBeCloseTo(freshLight.distance);
        expect(patchedLight.decay).toBeCloseTo(freshLight.decay);
        expect(patchedLight.angle).toBeCloseTo(freshLight.angle);
        expect(patchedLight.penumbra).toBeCloseTo(freshLight.penumbra);
        expectVec(
          worldPosition(patchedLight.target),
          worldPosition(freshLight.target),
        );
        expect(patchedLight.target.parent).toBe(handle.scene);
      }
    }
    const strayIds: string[] = [];
    handle.scene.traverse((node) => {
      if (!(node instanceof Light)) {
        return;
      }
      const id = userDataString(node.userData as object, "motionforgeId");
      if (id !== undefined && document.lights[id] === undefined) {
        strayIds.push(id);
      }
    });
    expect(strayIds).toEqual([]);
    expect(handle.getDocumentCamera()).toEqual(fresh.getDocumentCamera());
    expect(backgroundHex(handle)).toBe(backgroundHex(fresh));
  } finally {
    fresh.dispose();
  }
}

function applyWithoutRebuild(
  handle: SceneHandle,
  previous: SceneDocument,
  next: SceneDocument,
): SceneHandle {
  const rebuild = vi.fn(build);
  const operations = diffScenes(previous, next);
  expect(operations.some((operation) => operation.type === "rebuild")).toBe(
    false,
  );
  const patched = applyOperations(handle, operations, {
    document: next,
    rebuild,
  });
  expect(rebuild).not.toHaveBeenCalled();
  expect(patched).toBe(handle);
  return patched;
}

function parentAndChild(): {
  empty: SceneDocument;
  document: SceneDocument;
  parentId: string;
  childId: string;
} {
  const empty = createDefaultScene();
  const parent = must(addPrimitiveToScene(empty, "cube", { name: "Parent" }));
  const parentId = objectId(parent);
  const document = must(
    addPrimitiveToScene(parent, "sphere", { name: "Child", parentId }),
  );
  const childId = Object.keys(document.objects).find((id) => id !== parentId);
  if (childId === undefined) {
    throw new Error("expected a child");
  }
  return { empty, document, parentId, childId };
}

function idsOf(operations: SceneOperation[], type: "add" | "remove"): string[] {
  const ids: string[] = [];
  for (const operation of operations) {
    if (operation.type === type) {
      ids.push(operation.type === "add" ? operation.object.id : operation.id);
    }
  }
  return ids;
}

describe("id patch diff order", () => {
  it("removes children before parents and adds parents before children", () => {
    const { empty, document, parentId, childId } = parentAndChild();
    expect(idsOf(diffScenes(empty, document), "add")).toEqual([
      parentId,
      childId,
    ]);
    expect(idsOf(diffScenes(document, empty), "remove")).toEqual([
      childId,
      parentId,
    ]);
  });

  it("emits reparent and rename together without a rebuild", () => {
    const { document, childId } = parentAndChild();
    const next = structuredClone(document);
    const child = next.objects[childId];
    if (child === undefined) {
      throw new Error("missing child");
    }
    child.name = "Renamed child";
    child.parentId = null;
    next.rootIds = [...next.rootIds, childId];
    const validated = validatedClone(next);
    const operations = diffScenes(document, validated);
    expect(operations.some((operation) => operation.type === "reparent")).toBe(
      true,
    );
    expect(operations.some((operation) => operation.type === "rename")).toBe(
      true,
    );
    expect(operations.some((operation) => operation.type === "rebuild")).toBe(
      false,
    );
  });
});

describe("id patch apply", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("patches each non-replace edit without calling buildScene again", () => {
    let document = must(
      addPrimitiveToScene(createDefaultScene(), "cube", { name: "Body" }),
    );
    let handle = build(document);
    const id = objectId(document);

    const hidden = must(setObjectVisible(document, id, false));
    handle = applyWithoutRebuild(handle, document, hidden);
    document = hidden;
    expectHandlesMatch(handle, document);

    const renamed = must(renameObject(document, id, "Cabin"));
    handle = applyWithoutRebuild(handle, document, renamed);
    document = renamed;
    expectHandlesMatch(handle, document);

    const widened = structuredClone(document);
    const mesh = widened.objects[id];
    if (mesh?.type !== "mesh" || mesh.geometry.type !== "box") {
      throw new Error("expected a box");
    }
    mesh.geometry = { ...mesh.geometry, width: 2.5 };
    const geometryChanged = validatedClone(widened);
    handle = applyWithoutRebuild(handle, document, geometryChanged);
    document = geometryChanged;
    expectHandlesMatch(handle, document);

    const recolored = must(
      setMaterialColor(document, "material-default", "#3a4a7a"),
    );
    handle = applyWithoutRebuild(handle, document, recolored);
    document = recolored;
    expectHandlesMatch(handle, document);

    const assigned = structuredClone(document);
    assigned.materials["material-body"] = {
      id: "material-body",
      name: "Body",
      type: "standard",
      color: "#3a4a7a",
      emissive: "#000000",
      emissiveIntensity: 0,
      roughness: 0.4,
      metalness: 0.2,
    };
    const assignedMesh = assigned.objects[id];
    if (assignedMesh?.type !== "mesh") {
      throw new Error("expected a mesh");
    }
    assignedMesh.materialId = "material-body";
    const materialAssigned = validatedClone(assigned);
    handle = applyWithoutRebuild(handle, document, materialAssigned);
    document = materialAssigned;
    expectHandlesMatch(handle, document);

    const directionalId = lightIdOf(document, "directional");
    const movedLight = must(
      moveLight(document, directionalId, { x: 2, y: 6, z: 1 }),
    );
    const aimed = structuredClone(movedLight);
    const directional = aimed.lights[directionalId];
    if (directional?.type !== "directional") {
      throw new Error("expected a directional light");
    }
    directional.target = { x: 0.5, y: 1, z: -0.25 };
    directional.intensity = 3;
    directional.color = "#fff1d0";
    const lightEdited = validatedClone(aimed);
    handle = applyWithoutRebuild(handle, document, lightEdited);
    document = lightEdited;
    expectHandlesMatch(handle, document);

    const withSpot = structuredClone(document);
    withSpot.lights["light-spot"] = {
      id: "light-spot",
      type: "spot",
      color: "#ffffff",
      intensity: 2,
      position: { x: 0, y: 4, z: 2 },
      target: { x: 0, y: 0, z: 0 },
      distance: 12,
      decay: 2,
      angle: Math.PI / 6,
      penumbra: 0.2,
    };
    const spotAdded = validatedClone(withSpot);
    handle = applyWithoutRebuild(handle, document, spotAdded);
    document = spotAdded;
    const spotEdited = structuredClone(document);
    const spot = spotEdited.lights["light-spot"];
    if (spot?.type !== "spot") {
      throw new Error("expected a spot light");
    }
    spot.color = "#88aaff";
    spot.intensity = 6;
    spot.position = { x: 1, y: 5, z: -2 };
    spot.target = { x: 0.2, y: 0.4, z: 0.1 };
    spot.distance = 20;
    spot.decay = 1;
    spot.angle = Math.PI / 5;
    spot.penumbra = 0.45;
    const spotUpdated = validatedClone(spotEdited);
    handle = applyWithoutRebuild(handle, document, spotUpdated);
    document = spotUpdated;
    expectHandlesMatch(handle, document);

    const withoutSpot = structuredClone(document);
    delete withoutSpot.lights["light-spot"];
    const spotRemoved = validatedClone(withoutSpot);
    handle = applyWithoutRebuild(handle, document, spotRemoved);
    document = spotRemoved;
    expect(handle.getLight("light-spot")).toBeUndefined();
    expectHandlesMatch(handle, document);

    const cameraId = document.activeCameraId;
    const fovChanged = must(setCameraFov(document, cameraId, 28));
    handle = applyWithoutRebuild(handle, document, fovChanged);
    document = fovChanged;
    expectHandlesMatch(handle, document);

    const secondCamera = structuredClone(document);
    secondCamera.cameras["camera-alt"] = {
      id: "camera-alt",
      type: "perspective",
      fov: 22,
      near: 0.2,
      far: 400,
      position: { x: 8, y: 2, z: 4 },
      target: { x: 0, y: 1, z: 0 },
    };
    secondCamera.activeCameraId = "camera-alt";
    const cameraSwitched = validatedClone(secondCamera);
    handle = applyWithoutRebuild(handle, document, cameraSwitched);
    document = cameraSwitched;
    expect(handle.getDocumentCamera().id).toBe("camera-alt");
    expectHandlesMatch(handle, document);

    const background = must(setSceneBackgroundColor(document, "#102030"));
    handle = applyWithoutRebuild(handle, document, background);
    document = background;
    expectHandlesMatch(handle, document);

    const transform = document.objects[id]?.transform;
    if (transform === undefined) {
      throw new Error("missing transform");
    }
    const moved = must(
      setObjectTransform(document, id, {
        ...transform,
        position: { x: 1.5, y: 0.25, z: -0.5 },
      }),
    );
    const operations = diffScenes(document, moved);
    expect(operations).toEqual([
      {
        type: "updateTransform",
        id,
        transform: moved.objects[id]?.transform,
      },
    ]);
    handle = applyWithoutRebuild(handle, document, moved);
    expectHandlesMatch(handle, moved);
    handle.dispose();
  });

  it("keeps the same Object3D for visibility and rename, and a new mesh for geometry", () => {
    const document = must(addPrimitiveToScene(createDefaultScene(), "cube"));
    const handle = build(document);
    const id = objectId(document);
    const original = handle.getObject(id);
    expect(original).toBeDefined();
    const hidden = must(setObjectVisible(document, id, false));
    applyWithoutRebuild(handle, document, hidden);
    expect(handle.getObject(id)).toBe(original);
    const renamed = must(renameObject(hidden, id, "Still attached"));
    applyWithoutRebuild(handle, hidden, renamed);
    expect(handle.getObject(id)).toBe(original);
    const next = structuredClone(renamed);
    const mesh = next.objects[id];
    if (mesh?.type !== "mesh" || mesh.geometry.type !== "box") {
      throw new Error("expected a box");
    }
    mesh.geometry = { ...mesh.geometry, depth: 2 };
    const replaced = validatedClone(next);
    applyWithoutRebuild(handle, renamed, replaced);
    const nextMesh = handle.getObject(id);
    expect(nextMesh).not.toBe(original);
    expect(nextMesh?.name).toBe("Still attached");
    expect(
      nextMesh === undefined
        ? undefined
        : userDataString(nextMesh.userData as object, "motionforgeId"),
    ).toBe(id);
    handle.dispose();
  });

  it("disposes a replaced geometry once and does not dispose a shared material", () => {
    const first = must(
      addPrimitiveToScene(createDefaultScene(), "cube", { name: "A" }),
    );
    const firstId = objectId(first);
    const document = must(addPrimitiveToScene(first, "cube", { name: "B" }));
    const handle = build(document);
    const mesh = handle.getObject(firstId);
    if (
      !(mesh instanceof Mesh) ||
      !(mesh.material instanceof MeshStandardMaterial)
    ) {
      throw new Error("expected a standard mesh");
    }
    const geometryDispose = vi.spyOn(mesh.geometry, "dispose");
    const materialDispose = vi.spyOn(mesh.material, "dispose");
    const next = structuredClone(document);
    const object = next.objects[firstId];
    if (object?.type !== "mesh" || object.geometry.type !== "box") {
      throw new Error("expected a box");
    }
    object.geometry = { ...object.geometry, width: 4 };
    const replaced = validatedClone(next);
    applyWithoutRebuild(handle, document, replaced);
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).not.toHaveBeenCalled();
    const colored = must(
      setMaterialColor(replaced, "material-default", "#15151c"),
    );
    applyWithoutRebuild(handle, replaced, colored);
    expect(materialDispose).not.toHaveBeenCalled();
    const secondId = Object.keys(colored.objects).find((id) => id !== firstId);
    const other =
      secondId === undefined ? undefined : handle.getObject(secondId);
    const updated = handle.getObject(firstId);
    if (
      updated instanceof Mesh &&
      other instanceof Mesh &&
      updated.material instanceof MeshStandardMaterial
    ) {
      expect(other.material).toBe(updated.material);
      expect(updated.material.color.getHexString()).toBe("15151c");
    }
    handle.dispose();
  });

  it("disposes a removed object's geometry once and drops a removed light", () => {
    const document = must(addPrimitiveToScene(createDefaultScene(), "sphere"));
    const handle = build(document);
    const id = objectId(document);
    const mesh = handle.getObject(id);
    if (!(mesh instanceof Mesh)) {
      throw new Error("expected a mesh");
    }
    const geometryDispose = vi.spyOn(mesh.geometry, "dispose");
    const directionalId = lightIdOf(document, "directional");
    const directional = handle.getLight(directionalId);
    if (!(directional instanceof DirectionalLight)) {
      throw new Error("expected a directional light");
    }
    const target = directional.target;
    const removedObject = must(removeObjectFromScene(document, id));
    applyWithoutRebuild(handle, document, removedObject);
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(handle.getObject(id)).toBeUndefined();
    const withoutLight = structuredClone(removedObject);
    delete withoutLight.lights[directionalId];
    const removedLight = validatedClone(withoutLight);
    applyWithoutRebuild(handle, removedObject, removedLight);
    expect(handle.getLight(directionalId)).toBeUndefined();
    expect(target.parent).toBeNull();
    let leftover = false;
    handle.scene.traverse((node) => {
      if (
        node === target ||
        userDataString(node.userData as object, "motionforgeId") ===
          directionalId
      ) {
        leftover = true;
      }
    });
    expect(leftover).toBe(false);
    expectHandlesMatch(handle, removedLight);
    handle.dispose();
  });

  it("rebuilds from the current document when one patch throws", () => {
    const document = must(addPrimitiveToScene(createDefaultScene(), "cube"));
    const handle = build(document);
    const id = objectId(document);
    let syncBuilds = 0;
    const onPatchFailure = vi.fn();
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const result = applyOperations(
      handle,
      [
        { type: "setVisible", id, visible: false },
        { type: "reparent", id, parentId: "missing-parent" },
      ],
      {
        document,
        rebuild: (next) => {
          syncBuilds += 1;
          return build(next);
        },
        onPatchFailure,
      },
    );
    expect(onPatchFailure).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();
    expect(String(errorSpy.mock.calls[0]?.[1])).toContain("missing-parent");
    expect(syncBuilds).toBe(1);
    expect(result).not.toBe(handle);
    expect(result.getObject(id)?.visible).toBe(true);
    expectHandlesMatch(result, document);
    result.dispose();
    errorSpy.mockRestore();
  });

  it("matches a fresh build after a seeded sequence of valid edits", () => {
    let state = 20261208;
    const random = (): number => {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
    const pick = <T>(items: readonly T[]): T => {
      const item = items[Math.floor(random() * items.length)];
      if (item === undefined) {
        throw new Error("empty pick");
      }
      return item;
    };
    let document = createDefaultScene();
    let handle = build(document);
    let applied = 0;
    const colors = [
      "#112233",
      "#3a4a7a",
      "#15151c",
      "#2a3350",
      "#176bff",
    ] as const;
    for (let step = 0; step < 40; step += 1) {
      const roll = random();
      let next: SceneDocument | null = null;
      const ids = Object.keys(document.objects);
      if (roll < 0.18 && ids.length < 5) {
        const kind = pick(["cube", "sphere", "plane"] as const);
        const parentId = ids.length > 0 && random() > 0.5 ? pick(ids) : null;
        const added = addPrimitiveToScene(document, kind, {
          name: `n${String(step)}`,
          parentId,
        });
        next = added.ok ? added.data : null;
      } else if (roll < 0.32 && ids.length > 0) {
        const id = pick(ids);
        const renamed = renameObject(document, id, `name-${String(step)}`);
        next = renamed.ok ? renamed.data : null;
      } else if (roll < 0.44 && ids.length > 0) {
        const id = pick(ids);
        const visible = document.objects[id]?.visible !== true;
        const toggled = setObjectVisible(document, id, visible);
        next = toggled.ok ? toggled.data : null;
      } else if (roll < 0.56) {
        const colored = setMaterialColor(
          document,
          "material-default",
          pick(colors),
        );
        next = colored.ok ? colored.data : null;
      } else if (roll < 0.68) {
        const directionalId = lightIdOf(document, "directional");
        const intensity = setLightIntensity(
          document,
          directionalId,
          0.4 + random() * 3,
        );
        if (intensity.ok) {
          const positioned = moveLight(intensity.data, directionalId, {
            x: random() * 4,
            y: 2 + random() * 6,
            z: random() * 4,
          });
          next = positioned.ok ? positioned.data : null;
        }
      } else if (roll < 0.78) {
        const fov = setCameraFov(
          document,
          document.activeCameraId,
          20 + random() * 50,
        );
        next = fov.ok ? fov.data : null;
      } else if (roll < 0.86) {
        const background = setSceneBackgroundColor(document, pick(colors));
        next = background.ok ? background.data : null;
      } else if (ids.length > 0) {
        const id = pick(ids);
        const current = document.objects[id];
        if (current !== undefined) {
          const moved = setObjectTransform(document, id, {
            ...current.transform,
            position: {
              x: current.transform.position.x + random(),
              y: current.transform.position.y,
              z: current.transform.position.z,
            },
          });
          next = moved.ok ? moved.data : null;
        }
      }
      if (next === null || next === document) {
        continue;
      }
      handle = applyWithoutRebuild(handle, document, next);
      document = next;
      applied += 1;
    }
    expect(applied).toBeGreaterThan(15);
    expectHandlesMatch(handle, document);
    handle.dispose();
  });
});
