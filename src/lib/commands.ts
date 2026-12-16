/**
 * The prompt's command language, as a pure function so it can be tested without
 * a DOM. The component turns the returned Action into scrolling, events or output.
 */

export const SECTIONS = ["top", "projects", "repos", "stack", "about", "contact"] as const;
export type Section = (typeof SECTIONS)[number];

export type Action =
  | { type: "none" }
  | { type: "goto"; section: Section }
  | { type: "open"; slug: string }
  | { type: "link"; href: string }
  | { type: "print"; lines: string[] }
  | { type: "clear" }
  | { type: "intro" };

const GITHUB = "https://github.com/xdziuba";
const DIRS = SECTIONS.filter((s) => s !== "top");
const COMMANDS = ["help", "ls", "cd", "open", "github", "clear", "intro", "home", ...DIRS];

const HELP = [
  "cd <dir>     jump to a section (or just type its name)",
  "ls [dir]     list sections, or projects with ls projects",
  "open <name>  open a project",
  "github       open my GitHub profile",
  "intro        replay the boot sequence",
  "clear        clear this output",
];

/** "~/projects/", "projects", "./projects" → "projects". */
function toDir(arg: string): string {
  return arg.replace(/^~?\/?|^\.\//g, "").replace(/\/$/, "");
}

export function runCommand(input: string, slugs: readonly string[]): Action {
  // "/projects" works like "projects", the way chat apps take commands; a bare "/" asks for help.
  const trimmed = input.trim().toLowerCase();
  if (trimmed === "/" || trimmed === "?") return { type: "print", lines: HELP };
  const [cmd = "", ...rest] = trimmed.replace(/^\//, "").split(/\s+/).filter(Boolean);
  const arg = rest.join(" ");

  if (!cmd) return { type: "none" };
  if ((DIRS as readonly string[]).includes(cmd)) return { type: "goto", section: cmd as Section };

  switch (cmd) {
    case "help":
      return { type: "print", lines: HELP };
    case "home":
    case "~":
      return { type: "goto", section: "top" };
    case "cd": {
      const dir = toDir(arg);
      if (!dir || dir === "..") return { type: "goto", section: "top" };
      if ((DIRS as readonly string[]).includes(dir)) return { type: "goto", section: dir as Section };
      return { type: "print", lines: [`cd: no such directory: ${arg}`] };
    }
    case "ls":
      if (toDir(arg) === "projects") return { type: "print", lines: [slugs.join("  ")] };
      return { type: "print", lines: [DIRS.map((d) => `${d}/`).join("  ")] };
    case "open": {
      if (slugs.includes(arg)) return { type: "open", slug: arg };
      return { type: "print", lines: [`open: no such project: ${arg || "(none)"}. Try ls projects`] };
    }
    case "github":
      return { type: "link", href: GITHUB };
    case "clear":
      return { type: "clear" };
    case "intro":
      return { type: "intro" };
    default:
      return { type: "print", lines: [`command not found: ${cmd}. Try help`] };
  }
}

/** Tab completion: completes the last word when exactly one candidate matches. */
export function complete(input: string, slugs: readonly string[]): string {
  const parts = input.toLowerCase().split(/\s+/);
  const word = parts[parts.length - 1] ?? "";
  const pool = parts.length === 1 ? COMMANDS : parts[0] === "open" ? slugs : parts[0] === "cd" ? DIRS : [];
  const hits = pool.filter((c) => c.startsWith(word));
  if (hits.length !== 1) return input;
  return [...parts.slice(0, -1), hits[0]].join(" ");
}
