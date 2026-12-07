import type { MeshObject } from "@motionforge/schema";
import { Mesh } from "three";
import type { BufferGeometry, Material } from "three";
import type { GeometryFactory } from "./geometry-factory.js";
import { applyTransformToObject3D } from "./transform.js";

export class ObjectFactory {
  constructor(private readonly geometryFactory: GeometryFactory) {}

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
}