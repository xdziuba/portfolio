"use client";

import { useActionState, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowUpRight, Check, GithubLogo, InstagramLogo, PaperPlaneTilt } from "@phosphor-icons/react";
import { submitContact } from "@/lib/actions/contact";
import { CONTACT_INITIAL_STATE, type ContactState } from "@/lib/contact-state";
import { CONTACT } from "@/content/site";
import { PROFILE } from "@/content/projects";

type Field = "name" | "email" | "message";
const FIELDS = ["name", "email", "message"] as const;
const EMPTY: Record<Field, string> = { name: "", email: "", message: "" };
const MAX_MESSAGE = 5000;

/** The server's rules (lib/actions/contact.ts), mirrored only to light up the check marks. */
const VALID: Record<Field, (v: string) => boolean> = {
  name: (v) => v.trim().length > 0 && v.trim().length <= 120,
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  message: (v) => v.trim().length >= 10 && v.trim().length <= MAX_MESSAGE,
};

const CHANNELS = [
  { label: "github", value: `github.com/${PROFILE.handle}`, href: PROFILE.githubUrl, Icon: GithubLogo },
  { label: "instagram", value: `@${PROFILE.instagramUrl.split("/").pop()}`, href: PROFILE.instagramUrl, Icon: InstagramLogo },
];

