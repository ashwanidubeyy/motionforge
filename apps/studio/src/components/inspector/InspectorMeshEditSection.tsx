import {
  commitMeshEditDeleteSelection,
  commitMeshEditExtrudeFaces,
} from "../../actions/mesh-edit-ops";
import { UI } from "../../constants/ui";
import { useMeshEditStore } from "../../stores/mesh-edit-store";
import { InspectorSection } from "./InspectorSection";

const actionButtonClass =
  "rounded-md border border-editor-border bg-editor-chrome px-2.5 py-1.5 text-xs font-medium text-editor-text hover:border-editor-focus disabled:opacity-50";

function selectionCount(
  selectionMode: "vertex" | "edge" | "face",
  selectedVertices: number[],
  selectedEdges: string[],
  selectedFaces: number[],
): number {
  if (selectionMode === "edge") {
    return selectedEdges.length;
  }
  if (selectionMode === "face") {
    return selectedFaces.length;
  }
  return selectedVertices.length;
}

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
  const count = selectionCount(
    selectionMode,
    selectedVertices,
    selectedEdges,
    selectedFaces,
  );
  const canDelete = count > 0;
  const canExtrude = selectionMode === "face" && selectedFaces.length > 0;
  return (
    <InspectorSection title={UI.inspector.meshEditSection}>
      <p className="text-xs text-editor-muted">
        {UI.inspector.meshEditModeLabel(selectionMode)}
      </p>
      <p className="text-sm text-editor-text">
        {UI.inspector.meshEditSelectionCount(selectionMode, count)}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {selectionMode === "face" ? (
          <button
            type="button"
            className={actionButtonClass}
            disabled={!canExtrude}
            onClick={() => {
              commitMeshEditExtrudeFaces();
            }}
          >
            {UI.inspector.meshEditExtrude}
          </button>
        ) : null}
        <button
          type="button"
          className={actionButtonClass}
          disabled={!canDelete}
          onClick={() => {
            commitMeshEditDeleteSelection();
          }}
        >
          {UI.inspector.meshEditDelete}
        </button>
      </div>
    </InspectorSection>
  );
}