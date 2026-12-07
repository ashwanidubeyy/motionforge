import { Grid } from "@react-three/drei";
import type { EditorViewportTheme } from "./editor-theme";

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
      args={[20, 20]}
      cellSize={1}
      cellThickness={0.6}
      sectionSize={5}
      sectionThickness={1}
      fadeDistance={40}
      fadeStrength={1}
      cellColor={theme.gridCell}
      sectionColor={theme.gridSection}
      userData={EDITOR_ONLY_USER_DATA}
    />
  );
}