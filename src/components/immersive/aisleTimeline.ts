/**
 * Shared scroll timeline for the immersive aisle. Both the WebGL camera and
 * the HTML copy read from these ranges so they never drift apart.
 *
 * Progress runs 0 → 1 across the pinned section.
 *   hero   : pot on its plinth, lid lifts and steam rises
 *   flyover: camera rises over the pot into the aisle
 *   stops  : camera dwells in front of each product panel
 *   finale : camera arrives at the logo wall
 */

export type ChapterRange = {
  /** Fully visible from `start` to `end`; fades over FADE either side. */
  start: number;
  end: number;
};

export const FADE = 0.025;

export const HERO_END = 0.12;
export const FLYOVER_END = 0.22;
export const STOPS_START = 0.24;
export const FINALE_START = 0.86;

/** Stops share the aisle stretch evenly; the camera dwells mid-stop. */
export function stopWindow(index: number, count: number) {
  const span = (FINALE_START - STOPS_START) / Math.max(1, count);
  const base = STOPS_START + index * span;
  const arrive = base + span * 0.3;
  const leave = base + span * 0.72;
  return { base, arrive, leave };
}

export function chapterRanges(stopCount: number): ChapterRange[] {
  const ranges: ChapterRange[] = [{ start: 0, end: HERO_END }];
  for (let i = 0; i < stopCount; i += 1) {
    const { arrive, leave } = stopWindow(i, stopCount);
    ranges.push({ start: arrive - 0.02, end: leave + 0.02 });
  }
  ranges.push({ start: FINALE_START + 0.05, end: 1 });
  return ranges;
}

export function chapterOpacity(p: number, range: ChapterRange, isFirst: boolean, isLast: boolean) {
  const fadeIn = isFirst ? 1 : clamp01((p - (range.start - FADE)) / FADE);
  const fadeOut = isLast ? 1 : clamp01((range.end + FADE - p) / FADE);
  return Math.min(fadeIn, fadeOut);
}

/** Scroll target for a chapter shortcut: the middle of its readable window. */
export function chapterAnchor(range: ChapterRange, isFirst: boolean, isLast: boolean) {
  if (isFirst) return 0;
  if (isLast) return 1;
  return (range.start + range.end) / 2;
}

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function smootherstep(t: number) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}
