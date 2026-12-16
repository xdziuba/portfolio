import type { ReactNode } from "react";

type Props = {
  id: string;
  path: string;
  /** Shell command typed above the title; decorative, hidden from assistive tech. */
  command: string;
  title: string;
  children: ReactNode;
  className?: string;
};

/** A section drawn as a glass terminal window: title bar, typed command, title, body. */
export function TerminalPanel({ id, path, command, title, children, className = "" }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="px-[var(--gutter)] py-16 sm:py-24">
      <div
        data-reveal="panel"
        className={`glass mx-auto max-w-[var(--panel-max)] overflow-hidden rounded-[var(--radius)] ${className}`}
      >
        <TitleBar path={path} />
        <div className="p-5 sm:p-8 lg:p-10">
          <p aria-hidden="true" className="mb-3 text-sm text-faint">
            <span className="text-accent">$</span> <span data-type>{command}</span>
          </p>
          <h2
            id={`${id}-title`}
            data-reveal="title"
            className="display mb-8 text-[clamp(2rem,5vw,3.75rem)] sm:mb-12"
          >
            {title}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
}

export function TitleBar({ path, right }: { path: string; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-b border-line px-4 py-3 text-xs text-faint">
      <span aria-hidden="true" className="flex gap-1.5">
        <span className="size-3 rounded-full bg-[#ff5f57]/80" />
        <span className="size-3 rounded-full bg-[#febc2e]/80" />
        <span className="size-3 rounded-full bg-[#28c840]/80" />
      </span>
      <span className="truncate">pawel@dziuba: {path}</span>
      {right && <span className="ml-auto">{right}</span>}
    </div>
  );
}
