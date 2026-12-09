export type ClipPlaybackPort = {
  playClip: (clipId: string) => void;
  pauseClip: (clipId: string) => void;
  stopClip: (clipId: string) => void;
  toggleClip: (clipId: string) => void;
  setClipTime: (clipId: string, timeSeconds: number) => void;
  isClipPlaying: (clipId: string) => boolean;
};