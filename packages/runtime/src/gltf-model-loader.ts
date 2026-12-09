import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Object3D } from "three";

export type LoadedGltfModel = {
  root: Object3D;
  dispose: () => void;
};

const loader = new GLTFLoader();

export async function loadGltfModelFromUri(
  uri: string,
): Promise<LoadedGltfModel> {
  const gltf = await loader.loadAsync(uri);
  const root = gltf.scene;
  return {
    root,
    dispose: () => {
      root.removeFromParent();
    },
  };
}