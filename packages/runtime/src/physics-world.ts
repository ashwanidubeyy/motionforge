import type { MeshGeometry, MeshObject, SceneDocument } from "@motionforge/schema";
import type RAPIER from "@dimforge/rapier3d-compat";
import type { Object3D } from "three";
import { Euler, Quaternion, Vector3 } from "three";
import type { SceneHandle } from "./scene-handle.js";

type BodyBinding = {
  objectId: string;
  body: RAPIER.RigidBody;
  kinematic: boolean;
};

const tmpPosition = new Vector3();
const tmpQuaternion = new Quaternion();

export class PhysicsWorld {
  private readonly world: RAPIER.World;

  private readonly bindings: BodyBinding[] = [];

  private disposed = false;

  private constructor(world: RAPIER.World, bindings: BodyBinding[]) {
    this.world = world;
    this.bindings = bindings;
  }

  static create(
    document: SceneDocument,
    handle: SceneHandle,
    R: typeof RAPIER,
  ): PhysicsWorld | null {
    if (!document.physics.enabled) {
      return null;
    }
    const gravity = document.physics.gravity;
    const world = new R.World({ x: gravity.x, y: gravity.y, z: gravity.z });
    const bindings: BodyBinding[] = [];

    for (const object of Object.values(document.objects)) {
      if (object.type !== "mesh" || object.rigidBody === undefined) {
        continue;
      }
      const object3D = handle.getObject(object.id);
      if (object3D === undefined) {
        continue;
      }
      const bodyDesc =
        object.rigidBody.type === "dynamic"
          ? R.RigidBodyDesc.dynamic()
          : object.rigidBody.type === "kinematic"
            ? R.RigidBodyDesc.kinematicPositionBased()
            : R.RigidBodyDesc.fixed();
      tmpPosition.set(
        object.transform.position.x,
        object.transform.position.y,
        object.transform.position.z,
      );
      const euler = new Euler(
        object.transform.rotation.x,
        object.transform.rotation.y,
        object.transform.rotation.z,
        "XYZ",
      );
      tmpQuaternion.setFromEuler(euler);
      bodyDesc.setTranslation(
        tmpPosition.x,
        tmpPosition.y,
        tmpPosition.z,
      );
      bodyDesc.setRotation({
        x: tmpQuaternion.x,
        y: tmpQuaternion.y,
        z: tmpQuaternion.z,
        w: tmpQuaternion.w,
      });
      const body = world.createRigidBody(bodyDesc);
      const colliderDesc = colliderForMesh(object, R);
      if (colliderDesc !== null) {
        world.createCollider(colliderDesc, body);
      }
      bindings.push({
        objectId: object.id,
        body,
        kinematic: object.rigidBody.type === "kinematic",
      });
      syncBodyFromObject(object3D, body);
    }

    return new PhysicsWorld(world, bindings);
  }

  step(deltaSeconds: number, handle: SceneHandle): void {
    if (this.disposed) {
      return;
    }
  void deltaSeconds;
    this.world.step();
    for (const binding of this.bindings) {
      const object3D = handle.getObject(binding.objectId);
      if (object3D === undefined) {
        continue;
      }
      if (binding.body.isFixed() || binding.kinematic) {
        syncBodyFromObject(object3D, binding.body);
        continue;
      }
      const translation = binding.body.translation();
      const rotation = binding.body.rotation();
      object3D.position.set(translation.x, translation.y, translation.z);
      object3D.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.world.free();
  }
}

function syncBodyFromObject(object3D: Object3D, body: RAPIER.RigidBody): void {
  object3D.updateWorldMatrix(true, false);
  const position = object3D.getWorldPosition(tmpPosition);
  const quaternion = object3D.getWorldQuaternion(tmpQuaternion);
  body.setTranslation({ x: position.x, y: position.y, z: position.z }, true);
  body.setRotation(
    { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w },
    true,
  );
}

function colliderForMesh(
  mesh: MeshObject,
  R: typeof RAPIER,
): RAPIER.ColliderDesc | null {
  const spec = mesh.rigidBody;
  if (spec === undefined) {
    return null;
  }
  switch (spec.collider) {
    case "box":
      return boxCollider(mesh.geometry, R);
    case "sphere":
      return sphereCollider(mesh.geometry, R);
    case "mesh":
      return boxCollider(mesh.geometry, R);
    default:
      return null;
  }
}

function boxCollider(
  geometry: MeshGeometry,
  R: typeof RAPIER,
): RAPIER.ColliderDesc | null {
  if (geometry.type === "box") {
    return R.ColliderDesc.cuboid(
      Math.max(geometry.width, 0.001) / 2,
      Math.max(geometry.height, 0.001) / 2,
      Math.max(geometry.depth, 0.001) / 2,
    );
  }
  if (geometry.type === "plane") {
    return R.ColliderDesc.cuboid(
      Math.max(geometry.width, 0.001) / 2,
      0.01,
      Math.max(geometry.height, 0.001) / 2,
    );
  }
  if (geometry.type === "cylinder") {
    const radius = Math.max(geometry.radiusTop, geometry.radiusBottom) / 2;
    return R.ColliderDesc.cylinder(
      Math.max(geometry.height, 0.001) / 2,
      Math.max(radius, 0.001),
    );
  }
  if (geometry.type === "torus") {
    return R.ColliderDesc.ball(Math.max(geometry.radius, 0.001));
  }
  if (geometry.type === "sphere") {
    return R.ColliderDesc.ball(Math.max(geometry.radius, 0.001));
  }
  return null;
}

function sphereCollider(
  geometry: MeshGeometry,
  R: typeof RAPIER,
): RAPIER.ColliderDesc | null {
  if (geometry.type === "sphere") {
    return R.ColliderDesc.ball(Math.max(geometry.radius, 0.001));
  }
  return boxCollider(geometry, R);
}