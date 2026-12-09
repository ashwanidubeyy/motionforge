import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Object3D } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();

function parseGltfBuffer(
  data: ArrayBuffer,
  resourcePath: string,
): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    loader.parse(
      data,
      resourcePath,
      (gltf) => {
        resolve(gltf);
      },
      (error) => {
        reject(
          error instanceof Error
            ? error
            : new Error("Failed to parse GLTF buffer"),
        );
      },
    );
  });
}

export async function loadGltfSceneFromFileUri(uri: string): Promise<Object3D> {
  const filePath = fileURLToPath(uri);
  const bytes = await readFile(filePath);
  const copy = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  );
  const gltf = await parseGltfBuffer(copy, dirname(filePath));
  return gltf.scene;
}