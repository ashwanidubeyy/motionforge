import type { ReactNode } from "react";
import type { MeshGeometry, SceneDocument } from "@motionforge/schema";
import {
  deleteHierarchyObject,
  groupHierarchyObjects,
  renameHierarchyObject,
  reparentHierarchyObject,
  toggleHierarchyObjectLocked,
  toggleHierarchyObjectVisible,
  ungroupHierarchyObject,
} from "../actions/hierarchy-edits";
import { duplicateHierarchyObjects } from "../actions/duplicate-objects";
import { objectIsLocked } from "../scene/object-lock";
import { HierarchyAlignMenu } from "./HierarchyAlignMenu";
import { HierarchyCollectionsSection } from "./HierarchyCollectionsSection";
import { UI } from "../constants/ui";
import { useHintProps } from "../hooks/use-hint-props";
import { HintedButton } from "./HintedButton";
import { useHierarchyUiStore } from "../stores/hierarchy-ui-store";
import { useSceneStore } from "../stores/scene-store";
import {
  useSelectionStore,
  type SelectionKind,
  type SelectionTarget,
} from "../stores/selection-store";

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
  useSelectionStore.getState().select(
    { kind: "object", id: objectId },
    { toggle: event.metaKey || event.ctrlKey },
  );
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

  const handleLock = (): void => {
    toggleHierarchyObjectLocked(objectId);
  };

  const handleReparent = (): void => {
    useHierarchyUiStore.getState().beginReparent(objectId);
  };

  return (
    <span className="ml-auto flex shrink-0 gap-0.5 pl-1">
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={
          object.locked === true
            ? UI.hierarchy.unlock(name)
            : UI.hierarchy.lock(name)
        }
        aria-pressed={object.locked === true}
        hint={UI.tips.hierarchy.lock}
        onClick={(event) => {
          event.stopPropagation();
          handleLock();
        }}
      >
        {object.locked === true
          ? UI.hierarchy.glyphs.locked
          : UI.hierarchy.glyphs.unlocked}
      </HintedButton>
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={
          object.visible ? UI.hierarchy.hide(name) : UI.hierarchy.show(name)
        }
        aria-pressed={!object.visible}
        hint={UI.tips.hierarchy.visibility}
        onClick={(event) => {
          event.stopPropagation();
          handleVisibility();
        }}
      >
        {object.visible
          ? UI.hierarchy.glyphs.visible
          : UI.hierarchy.glyphs.hidden}
      </HintedButton>
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.hierarchy.rename(name)}
        hint={UI.tips.hierarchy.rename}
        onClick={(event) => {
          event.stopPropagation();
          handleRename();
        }}
      >
        {UI.hierarchy.glyphs.rename}
      </HintedButton>
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.hierarchy.setParent(name)}
        hint={UI.tips.hierarchy.reparent}
        onClick={(event) => {
          event.stopPropagation();
          handleReparent();
        }}
      >
        {UI.hierarchy.glyphs.reparent}
      </HintedButton>
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
        aria-label={UI.hierarchy.delete(name)}
        hint={UI.tips.hierarchy.delete}
        onClick={(event) => {
          event.stopPropagation();
          handleDelete();
        }}
      >
        {UI.hierarchy.glyphs.delete}
      </HintedButton>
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
  const selection = useSelectionStore((state) => state.selection);
  const selections = useSelectionStore((state) => state.selections);
  const isSelected = targetIsSelected(
    selection,
    selections,
    "object",
    objectId,
  );
  const pendingReparentSourceId = useHierarchyUiStore(
    (state) => state.pendingReparentSourceId,
  );

  if (object === undefined) {
    return null;
  }

  const kind =
    object.type === "mesh" ? geometryKindLabel(object.geometry) : object.type;
  const collectionLabel =
    object.collectionId !== undefined &&
    object.collectionId !== null &&
    document.collections[object.collectionId] !== undefined
      ? document.collections[object.collectionId]?.name
      : undefined;
  const childIds = Object.keys(document.objects).filter(
    (id) => document.objects[id]?.parentId === objectId,
  );

  const activateRow = (event: { metaKey: boolean; ctrlKey: boolean }): void => {
    handleRowActivate(document, objectId, event);
  };
  const selectHint = useHintProps(UI.tips.hierarchy.selectRow);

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
          {...selectHint}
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
          {collectionLabel !== undefined ? (
            <span className="text-editor-muted">
              {" "}
              [{collectionLabel}]
            </span>
          ) : null}
          {object.visible ? null : (
            <span className="text-editor-muted">
              {" "}
              ({UI.hierarchy.hiddenSuffix})
            </span>
          )}
          {object.locked === true ? (
            <span className="text-editor-muted">
              {" "}
              ({UI.hierarchy.lockedSuffix})
            </span>
          ) : null}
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

