import { createSetPhysicsCommand } from "@motionforge/editor";
import type { Vec3 } from "@motionforge/schema";
import { executeSceneCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorSection } from "./InspectorSection";
import { InspectorVec3Fields } from "./InspectorVec3Fields";

export function InspectorScenePhysicsSection() {
  const document = useSceneStore((state) => state.document);
  const physics = document.physics;

  return (
    <InspectorSection title={UI.inspector.scenePhysicsSection}>
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={physics.enabled}
          onChange={(event) => {
            const draft = createSetPhysicsCommand(document, {
              ...physics,
              enabled: event.target.checked,
            });
            if (draft.ok) {
              executeSceneCommand(draft.data);
            }
          }}
        />
        <span>{UI.inspector.scenePhysics.enabled}</span>
      </label>
      <InspectorVec3Fields
        title={UI.inspector.scenePhysics.gravity}
        values={physics.gravity}
        onCommitAxis={(axis, value) => {
          const gravity: Vec3 = { ...physics.gravity, [axis]: value };
          const draft = createSetPhysicsCommand(document, {
            ...physics,
            gravity,
          });
          if (draft.ok) {
            executeSceneCommand(draft.data);
          }
        }}
      />
    </InspectorSection>
  );
}