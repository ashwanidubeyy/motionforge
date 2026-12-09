import { createMotionForgeApp } from "@motionforge/runtime";

const root = document.querySelector<HTMLDivElement>("#root");
if (root === null) {
  throw new Error("Standalone shell is missing #root");
}

const app = createMotionForgeApp({
  enableOrbitControls: true,
  loadRapier: () =>
    import("@dimforge/rapier3d-compat").then((module) => module.default),
});

app.mount(root);

const response = await fetch("./scene.json");
if (!response.ok) {
  throw new Error(
    `Failed to load scene.json (${response.status} ${response.statusText})`,
  );
}
const json = await response.text();
const loaded = await app.loadJson(json);
if (!loaded) {
  throw new Error("Scene failed to load");
}