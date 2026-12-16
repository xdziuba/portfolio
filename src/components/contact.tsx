"use client";

import { useActionState, useState } from "react";
import { PaperPlaneTilt } from "@phosphor-icons/react";
import { submitContact } from "@/lib/actions/contact";
import { CONTACT_INITIAL_STATE, type ContactState } from "@/lib/contact-state";
import { CONTACT } from "@/content/site";

type Field = "name" | "email" | "message";
const EMPTY: Record<Field, string> = { name: "", email: "", message: "" };

export function ContactForm() {
  // Controlled, so a validation error does not wipe what the visitor typed
  // (React resets only uncontrolled fields after an action).
  const [values, setValues] = useState(EMPTY);
  const [state, action, pending] = useActionState<ContactState, FormData>(async (prev, data) => {
    const next = await submitContact(prev, data);
    if (next.status === "ok") setValues(EMPTY);
    return next;
  }, CONTACT_INITIAL_STATE);
  const bind = (f: Field) => ({
    value: values[f],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [f]: e.target.value })),
  });
  const error = (f: Field) => state.errors?.[f]?.[0];

  const line = (f: Field, type: string, autoComplete: string) => (
    <div className="group flex flex-col gap-1 border-b border-line py-3 transition-colors focus-within:border-accent/60 sm:flex-row sm:items-baseline sm:gap-4">
      <label htmlFor={`c-${f}`} className="w-24 shrink-0 text-sm text-accent">
        {CONTACT.fields[f]}:
      </label>
      <div className="flex-1">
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
        {error(f) && (
          <p id={`c-${f}-err`} className="mt-1 text-xs text-danger">
            {CONTACT.errors[error(f)!]}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
      <p data-typewrite className="font-sans text-lg leading-relaxed text-muted">
        {CONTACT.lede}
      </p>

      <form action={action} noValidate className="glass-inset rounded-2xl p-5 sm:p-6">
        {line("name", "text", "name")}
        {line("email", "email", "email")}

        <div className="flex flex-col gap-1 border-b border-transparent py-3 transition-colors focus-within:border-accent/60">
          <label htmlFor="c-message" className="text-sm text-accent">
            {CONTACT.fields.message}:
          </label>
          <textarea
            id="c-message"
            name="message"
            rows={5}
            required
            {...bind("message")}
            placeholder={CONTACT.placeholders.message}
            aria-invalid={Boolean(error("message"))}
            aria-describedby={error("message") ? "c-message-err" : undefined}
            className="w-full resize-y bg-transparent text-text caret-accent outline-none placeholder:text-faint/70 focus-visible:outline-none"
          />
          {error("message") && (
            <p id="c-message-err" className="text-xs text-danger">
              {CONTACT.errors[error("message")!]}
            </p>
          )}
        </div>

        {/* Honeypot: hidden from people, filled in by naive bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="c-company">Company</label>
          <input id="c-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} data-magnetic className="pill pill-primary disabled:opacity-60">
            <PaperPlaneTilt size={18} aria-hidden="true" />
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
