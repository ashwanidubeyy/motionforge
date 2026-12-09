import type {
  GroupObject,
  MeshGeometry,
  MeshObject,
  ModelObject,
} from "@motionforge/schema";
import { Group, Mesh } from "three";
import type { BufferGeometry, Material } from "three";
import type { GeometryFactory } from "./geometry-factory.js";
import { applyTransformToObject3D } from "./transform.js";

export class ObjectFactory {
  constructor(private readonly geometryFactory: GeometryFactory) {}

  createGeometry(geometry: MeshGeometry): BufferGeometry {
    return this.geometryFactory.create(geometry);
  }

  createMesh(
    documentObject: MeshObject,
    material: Material,
  ): Mesh<BufferGeometry, Material> {
    const geometry = this.geometryFactory.create(documentObject.geometry);
    const mesh = new Mesh(geometry, material);
    mesh.name = documentObject.name;
    mesh.visible = documentObject.visible;
    mesh.userData.motionforgeId = documentObject.id;
    applyTransformToObject3D(mesh, documentObject.transform);
    return mesh;
  }

  createGroup(documentObject: GroupObject): Group {
    const group = new Group();
    group.name = documentObject.name;
    group.visible = documentObject.visible;
    group.userData.motionforgeId = documentObject.id;
    applyTransformToObject3D(group, documentObject.transform);
    return group;
  }

  createModelPlaceholder(documentObject: ModelObject): Group {
    const group = new Group();
    group.name = documentObject.name;
    group.visible = documentObject.visible;
    group.userData.motionforgeId = documentObject.id;
    group.userData.motionforgeModelPending = true;
    applyTransformToObject3D(group, documentObject.transform);
    return group;
  }
}
