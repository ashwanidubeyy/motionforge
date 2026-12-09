import { createSetRigidBodyCommand } from "@motionforge/editor";
import type { MeshObject, RigidBodySpec } from "@motionforge/schema";
import { executeSceneCommand } from "../../actions/scene-command-executor";
import { UI } from "../../constants/ui";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorSection } from "./InspectorSection";
import { InspectorSelectField } from "./InspectorSelectField";

type InspectorRigidBodySectionProps = {
  objectId: string;
  object: MeshObject;
};

export function InspectorRigidBodySection({
  objectId,
  object,
}: InspectorRigidBodySectionProps) {
  const document = useSceneStore((state) => state.document);
  const spec: RigidBodySpec = object.rigidBody ?? {
    type: "dynamic",
    collider: "box",
  };

  return (
    <InspectorSection
      title={UI.inspector.physicsSection}
      helpText={UI.help.rigidBody}
    >
      <InspectorSelectField
        label={UI.inspector.rigidBody.type}
        hint={UI.tips.inspector.physics.bodyType}
        documentValue={object.rigidBody === undefined ? "none" : spec.type}
        options={[
          { value: "none", label: UI.inspector.rigidBody.none },
          { value: "fixed", label: UI.inspector.rigidBody.fixed },
          { value: "dynamic", label: UI.inspector.rigidBody.dynamic },
          { value: "kinematic", label: UI.inspector.rigidBody.kinematic },
        ]}
        onCommit={(value) => {
          const draft =
            value === "none"
              ? createSetRigidBodyCommand(document, objectId, null)
              : createSetRigidBodyCommand(document, objectId, {
                  type: value as RigidBodySpec["type"],
                  collider: spec.collider,
                });
          if (draft.ok) {
            executeSceneCommand(draft.data);
          }
        }}
      />
      {object.rigidBody !== undefined ? (
        <InspectorSelectField
          label={UI.inspector.rigidBody.collider}
          hint={UI.tips.inspector.physics.collider}
          documentValue={spec.collider}
          options={[
            { value: "box", label: UI.inspector.rigidBody.colliderBox },
            { value: "sphere", label: UI.inspector.rigidBody.colliderSphere },
            { value: "mesh", label: UI.inspector.rigidBody.colliderMesh },
          ]}
          onCommit={(value) => {
            const draft = createSetRigidBodyCommand(document, objectId, {
              type: spec.type,
              collider: value as RigidBodySpec["collider"],
            });
            if (draft.ok) {
              executeSceneCommand(draft.data);
            }
          }}
        />
      ) : null}
    </InspectorSection>
  );
}