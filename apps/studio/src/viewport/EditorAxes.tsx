const EDITOR_ONLY_USER_DATA = {
  motionforgeEditorOnly: true,
} as const;

// Editor helper — never written to the scene JSON document (standard RGB axes).
export function EditorAxes() {
  return <axesHelper args={[2]} userData={EDITOR_ONLY_USER_DATA} />;
}