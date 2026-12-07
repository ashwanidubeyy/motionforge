export const UI = {
  appName: "MotionForge",
  projectName: "Untitled scene",
  panels: {
    hierarchy: "Hierarchy (M1.14)",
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
  },
} as const;