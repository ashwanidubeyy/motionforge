import { create } from "zustand";

export type SelectionKind = "object" | "light" | "camera";

export type SelectionTarget = {
  kind: SelectionKind;
  id: string;
};

export type SelectTargetOptions = {
  toggle?: boolean;
};

export type SelectionStoreState = {
  selection: SelectionTarget | null;
  selections: SelectionTarget[];
  select: (target: SelectionTarget, options?: SelectTargetOptions) => void;
  clear: () => void;
};

export function selectionIdentityChanged(
  next: SelectionTarget | null,
  previous: SelectionTarget | null,
): boolean {
  return next?.kind !== previous?.kind || next?.id !== previous?.id;
}

export function selectedObjectIds(selections: SelectionTarget[]): string[] {
  return selections
    .filter((item) => item.kind === "object")
    .map((item) => item.id);
}

export function objectSelectionSetChanged(
  next: SelectionTarget[],
  previous: SelectionTarget[],
): boolean {
  const a = selectedObjectIds(next).sort().join("\0");
  const b = selectedObjectIds(previous).sort().join("\0");
  return a !== b;
}

export function objectIdOfSelection(
  selection: SelectionTarget | null,
): string | null {
  if (selection?.kind === "object") {
    return selection.id;
  }
  return null;
}

export function positionedLightIdOfSelection(
  selection: SelectionTarget | null,
): string | null {
  if (selection?.kind === "light") {
    return selection.id;
  }
  return null;
}

function objectTargets(ids: Iterable<string>): SelectionTarget[] {
  return [...ids].map((id) => ({ kind: "object", id }));
}

export const useSelectionStore = create<SelectionStoreState>((set) => ({
  selection: null,
  selections: [],
  select: (target, options) => {
    const nextTarget: SelectionTarget = { kind: target.kind, id: target.id };
    if (options?.toggle === true && nextTarget.kind === "object") {
      set((state) => {
        const objectIds = state.selections
          .filter((item) => item.kind === "object")
          .map((item) => item.id);
        const next = new Set(objectIds);
        if (next.has(nextTarget.id)) {
          next.delete(nextTarget.id);
        } else {
          next.add(nextTarget.id);
        }
        const selections = objectTargets(next);
        const selection = next.has(nextTarget.id)
          ? nextTarget
          : (selections[0] ?? null);
        return { selection, selections };
      });
      return;
    }
    set({ selection: nextTarget, selections: [nextTarget] });
  },
  clear: () => {
    set({ selection: null, selections: [] });
  },
}));
