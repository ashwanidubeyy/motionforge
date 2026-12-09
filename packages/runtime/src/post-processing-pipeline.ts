import type { BloomSettings } from "@motionforge/schema";
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
} from "postprocessing";
import type { PerspectiveCamera, Scene, WebGLRenderer } from "three";

export class PostProcessingPipeline {
  private readonly composer: EffectComposer;

  private readonly bloom: BloomEffect;

  private disposed = false;

  private constructor(
    composer: EffectComposer,
    bloom: BloomEffect,
  ) {
    this.composer = composer;
    this.bloom = bloom;
  }

  static create(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    settings: BloomSettings,
  ): PostProcessingPipeline {
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      intensity: settings.strength,
      luminanceThreshold: settings.threshold,
      luminanceSmoothing: settings.radius,
      mipmapBlur: true,
    });
    const effectPass = new EffectPass(camera, bloom);
    composer.addPass(effectPass);
    return new PostProcessingPipeline(composer, bloom);
  }

  setSize(width: number, height: number): void {
    if (this.disposed) {
      return;
    }
    this.composer.setSize(width, height);
  }

  updateSettings(settings: BloomSettings): void {
    if (this.disposed) {
      return;
    }
    this.bloom.intensity = settings.strength;
    this.bloom.luminanceMaterial.threshold = settings.threshold;
    this.bloom.luminanceMaterial.smoothing = settings.radius;
    this.bloom.intensity = settings.enabled ? settings.strength : 0;
  }

  render(): void {
    if (this.disposed) {
      return;
    }
    this.composer.render();
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.composer.dispose();
  }
}