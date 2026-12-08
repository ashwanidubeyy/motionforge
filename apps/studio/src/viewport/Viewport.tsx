import { useMemo, useState } from "react";
import { activeCameraSnapshot } from "./active-camera-snapshot";
import { UI } from "../constants/ui";
import { getEditorCameraConfigFromDocument } from "./editor-camera-config";
import { useSceneStore } from "../stores/scene-store";
import { isWebGL2Available } from "./webgl";
import { ViewportFeedbackBanner } from "../components/ViewportFeedbackBanner";
import { ViewportCanvas } from "./ViewportCanvas";
import { ViewportMessage } from "./ViewportMessage";

export function Viewport() {
  const webgl2Available = useMemo(() => isWebGL2Available(), []);
  const backgroundColor = useSceneStore(
    (state) => state.document.settings.backgroundColor,
  );
  const activeCameraKey = useSceneStore((state) =>
    activeCameraSnapshot(state.document),
  );
  const cameraConfig = useMemo(
    () => getEditorCameraConfigFromDocument(useSceneStore.getState().document),
    [activeCameraKey],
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
        key={String(canvasSession)}
        cameraConfig={cameraConfig}
        cameraRigKey={activeCameraKey}
        backgroundColor={backgroundColor}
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
