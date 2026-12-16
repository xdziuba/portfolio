/** Shared between the pre-paint gate in layout.tsx and the intro component. */
export const INTRO_KEY = "portfolio:intro-seen";

/** Fired to replay the intro (prompt command `intro`). */
export const REPLAY_EVENT = "portfolio:intro";
/** Fired with detail = slug to open a project from the prompt. */
export const OPEN_EVENT = "portfolio:open";

/**
 * "The page is on screen" — set once the intro finishes, is skipped, or never
 * plays. A latch rather than a bare event, so a listener that subscribes late
 * still runs instead of waiting forever.
 */
let ready = false;
const waiting = new Set<() => void>();

export function markReady() {
  if (ready) return;
  ready = true;
  waiting.forEach((fn) => fn());
  waiting.clear();
}

export function onReady(fn: () => void): () => void {
  if (ready) {
    fn();
    return () => {};
  }
  waiting.add(fn);
  return () => waiting.delete(fn);
}
