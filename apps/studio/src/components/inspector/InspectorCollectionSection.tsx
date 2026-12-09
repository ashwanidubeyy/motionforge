import { reportSceneActionError } from "../../actions/report-scene-action-error";
import { setObjectCollection } from "../../actions/collection-edits";
import { UI } from "../../constants/ui";
import { usePlaybackStore } from "../../stores/playback-store";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorSection } from "./InspectorSection";

export function InspectorCollectionSection({
  objectId,
  collectionId,
  objectLocked,
}: {
  objectId: string;
  collectionId: string | null;
  objectLocked: boolean;
}) {
  const collections = useSceneStore((state) => state.document.collections);
  const playbackLocked = usePlaybackStore((state) => state.mode !== "editing");
  const disabled = playbackLocked || objectLocked;
  const options = Object.values(collections).sort((left, right) =>
    left.name.localeCompare(right.name),
  );
  return (
    <InspectorSection title={UI.inspector.collectionSection}>
      <label className="flex flex-col gap-1 text-xs text-editor-muted">
        {UI.inspector.collectionLabel}
        <select
          className="rounded border border-editor-border bg-editor-chrome px-2 py-1 text-sm text-editor-text disabled:opacity-50"
          disabled={disabled}
          value={collectionId ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            reportSceneActionError(
              setObjectCollection(objectId, value.length === 0 ? null : value),
            );
          }}
        >
          <option value="">{UI.inspector.collectionNone}</option>
          {options.map((collection) => (
            <option key={collection.id} value={collection.id}>
              {collection.name}
            </option>
          ))}
        </select>
      </label>
    </InspectorSection>
  );
}