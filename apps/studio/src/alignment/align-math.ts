export type AlignAxis = "x" | "y" | "z";
export type AlignMode = "min" | "center" | "max";

export function alignTargetScalar(
  values: number[],
  mode: AlignMode,
): number | null {
  if (values.length === 0) {
    return null;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (mode === "min") {
    return min;
  }
  if (mode === "max") {
    return max;
  }
  return (min + max) / 2;
}

export function distributeTargets(
  entries: { id: string; value: number }[],
): Map<string, number> {
  const result = new Map<string, number>();
  if (entries.length < 2) {
    return result;
  }
  const sorted = [...entries].sort((left, right) => left.value - right.value);
  const min = sorted[0]?.value;
  const max = sorted[sorted.length - 1]?.value;
  if (min === undefined || max === undefined || min === max) {
    return result;
  }
  const span = sorted.length - 1;
  for (let index = 0; index < sorted.length; index += 1) {
    const entry = sorted[index];
    if (entry === undefined) {
      continue;
    }
    const target = min + ((max - min) * index) / span;
    result.set(entry.id, target);
  }
  return result;
}