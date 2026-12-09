import { UI } from "../../constants/ui";
import { useMeshEditStore } from "../../stores/mesh-edit-store";
import { InspectorSection } from "./InspectorSection";

export function InspectorMeshEditSection({ objectId }: { objectId: string }) {
  const active = useMeshEditStore((state) => state.active);
  const editObjectId = useMeshEditStore((state) => state.objectId);
  const selectionMode = useMeshEditStore((state) => state.selectionMode);
  const selectedVertices = useMeshEditStore(
    (state) => state.selectedVertexIndices,
  );
  const selectedEdges = useMeshEditStore((state) => state.selectedEdgeKeys);
  const selectedFaces = useMeshEditStore((state) => state.selectedFaceIndices);
  if (!active || editObjectId !== objectId) {
    return null;
  }
  const count =
    selectionMode === "edge"
      ? selectedEdges.length
      : selectionMode === "face"
        ? selectedFaces.length
        : selectedVertices.length;
  return (
    <InspectorSection title={UI.inspector.meshEditSection}>
      <p className="text-xs text-editor-muted">
        {UI.inspector.meshEditModeLabel(selectionMode)}
      </p>
      <p className="text-sm text-editor-text">
        {UI.inspector.meshEditSelectionCount(selectionMode, count)}
      </p>
    </InspectorSection>
  );
}