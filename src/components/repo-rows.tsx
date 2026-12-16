"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, CaretDown, Star } from "@phosphor-icons/react";
import type { Repo } from "@/lib/github";
import { langColor } from "@/lib/lang-color";

gsap.registerPlugin(useGSAP);

const VISIBLE = 6;

/**
 * The first few repositories, with the rest behind a toggle. Every row is in the
 * server HTML; the hidden ones are only collapsed and inert, so links stay crawlable.
 */
export function RepoRows({ repos }: { repos: readonly Repo[] }) {
  const [open, setOpen] = useState(false);
  const extra = useRef<HTMLDivElement>(null);
  const first = repos.slice(0, VISIBLE);
  const rest = repos.slice(VISIBLE);

  useGSAP(
    () => {
      const el = extra.current;
      if (!el) return;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(el, { height: open ? "auto" : 0, duration: reduce ? 0 : 0.7, ease: "expo.inOut" });
      if (open && !reduce) {
        gsap.fromTo(el.querySelectorAll("li"), { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.03, delay: 0.15 });
      }
    },
    { dependencies: [open], scope: extra },
  );

  return (
    <div>
      <ul className="divide-y divide-line border-t border-line text-sm">{first.map(row)}</ul>
      {rest.length > 0 && (
        <>
          <div ref={extra} id="more-repos" className="h-0 overflow-hidden" inert={!open}>
            <ul className="divide-y divide-line border-t border-line text-sm">{rest.map(row)}</ul>
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="more-repos"
            className="group flex w-full items-center gap-3 border-y border-line px-2 py-3 text-left text-sm text-muted transition-colors hover:bg-white/[0.03] hover:text-text"
          >
            <span className="text-accent">$</span>
            {open ? "ls -la | head" : `ls -la --all`}
            <span className="text-faint">{open ? "collapse" : `${rest.length} more`}</span>
            <CaretDown size={14} aria-hidden="true" className={`ml-auto transition-transform duration-500 ${open ? "rotate-180" : ""}`} />
          </button>
        </>
      )}
    </div>
  );
}

function row(repo: Repo) {
  return (
    <li key={repo.name}>
      <a
        href={repo.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-2 py-3 transition-colors hover:bg-white/[0.03] sm:grid-cols-[7rem_9rem_3rem_1fr_auto] sm:items-baseline"
      >
        <time dateTime={repo.pushedAt} className="hidden text-faint sm:block">
          {repo.pushedAt}
        </time>
        <span className="hidden items-center gap-2 text-muted sm:flex">
          <span className="size-2 shrink-0 rounded-full" style={{ background: langColor(repo.language) }} aria-hidden="true" />
          <span className="truncate">{repo.language ?? "n/a"}</span>
        </span>
        <span className="hidden items-center gap-1 text-faint sm:flex">
          <Star size={12} aria-hidden="true" />
          <span className="sr-only">stars</span>
          {repo.stars}
        </span>
        <span className="min-w-0">
          <span className="text-text group-hover:text-accent">{repo.name}</span>
          {repo.description && <span className="mt-0.5 block truncate text-xs text-faint">{repo.description}</span>}
        </span>
        <ArrowUpRight
          size={16}
          aria-hidden="true"
          className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
        />
      </a>
    </li>
  );
}
