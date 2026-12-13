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

export type Timeline = {
  heroEnd: number;
  flyoverEnd: number;
  stopsStart: number;
  finaleStart: number;
};

/**
 * Beat boundaries. With no product stops the entry is a short pot reveal
 * that flies straight to the logo; each stop adds an aisle stretch.
 */
export function timeline(stopCount: number): Timeline {
  if (stopCount === 0) {
    return { heroEnd: 0.3, flyoverEnd: 0.5, stopsStart: 0.52, finaleStart: 0.62 };
  }
  return { heroEnd: 0.12, flyoverEnd: 0.22, stopsStart: 0.24, finaleStart: 0.86 };
}

/** Stops share the aisle stretch evenly; the camera dwells mid-stop. */
export function stopWindow(index: number, count: number) {
  const t = timeline(count);
  const span = (t.finaleStart - t.stopsStart) / Math.max(1, count);
  const base = t.stopsStart + index * span;
  const arrive = base + span * 0.3;
  const leave = base + span * 0.72;
  return { base, arrive, leave };
}

export function chapterRanges(stopCount: number): ChapterRange[] {
  const t = timeline(stopCount);
  const ranges: ChapterRange[] = [{ start: 0, end: t.heroEnd }];
  for (let i = 0; i < stopCount; i += 1) {
    const { arrive, leave } = stopWindow(i, stopCount);
    ranges.push({ start: arrive - 0.02, end: leave + 0.02 });
  }
  ranges.push({ start: t.finaleStart + 0.05, end: 1 });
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
