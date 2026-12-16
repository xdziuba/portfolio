"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { onReady } from "@/lib/intro";
import { scrollToSection } from "@/lib/scroll";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Page-wide motion, driven by data attributes so every section stays a Server
 * Component and its content is in the HTML without JavaScript:
 *
 *   data-hero          hero lines, staggered in once the intro is done
 *   data-reveal=panel  glass panel wipes open (clip-path) as it enters
 *   data-reveal=*      children rise in with a stagger
 *   data-type          text types itself out when it scrolls into view
 *   data-magnetic      pulls toward the pointer on hover
 *
 * Only `from` states are set here, so a failure leaves content visible.
 */
export function Motion() {
  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const hero = gsap.utils.toArray<HTMLElement>("[data-hero]");
      gsap.set(hero, { autoAlpha: 0, y: 24 });
      const stop = onReady(() => {
        gsap.to(hero, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "expo.out", delay: 0.1 });
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal="panel"]').forEach((panel) => {
        gsap.from(panel, {
          clipPath: "inset(0% 0% 100% 0% round 14px)",
          y: 40,
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: { trigger: panel, start: "top 85%", once: true },
          clearProps: "clipPath",
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal]:not([data-reveal="panel"])').forEach((group) => {
        const items = group.dataset.reveal === "title" ? [group] : Array.from(group.children);
        gsap.from(items, {
          autoAlpha: 0,
          y: 18,
          duration: 0.8,
          stagger: 0.04,
          ease: "expo.out",
          scrollTrigger: { trigger: group, start: "top 88%", once: true },
        });
      });

      const restore: (() => void)[] = [];
      gsap.utils.toArray<HTMLElement>("[data-type]").forEach((el) => {
        const text = el.textContent ?? "";
        restore.push(() => {
          el.textContent = text;
        });
        const state = { n: 0 };
        el.textContent = "";
        gsap.to(state, {
          n: text.length,
          duration: Math.min(1.2, text.length * 0.035),
          ease: "none",
          onUpdate: () => {
            el.textContent = text.slice(0, Math.round(state.n));
          },
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });

      return () => {
        stop();
        restore.forEach((fn) => fn());
      };
    });

  });

  // Every in-page #anchor scrolls through GSAP (see lib/scroll.ts for why not CSS).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href")?.slice(1);
      if (!id || !document.getElementById(id)) return;
      e.preventDefault();
      scrollToSection(id);
      // Move focus for keyboard users, as a native anchor jump would.
      if (id === "main") document.getElementById(id)?.focus({ preventScroll: true });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Magnetic buttons: event delegation, so new buttons (e.g. a swapped project) just work.
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let current: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-magnetic]");
      if (current && current !== el) {
        gsap.to(current, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
      }
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - (r.left + r.width / 2)) * 0.25,
        y: (e.clientY - (r.top + r.height / 2)) * 0.35,
        duration: 0.4,
        ease: "power3.out",
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return null;
}
