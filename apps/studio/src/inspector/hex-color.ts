const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function normalizeHexColor(text: string): string | null {
  const trimmed = text.trim();
  if (!HEX_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed.toLowerCase();
}

export function hexColorsMatchDocument(text: string, documentValue: string): boolean {
  const normalized = normalizeHexColor(text);
  if (normalized === null) {
    return false;
  }
  return normalized === documentValue.toLowerCase();
}