export function ContactForm() {
  // Controlled, so a validation error does not wipe what the visitor typed
  // (React resets only uncontrolled fields after an action).
  const [values, setValues] = useState(EMPTY);
  const [state, action, pending] = useActionState<ContactState, FormData>(async (prev, data) => {
    const next = await submitContact(prev, data);
    if (next.status === "ok") setValues(EMPTY);
    return next;
  }, CONTACT_INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);
  const planeRef = useRef<HTMLSpanElement>(null);

  const bind = (f: Field) => ({
    value: values[f],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [f]: e.target.value })),
  });
  const error = (f: Field) => state.errors?.[f]?.[0];
  const valid = (f: Field) => VALID[f](values[f]);
  const ready = FIELDS.filter(valid).length;
  const sent = state.status === "ok" && !values.message;

  // The plane leaves through the top-right corner and comes back in from the left.
  const fly = () => {
    if (ready < 3 || !planeRef.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap
      .timeline()
      .to(planeRef.current, { x: 26, y: -22, rotate: -12, autoAlpha: 0, duration: 0.45, ease: "power3.in" })
      .set(planeRef.current, { x: -22, y: 10, rotate: 0 })
      .to(planeRef.current, { x: 0, y: 0, autoAlpha: 1, duration: 0.5, ease: "expo.out" });
  };

  // A soft light follows the pointer across the form card.
  const spotlight = (e: React.PointerEvent<HTMLFormElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--sx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--sy", `${e.clientY - r.top}px`);
  };

  const mark = (f: Field) => (
    <Check
      size={14}
      weight="bold"
      aria-hidden="true"
      className={`shrink-0 text-accent transition-all duration-300 ${valid(f) ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
    />
  );

  const line = (f: Field, type: string, autoComplete: string) => (
    <div className="flex flex-col gap-1 border-b border-line py-3 transition-colors focus-within:border-accent/60 sm:flex-row sm:items-baseline sm:gap-4">
      <label htmlFor={`c-${f}`} className="w-24 shrink-0 text-sm text-accent">
        {CONTACT.fields[f]}:
      </label>
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <input
            id={`c-${f}`}
            name={f}
            type={type}
            autoComplete={autoComplete}
            required
            {...bind(f)}
            placeholder={CONTACT.placeholders[f]}
            aria-invalid={Boolean(error(f))}
            aria-describedby={error(f) ? `c-${f}-err` : undefined}
            className="w-full bg-transparent text-text caret-accent outline-none placeholder:text-faint/70 focus-visible:outline-none"
          />
          {mark(f)}
        </div>
        {error(f) && (
          <p id={`c-${f}-err`} className="mt-1 text-xs text-danger">
            {CONTACT.errors[error(f)!]}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
      <div className="flex flex-col gap-8">
        <p data-typewrite className="font-sans text-lg leading-relaxed text-muted">
          {CONTACT.lede}
        </p>

        <div>
          <p className="mb-2 text-xs text-faint">
            <span className="text-accent">$</span> ls ~/elsewhere
          </p>
          <ul className="divide-y divide-line border-y border-line text-sm">
            {CHANNELS.map(({ label, value, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex items-center gap-4 overflow-hidden px-2 py-3.5"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -translate-x-full bg-gradient-to-r from-accent/10 to-transparent transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-0"
                  />
                  <Icon size={18} aria-hidden="true" className="relative text-faint transition-colors group-hover:text-accent" />
                  <span className="relative w-20 text-accent">{label}</span>
                  <span className="relative truncate text-muted transition-colors group-hover:text-text">{value}</span>
                  <ArrowUpRight
                    size={16}
                    aria-hidden="true"
                    className="relative ml-auto text-faint transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                  />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* The form read back as a draft while it is written. Decorative: the fields say it all. */}
        <div aria-hidden="true" className="glass-inset rounded-xl p-4 text-xs leading-relaxed">
          <p className="mb-3 flex items-center justify-between text-faint">
            <span>~/outbox/draft.txt</span>
            <span className={sent || ready === 3 ? "text-accent" : ""}>{sent ? "sent" : `${ready}/3 ready`}</span>
          </p>
          <p className="truncate">
            <span className="text-faint">from: </span>
            <span className={values.name ? "text-text" : "text-faint/60"}>{values.name || "…"}</span>{" "}
            <span className={values.email ? "text-muted" : "text-faint/60"}>&lt;{values.email || "…"}&gt;</span>
          </p>
          <p>
            <span className="text-faint">to: </span>
            <span className="text-muted">{PROFILE.name}</span>
          </p>
          <p className="mt-3 line-clamp-4 min-h-[4lh] border-t border-line pt-3 break-words whitespace-pre-wrap text-muted">
            {values.message}
            <span className="cursor" />
          </p>
        </div>
      </div>

      <form
        ref={formRef}
        action={action}
        noValidate
        onSubmit={fly}
        onPointerMove={spotlight}
        className="spotlight glass-inset relative rounded-2xl p-5 sm:p-6"
      >
        {line("name", "text", "name")}
        {line("email", "email", "email")}

        <div className="flex flex-col gap-1 py-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="c-message" className="text-sm text-accent">
              {CONTACT.fields.message}:
            </label>
            {mark("message")}
          </div>
          <textarea
            id="c-message"
            name="message"
            rows={8}
            required
            {...bind("message")}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                formRef.current?.requestSubmit();
              }
            }}
            placeholder={CONTACT.placeholders.message}
            aria-invalid={Boolean(error("message"))}
            aria-describedby={error("message") ? "c-message-err c-message-count" : "c-message-count"}
            className="w-full resize-y bg-transparent text-text caret-accent outline-none placeholder:text-faint/70 focus-visible:outline-none"
          />
          <div className="flex items-center justify-between gap-4 border-t border-line pt-2 text-xs text-faint">
            {error("message") ? (
              <p id="c-message-err" className="text-danger">
                {CONTACT.errors[error("message")!]}
              </p>
            ) : (
              <span aria-hidden="true" className="hidden sm:inline">
                <kbd className="rounded border border-line px-1">ctrl</kbd> + <kbd className="rounded border border-line px-1">enter</kbd> to send
              </span>
            )}
            <span id="c-message-count" className={`ml-auto tabular-nums ${values.message.length > MAX_MESSAGE ? "text-danger" : ""}`}>
              {values.message.length}/{MAX_MESSAGE}
            </span>
          </div>
        </div>

        {/* Honeypot: hidden from people, filled in by naive bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="c-company">Company</label>
          <input id="c-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} data-magnetic className="pill pill-primary overflow-hidden disabled:opacity-60">
            <span ref={planeRef} className="inline-flex">
              <PaperPlaneTilt size={18} aria-hidden="true" />
            </span>
            {pending ? CONTACT.sending : CONTACT.send}
          </button>
          <p role="status" aria-live="polite" className={`text-sm ${state.status === "ok" ? "text-accent" : "text-danger"}`}>
            {CONTACT.messages[state.messageKey]}
          </p>
        </div>
      </form>
    </div>
  );
}
