import { MotionCanvas } from "@motionforge/react";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";

export function App() {
  return (
    <MotionCanvas
      scene={JSON.stringify(sceneWithPrimitivesFixture)}
      responsive
    />
  );
}