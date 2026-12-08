const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

export function formatInspectorNumber(value: number): string {
  const rounded = Math.round(value * 1e6) / 1e6;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return String(rounded);
}

export function radiansToDisplayDegrees(radians: number): string {
  return formatInspectorNumber(radians * RAD_TO_DEG);
}

export function degreesToRadians(degrees: number): number {
  return degrees * DEG_TO_RAD;
}

export function parseInspectorNumber(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return null;
  }
  return value;
}

export function rotationDegreesMatchDocument(
  degrees: number,
  radiansInDocument: number,
): boolean {
  return Math.abs(degreesToRadians(degrees) - radiansInDocument) < 1e-9;
}