function targetIsSelected(
  selection: SelectionTarget | null,
  selections: SelectionTarget[],
  kind: SelectionKind,
  id: string,
): boolean {
  if (selection?.kind === kind && selection.id === id) {
    return true;
  }
  return selections.some((item) => item.kind === kind && item.id === id);
}

function entityRowLabels(
  entries: { id: string; type: string }[],
): Map<string, string> {
  const totals = new Map<string, number>();
  for (const entry of entries) {
    totals.set(entry.type, (totals.get(entry.type) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  const labels = new Map<string, string>();
  for (const entry of entries) {
    const total = totals.get(entry.type) ?? 1;
    if (total < 2) {
      labels.set(entry.id, entry.type);
      continue;
    }
    const nextIndex = (seen.get(entry.type) ?? 0) + 1;
    seen.set(entry.type, nextIndex);
    labels.set(entry.id, `${entry.type} ${String(nextIndex)}`);
  }
  return labels;
}

function HierarchyEntityRow({
  id,
  kind,
  label,
  detail,
}: {
  id: string;
  kind: "light" | "camera";
  label: string;
  detail: string;
}) {
  const selection = useSelectionStore((state) => state.selection);
  const selections = useSelectionStore((state) => state.selections);
  const isSelected = targetIsSelected(selection, selections, kind, id);

  const activate = (): void => {
    useSelectionStore.getState().select({ kind, id });
  };

  const rowHint =
    kind === "light"
      ? UI.tips.hierarchy.selectLight
      : kind === "camera"
        ? UI.tips.hierarchy.selectCamera
        : UI.tips.hierarchy.selectRow;
  const rowHintProps = useHintProps(rowHint);

  return (
    <li role="none">
      <button
        type="button"
        role="treeitem"
        aria-selected={isSelected}
        aria-label={UI.hierarchy.rowLabel(label, detail)}
        {...rowHintProps}
        className={`flex w-full items-center rounded px-1 py-0.5 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus ${
          isSelected
            ? "bg-editor-chrome text-editor-text ring-1 ring-editor-selection"
            : "text-editor-text hover:bg-editor-chrome/60"
        }`}
        onClick={activate}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            activate();
          }
        }}
      >
        {label} <span className="text-editor-muted">({detail})</span>
      </button>
    </li>
  );
}

function HierarchySection({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={label}>
      <h2 className="px-3 pt-2 text-xs font-medium uppercase tracking-wide text-editor-muted">
        {label}
      </h2>
      {children}
    </section>
  );
}

