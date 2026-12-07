export type EditorViewportTheme = {
  gridCell: string;
  gridSection: string;
};

export function readSelectionOutlineColor(): string {
  const styles = getComputedStyle(document.documentElement);
  return (
    styles.getPropertyValue("--color-editor-selection").trim() || "#5b9aff"
  );
}

export function readEditorViewportTheme(): EditorViewportTheme {
  const styles = getComputedStyle(document.documentElement);
  return {
    gridCell:
      styles.getPropertyValue("--color-editor-grid-cell").trim() || "#2a3140",
    gridSection:
      styles.getPropertyValue("--color-editor-grid-section").trim() ||
      "#3d4659",
  };
}