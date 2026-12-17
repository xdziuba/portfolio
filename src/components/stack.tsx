import { SECTION_COMMANDS, STACK } from "@/content/site";
import { PROFILE } from "@/content/projects";
import { TerminalPanel } from "./terminal-panel";

export function Stack() {
  const s = SECTION_COMMANDS.stack;

  return (
    <TerminalPanel id="stack" path={s.path} command={s.command} title={s.title}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="cards">
        {STACK.map((group) => (
          <article key={group.id} data-tilt className="tilt glass-inset rounded-xl p-5">
            <p className="text-sm text-accent">[{group.id}]</p>
            <h3 className="mt-1 font-sans text-lg font-medium text-text">{group.title}</h3>
            <p className="mt-2 text-sm text-muted">{group.note}</p>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {group.items.map((item) => (
                <li key={item} className="rounded-md border border-line px-2 py-0.5 text-xs text-muted">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-faint">
              seen in{" "}
              {group.evidence.map((repo, i) => (
                <span key={repo}>
                  {i > 0 && ", "}
                  <a href={`${PROFILE.githubUrl}/${repo}`} target="_blank" rel="noopener noreferrer" className="text-muted underline-offset-4 hover:text-accent hover:underline">
                    {repo}
                  </a>
                </span>
              ))}
            </p>
          </article>
        ))}
      </div>
    </TerminalPanel>
  );
}
