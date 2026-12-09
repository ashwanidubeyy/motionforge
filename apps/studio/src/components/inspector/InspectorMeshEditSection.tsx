import { UI } from "../../constants/ui";
import { useMeshEditStore } from "../../stores/mesh-edit-store";
import { InspectorSection } from "./InspectorSection";

export function InspectorMeshEditSection({ objectId }: { objectId: string }) {
  const active = useMeshEditStore((state) => state.active);
  const editObjectId = useMeshEditStore((state) => state.objectId);
  const selectedVertices = useMeshEditStore(
    (state) => state.selectedVertexIndices,
  );
  if (!active || editObjectId !== objectId) {
    return null;
  }
  return (
    <InspectorSection title={UI.inspector.meshEditSection}>
      <p className="text-xs text-editor-muted">{UI.inspector.meshEditVertexMode}</p>
      <p className="text-sm text-editor-text">
        {UI.inspector.meshEditSelectionCount(selectedVertices.length)}
      </p>
    </InspectorSection>
  );
}