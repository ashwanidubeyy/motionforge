import type { BloomSettings, SceneDocument } from "@motionforge/schema";
import type RAPIER from "@dimforge/rapier3d-compat";
import type { WebGLRenderer } from "three";
import type { ClipPlaybackPort } from "./clip-playback-port.js";
import { InteractionRuntime } from "./interaction-runtime.js";
import { ParticleBurstRunner } from "./particle-burst-runner.js";
import { PhysicsWorld } from "./physics-world.js";
import { PostProcessingPipeline } from "./post-processing-pipeline.js";
import type { SceneHandle } from "./scene-handle.js";

export type SceneRuntimeExtensions = {
  interaction: InteractionRuntime;
  particles: ParticleBurstRunner;
  physics: PhysicsWorld | null;
  postProcessing: PostProcessingPipeline | null;
  dispose: () => void;
  step: (deltaSeconds: number, nowSeconds: number) => void;
  resizePostProcessing: (width: number, height: number) => void;
  render: (renderer: WebGLRenderer, handle: SceneHandle) => void;
};

export type CreateSceneRuntimeExtensionsOptions = {
  document: SceneDocument;
  handle: SceneHandle;
  playback: ClipPlaybackPort;
  rapier?: typeof RAPIER;
  renderer?: WebGLRenderer;
  getScrollProgress?: () => number;
  onInvalidate?: () => void;
};

export async function createSceneRuntimeExtensions(
  options: CreateSceneRuntimeExtensionsOptions,
): Promise<SceneRuntimeExtensions> {
  const particles = new ParticleBurstRunner(options.handle, options.document);
  const interaction = new InteractionRuntime({
    document: options.document,
    handle: options.handle,
    playback: options.playback,
    particles,
    getScrollProgress: options.getScrollProgress,
    onAfterAction: options.onInvalidate,
  });

  let physics: PhysicsWorld | null = null;
  if (options.rapier !== undefined) {
    await options.rapier.init();
    physics = PhysicsWorld.create(
      options.document,
      options.handle,
      options.rapier,
    );
  }

  let postProcessing: PostProcessingPipeline | null = null;
  const bloom = readBloomSettings(options.document);
  if (
    bloom !== null &&
    bloom.enabled &&
    options.renderer !== undefined
  ) {
    postProcessing = PostProcessingPipeline.create(
      options.renderer,
      options.handle.scene,
      options.handle.camera,
      bloom,
    );
  }

  interaction.mount();

  const dispose = (): void => {
    interaction.dispose();
    particles.dispose();
    physics?.dispose();
    postProcessing?.dispose();
  };

  return {
    interaction,
    particles,
    physics,
    postProcessing,
    dispose,
    step: (deltaSeconds, nowSeconds) => {
      if (physics !== null) {
        physics.step(deltaSeconds, options.handle);
        options.onInvalidate?.();
      }
      particles.step(nowSeconds);
    },
    resizePostProcessing: (width, height) => {
      postProcessing?.setSize(width, height);
    },
    render: (renderer, handle) => {
      if (postProcessing !== null && postProcessing !== undefined) {
        postProcessing.render();
        return;
      }
      renderer.render(handle.scene, handle.camera);
    },
  };
}

export function readBloomSettings(
  document: SceneDocument,
): BloomSettings | null {
  return document.settings.postProcessing?.bloom ?? null;
}

export function updateRuntimeDocument(
  extensions: SceneRuntimeExtensions,
  document: SceneDocument,
): void {
  extensions.interaction.updateDocument(document);
  extensions.particles.updateDocument(document);
  const bloom = readBloomSettings(document);
  if (extensions.postProcessing !== null && bloom !== null) {
    extensions.postProcessing.updateSettings(bloom);
  }
}