/** A position on the tablet surface, 0–1 on each axis. */
export type TabletPoint = { u: number; v: number };

/**
 * Convert a screen position to a tablet position.
 *
 * The tablet driver maps the whole pad linearly onto the whole screen, and the app runs
 * full screen, so the pointer's fraction of the viewport is its fraction of the pad.
 */
export function normalise(
  clientX: number,
  clientY: number,
  viewportWidth: number,
  viewportHeight: number,
): TabletPoint {
  return { u: clientX / viewportWidth, v: clientY / viewportHeight };
}
