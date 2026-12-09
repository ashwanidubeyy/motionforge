import { Viewport } from "../viewport/Viewport";
import { ViewportToolbar } from "./ViewportToolbar";

export function CenterColumn() {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <ViewportToolbar />
      <Viewport />
    </div>
  );
}