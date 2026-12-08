import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { TimelinePanel } from "./TimelinePanel";

describe("TimelinePanel", () => {
  it("disables add keyframe without a selection", () => {
    render(<TimelinePanel />);
    const button = screen.getByRole("button", { name: UI.timeline.addKeyframe });
    expect(button).toBeDisabled();
  });

  it("creates a clip from the toolbar", async () => {
    const user = userEvent.setup();
    render(<TimelinePanel />);
  await user.click(screen.getByRole("button", { name: UI.timeline.createClip }));
    const document = useSceneStore.getState().document;
    expect(document.animations.clipOrder.length).toBe(1);
    expect(usePlaybackStore.getState().activeClipId).not.toBeNull();
  });
});