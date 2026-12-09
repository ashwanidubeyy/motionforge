import { Mesh, type Object3D } from "three";

const RESTORE_KEY = "meshEditRaycastRestore";

function restoreMeshRaycast(mesh: Mesh): void {
  const stored = mesh.userData[RESTORE_KEY];
  if (typeof stored === "function") {
    mesh.raycast = stored as Mesh["raycast"];
    delete mesh.userData[RESTORE_KEY];
    return;
  }
  mesh.raycast = Mesh.prototype.raycast;
}

export function setMeshEditTargetPickable(
  objectRoot: Object3D,
  pickable: boolean,
): void {
  objectRoot.traverse((child) => {
    if (!("isMesh" in child) || child.isMesh !== true) {
      return;
    }
    const mesh = child as Mesh;
    if (!pickable) {
      if (mesh.userData[RESTORE_KEY] === undefined) {
        mesh.userData[RESTORE_KEY] = mesh.raycast;
      }
      mesh.raycast = () => {
        return;
      };
      return;
    }
    restoreMeshRaycast(mesh);
  });
}