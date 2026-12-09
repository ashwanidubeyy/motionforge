import { UI } from "../constants/ui";
import { objectIdOfSelection } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { InspectorCameraSection } from "./inspector/InspectorCameraSection";
import { InspectorLightSection } from "./inspector/InspectorLightSection";
import { InspectorObjectPanel } from "./inspector/InspectorObjectPanel";
import { InspectorSceneSection } from "./inspector/InspectorSceneSection";
import { InspectorBloomSection } from "./inspector/InspectorBloomSection";
import { InspectorScenePhysicsSection } from "./inspector/InspectorScenePhysicsSection";

export function InspectorPanel() {
  const selection = useSelectionStore((state) => state.selection);
  const document = useSceneStore((state) => state.document);
  const objectId = objectIdOfSelection(selection);

  const body = (() => {
    if (selection === null) {
      return (
        <p className="px-4 pt-4 text-sm text-editor-muted">
          {UI.inspector.emptySelection}
        </p>
      );
    }
    if (selection.kind === "light") {
      return <InspectorLightSection lightId={selection.id} />;
    }
    if (selection.kind === "camera") {
      return <InspectorCameraSection cameraId={selection.id} />;
    }
    if (objectId === null) {
      return (
        <p className="px-4 pt-4 text-sm text-editor-muted">
          {UI.inspector.emptySelection}
        </p>
      );
    }
    const object = document.objects[objectId];
    if (object === undefined) {
      return (
        <p className="px-4 pt-4 text-sm text-editor-muted">
          {UI.inspector.missingObject}
        </p>
      );
    }
    return <InspectorObjectPanel objectId={objectId} object={object} />;
  })();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
      {body}
      <InspectorSceneSection />
      <InspectorScenePhysicsSection />
      <InspectorBloomSection />
    </div>
  );
}