import { ArrowUp, EnvelopeSimple, GithubLogo, InstagramLogo } from "@phosphor-icons/react/dist/ssr";
import { FOOTER } from "@/content/site";
import { PROFILE } from "@/content/projects";

export function SiteFooter() {
  const year = new Date().getFullYear();
  // Doubled so the -50% loop is seamless.
  const ticker = [...FOOTER.ticker, ...FOOTER.ticker];

  return (
    <footer className="relative mt-16 overflow-hidden border-t border-line pt-[max(3rem,3vw)] bg-[linear-gradient(to_bottom,rgba(10,10,11,0.6),var(--color-bg)_35%)] pb-36 sm:pb-28">
      <div className="-rotate-2 scale-105 border-y border-line bg-white/[0.02] py-4" aria-hidden="true">
        <div className="ticker-track flex w-max gap-10 text-sm tracking-[0.3em] text-muted uppercase">
          {ticker.map((t, i) => (
            <span key={i} className="flex items-center gap-10">
              {t}
              <span className="text-accent/60">+</span>
            </span>
          ))}
        </div>
      </div>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-[-4vw] bottom-[-4vw] font-[family-name:var(--font-display)] text-[28vw] leading-none font-bold tracking-tighter text-white/[0.03] select-none"
      >
        {FOOTER.backdrop}
      </span>

      <div className="relative px-[var(--gutter)] pt-24 text-center">
        <p data-reveal="title" className="display text-[clamp(2.75rem,9vw,7rem)]">
          {FOOTER.headline}
        </p>

        <div className="mt-12 flex flex-wrap justify-center gap-3">
          <a href="#contact" data-magnetic className="pill pill-primary">
            <EnvelopeSimple size={18} aria-hidden="true" /> Write to me
          </a>
          <a href={PROFILE.githubUrl} target="_blank" rel="noopener noreferrer" data-magnetic className="pill">
            <GithubLogo size={18} aria-hidden="true" /> GitHub
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <a href={PROFILE.instagramUrl} target="_blank" rel="noopener noreferrer" data-magnetic className="pill">
            <InstagramLogo size={18} aria-hidden="true" /> Instagram
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>

        <div className="mx-auto mt-24 flex max-w-[var(--panel-max)] flex-col items-center justify-between gap-6 text-xs tracking-[0.15em] text-faint uppercase sm:flex-row">
          <p>© {year} {PROFILE.name}</p>
          <p className="rounded-full border border-line px-4 py-2 normal-case tracking-normal">{FOOTER.crafted}</p>
          <a href="#top" data-magnetic aria-label="Back to top" className="icon-btn size-12">
            <ArrowUp size={18} />
          </a>
        </div>
      </div>
    </footer>
  );
}
