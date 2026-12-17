"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, CaretLeft, CaretRight, FileCode, GithubLogo } from "@phosphor-icons/react";
import { FEATURED, type Project } from "@/content/projects";
import { OPEN_EVENT } from "@/lib/intro";
import { useMediaQuery } from "@/lib/use-media-query";

gsap.registerPlugin(useGSAP);

const COUNT = FEATURED.length;
const ROTATE = 42;
const DEPTH = 0.6;
const FALLOFF = 0.56;
const FADE = 0.14;
const GAP = 0.06;

const wrap = (i: number) => ((Math.round(i) % COUNT) + COUNT) % COUNT;

export function Projects() {
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const frameRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const target = useRef(0);
  const width = useRef(0);
  const raf = useRef<number | null>(null);
  const drag = useRef<{ id: number; x: number; pos: number; v: number; t: number; moved: number } | null>(null);
  const [selected, setSelected] = useState(0);

  // Paint straight to the DOM: sixty state updates a second would re-render every card.
  const paint = useCallback(() => {
    const w = width.current;
    if (!w) return;
    const pitch = w * (1 + GAP);
    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      // Fold the offset the short way round the ring; this is the whole loop.
      let offset = (((i - pos.current) % COUNT) + COUNT) % COUNT;
      if (offset > COUNT / 2) offset -= COUNT;
      const d = Math.abs(offset);
      const ramp = Math.pow(d, FALLOFF);
      const tilt = Math.min(ROTATE * ramp, 80) * Math.sign(offset);
      card.style.transform = `translateX(calc(-50% + ${offset * pitch}px)) translateZ(${-DEPTH * w * ramp}px) rotateY(${-tilt}deg)`;
      const edge = Math.min(1, Math.max(0, COUNT / 2 - d));
      card.style.opacity = String(Math.max(0, 1 - FADE * d) * edge);
      card.style.zIndex = String(100 - Math.round(d));
      card.tabIndex = wrap(pos.current) === i ? 0 : -1;
    });
  }, []);

  const settle = useCallback(
    (to: number) => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      target.current = to;
      setSelected(wrap(to));
      if (reduce) {
        pos.current = to;
        paint();
        return;
      }
      const step = () => {
        const rest = to - pos.current;
        if (Math.abs(rest) < 0.0005) {
          pos.current = to;
          paint();
          raf.current = null;
          return;
        }
        // shortcut: exponential ease-out, not a spring; add overshoot only if it ever looks dead.
        pos.current += rest * 0.14;
        paint();
        raf.current = requestAnimationFrame(step);
      };
      raf.current = requestAnimationFrame(step);
    },
    [paint, reduce],
  );

  const goTo = useCallback(
    (index: number) => settle(index + Math.round((target.current - index) / COUNT) * COUNT),
    [settle],
  );
  const nudge = useCallback((by: number) => settle(Math.round(target.current) + by), [settle]);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      width.current = cardRefs.current[0]?.offsetWidth ?? 0;
      paint();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [paint]);

  useEffect(() => () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
  }, []);

  // The prompt's `open <slug>` lands here.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const index = FEATURED.findIndex((p) => p.slug === (e as CustomEvent<string>).detail);
      if (index >= 0) goTo(index);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [goTo]);

  useGSAP(
    () => {
      if (reduce) return;
      gsap.fromTo(
        ":scope > :not([hidden]) [data-detail]",
        { autoAlpha: 0, y: 14, filter: "blur(4px)" },
        { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.55, stagger: 0.05, ease: "expo.out", overwrite: true },
      );
    },
    { scope: detailRef, dependencies: [selected, reduce], revertOnUpdate: false },
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    target.current = pos.current;
    drag.current = { id: e.pointerId, x: e.clientX, pos: pos.current, v: 0, t: performance.now(), moved: 0 };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const pitch = width.current * (1 + GAP);
    if (!pitch) return;
    d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x));
    // Capture only once it is clearly a drag, so a plain click still reaches the card.
    if (d.moved > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    const now = performance.now();
    const prev = pos.current;
    pos.current = d.pos - (e.clientX - d.x) / pitch;
    d.v = ((pos.current - prev) / Math.max(now - d.t, 1)) * 1000;
    d.t = now;
    if (wrap(pos.current) !== selected) setSelected(wrap(pos.current));
    paint();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved <= 6) {
      settle(Math.round(pos.current));
      return;
    }
    settle(Math.round(pos.current + Math.max(-2, Math.min(2, d.v * 0.18))));
  };

  return (
    <div>
      <div role="region" aria-roledescription="carousel" aria-label="Featured projects" className="relative -mx-5 sm:-mx-8 lg:-mx-10">
        <div
          ref={frameRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              nudge(-1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              nudge(1);
            }
          }}
          className="cursor-grab overflow-hidden py-8 active:cursor-grabbing"
          style={{ perspective: "calc(var(--cf-card) * 3)", touchAction: "pan-y", ["--cf-card" as string]: "clamp(200px, 30vw, 300px)" }}
        >
          <div className="relative select-none" style={{ height: "calc(var(--cf-card) * 1.25)", transformStyle: "preserve-3d" }}>
            {FEATURED.map((p, i) => (
              <button
                key={p.slug}
                type="button"
                ref={(node) => {
                  cardRefs.current[i] = node;
                }}
                aria-roledescription="slide"
                aria-label={`${p.name}, ${i + 1} of ${COUNT}`}
                aria-current={i === selected}
                onClick={() => goTo(i)}
                className="glass-inset absolute top-0 left-1/2 flex h-full flex-col overflow-hidden rounded-2xl bg-bg-raised p-5 text-left shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] will-change-transform"
                style={{ width: "var(--cf-card)" }}
              >
                {/* A real screenshot (or real terminal output) of the project; decorative, the name is in the label. */}
                <Image
                  src={`/covers/${p.slug}.webp`}
                  alt=""
                  width={600}
                  height={750}
                  sizes="(max-width: 666px) 200px, 300px"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 size-full object-cover object-top"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--color-bg)_22%,rgba(10,10,11,0.82)_42%,rgba(10,10,11,0.1)_70%,rgba(10,10,11,0.2))]"
                />
                <span className="relative mt-auto text-xs text-accent">{p.kind}</span>
                <span className="display relative mt-2 text-[clamp(1.6rem,3vw,2.2rem)]">{p.name}</span>
                <span className="relative mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-xs text-muted">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {p.status}
                  <span className="ml-auto text-faint">{p.year}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-center gap-4">
          <button type="button" onClick={() => nudge(-1)} aria-label="Previous project" className="icon-btn">
            <CaretLeft size={18} />
          </button>
          <div className="flex gap-2">
            {FEATURED.map((p, i) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show ${p.name}`}
                aria-current={i === selected}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === selected ? "w-6 bg-accent" : "w-1.5 bg-white/25 hover:bg-white/50"}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => nudge(1)} aria-label="Next project" className="icon-btn">
            <CaretRight size={18} />
          </button>
        </div>
      </div>

      {/* Every project is in the HTML, so search engines can read all of them, not just the open one. */}
      <div ref={detailRef} id="project-file" aria-live="polite" className="glass-inset mt-10 rounded-2xl p-5 sm:p-8">
        {FEATURED.map((p, i) => (
          <ProjectFile key={p.slug} project={p} hidden={i !== selected} />
        ))}
      </div>
    </div>
  );
}

function ProjectFile({ project, hidden }: { project: Project; hidden: boolean }) {
  return (
    <div hidden={hidden}>
      <p data-detail className="text-xs text-faint">
        <span className="text-accent">$</span> cat ~/projects/{project.slug}/README.md
      </p>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h3 data-detail className="display text-[clamp(1.8rem,4vw,2.8rem)]">{project.name}</h3>
          <p data-detail className="mt-3 font-sans text-lg text-text">{project.tagline}</p>
          <p data-detail className="mt-5 font-sans leading-relaxed text-muted">{project.summary}</p>
          <ul data-detail className="mt-6 space-y-2 text-sm text-muted">
            {project.highlights.map((h) => (
              <li key={h} className="flex gap-3">
                <span className="text-accent" aria-hidden="true">›</span>
                {h}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-6">
          <div data-detail className="rounded-xl border border-line bg-black/30 p-4">
            <p className="text-xs text-accent">{"// "}{project.detail.label}</p>
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted">{project.detail.body}</p>
            <p className="mt-3 flex items-center gap-2 text-xs text-faint">
              <FileCode size={14} aria-hidden="true" /> {project.detail.source}
            </p>
          </div>
          <ul data-detail className="flex flex-wrap gap-1.5" aria-label="Stack">
            {project.stack.map((s) => (
              <li key={s} className="rounded-md border border-line px-2 py-0.5 text-xs text-muted">
                {s}
              </li>
            ))}
          </ul>
          <a data-detail data-magnetic href={project.url} target="_blank" rel="noopener noreferrer" className="pill">
            <GithubLogo size={18} aria-hidden="true" /> {project.repo}
            <ArrowUpRight size={14} aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
