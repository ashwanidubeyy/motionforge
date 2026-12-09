import {
  createEmptyScene,
  type GroupObject,
} from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { Object3D } from "three";
import { snapWorldVec3ToObjectOrigins } from "./snap-objects";

function group(id: string): GroupObject {
  return {
    id,
    name: id,
    type: "group",
    parentId: null,
    visible: true,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

describe("snapWorldVec3ToObjectOrigins", () => {
  it("snaps each axis independently when within threshold", () => {
    const a = new Object3D();
    a.position.set(2, 0, 0);
    const b = new Object3D();
    b.position.set(0, 3, 0);
    const moving = new Object3D();
    moving.position.set(1.9, 2.95, 4);
    const base = createEmptyScene({ name: "snap-objects" });
    const document = {
      ...base,
      objects: {
        a: group("a"),
        b: group("b"),
        moving: group("moving"),
      },
      rootIds: ["a", "b", "moving"],
    };
    const map = new Map([
      ["a", a],
      ["b", b],
      ["moving", moving],
    ]);
    const snapped = snapWorldVec3ToObjectOrigins({
      worldPosition: { x: 1.9, y: 2.95, z: 4 },
      objectId: "moving",
      document,
      objectMap: map,
      threshold: 0.5,
    });
    expect(snapped).toEqual({ x: 2, y: 3, z: 4 });
  });
});