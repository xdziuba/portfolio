import type { GithubData } from "@/lib/github";
import { SECTION_COMMANDS } from "@/content/site";
import { langColor as color } from "@/lib/lang-color";
import { TerminalPanel } from "./terminal-panel";
import { RepoRows } from "./repo-rows";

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

      <RepoRows repos={github.repos} />
    </TerminalPanel>
  );
}
