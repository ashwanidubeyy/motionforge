import { useEffect } from "react";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";

export function useUnsavedBeforeUnload(): void {
  const isDirty = useSceneDirtyStore((state) => state.isDirty);

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [isDirty]);
}