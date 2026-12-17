import Image from "next/image";
import { PROFILE } from "@/content/projects";
import { ABOUT, SECTION_COMMANDS } from "@/content/site";
import { TerminalPanel } from "./terminal-panel";

export function About() {
  const s = SECTION_COMMANDS.about;

  return (
    <TerminalPanel id="about" path={s.path} command={s.command} title={s.title}>
      <div className="grid items-center gap-10 md:grid-cols-[16rem_1fr] lg:grid-cols-[18rem_1fr]">
        <div data-tilt data-reveal="portrait" className="tilt glass-inset w-full max-w-[18rem] rounded-xl">
          <Image
            src="/portrait.webp"
            alt={`Portrait of ${PROFILE.name}`}
            width={720}
            height={900}
            sizes="18rem"
            className="block h-auto w-full rounded-[inherit]"
          />
        </div>
        <div>
          <div className="space-y-5 font-sans text-[1.05rem] leading-relaxed text-muted">
            {ABOUT.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} data-typewrite>
                {p}
              </p>
            ))}
          </div>
          <dl data-reveal="lines" className="mt-8 grid gap-x-8 gap-y-4 border-t border-line pt-6 text-sm sm:grid-cols-3">
            {ABOUT.facts.map((f) => (
              <div key={f.k} className="flex flex-col gap-0.5">
                <dt className="text-xs text-faint">{f.k}</dt>
                <dd className="text-text">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </TerminalPanel>
  );
}
