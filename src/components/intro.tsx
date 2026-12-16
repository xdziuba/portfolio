"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { INTRO_KEY, REPLAY_EVENT, markReady } from "@/lib/intro";

gsap.registerPlugin(useGSAP);

const COMMAND = "./portfolio --launch";

type Props = { repoCount: number; latest?: string; live: boolean };

/**
 * Boot sequence: a command types itself, a short log prints, the log collapses
 * into a line of light, and the line opens into the hero's glass frame.
 * Any key or click skips to the end. Plays once per session.
 */
/** The intro's on/off state is the data-intro attribute on <html>, set before paint by layout.tsx. */
function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-intro"] });
  return () => mo.disconnect();
}
// "pending": overlay up, page hidden. "revealing": page visible, overlay still fading out.
const isPlaying = () => Boolean(document.documentElement.dataset.intro);

export function Intro({ repoCount, latest, live }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const playing = useSyncExternalStore(subscribe, isPlaying, () => false);

  useEffect(() => {
    if (!isPlaying()) markReady();

    const replay = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      window.scrollTo({ top: 0, behavior: "instant" });
      document.documentElement.dataset.intro = "pending";
    };
    window.addEventListener(REPLAY_EVENT, replay);
    return () => window.removeEventListener(REPLAY_EVENT, replay);
  }, []);

  useGSAP(
    () => {
      if (!playing || !root.current) return;
      const el = root.current;
      const cmd = el.querySelector<HTMLElement>("[data-cmd]")!;
      const log = el.querySelector<HTMLElement>("[data-log]")!;
      const frame = el.querySelector<HTMLElement>("[data-frame]")!;
      const typed = { n: 0 };

      const finish = () => {
        try {
          sessionStorage.setItem(INTRO_KEY, "1");
        } catch {}
        delete document.documentElement.dataset.intro;
        markReady();
      };

      // Measured up front: the page is laid out (only visibility-hidden) and cannot scroll
      // under the overlay. The line of light is born at the hero panel's exact width, so it
      // only has to open vertically into the panel, instead of overshooting and shrinking.
      const hero = document.getElementById("hero-panel")?.getBoundingClientRect();
      const onScreen = Boolean(hero && hero.top < innerHeight && hero.bottom > 0);
      if (hero && onScreen) gsap.set(frame, { left: hero.left, width: hero.width });

      const tl = gsap.timeline({ onComplete: finish, defaults: { ease: "power3.out" } });

      tl.to(typed, {
        n: COMMAND.length,
        duration: COMMAND.length * 0.045,
        ease: "none",
        onUpdate: () => {
          cmd.textContent = COMMAND.slice(0, Math.round(typed.n));
        },
      })
        .to({}, { duration: 0.25 })
        .from(log.children, { autoAlpha: 0, x: -8, duration: 0.2, stagger: 0.16 })
        .to({}, { duration: 0.35 })
        // Collapse everything into one line of light.
        .to(el.querySelector("[data-term]"), { scaleY: 0.004, autoAlpha: 0.6, duration: 0.35, ease: "power4.in" })
        .set(el.querySelector("[data-term]"), { autoAlpha: 0 })
        .fromTo(frame, { autoAlpha: 1, scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: "expo.out" }, "<");

      // Open the line into the hero panel's rectangle.
      tl.call(() => {
        document.documentElement.dataset.intro = "revealing";
      });
      if (hero && onScreen) {
        tl.to(frame, {
          top: hero.top,
          height: hero.height,
          borderRadius: 14,
          backgroundColor: "rgba(124,255,196,0)",
          duration: 0.75,
          ease: "expo.inOut",
        });
      }
      tl.to(el, { backgroundColor: "rgba(10,10,11,0)", duration: 0.6, ease: "power2.out" }, onScreen ? "-=0.35" : ">")
        .to(frame, { autoAlpha: 0, duration: 0.4 }, "-=0.2");

      const skip = () => tl.progress(1);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Tab") return;
        skip();
      };
      window.addEventListener("keydown", onKey);
      el.addEventListener("pointerdown", skip);
      return () => {
        window.removeEventListener("keydown", onKey);
        el.removeEventListener("pointerdown", skip);
      };
    },
    { dependencies: [playing], scope: root },
  );

  if (!playing) return null;

  return (
    <div
      id="intro"
      ref={root}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-bg px-6 font-mono text-sm sm:text-base"
      aria-label="Intro"
      role="dialog"
      aria-modal="true"
    >
      <div data-term className="w-full max-w-2xl origin-center">
        <p className="text-muted">
          <span className="text-accent">pawel@dziuba</span>:<span className="text-text">~</span>${" "}
          <span data-cmd className="text-text" />
          <span className="cursor" aria-hidden="true" />
        </p>
        <div data-log className="mt-4 space-y-1 text-faint">
          <p>
            <span className="text-accent">[ ok ]</span> resolving github.com/xdziuba
          </p>
          <p>
            <span className="text-accent">[ ok ]</span> {repoCount} public repositories {live ? "(live)" : "(cached)"}
          </p>
          {latest && (
            <p>
              <span className="text-accent">[ ok ]</span> latest push: {latest}
            </p>
          )}
          <p>
            <span className="text-accent">[ ok ]</span> loading scene: monolith.glb
          </p>
          <p>
            <span className="text-accent">[ ok ]</span> mounting interface
          </p>
        </div>
      </div>

      <div
        data-frame
        aria-hidden="true"
        className="invisible fixed top-1/2 left-[15vw] h-px w-[70vw] origin-center border border-accent/70 bg-accent/80 shadow-[0_0_24px_rgba(124,255,196,0.7)]"
      />

      <button
        type="button"
        onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))}
        className="fixed right-5 bottom-5 rounded-full border border-line px-4 py-2 text-xs text-muted hover:text-text"
      >
        skip intro <span className="text-faint">· any key</span>
      </button>
    </div>
  );
}
