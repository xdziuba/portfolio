import { describe, expect, it } from "vitest";
import snapshot from "@/content/github-snapshot.json";
import { FEATURED, PROFILE } from "@/content/projects";
import * as SITE_COPY from "@/content/site";
import { STACK } from "@/content/site";

/**
 * Content integrity: the biggest risk on a portfolio is a confident sentence that
 * is not true, or a link to something a visitor cannot open.
 */

const publicRepos = new Set(snapshot.repos.map((r) => r.name));

/** Every string reachable from a value, for copy-wide checks. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("featured projects", () => {
  it("only features public, non-fork repositories", () => {
    for (const p of FEATURED) expect(publicRepos, p.repo).toContain(p.repo);
  });

  it("links each project to its own repository", () => {
    for (const p of FEATURED) expect(p.url).toBe(`${PROFILE.githubUrl}/${p.repo}`);
  });

  it("uses unique, lowercase slugs", () => {
    const slugs = FEATURED.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it("cites a source for every technical detail", () => {
    for (const p of FEATURED) expect(p.detail.source, p.name).toMatch(/\.\w+$/);
  });
});

describe("stack evidence", () => {
  it("points only at public repositories", () => {
    for (const group of STACK) {
      for (const repo of group.evidence) expect(publicRepos, `${group.id} -> ${repo}`).toContain(repo);
    }
  });
});

describe("copy", () => {
  it("keeps the search snippet short enough not to be cut", () => {
    expect(SITE_COPY.META.title.length).toBeLessThanOrEqual(60);
    expect(SITE_COPY.META.description.length).toBeLessThanOrEqual(160);
  });

  const all = [...strings(SITE_COPY), ...strings(FEATURED)];

  it("contains no emoji (icons come from Phosphor)", () => {
    for (const s of all) expect(s, s).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it("avoids filler words", () => {
    const banned = /\b(passionate|cutting-edge|seamless(ly)?|innovative|leverag(e|ing)|synerg\w*|world-class|robust)\b/i;
    for (const s of all) expect(s, s).not.toMatch(banned);
  });
});
