import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";

gsap.registerPlugin(ScrollToPlugin);

/**
 * Smooth scroll to a section by id, used by the prompt and by every #anchor link.
 * GSAP rather than CSS `scroll-behavior: smooth`: that CSS turns each per-frame
 * scrollTo into its own smooth animation, which the next frame cancels, and a
 * ScrollTrigger refresh can cut a native smooth scroll short.
 */
let auto = false;
/** True while a scroll we started is running, so listeners can tell it from the user's. */
export const isAutoScrolling = () => auto;

const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => (auto = false)));

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.to(window, {
    scrollTo: { y: el, offsetY: id === "top" ? 0 : 72 },
    duration: reduce ? 0 : 1.1,
    ease: "power3.inOut",
    overwrite: true,
    onStart: () => {
      auto = true;
    },
    // The last scroll event lands a frame after the tween ends; clear the flag after it.
    onComplete: settle,
    onInterrupt: settle,
  });
  history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
}
