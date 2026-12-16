import {
  ArrowUpRight,
  EnvelopeSimple,
  GithubLogo,
} from "@phosphor-icons/react/dist/ssr";
import { HERO } from "@/content/site";
import { PROFILE } from "@/content/projects";
import type { GithubData } from "@/lib/github";
import { TitleBar } from "./terminal-panel";

export function Hero({ github }: { github: GithubData }) {
  const latest = github.repos[0];

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="flex min-h-svh items-center px-[var(--gutter)] pt-24 pb-16"
    >
      {/* Left-aligned so the live monolith has the right half of the screen to itself. */}
      <div className="mx-auto w-full max-w-[var(--panel-max)]">
        <div
          id="hero-panel"
          className="glass w-full overflow-hidden rounded-[var(--radius)] lg:max-w-[42rem]"
        >
          <TitleBar
            path="~"
            right={
              <span className="hidden sm:inline">
                zsh · {github.repos.length} repos
              </span>
            }
          />
          <div className="p-6 sm:p-10 lg:p-14">
            <p className="mb-6 text-sm text-faint" data-hero>
              <span className="text-accent">$</span> {HERO.prompt}
            </p>
            <h1
              id="hero-title"
              className="display text-[clamp(3rem,10vw,6.5rem)]"
              data-hero
            >
              {HERO.name}
            </h1>
            <p
              className="mt-5 text-[clamp(1rem,2vw,1.35rem)] text-muted"
              data-hero
            >
              {HERO.role}
            </p>
            <p className="mt-8 max-w-[60ch] text-muted" data-hero>
              {HERO.lede}
            </p>

            <div className="mt-10 flex flex-wrap gap-3" data-hero>
              <a href="#projects" data-magnetic className="pill pill-primary">
                <span className="text-accent">$</span> {HERO.cta.projects}
              </a>
              <a href="#contact" data-magnetic className="pill">
                <EnvelopeSimple size={18} aria-hidden="true" />{" "}
                {HERO.cta.contact}
              </a>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                className="pill"
              >
                <GithubLogo size={18} aria-hidden="true" /> GitHub
                <ArrowUpRight size={14} aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>

            {latest && (
              <p
                className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-5 text-xs text-faint"
                data-hero
              >
                <span
                  className="size-2 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]"
                  aria-hidden="true"
                />
                last push
                <a
                  href={latest.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted underline-offset-4 hover:text-text hover:underline"
                >
                  {latest.name}
                </a>
                <time dateTime={latest.pushedAt}>{latest.pushedAt}</time>
                <span className="cursor" aria-hidden="true" />
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
