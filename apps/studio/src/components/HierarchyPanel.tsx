import type { MeshGeometry, SceneDocument } from "@motionforge/schema";
import {
  deleteHierarchyObject,
  groupHierarchyObjects,
  renameHierarchyObject,
  reparentHierarchyObject,
  toggleHierarchyObjectVisible,
} from "../actions/hierarchy-edits";
import { UI } from "../constants/ui";
import { useHierarchyUiStore } from "../stores/hierarchy-ui-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";

function geometryKindLabel(geometry: MeshGeometry): string {
  return geometry.type;
}

function handleRowActivate(
  document: SceneDocument,
  objectId: string,
  event: { metaKey: boolean; ctrlKey: boolean },
): void {
  const pending = useHierarchyUiStore.getState().pendingReparentSourceId;
  if (pending !== null) {
    if (pending === objectId) {
      useHierarchyUiStore.getState().cancelReparent();
      return;
    }
    reparentHierarchyObject(pending, objectId);
    useHierarchyUiStore.getState().cancelReparent();
    return;
  }
  useSelectionStore
    .getState()
    .select(objectId, { toggle: event.metaKey || event.ctrlKey });
}

function HierarchyRowActions({
  document,
  objectId,
  name,
}: {
  document: SceneDocument;
  objectId: string;
  name: string;
}) {
  const object = document.objects[objectId];
  if (object === undefined) {
    return null;
  }

  const handleRename = (): void => {
    const next = window.prompt(UI.hierarchy.renamePrompt(name), name);
    if (next === null) {
      return;
    }
    renameHierarchyObject(objectId, next);
  };

  const handleDelete = (): void => {
    deleteHierarchyObject(objectId);
  };

  const handleVisibility = (): void => {
    toggleHierarchyObjectVisible(objectId);
  };

  const handleReparent = (): void => {
    useHierarchyUiStore.getState().beginReparent(objectId);
  };

  return (
    <span className="ml-auto flex shrink-0 gap-0.5 pl-1">
      <button
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={
          object.visible ? UI.hierarchy.hide(name) : UI.hierarchy.show(name)
        }
        aria-pressed={!object.visible}
        onClick={(event) => {
          event.stopPropagation();
          handleVisibility();
        }}
      >
        {object.visible
          ? UI.hierarchy.glyphs.visible
          : UI.hierarchy.glyphs.hidden}
      </button>
      <button
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.hierarchy.rename(name)}
        onClick={(event) => {
          event.stopPropagation();
          handleRename();
        }}
      >
        {UI.hierarchy.glyphs.rename}
      </button>
      <button
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.hierarchy.setParent(name)}
        onClick={(event) => {
          event.stopPropagation();
          handleReparent();
        }}
      >
        {UI.hierarchy.glyphs.reparent}
      </button>
      <button
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.hierarchy.delete(name)}
        onClick={(event) => {
          event.stopPropagation();
          handleDelete();
        }}
      >
        {UI.hierarchy.glyphs.delete}
      </button>
    </span>
  );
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
  const selectedObjectIds = useSelectionStore(
    (state) => state.selectedObjectIds,
  );
  const selectedObjectId = useSelectionStore((state) => state.selectedObjectId);
  const isSelected =
    selectedObjectIds.includes(objectId) || selectedObjectId === objectId;
  const pendingReparentSourceId = useHierarchyUiStore(
    (state) => state.pendingReparentSourceId,
  );

  if (object === undefined) {
    return null;
  }

  const kind =
    object.type === "mesh" ? geometryKindLabel(object.geometry) : object.type;
  const childIds = Object.keys(document.objects).filter(
    (id) => document.objects[id]?.parentId === objectId,
  );

  const activateRow = (event: { metaKey: boolean; ctrlKey: boolean }): void => {
    handleRowActivate(document, objectId, event);
  };

  return (
    <li role="none">
      <div
        className={`flex w-full items-center rounded px-1 py-0.5 ${
          isSelected
            ? "bg-editor-chrome text-editor-text ring-1 ring-editor-selection"
            : "text-editor-text hover:bg-editor-chrome/60"
        } ${pendingReparentSourceId === objectId ? "ring-2 ring-editor-focus" : ""}`}
        style={{ paddingLeft: `${String(depth * 12 + 4)}px` }}
      >
        <button
          type="button"
          role="treeitem"
          aria-selected={isSelected}
          aria-label={UI.hierarchy.rowLabel(object.name, kind)}
          className="min-w-0 flex-1 truncate py-0.5 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
          onClick={(event) => {
            activateRow(event);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              activateRow(event);
            }
          }}
        >
          {object.name} <span className="text-editor-muted">({kind})</span>
          {object.visible ? null : (
            <span className="text-editor-muted">
              {" "}
              ({UI.hierarchy.hiddenSuffix})
            </span>
          )}
        </button>
        <HierarchyRowActions
          document={document}
          objectId={objectId}
          name={object.name}
        />
      </div>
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

function HierarchyToolbar() {
  const selectedObjectIds = useSelectionStore(
    (state) => state.selectedObjectIds,
  );
  const document = useSceneStore((state) => state.document);
  const pendingSourceId = useHierarchyUiStore(
    (state) => state.pendingReparentSourceId,
  );
  const cancelReparent = useHierarchyUiStore((state) => state.cancelReparent);

  const validSelection = selectedObjectIds.filter(
    (id) => document.objects[id] !== undefined,
  );
  const canGroup = validSelection.length >= 2;

  const pendingName =
    pendingSourceId !== null
      ? document.objects[pendingSourceId]?.name
      : undefined;

  const handleGroup = (): void => {
    groupHierarchyObjects(validSelection);
  };

  const handleMoveToRoot = (): void => {
    if (pendingSourceId === null) {
      return;
    }
    reparentHierarchyObject(pendingSourceId, null);
    cancelReparent();
  };

  return (
    <div
      className="flex flex-col gap-1 border-b border-editor-chrome/80 px-2 py-2"
      aria-label={UI.hierarchy.toolbarLabel}
    >
      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          className="rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text enabled:hover:bg-editor-chrome/80 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
          disabled={!canGroup}
          onClick={handleGroup}
        >
          {UI.hierarchy.groupSelection}
        </button>
        {pendingSourceId !== null ? (
          <>
            <button
              type="button"
              className="rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text hover:bg-editor-chrome/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
              onClick={handleMoveToRoot}
            >
              {UI.hierarchy.moveToRoot}
            </button>
            <button
              type="button"
              className="rounded px-2 py-1 text-xs text-editor-muted hover:bg-editor-chrome/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
              onClick={cancelReparent}
            >
              {UI.hierarchy.cancelReparent}
            </button>
          </>
        ) : null}
      </div>
      {pendingName !== undefined ? (
        <p className="text-xs text-editor-muted">
          {UI.hierarchy.reparentHint(pendingName)}
        </p>
      ) : null}
    </div>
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
    <div className="flex min-h-0 flex-1 flex-col">
      <HierarchyToolbar />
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
    </div>
  );
}
