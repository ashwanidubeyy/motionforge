import { useCallback, useEffect, useRef, useState } from "react";
import {
  addClipToScene,
  addKeyframesAtPlayhead,
  deleteClipFromUi,
  deleteKeyframeFromUi,
  findEmptyClip,
  renameClipFromUi,
  setClipDurationFromUi,
  setClipLoopFromUi,
} from "../actions/animation-edits";
import { formatSceneErrors } from "../actions/format-scene-errors";
import { UI } from "../constants/ui";
import { useHintProps } from "../hooks/use-hint-props";
import { useInstructionHint } from "../hooks/use-instruction-hint";
import { HintedButton } from "./HintedButton";
import { InspectorHelpTip } from "./inspector/InspectorHelpTip";
import {
  pauseTransport,
  playTransport,
  scrubTo,
  stopTransport,
} from "../playback/playback-controller";
import {
  registerPlayheadDom,
  unregisterPlayheadDom,
} from "../playback/playhead-dom";
import { clipOptionLabel } from "./timeline/clip-option-label";
import { playheadRatio } from "./timeline/playhead-ratio";
import { playheadSecondsFromTrackPointer } from "./timeline/timeline-track-scrub";
import { TimelinePlayhead } from "./timeline/TimelinePlayhead";
import { ensureActiveClipValid } from "../playback/sync-active-clip";
import { updatePlayheadDom } from "../playback/playhead-dom";
import { usePlaybackStore } from "../stores/playback-store";
import {
  objectIdOfSelection,
  useSelectionStore,
} from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { useTimelineStore } from "../stores/timeline-store";
import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";

type ClipDurationInputProps = {
  clipId: string;
  duration: number;
  disabled: boolean;
  hint?: string;
  onCommit: (next: number) => void;
};

