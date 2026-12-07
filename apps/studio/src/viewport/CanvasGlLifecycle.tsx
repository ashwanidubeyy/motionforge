import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

type CanvasGlLifecycleProps = {
  onContextLost: () => void;
  onContextRestored: () => void;
};

export function CanvasGlLifecycle({
  onContextLost,
  onContextRestored,
}: CanvasGlLifecycleProps) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event: Event): void => {
      event.preventDefault();
      onContextLost();
    };
    const handleRestored = (): void => {
      onContextRestored();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", handleRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
    };
  }, [gl, onContextLost, onContextRestored]);

  return null;
}