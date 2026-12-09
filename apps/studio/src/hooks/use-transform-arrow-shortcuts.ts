import { useEffect, useRef } from "react";
import { applyKeyboardTransformNudge } from "../actions/keyboard-transform-nudge";
import { isTransformArrowKey } from "../transform/keyboard-transform-nudge";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

function isTimelineScrubTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return target.closest("[data-motionforge-timeline-scrub]") !== null;
}

export function useTransformArrowShortcuts(): void {
  const pressedArrowsRef = useRef(new Set<string>());

  useEffect(() => {
    const pressed = pressedArrowsRef.current;

    const onKeyDown = (event: KeyboardEvent): void => {
      if (!isTransformArrowKey(event.key)) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }
      if (isTimelineScrubTarget(event.target)) {
        return;
      }
      if (!pressed.has(event.key)) {
        pressed.add(event.key);
      }
      event.preventDefault();
      applyKeyboardTransformNudge(pressed, {
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      });
    };

    const onKeyUp = (event: KeyboardEvent): void => {
      if (!isTransformArrowKey(event.key)) {
        return;
      }
      pressed.delete(event.key);
    };

    const onBlur = (): void => {
      pressed.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      pressed.clear();
    };
  }, []);
}