function HierarchyToolbar() {
  const selections = useSelectionStore((state) => state.selections);
  const document = useSceneStore((state) => state.document);
  const pendingSourceId = useHierarchyUiStore(
    (state) => state.pendingReparentSourceId,
  );
  const cancelReparent = useHierarchyUiStore((state) => state.cancelReparent);

  const validSelection = selections
    .filter(
      (item) =>
        item.kind === "object" && document.objects[item.id] !== undefined,
    )
    .map((item) => item.id);
  const canGroup = validSelection.length >= 2;
  const unlockedSelectionCount = validSelection.filter((id) => {
    const object = document.objects[id];
    return object !== undefined && !objectIsLocked(object);
  }).length;
  const canAlign = unlockedSelectionCount >= 2;
  const canDuplicate = validSelection.length >= 1;
  const singleSelectionId =
    validSelection.length === 1 ? validSelection[0] : undefined;
  const canUngroup =
    singleSelectionId !== undefined &&
    document.objects[singleSelectionId]?.type === "group";

  const pendingName =
    pendingSourceId !== null
      ? document.objects[pendingSourceId]?.name
      : undefined;

  const handleGroup = (): void => {
    groupHierarchyObjects(validSelection);
  };

  const handleDuplicate = (): void => {
    duplicateHierarchyObjects(validSelection);
  };

  const handleUngroup = (): void => {
    if (singleSelectionId !== undefined) {
      ungroupHierarchyObject(singleSelectionId);
    }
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
        <HintedButton
          type="button"
          className="rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text enabled:hover:bg-editor-chrome/80 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
          disabled={!canGroup}
          hint={UI.tips.hierarchy.groupSelection}
          onClick={handleGroup}
        >
          {UI.hierarchy.groupSelection}
        </HintedButton>
        <HintedButton
          type="button"
          className="rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text enabled:hover:bg-editor-chrome/80 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
          disabled={!canUngroup}
          hint={UI.tips.hierarchy.ungroupSelection}
          onClick={handleUngroup}
        >
          {UI.hierarchy.ungroupSelection}
        </HintedButton>
        <HintedButton
          type="button"
          className="rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text enabled:hover:bg-editor-chrome/80 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
          disabled={!canDuplicate}
          hint={UI.tips.hierarchy.duplicateSelection}
          onClick={handleDuplicate}
        >
          {UI.hierarchy.duplicateSelection}
        </HintedButton>
        <HierarchyAlignMenu
          objectIds={validSelection}
          disabled={!canAlign}
        />
        {pendingSourceId !== null ? (
          <>
            <HintedButton
              type="button"
              className="rounded bg-editor-chrome px-2 py-1 text-xs text-editor-text hover:bg-editor-chrome/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
              hint={UI.tips.hierarchy.moveToRoot}
              onClick={handleMoveToRoot}
            >
              {UI.hierarchy.moveToRoot}
            </HintedButton>
            <HintedButton
              type="button"
              className="rounded px-2 py-1 text-xs text-editor-muted hover:bg-editor-chrome/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-editor-focus"
              hint={UI.tips.hierarchy.cancelReparent}
              onClick={cancelReparent}
            >
              {UI.hierarchy.cancelReparent}
            </HintedButton>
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
  const lights = Object.values(document.lights);
  const cameras = Object.values(document.cameras);
  const lightLabels = entityRowLabels(lights);
  const cameraLabels = entityRowLabels(cameras);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <HierarchyToolbar />
      <div className="min-h-0 flex-1 overflow-auto">
        <HierarchyCollectionsSection document={document} />
        <HierarchySection label={UI.hierarchy.sections.objects}>
          {document.rootIds.length === 0 ? (
            <p className="px-3 py-2 text-sm text-editor-muted">
              {UI.hierarchy.empty}
            </p>
          ) : (
            <ul
              className="p-2"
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
          )}
        </HierarchySection>
        <HierarchySection label={UI.hierarchy.sections.lights}>
          <ul
            className="p-2"
            role="tree"
            aria-label={UI.hierarchy.sections.lights}
          >
            {lights.map((light) => (
              <HierarchyEntityRow
                key={light.id}
                id={light.id}
                kind="light"
                label={lightLabels.get(light.id) ?? light.type}
                detail={UI.hierarchy.lightKind}
              />
            ))}
          </ul>
        </HierarchySection>
        <HierarchySection label={UI.hierarchy.sections.cameras}>
          <ul
            className="p-2"
            role="tree"
            aria-label={UI.hierarchy.sections.cameras}
          >
            {cameras.map((camera) => (
              <HierarchyEntityRow
                key={camera.id}
                id={camera.id}
                kind="camera"
                label={cameraLabels.get(camera.id) ?? camera.type}
                detail={
                  camera.id === document.activeCameraId
                    ? UI.hierarchy.activeCameraKind
                    : UI.hierarchy.cameraKind
                }
              />
            ))}
          </ul>
        </HierarchySection>
      </div>
    </div>
  );
}
