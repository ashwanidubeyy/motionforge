import { useMemo, useState } from "react";
import { UI } from "../constants/ui";
import { getEditorCameraConfigFromDefaultScene } from "./editor-camera-config";
import { isWebGL2Available } from "./webgl";
import { ViewportFeedbackBanner } from "../components/ViewportFeedbackBanner";
import { ViewportCanvas } from "./ViewportCanvas";
import { ViewportMessage } from "./ViewportMessage";

export function Viewport() {
  const webgl2Available = useMemo(() => isWebGL2Available(), []);
  const cameraConfig = useMemo(
    () => getEditorCameraConfigFromDefaultScene(),
    [],
  );
  const [contextLost, setContextLost] = useState(false);
  const [canvasSession, setCanvasSession] = useState(0);

  if (!webgl2Available) {
    return (
      <section
        className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-editor-viewport"
        aria-label={UI.viewport.ariaLabel}
      >
        <ViewportMessage message={UI.viewport.webgl2Unavailable} />
      </section>
    );
  }

  return (
    <section
      className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-editor-viewport"
      aria-label={UI.viewport.ariaLabel}
    >
      <ViewportCanvas
        key={canvasSession}
        cameraConfig={cameraConfig}
        onContextLost={() => {
          setContextLost(true);
        }}
        onContextRestored={() => {
          setContextLost(false);
          setCanvasSession((value) => value + 1);
        }}
      />
      <ViewportFeedbackBanner />
      {contextLost ? (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-editor-viewport/90 px-6"
          role="status"
        >
          <ViewportMessage message={UI.viewport.contextLost} />
        </div>
      ) : null}
    </section>
  );
}