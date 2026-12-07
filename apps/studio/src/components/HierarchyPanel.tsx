import type { MeshGeometry, SceneDocument } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import { UI } from "../constants/ui";

function geometryKindLabel(geometry: MeshGeometry): string {
  return geometry.type;
}

function HierarchyNode({
  document,
  objectId,
  depth,
}: {
  document: SceneDocument;
  objectId: string;
  depth: number;
}) {
  const object = document.objects[objectId];
  if (object === undefined) {
    return null;
  }
  const childIds = Object.keys(document.objects).filter(
    (id) => document.objects[id]?.parentId === objectId,
  );

  return (
    <li>
      <div
        className="py-0.5 text-sm text-editor-text"
        style={{ paddingLeft: `${String(depth * 12)}px` }}
      >
        {object.name}{" "}
        <span className="text-editor-muted">
          ({geometryKindLabel(object.geometry)})
        </span>
      </div>
      {childIds.length > 0 ? (
        <ul>
          {childIds.map((childId) => (
            <HierarchyNode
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
    <ul className="min-h-0 flex-1 overflow-auto p-2">
      {document.rootIds.map((rootId) => (
        <HierarchyNode
          key={rootId}
          document={document}
          objectId={rootId}
          depth={0}
        />
      ))}
    </ul>
  );
}