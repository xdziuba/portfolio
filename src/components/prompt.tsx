"use client";

import { useEffect, useRef, useState } from "react";
import { TerminalWindow, X } from "@phosphor-icons/react";
import { complete, runCommand } from "@/lib/commands";
import { PROJECT_SLUGS } from "@/content/projects";
import { COMMAND_EVENT, OPEN_EVENT, REPLAY_EVENT } from "@/lib/intro";
import { isAutoScrolling, scrollToSection as scrollTo } from "@/lib/scroll";

type Line = { kind: "in" | "out"; text: string };
const MAX_LINES = 8;

/** A real command line pinned to the bottom of the viewport. Press / anywhere to focus it. */
export function Prompt() {
  const inputRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const past = useRef<string[]>([]);
  const cursor = useRef(-1);
  // Collapsed: output hidden and the bar shrunk to a pill, so it stops covering the page.
  const [collapsed, setCollapsed] = useState(false);
  const [focused, setFocused] = useState(false);
  const anchorY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      // While the field has focus the browser scrolls too, e.g. to make room for a phone's
      // keyboard. Only the visitor's own gesture (below) may take the focus away.
      if (document.activeElement === inputRef.current) return;
      if (isAutoScrolling() || Math.abs(scrollY - anchorY.current) < 48) return;
      setCollapsed(true);
    };
    const onGesture = (e: Event) => {
      if (!barRef.current?.contains(e.target as Node)) inputRef.current?.blur();
    };
    const gestures = ["wheel", "touchmove", "pointerdown"];
    window.addEventListener("scroll", onScroll, { passive: true });
    gestures.forEach((g) => window.addEventListener(g, onGesture, { passive: true }));
    return () => {
      window.removeEventListener("scroll", onScroll);
      gestures.forEach((g) => window.removeEventListener(g, onGesture));
    };
  }, []);

  const expand = () => {
    anchorY.current = scrollY;
    setCollapsed(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const print = (...add: Line[]) => {
    setLines((l) => [...l, ...add].slice(-MAX_LINES));
    setCollapsed(false);
    window.dispatchEvent(new CustomEvent(COMMAND_EVENT, { detail: add }));
  };

  const submit = () => {
    const input = value.trim();
    setValue("");
    cursor.current = -1;
    if (input) past.current.unshift(input);

    const action = runCommand(input, PROJECT_SLUGS);
    const echo: Line = { kind: "in", text: input };
    switch (action.type) {
      case "none":
        return;
      case "print":
        return print(echo, ...action.lines.map((text): Line => ({ kind: "out", text })));
      case "clear":
        return setLines([]);
      case "goto":
        print(echo);
        return scrollTo(action.section);
      case "open":
        print(echo, { kind: "out", text: `opening ${action.slug}…` });
        window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: action.slug }));
        return scrollTo("projects");
      case "link":
        print(echo, { kind: "out", text: action.href });
        window.open(action.href, "_blank", "noopener,noreferrer");
        return;
      case "intro":
        print(echo);
        window.dispatchEvent(new Event(REPLAY_EVENT));
        return;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && value) {
      e.preventDefault();
      setValue(complete(value, PROJECT_SLUGS));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const h = past.current;
      cursor.current = Math.max(-1, Math.min(h.length - 1, cursor.current + (e.key === "ArrowUp" ? 1 : -1)));
      setValue(h[cursor.current] ?? "");
    } else if (e.key === "Escape") {
      inputRef.current?.blur();
    }
  };

  const showOutput = lines.length > 0 && !collapsed;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 sm:bottom-4">
      <div
        ref={barRef}
        onClick={() => inputRef.current?.focus()}
        data-state={collapsed && !focused ? "collapsed" : "open"}
        className={`glass pointer-events-auto w-full overflow-hidden rounded-xl text-sm transition-[max-width,border-color] duration-500 ease-[var(--ease-out-expo)] focus-within:border-accent/40 ${
          collapsed && !focused ? "max-w-[13rem] cursor-text" : "max-w-xl"
        }`}
      >
        <div className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out-expo)] ${showOutput ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="min-h-0 overflow-hidden">
            <div className="relative max-h-48 overflow-y-auto border-b border-line px-4 py-3" aria-live="polite">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLines([]);
                }}
                aria-label="Clear output"
                tabIndex={showOutput ? 0 : -1}
                className="absolute top-2 right-2 rounded p-1 text-faint hover:text-text"
              >
                <X size={14} />
              </button>
              {lines.map((l, i) => (
                <p key={i} className={l.kind === "in" ? "text-faint" : "whitespace-pre-wrap text-muted"}>
                  {l.kind === "in" && <span className="text-accent">$ </span>}
                  {l.text}
                </p>
              ))}
            </div>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-3 px-4 py-3"
        >
          <TerminalWindow size={18} className="shrink-0 text-accent" aria-hidden="true" />
          <label htmlFor="prompt" className="sr-only">
            Command line. Type help for a list of commands.
          </label>
          <span aria-hidden="true" className="hidden shrink-0 text-faint sm:inline">
            ~ $
          </span>
          <input
            ref={inputRef}
            id="prompt"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => {
              setFocused(true);
              expand();
            }}
            onBlur={() => setFocused(false)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={collapsed && !focused ? "command" : "type a command, try help"}
            className="min-w-0 flex-1 bg-transparent text-base text-text sm:text-sm caret-accent outline-none placeholder:text-faint focus-visible:outline-none"
          />
          {collapsed && !focused && lines.length > 0 && (
            <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-label="Output hidden" />
          )}
          <kbd
            title="Press / anywhere to focus the command line"
            className={`hidden shrink-0 rounded border border-line px-1.5 text-xs text-faint sm:inline ${focused ? "sm:hidden" : ""}`}
          >
            /
          </kbd>
        </form>
      </div>
    </div>
  );
}
