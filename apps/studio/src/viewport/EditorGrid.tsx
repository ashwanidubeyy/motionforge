import { Grid } from "@react-three/drei";
import type { EditorViewportTheme } from "./editor-theme";
import { EDITOR_GRID_CELL_SIZE } from "./editor-grid-config";

const EDITOR_ONLY_USER_DATA = {
  motionforgeEditorOnly: true,
} as const;

type EditorGridProps = {
  theme: EditorViewportTheme;
};

// Editor helper — never written to the scene JSON document.
export function EditorGrid({ theme }: EditorGridProps) {
  return (
    <Grid
      args={[40, 40]}
      cellSize={EDITOR_GRID_CELL_SIZE}
      cellThickness={0.5}
      sectionSize={10}
      sectionThickness={1.2}
      fadeDistance={55}
      fadeStrength={1.15}
      cellColor={theme.gridCell}
      sectionColor={theme.gridSection}
      userData={EDITOR_ONLY_USER_DATA}
    />
  );
}