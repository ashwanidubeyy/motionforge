import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type Scene,
} from "three";
import type { SceneDocument } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";

const RECEIVER_SIZE = 50;
const RECEIVER_Y = -0.02;

function sceneHasGroundPlane(document: SceneDocument): boolean {
  for (const object of Object.values(document.objects)) {
    if (object.type === "mesh" && object.geometry.type === "plane") {
      return true;
    }
  }
  return false;
}

type EditorShadowReceiverProps = {
  scene: Scene;
};

export function EditorShadowReceiver({ scene }: EditorShadowReceiverProps) {
  const invalidate = useThree((state) => state.invalidate);
  const meshRef = useRef<Mesh | null>(null);
  const document = useSceneStore((state) => state.document);
  const shadowsEnabled = document.settings.shadows?.enabled ?? true;
  const active = !sceneHasGroundPlane(document);

  useEffect(() => {
    if (!active) {
      return;
    }
    const geometry = new PlaneGeometry(RECEIVER_SIZE, RECEIVER_SIZE);
    const material = new MeshStandardMaterial({
      color: 0x252525,
      roughness: 0.88,
      metalness: 0,
    });
    const mesh = new Mesh(geometry, material);
    mesh.name = "EditorShadowReceiver";
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = RECEIVER_Y;
    mesh.userData.motionforgeEditorOnly = true;
    mesh.userData.motionforgeEditorShadowReceiver = true;
    mesh.receiveShadow =
      useSceneStore.getState().document.settings.shadows?.enabled ?? true;
    mesh.castShadow = false;
    scene.add(mesh);
    meshRef.current = mesh;
    invalidate();
    return () => {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      meshRef.current = null;
    };
  }, [active, invalidate, scene]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (mesh === null) {
      return;
    }
    mesh.receiveShadow = shadowsEnabled && active;
    invalidate();
  }, [active, invalidate, shadowsEnabled]);

  return null;
}