import type { PerspectiveCamera, Vec3 } from "@motionforge/schema";
import {
  commitInspectorActiveCamera,
  commitInspectorCamera,
} from "../../actions/inspector-edits";
import { UI } from "../../constants/ui";
import { formatInspectorNumber, parseInspectorNumber } from "../../inspector/angle-units";
import { useSceneStore } from "../../stores/scene-store";
import { HintedButton } from "../HintedButton";
import { InspectorNumberField } from "./InspectorNumberField";
import { InspectorSection } from "./InspectorSection";
import { InspectorVec3Fields } from "./InspectorVec3Fields";

function patchVec3(vector: Vec3, axis: keyof Vec3, value: number): Vec3 {
  if (vector[axis] === value) {
    return vector;
  }
  return { ...vector, [axis]: value };
}

export function InspectorCameraSection({ cameraId }: { cameraId: string }) {
  const document = useSceneStore((state) => state.document);
  const camera = document.cameras[cameraId];
  if (camera === undefined) {
    return (
      <p className="p-4 text-sm text-editor-muted">{UI.inspector.missingCamera}</p>
    );
  }

  const isActive = document.activeCameraId === cameraId;

  const commit = (next: PerspectiveCamera) => {
    commitInspectorCamera(next);
  };

  const readCamera = (): PerspectiveCamera | undefined => {
    return useSceneStore.getState().document.cameras[cameraId];
  };

  const patchScalar = (field: "fov" | "near" | "far", value: number) => {
    const current = readCamera();
    if (current === undefined) {
      return;
    }
    commit({ ...current, [field]: value });
  };

  const patchPosition = (axis: keyof Vec3, value: number) => {
    const current = readCamera();
    if (current === undefined) {
      return;
    }
    commit({
      ...current,
      position: patchVec3(current.position, axis, value),
    });
  };

  const patchTarget = (axis: keyof Vec3, value: number) => {
    const current = readCamera();
    if (current === undefined) {
      return;
    }
    commit({
      ...current,
      target: patchVec3(current.target, axis, value),
    });
  };

  return (
    <div aria-label={UI.inspector.cameraPanelLabel}>
      <InspectorSection title={UI.inspector.cameraSection}>
        <p className="text-sm text-editor-text">{camera.id}</p>
        {isActive ? (
          <p className="text-xs text-editor-muted">{UI.inspector.cameraActive}</p>
        ) : (
          <HintedButton
            type="button"
            className="w-fit rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text hover:bg-editor-chrome/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
            hint={UI.tips.inspector.camera.setActive}
            onClick={() => {
              commitInspectorActiveCamera(cameraId);
            }}
          >
            {UI.inspector.setActiveCamera}
          </HintedButton>
        )}
        <InspectorNumberField
          label={UI.inspector.camera.fov}
          hint={UI.tips.inspector.camera.fov}
          documentValue={camera.fov}
          formatDocumentValue={formatInspectorNumber}
          parseInput={parseInspectorNumber}
          valuesMatchDocument={(parsed, docValue) => parsed === docValue}
          onCommit={(parsed) => {
            patchScalar("fov", parsed);
          }}
        />
        <InspectorNumberField
          label={UI.inspector.camera.near}
          hint={UI.tips.inspector.camera.near}
          documentValue={camera.near}
          formatDocumentValue={formatInspectorNumber}
          parseInput={parseInspectorNumber}
          valuesMatchDocument={(parsed, docValue) => parsed === docValue}
          onCommit={(parsed) => {
            patchScalar("near", parsed);
          }}
        />
        <InspectorNumberField
          label={UI.inspector.camera.far}
          hint={UI.tips.inspector.camera.far}
          documentValue={camera.far}
          formatDocumentValue={formatInspectorNumber}
          parseInput={parseInspectorNumber}
          valuesMatchDocument={(parsed, docValue) => parsed === docValue}
          onCommit={(parsed) => {
            patchScalar("far", parsed);
          }}
        />
        <InspectorVec3Fields
          title={UI.inspector.camera.position}
          vec3Group="cameraPosition"
          values={camera.position}
          onCommitAxis={patchPosition}
        />
        <InspectorVec3Fields
          title={UI.inspector.camera.target}
          vec3Group="cameraTarget"
          values={camera.target}
          onCommitAxis={patchTarget}
        />
      </InspectorSection>
    </div>
  );
}