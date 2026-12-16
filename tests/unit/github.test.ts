import { afterEach, describe, expect, it, vi } from "vitest";
import { getGithubData, languageShare, toRepos, type Repo } from "@/lib/github";

/**
 * The data layer's job is to never leave the page empty and never leak a private
 * or forked repository onto it. Every failure path here is silent by design, so
 * these tests are the only thing that notices a regression.
 */

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.GITHUB_TOKEN;
  vi.restoreAllMocks();
});

const raw = (over: Record<string, unknown> = {}) => ({
  name: "LumaShell",
  description: "terminal",
  html_url: "https://github.com/xdziuba/LumaShell",
  language: "TypeScript",
  stargazers_count: 2,
  pushed_at: "2026-07-22T10:00:00Z",
  topics: ["electron"],
  fork: false,
  private: false,
  ...over,
});

describe("toRepos", () => {
  it("drops forks, private repos, the profile repo and malformed entries", () => {
    const repos = toRepos([
      raw(),
      raw({ name: "forked", fork: true }),
      raw({ name: "secret", private: true }),
      raw({ name: "xdziuba" }),
      { name: 42 },
      null,
    ]);
    expect(repos?.map((r) => r.name)).toEqual(["LumaShell"]);
  });

  it("sorts by last push, newest first, and trims the date", () => {
    const repos = toRepos([
      raw({ name: "old", pushed_at: "2024-01-01T00:00:00Z" }),
      raw({ name: "new", pushed_at: "2026-12-01T00:00:00Z" }),
    ]);
    expect(repos?.map((r) => r.name)).toEqual(["new", "old"]);
    expect(repos?.[0]?.pushedAt).toBe("2026-12-01");
  });

  it("returns null for a body that is not a list", () => {
    expect(toRepos({ message: "rate limited" })).toBeNull();
  });
});

describe("languageShare", () => {
  it("counts primary languages and the shares add up to 100", () => {
    const repos = [
      { language: "TypeScript" },
      { language: "TypeScript" },
      { language: "Python" },
      { language: null },
    ] as Repo[];
    const share = languageShare(repos);
    expect(share[0]).toMatchObject({ name: "TypeScript", count: 2 });
    expect(share.reduce((s, l) => s + l.share, 0)).toBeCloseTo(100, 0);
    expect(share.find((l) => l.name === "Other")?.count).toBe(1);
  });
});

describe("getGithubData", () => {
  it("uses the live list and asks Next to revalidate hourly", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => [raw()] });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const data = await getGithubData();

    expect(data.isLive).toBe(true);
    expect(data.repos.map((r) => r.name)).toEqual(["LumaShell"]);
    const init = fetchSpy.mock.calls[0]![1];
    expect(init.next.revalidate).toBe(3600);
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("sends the token only when one is configured", async () => {
    process.env.GITHUB_TOKEN = "t";
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, json: async () => [raw()] });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    await getGithubData();

    expect(fetchSpy.mock.calls[0]![1].headers.Authorization).toBe("Bearer t");
  });

  it.each([
    ["a network error", () => Promise.reject(new Error("down"))],
    ["a rate limit", () => Promise.resolve({ ok: false, status: 403, json: async () => ({}) })],
    ["an unexpected body", () => Promise.resolve({ ok: true, json: async () => ({ nope: 1 }) })],
    ["an empty list", () => Promise.resolve({ ok: true, json: async () => [] })],
  ])("falls back to the snapshot on %s", async (_label, impl) => {
    globalThis.fetch = vi.fn(impl) as unknown as typeof fetch;

    const data = await getGithubData();

    expect(data.isLive).toBe(false);
    expect(data.repos.length).toBeGreaterThan(0);
    expect(data.languages.length).toBeGreaterThan(0);
  });
});
