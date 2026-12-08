import type { SelectionTarget } from "../stores/selection-store";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";

export type SelectionDocumentSlice = {
  objects: Record<string, unknown>;
  lights: Record<string, unknown>;
  cameras: Record<string, unknown>;
};

export function selectionTargetInDocument(
  document: SelectionDocumentSlice,
  target: SelectionTarget,
): boolean {
  if (target.kind === "object") {
    return document.objects[target.id] !== undefined;
  }
  if (target.kind === "light") {
    return document.lights[target.id] !== undefined;
  }
  return document.cameras[target.id] !== undefined;
}

export function shouldClearSelectionForDocument(
  document: SelectionDocumentSlice,
  selection: SelectionTarget | null,
): boolean {
  if (selection === null) {
    return false;
  }
  return !selectionTargetInDocument(document, selection);
}

function sameTarget(
  left: SelectionTarget | null,
  right: SelectionTarget | null,
): boolean {
  if (left === null || right === null) {
    return left === right;
  }
  return left.kind === right.kind && left.id === right.id;
}

function sameTargets(left: SelectionTarget[], right: SelectionTarget[]): boolean {
  return (
    left.length === right.length &&
    left.every((item, index) => sameTarget(item, right[index] ?? null))
  );
}

export function pruneSelectionToDocument(document: SelectionDocumentSlice): void {
  const state = useSelectionStore.getState();
  const selections = state.selections.filter((item) =>
    selectionTargetInDocument(document, item),
  );
  const selection =
    state.selection !== null &&
    selectionTargetInDocument(document, state.selection)
      ? state.selection
      : (selections[0] ?? null);
  const nextSelections =
    selections.length > 0
      ? selections
      : selection !== null
        ? [selection]
        : [];
  if (
    !sameTarget(selection, state.selection) ||
    !sameTargets(nextSelections, state.selections)
  ) {
    useSelectionStore.setState({
      selection,
      selections: nextSelections,
    });
  }
}

export function bindSelectionDocumentSync(): () => void {
  return useSceneStore.subscribe((state) => {
    pruneSelectionToDocument(state.document);
  });
}