function ClipDurationInput({
  clipId,
  duration,
  disabled,
  hint,
  onCommit,
}: ClipDurationInputProps) {
  const [draft, setDraft] = useState(() => String(duration));
  const hintProps = useHintProps(hint);
  return (
    <input
      type="number"
      min={0.01}
      step={0.1}
      className="w-20 rounded border border-editor-border bg-editor-chrome px-1 py-0.5"
      {...hintProps}
      value={draft}
      disabled={disabled}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={() => {
        const next = Number(draft);
        if (!Number.isFinite(next) || next <= 0) {
          setDraft(String(duration));
          return;
        }
        onCommit(next);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
      data-clip-id={clipId}
    />
  );
}

export function TimelinePanel() {
  const document = useSceneStore((state) => state.document);
  const activeClipId = usePlaybackStore((state) => state.activeClipId);
  const mode = usePlaybackStore((state) => state.mode);
  const speed = usePlaybackStore((state) => state.speed);
  const playheadSeconds = useTimelineStore((state) => state.playheadSeconds);
  const selectionId = useSelectionStore((state) =>
    objectIdOfSelection(state.selection),
  );

  const playheadLabelRef = useRef<HTMLSpanElement>(null);
  const playheadMarkerRef = useRef<HTMLDivElement>(null);
  const timelineTrackScrubRef = useRef<HTMLDivElement>(null);

  const clip =
    activeClipId === null
      ? undefined
      : document.animations.clips[activeClipId];
  const duration = clip?.duration ?? 5;
  const canEditTimeline = mode !== "playing";
  const hasDuplicateClipNames =
    document.animations.clipOrder.length > 1 &&
    new Set(
      document.animations.clipOrder.map(
        (id) => document.animations.clips[id]?.name ?? id,
      ),
    ).size < document.animations.clipOrder.length;
  const canPlay =
    clip !== undefined &&
    Object.values(clip.tracks).some((track) => track.keyframes.length > 0);

  useEffect(() => {
    const label = playheadLabelRef.current;
    const marker = playheadMarkerRef.current;
    if (label === null || marker === null) {
      return;
    }
    registerPlayheadDom({ label, marker });
    return () => {
      unregisterPlayheadDom();
    };
  }, []);

  useEffect(() => {
    ensureActiveClipValid();
  }, [document.animations.clipOrder, document]);

  useEffect(() => {
    updatePlayheadDom(playheadSeconds, duration);
  }, [playheadSeconds, duration]);

  const playheadRatioValue = playheadRatio(playheadSeconds, duration);

  const scrubFromPointer = useCallback(
    (clientX: number): void => {
      const track = timelineTrackScrubRef.current;
      if (track === null) {
        return;
      }
      scrubTo(
        playheadSecondsFromTrackPointer(track, clientX, duration),
      );
    },
    [duration],
  );

  const clipSelectHint = useInstructionHint(UI.tips.timeline.clipSelect);
  const clipNameHint = useInstructionHint(UI.tips.timeline.clipName);
  const playbackSpeedHint = useInstructionHint(UI.tips.timeline.playbackSpeed);
  const durationHint = useInstructionHint(UI.tips.timeline.duration);
  const loopHint = useInstructionHint(UI.tips.timeline.loop);
  const scrubHint = useInstructionHint(UI.tips.timeline.scrubber);
  const keyframeDiamondHint = useInstructionHint(UI.tips.timeline.keyframeDiamond);
  const duplicateClipTitle =
    hasDuplicateClipNames && clipSelectHint !== undefined
      ? UI.timeline.duplicateClipNamesHint
      : clipSelectHint;

  const showTimelineError = useCallback((message: string) => {
    useViewportFeedbackStore.getState().showMessage(message);
  }, []);

  const handleCreateClip = () => {
    const latest = useSceneStore.getState().document;
    const emptyClipId = findEmptyClip(latest);
    if (emptyClipId !== null) {
      usePlaybackStore.getState().setActiveClipId(emptyClipId);
      return;
    }
    const result = addClipToScene(latest);
    if (!result.ok) {
      showTimelineError(formatSceneErrors(result.errors));
      return;
    }
    const createdId = result.data.animations.clipOrder.at(-1) ?? null;
    usePlaybackStore.getState().setActiveClipId(createdId);
  };

  const handleDeleteClip = () => {
    if (activeClipId === null || !canEditTimeline) {
      return;
    }
    if (document.animations.clipOrder.length <= 1) {
      showTimelineError(UI.timeline.cannotDeleteLastClip);
      return;
    }
    const result = deleteClipFromUi(
      useSceneStore.getState().document,
      activeClipId,
    );
    if (!result.ok) {
      showTimelineError(formatSceneErrors(result.errors));
      return;
    }
    ensureActiveClipValid();
    stopTransport();
  };

  const handleAddKeyframe = () => {
    const clipId = usePlaybackStore.getState().activeClipId;
    const objectId = objectIdOfSelection(useSelectionStore.getState().selection);
    if (clipId === null || objectId === null) {
      return;
    }
    const result = addKeyframesAtPlayhead({
      clipId,
      objectId,
      time: useTimelineStore.getState().playheadSeconds,
    });
    if (!result.ok) {
      showTimelineError(formatSceneErrors(result.errors));
      return;
    }
    useViewportFeedbackStore.getState().clearMessage();
  };

  const handlePlay = () => {
    if (!canPlay) {
      showTimelineError(UI.timeline.playNeedsKeyframes);
      return;
    }
    playTransport();
  };

  return (
    <footer
      className="flex h-[var(--timeline-bar-height)] shrink-0 flex-col border-t border-editor-border bg-editor-panel"
      aria-label={UI.panels.timeline}
    >
      <div className="flex items-center gap-2 border-b border-editor-border px-3 py-1 text-xs">
        <span className="text-editor-muted">{UI.timeline.panelTitle}</span>
        <InspectorHelpTip text={UI.help.timeline} />
        <select
          className="max-w-32 rounded border border-editor-border bg-editor-chrome px-2 py-1"
          value={activeClipId ?? ""}
          title={duplicateClipTitle}
          onChange={(event) => {
            usePlaybackStore
              .getState()
              .setActiveClipId(event.target.value || null);
            stopTransport();
          }}
        >
          {document.animations.clipOrder.length === 0 ? (
            <option value="">{UI.timeline.noClips}</option>
          ) : (
            document.animations.clipOrder.map((clipId) => (
              <option key={clipId} value={clipId}>
                {clipOptionLabel(document.animations, clipId)}
              </option>
            ))
          )}
        </select>
        {clip !== undefined ? (
          <input
            type="text"
            className="min-w-24 max-w-40 rounded border border-editor-border bg-editor-chrome px-2 py-1"
            defaultValue={clip.name}
            key={`${clip.id}:${clip.name}`}
            aria-label={UI.timeline.clipName}
            title={clipNameHint}
            disabled={!canEditTimeline}
            onBlur={(event) => {
              const result = renameClipFromUi(
                useSceneStore.getState().document,
                clip.id,
                event.target.value,
              );
              if (!result.ok) {
                showTimelineError(formatSceneErrors(result.errors));
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
        ) : null}
        <HintedButton
          type="button"
          className="rounded border border-editor-border px-2 py-1 hover:bg-editor-chrome"
          hint={UI.tips.timeline.createClip}
          onClick={handleCreateClip}
        >
          {UI.timeline.createClip}
        </HintedButton>
        <HintedButton
          type="button"
          className="rounded border border-editor-border px-2 py-1 hover:bg-editor-chrome disabled:opacity-40"
          disabled={activeClipId === null || !canEditTimeline}
          hint={UI.tips.timeline.deleteClip}
          onClick={handleDeleteClip}
        >
          {UI.timeline.deleteClip}
        </HintedButton>
        <HintedButton
          type="button"
          className="rounded border border-editor-border px-2 py-1 hover:bg-editor-chrome disabled:opacity-40"
          disabled={
            activeClipId === null || selectionId === null || !canEditTimeline
          }
          hint={UI.tips.timeline.addKeyframe}
          onClick={handleAddKeyframe}
        >
          {UI.timeline.addKeyframe}
        </HintedButton>
        <div className="ml-auto flex items-center gap-1">
          <HintedButton
            type="button"
            className="rounded border border-editor-border px-2 py-1 disabled:opacity-40"
            disabled={!canPlay}
            hint={UI.tips.timeline.play}
            onClick={handlePlay}
          >
            {UI.timeline.play}
          </HintedButton>
          <HintedButton
            type="button"
            className="rounded border border-editor-border px-2 py-1"
            hint={UI.tips.timeline.pause}
            onClick={pauseTransport}
          >
            {UI.timeline.pause}
          </HintedButton>
          <HintedButton
            type="button"
            className="rounded border border-editor-border px-2 py-1"
            hint={UI.tips.timeline.stop}
            onClick={stopTransport}
          >
            {UI.timeline.stop}
          </HintedButton>
          <select
            className="rounded border border-editor-border bg-editor-chrome px-2 py-1"
            title={playbackSpeedHint}
            value={String(speed)}
            onChange={(event) => {
              usePlaybackStore.getState().setSpeed(Number(event.target.value));
            }}
          >
            <option value="0.25">0.25×</option>
            <option value="0.5">0.5×</option>
            <option value="1">1×</option>
            <option value="2">2×</option>
          </select>
          <span ref={playheadLabelRef} className="tabular-nums text-editor-muted">
            {playheadSeconds.toFixed(2)}s
          </span>
        </div>
      </div>
      <div className="relative min-h-0 flex-1 overflow-auto px-3 py-2 text-xs">
        {clip === undefined ? (
          <p className="text-editor-muted">{UI.timeline.empty}</p>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                {UI.timeline.duration}
                <ClipDurationInput
                  key={`${clip.id}:${String(clip.duration)}`}
                  clipId={clip.id}
                  duration={clip.duration}
                  hint={durationHint}
                  disabled={!canEditTimeline}
                  onCommit={(next) => {
                    if (!canEditTimeline) {
                      return;
                    }
                    const result = setClipDurationFromUi(
                      useSceneStore.getState().document,
                      clip.id,
                      next,
                    );
                    if (!result.ok) {
                      showTimelineError(formatSceneErrors(result.errors));
                    }
                  }}
                />
              </label>
              <label className="flex items-center gap-1">
                {UI.timeline.loop}
                <select
                  className="rounded border border-editor-border bg-editor-chrome px-1 py-0.5"
                  title={loopHint}
                  value={clip.loop}
                  disabled={!canEditTimeline}
                  onChange={(event) => {
                    const value =
                      event.target.value === "repeat" ? "repeat" : "none";
                    const result = setClipLoopFromUi(
                      useSceneStore.getState().document,
                      clip.id,
                      value,
                    );
                    if (!result.ok) {
                      showTimelineError(formatSceneErrors(result.errors));
                    }
                  }}
                >
                  <option value="none">{UI.timeline.loopNone}</option>
                  <option value="repeat">{UI.timeline.loopRepeat}</option>
                </select>
              </label>
            </div>
            <div className="relative">
              <div
                className="pointer-events-none absolute bottom-0 left-[calc(10rem+0.5rem)] right-0 top-0 z-20"
                aria-hidden
              >
                <TimelinePlayhead
                  ref={playheadMarkerRef}
                  style={{ left: `${String(playheadRatioValue * 100)}%` }}
                />
              </div>
              <div className="flex items-stretch gap-2">
                <span className="w-40 shrink-0" aria-hidden />
                <div
                  ref={timelineTrackScrubRef}
                  className="relative h-6 min-w-0 flex-1 cursor-pointer touch-none border-b border-editor-border"
                  role="slider"
                  aria-label={UI.timeline.panelTitle}
                  aria-valuemin={0}
                  aria-valuemax={duration}
                  aria-valuenow={Math.min(playheadSeconds, duration)}
                  title={scrubHint}
                  data-motionforge-timeline-scrub
                  tabIndex={mode === "playing" ? -1 : 0}
                  onPointerDown={(event) => {
                    if (mode === "playing") {
                      return;
                    }
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    scrubFromPointer(event.clientX);
                  }}
                  onPointerMove={(event) => {
                    if (mode === "playing") {
                      return;
                    }
                    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
                      return;
                    }
                    scrubFromPointer(event.clientX);
                  }}
                  onKeyDown={(event) => {
                    if (mode === "playing" || duration <= 0) {
                      return;
                    }
                    const step = event.shiftKey ? 0.1 : 0.01;
                    if (event.key === "ArrowLeft") {
                      event.preventDefault();
                      scrubTo(playheadSeconds - step);
                    } else if (event.key === "ArrowRight") {
                      event.preventDefault();
                      scrubTo(playheadSeconds + step);
                    } else if (event.key === "Home") {
                      event.preventDefault();
                      scrubTo(0);
                    } else if (event.key === "End") {
                      event.preventDefault();
                      scrubTo(duration);
                    }
                  }}
                />
              </div>
              {Object.values(clip.tracks).length === 0 ? (
                <p className="py-1 text-editor-muted">
                  {UI.timeline.noTracksHint}
                </p>
              ) : null}
              {Object.values(clip.tracks).map((track) => (
                <div key={track.id} className="flex items-center gap-2 py-0.5">
                  <span className="w-40 shrink-0 truncate text-editor-muted">
                    {document.objects[track.targetId]?.name ?? track.targetId}{" "}
                    · {track.property}
                  </span>
                  <div className="relative h-5 min-w-0 flex-1 rounded bg-editor-chrome">
                    {track.keyframes.map((keyframe) => {
                      const left =
                        duration > 0 ? (keyframe.time / duration) * 100 : 0;
                      return (
                        <button
                          key={keyframe.id}
                          type="button"
                          title={
                            keyframeDiamondHint ??
                            UI.timeline.keyframeAt(keyframe.time)
                          }
                          className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-editor-focus bg-editor-selection"
                          style={{ left: `${String(left)}%` }}
                          disabled={!canEditTimeline}
                          onClick={() => {
                            const result = deleteKeyframeFromUi({
                              document: useSceneStore.getState().document,
                              clipId: clip.id,
                              trackId: track.id,
                              keyframeId: keyframe.id,
                            });
                            if (!result.ok) {
                              showTimelineError(
                                formatSceneErrors(result.errors),
                              );
                            }
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            {hasDuplicateClipNames ? (
              <p className="text-editor-muted">{UI.timeline.duplicateClipNamesHint}</p>
            ) : null}
          </div>
        )}
      </div>
    </footer>
  );
}