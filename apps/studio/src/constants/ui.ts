export const UI = {
  appName: "MotionForge",
  topBar: {
    projectNameLabel: "Project name",
    unsavedChanges: "Unsaved changes",
  },
  sceneFiles: {
    toolbarLabel: "Scene file",
    downloadJson: "Download JSON",
    openJson: "Open JSON",
    newScene: "New scene",
  },
  panels: {
    hierarchy: "Hierarchy",
    viewport: "Viewport (M1.11)",
    inspector: "Inspector (M2)",
    timeline: "Timeline (M2)",
  },
  viewport: {
    ariaLabel: "3D viewport",
    webgl2Unavailable:
      "WebGL2 is not available. Enable hardware acceleration or try another browser.",
    contextLost:
      "WebGL context was lost. Restore it in DevTools or reload the page.",
    patchFailed:
      "The viewport could not apply that edit and rebuilt the scene. See the console for the reason.",
  },
  toolbar: {
    ariaLabel: "Add objects",
    addSphere: "Add Sphere",
    addCube: "Add Cube",
    addPlane: "Add Plane",
    transformModes: "Transform modes",
    translate: "Move",
    rotate: "Rotate",
    scale: "Scale",
  },
  transform: {
    invalidCommit:
      "Transform could not be applied (invalid scale or values). Reverted to the last saved transform.",
  },
  hierarchy: {
    empty: "No objects yet. Use the toolbar to add a shape.",
    treeLabel: "Scene hierarchy",
    rowLabel: (name: string, kind: string) => `${name}, ${kind}`,
  },
} as const;
