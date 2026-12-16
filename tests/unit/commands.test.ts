import { describe, expect, it } from "vitest";
import { complete, runCommand } from "@/lib/commands";

const SLUGS = ["lumashell", "what2buy", "prism-browser"] as const;
const run = (input: string) => runCommand(input, SLUGS);

describe("runCommand", () => {
  it("does nothing for empty input", () => {
    expect(run("   ")).toEqual({ type: "none" });
  });

  it.each(["projects", "cd projects", "cd ~/projects", "cd projects/", "CD Projects"])(
    "navigates to a section with %s",
    (input) => {
      expect(run(input)).toEqual({ type: "goto", section: "projects" });
    },
  );

  it.each(["cd", "cd ~", "cd ..", "home", "~"])("goes home with %s", (input) => {
    expect(run(input)).toEqual({ type: "goto", section: "top" });
  });

  it("lists sections with ls", () => {
    const action = run("ls");
    expect(action.type).toBe("print");
    if (action.type === "print") expect(action.lines.join(" ")).toContain("projects/");
  });

  it("lists projects with ls projects", () => {
    const action = run("ls projects");
    expect(action.type).toBe("print");
    if (action.type === "print") expect(action.lines.join(" ")).toContain("lumashell");
  });

  it("opens a known project", () => {
    expect(run("open LumaShell")).toEqual({ type: "open", slug: "lumashell" });
  });

  it("explains an unknown project instead of failing silently", () => {
    const action = run("open nope");
    expect(action.type).toBe("print");
    if (action.type === "print") expect(action.lines[0]).toContain("no such project: nope");
  });

  it.each(["/", "/help", "?"])("treats %s as help", (input) => {
    expect(run(input).type).toBe("print");
  });

  it("accepts slash-prefixed commands", () => {
    expect(run("/projects")).toEqual({ type: "goto", section: "projects" });
    expect(run("/open lumashell")).toEqual({ type: "open", slug: "lumashell" });
  });

  it("prints help", () => {
    const action = run("help");
    expect(action.type).toBe("print");
    if (action.type === "print") expect(action.lines.some((l) => l.startsWith("open"))).toBe(true);
  });

  it("maps the utility commands", () => {
    expect(run("github")).toEqual({ type: "link", href: "https://github.com/xdziuba" });
    expect(run("clear")).toEqual({ type: "clear" });
    expect(run("intro")).toEqual({ type: "intro" });
  });

  it("reports an unknown command", () => {
    expect(run("sudo rm -rf /")).toEqual({
      type: "print",
      lines: ["command not found: sudo. Try help"],
    });
  });

  it("reports an unknown directory", () => {
    expect(run("cd nowhere")).toEqual({ type: "print", lines: ["cd: no such directory: nowhere"] });
  });
});

describe("complete", () => {
  it("completes a unique command or section", () => {
    expect(complete("pro", SLUGS)).toBe("projects");
    expect(complete("cd ab", SLUGS)).toBe("cd about");
  });

  it("completes a project after open", () => {
    expect(complete("open lu", SLUGS)).toBe("open lumashell");
  });

  it("leaves ambiguous input unchanged", () => {
    expect(complete("c", SLUGS)).toBe("c");
  });
});
