import {
  Material,
  Mesh,
  Texture,
  type BufferGeometry,
  type Object3D,
} from "three";

type DisposableMesh = Mesh<BufferGeometry, Material>;

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) {
    if (value instanceof Texture) {
      value.dispose();
    }
  }
  material.dispose();
}

function disposeMeshMaterial(material: Material | Material[]): void {
  if (Array.isArray(material)) {
    for (const entry of material) {
      disposeMaterial(entry);
    }
    return;
  }
  disposeMaterial(material);
}

export function disposeObject3DDeep(root: Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) {
      return;
    }
    const mesh = node as DisposableMesh;
    mesh.geometry.dispose();
    disposeMeshMaterial(mesh.material);
  });
}