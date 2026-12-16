import { ABOUT, SECTION_COMMANDS } from "@/content/site";
import { TerminalPanel } from "./terminal-panel";

export function About() {
  const s = SECTION_COMMANDS.about;

  return (
    <TerminalPanel id="about" path={s.path} command={s.command} title={s.title}>
      <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-5 font-sans text-[1.05rem] leading-relaxed text-muted">
          {ABOUT.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} data-typewrite>
              {p}
            </p>
          ))}
        </div>
        <dl data-tilt className="tilt glass-inset h-fit rounded-xl p-5 text-sm" data-reveal="lines">
          {ABOUT.facts.map((f) => (
            <div key={f.k} className="flex flex-col gap-0.5 border-b border-line py-3 first:pt-0 last:border-0 last:pb-0">
              <dt className="text-xs text-faint">{f.k}</dt>
              <dd className="text-text">{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </TerminalPanel>
  );
}
