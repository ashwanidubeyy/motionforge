import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App";
import { bootstrapSceneFromAutosave } from "./persistence/bootstrap-scene-from-autosave";

bootstrapSceneFromAutosave();

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.DEV) {
  void import("./dev/motionforge-dev-hook.js").then(
    ({ registerMotionforgeDevHook }) => {
      registerMotionforgeDevHook();
    },
  );
}