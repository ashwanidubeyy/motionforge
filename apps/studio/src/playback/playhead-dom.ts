let playheadLabel: HTMLSpanElement | null = null;
let playheadMarker: HTMLDivElement | null = null;

export function registerPlayheadDom(input: {
  label: HTMLSpanElement;
  marker: HTMLDivElement;
}): void {
  playheadLabel = input.label;
  playheadMarker = input.marker;
}

export function unregisterPlayheadDom(): void {
  playheadLabel = null;
  playheadMarker = null;
}

export function updatePlayheadDom(seconds: number, duration: number): void {
  if (playheadLabel !== null) {
    playheadLabel.textContent = `${seconds.toFixed(2)}s`;
  }
  if (playheadMarker !== null && duration > 0) {
    const ratio = Math.min(1, Math.max(0, seconds / duration));
    playheadMarker.style.left = `${String(ratio * 100)}%`;
    playheadMarker.style.visibility = "visible";
  }
}