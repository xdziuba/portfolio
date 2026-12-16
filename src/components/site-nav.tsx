import { GithubLogo } from "@phosphor-icons/react/dist/ssr";
import { PROFILE } from "@/content/projects";

const LINKS = ["projects", "repos", "stack", "about", "contact"] as const;

export function SiteNav() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 px-[var(--gutter)] pt-4">
      <nav aria-label="Main" className="glass mx-auto flex max-w-[var(--panel-max)] items-center gap-2 rounded-xl px-4 py-2.5 text-sm">
        <a href="#top" className="mr-auto flex items-center gap-2 text-text">
          <span className="text-accent">~/</span>dziuba
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} className="rounded-md px-2.5 py-1 text-muted transition-colors hover:bg-white/5 hover:text-text">
                ./{id}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={PROFILE.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub profile (opens in a new tab)"
          className="ml-2 rounded-md p-1.5 text-muted transition-colors hover:bg-white/5 hover:text-text"
        >
          <GithubLogo size={20} />
        </a>
      </nav>
    </header>
  );
}
