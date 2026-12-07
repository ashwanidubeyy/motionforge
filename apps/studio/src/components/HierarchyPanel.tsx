import type { MeshGeometry, SceneDocument } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { UI } from "../constants/ui";

function geometryKindLabel(geometry: MeshGeometry): string {
  return geometry.type;
}

function HierarchyRow({
  document,
  objectId,
  depth,
}: {
  document: SceneDocument;
  objectId: string;
  depth: number;
}) {
  const object = document.objects[objectId];
  const isSelected = useSelectionStore(
    (state) => state.selectedObjectId === objectId,
  );
  const select = useSelectionStore((state) => state.select);

  if (object === undefined) {
    return null;
  }

  const kind =
    object.type === "mesh" ? geometryKindLabel(object.geometry) : object.type;
  const childIds = Object.keys(document.objects).filter(
    (id) => document.objects[id]?.parentId === objectId,
  );

  return (
    <li role="none">
      <button
        type="button"
        role="treeitem"
        aria-selected={isSelected}
        aria-label={UI.hierarchy.rowLabel(object.name, kind)}
        className={`w-full rounded px-1 py-0.5 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
          isSelected
            ? "bg-editor-chrome text-editor-text ring-1 ring-editor-selection"
            : "text-editor-text hover:bg-editor-chrome/60"
        }`}
        style={{ paddingLeft: `${String(depth * 12 + 4)}px` }}
        onClick={() => {
          select(objectId);
        }}
      >
        {object.name}{" "}
        <span className="text-editor-muted">({kind})</span>
      </button>
      {childIds.length > 0 ? (
        <ul role="group">
          {childIds.map((childId) => (
            <HierarchyRow
              key={childId}
              document={document}
              objectId={childId}
              depth={depth + 1}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function HierarchyPanel() {
  const document = useSceneStore((state) => state.document);

  if (document.rootIds.length === 0) {
    return (
      <p className="p-4 text-sm text-editor-muted">{UI.hierarchy.empty}</p>
    );
  }

  return (
    <ul
      className="min-h-0 flex-1 overflow-auto p-2"
      role="tree"
      aria-label={UI.hierarchy.treeLabel}
    >
      {document.rootIds.map((rootId) => (
        <HierarchyRow
          key={rootId}
          document={document}
          objectId={rootId}
          depth={0}
        />
      ))}
    </ul>
  );
}