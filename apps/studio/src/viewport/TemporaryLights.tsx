const EDITOR_ONLY_USER_DATA = {
  motionforgeEditorOnly: true,
  motionforgeTemporaryPreviewLights: true,
} as const;

// TODO(M1.13): Remove temporary preview lights when document lights render via runtime SceneHandle sync.
export function TemporaryLights() {
  return (
    <>
      <ambientLight intensity={0.4} userData={EDITOR_ONLY_USER_DATA} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1}
        userData={EDITOR_ONLY_USER_DATA}
      />
    </>
  );
}