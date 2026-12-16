import { ArrowUpRight, Star } from "@phosphor-icons/react/dist/ssr";
import type { GithubData } from "@/lib/github";
import { SECTION_COMMANDS } from "@/content/site";
import { TerminalPanel } from "./terminal-panel";

/** GitHub linguist colours for the languages that actually appear. */
const LANG_COLOR: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Java: "#b07219",
  "C#": "#178600",
  HTML: "#e34c26",
  CSS: "#663399",
  TSQL: "#e38c00",
  "Jupyter Notebook": "#da5b0b",
  Shell: "#89e051",
};
const color = (lang: string | null) => (lang && LANG_COLOR[lang]) || "#75757d";

export function RepoList({ github }: { github: GithubData }) {
  const s = SECTION_COMMANDS.repos;

  return (
    <TerminalPanel id="repos" path={s.path} command={s.command} title={s.title}>
      <div className="mb-8">
        <div className="flex h-2 overflow-hidden rounded-full" role="img" aria-label={github.languages.map((l) => `${l.name} ${l.share}%`).join(", ")}>
          {github.languages.map((l) => (
            <span key={l.name} style={{ width: `${l.share}%`, background: color(l.name) }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          {github.languages.map((l) => (
            <li key={l.name} className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: color(l.name) }} aria-hidden="true" />
              {l.name} <span className="text-faint">{l.count}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="mb-3 text-xs text-faint">
        total {github.repos.length} · {github.isLive ? "live from api.github.com, refreshed hourly" : `snapshot from ${github.capturedAt}`}
      </p>

      <ul className="divide-y divide-line border-y border-line text-sm" data-reveal="rows">
        {github.repos.map((repo) => (
          <li key={repo.name}>
            <a
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-2 py-3 transition-colors hover:bg-white/[0.03] sm:grid-cols-[7rem_9rem_3rem_1fr_auto] sm:items-baseline"
            >
              <time dateTime={repo.pushedAt} className="hidden text-faint sm:block">{repo.pushedAt}</time>
              <span className="hidden items-center gap-2 text-muted sm:flex">
                <span className="size-2 shrink-0 rounded-full" style={{ background: color(repo.language) }} aria-hidden="true" />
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
              <ArrowUpRight size={16} aria-hidden="true" className="text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
            </a>
          </li>
        ))}
      </ul>
    </TerminalPanel>
  );
}
