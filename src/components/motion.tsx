"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { onReady } from "@/lib/intro";
import { scrollToSection } from "@/lib/scroll";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/**
 * Page-wide motion, driven by data attributes so every section stays a Server
 * Component and its content is in the HTML without JavaScript:
 *
 *   data-hero          hero lines, staggered in once the intro is done
 *   data-reveal=panel  glass panel wipes open (clip-path) as it enters
 *   data-reveal=title  heading words rise out of a mask, one after another
 *   data-reveal=*      children rise in with a stagger
 *   data-type          text types itself out when it scrolls into view
 *   data-typewrite     a paragraph types itself fast, a terminal cursor leading
 *   data-magnetic      pulls toward the pointer on hover
 *   data-tilt          lifts and leans toward the pointer, with a moving glare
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

      // Headings: words rise out of their own mask. autoSplit re-splits after fonts load or a
      // resize changes the line breaks; the split is undone once the words have landed.
      gsap.utils.toArray<HTMLElement>('[data-reveal="title"]').forEach((title) => {
        SplitText.create(title, {
          type: "words",
          mask: "words",
          wordsClass: "split-word",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.words, {
              yPercent: 115,
              rotate: 5,
              transformOrigin: "0% 100%",
              duration: 1.1,
              stagger: 0.07,
              ease: "expo.out",
              scrollTrigger: { trigger: title, start: "top 88%", once: true },
              onComplete: () => {
                self.kill();
                self.revert();
              },
            }),
        });
      });

      // Paragraphs: typed fast, a block cursor riding the last character, then the plain
      // text is put back. Capped so a long paragraph still finishes in about 1.1 s;
      // sibling paragraphs take turns, like output arriving line by line.
      const queued = new Map<Element, number>();
      gsap.utils.toArray<HTMLElement>("[data-typewrite]").forEach((el) => {
        const split = SplitText.create(el, { type: "words,chars", charsClass: "tw-char" });
        const each = Math.min(0.012, 1.1 / split.chars.length);
        const parent = el.parentElement ?? el;
        const delay = queued.get(parent) ?? 0;
        queued.set(parent, delay + each * split.chars.length + 0.15);
        const cursor = document.createElement("span");
        cursor.className = "tw-cursor";
        cursor.setAttribute("aria-hidden", "true");
        gsap.set(split.chars, { opacity: 0 });
        gsap.to(split.chars, {
          opacity: 1,
          duration: 0.01,
          ease: "none",
          delay,
          stagger: {
            each,
            onStart(this: gsap.core.Tween) {
              (this.targets()[0] as HTMLElement).appendChild(cursor);
            },
          },
          scrollTrigger: { trigger: parent, start: "top 88%", once: true },
          onComplete: () => {
            // The cursor hands over to the next paragraph; the last one lingers.
            const last = !el.nextElementSibling?.matches("[data-typewrite]");
            gsap.to(cursor, { opacity: 0, delay: last ? 1.1 : 0.1, duration: 0.2, onComplete: () => split.revert() });
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal]:not([data-reveal="panel"]):not([data-reveal="title"])').forEach((group) => {
        const items = Array.from(group.children);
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

  // Tilt cards: quickTo setters per card, so a stream of pointer moves stays one tween each.
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const cards = gsap.utils.toArray<HTMLElement>("[data-tilt]");
    const off = cards.map((card) => {
      const to = {
        rx: gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3.out" }),
        ry: gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3.out" }),
        y: gsap.quickTo(card, "y", { duration: 0.5, ease: "power3.out" }),
      };
      const onMove = (e: PointerEvent) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        to.rx((0.5 - py) * 10);
        to.ry((px - 0.5) * 12);
        to.y(-8);
        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);
      };
      const onEnter = () => gsap.to(card, { "--glare": 1, duration: 0.3 });
      const onLeave = () => {
        to.rx(0);
        to.ry(0);
        to.y(0);
        gsap.to(card, { "--glare": 0, duration: 0.5 });
      };
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerenter", onEnter);
      card.addEventListener("pointerleave", onLeave);
      return () => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerenter", onEnter);
        card.removeEventListener("pointerleave", onLeave);
      };
    });
    return () => off.forEach((fn) => fn());
  }, []);

  return null;
}
