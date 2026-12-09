import { reportSceneActionError } from "../../actions/report-scene-action-error";
import {
  setObjectPivotToMeshCenter,
  setObjectPivotToOrigin,
} from "../../actions/pivot-offset-edits";
import { UI } from "../../constants/ui";
import { usePlaybackStore } from "../../stores/playback-store";
import { HintedButton } from "../HintedButton";
import { InspectorSection } from "./InspectorSection";

export function InspectorPivotSection({
  objectId,
  objectLocked,
}: {
  objectId: string;
  objectLocked: boolean;
}) {
  const playbackLocked = usePlaybackStore((state) => state.mode !== "editing");
  const disabled = playbackLocked || objectLocked;
  return (
    <InspectorSection title={UI.inspector.pivotSection}>
      <div className="flex flex-wrap gap-2">
        <HintedButton
          type="button"
          className="rounded-md border border-editor-border bg-editor-chrome px-3 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus disabled:opacity-50"
          disabled={disabled}
          hint={UI.tips.inspector.pivot.origin}
          onClick={() => {
            reportSceneActionError(setObjectPivotToOrigin(objectId));
          }}
        >
          {UI.inspector.pivotOrigin}
        </HintedButton>
        <HintedButton
          type="button"
          className="rounded-md border border-editor-border bg-editor-chrome px-3 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus disabled:opacity-50"
          disabled={disabled}
          hint={UI.tips.inspector.pivot.center}
          onClick={() => {
            reportSceneActionError(setObjectPivotToMeshCenter(objectId));
          }}
        >
          {UI.inspector.pivotCenter}
        </HintedButton>
      </div>
    </InspectorSection>
  );
}