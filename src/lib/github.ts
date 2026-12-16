import snapshot from "@/content/github-snapshot.json";

/**
 * Public GitHub data for the page.
 *
 * Fetched on the server and cached by Next for an hour (ISR), so at most one
 * request per hour reaches the API — well inside the unauthenticated 60/h limit.
 * Anything wrong with the response falls back to the checked-in snapshot: the
 * page must never render an empty repository list because GitHub is down.
 */

export const GITHUB_LOGIN = "xdziuba";
const REVALIDATE_SECONDS = 3600;
const TIMEOUT_MS = 4000;

export type Repo = {
  readonly name: string;
  readonly description: string | null;
  readonly url: string;
  readonly language: string | null;
  readonly stars: number;
  /** YYYY-MM-DD */
  readonly pushedAt: string;
  readonly topics: readonly string[];
};

export type LanguageShare = { readonly name: string; readonly count: number; readonly share: number };

export type GithubData = {
  readonly repos: readonly Repo[];
  readonly languages: readonly LanguageShare[];
  readonly isLive: boolean;
  readonly capturedAt: string;
};

/** Map the REST list to public, non-fork repos, newest push first. Null if the body is not a list. */
export function toRepos(body: unknown): Repo[] | null {
  if (!Array.isArray(body)) return null;

  return body
    .flatMap((entry): Repo[] => {
      if (typeof entry !== "object" || entry === null) return [];
      const r = entry as Record<string, unknown>;
      if (
        typeof r.name !== "string" ||
        typeof r.html_url !== "string" ||
        typeof r.pushed_at !== "string" ||
        typeof r.stargazers_count !== "number" ||
        r.fork !== false ||
        r.private === true ||
        // The profile README repo is configuration, not a project.
        r.name === GITHUB_LOGIN
      ) {
        return [];
      }
      return [
        {
          name: r.name,
          description: typeof r.description === "string" ? r.description : null,
          url: r.html_url,
          language: typeof r.language === "string" ? r.language : null,
          stars: r.stargazers_count,
          pushedAt: r.pushed_at.slice(0, 10),
          topics: Array.isArray(r.topics) ? r.topics.filter((t): t is string => typeof t === "string") : [],
        },
      ];
    })
    .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
}

/** Share of repositories by primary language. Repos without one count as "Other". */
export function languageShare(repos: readonly Repo[]): LanguageShare[] {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    const name = repo.language ?? "Other";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count, share: Math.round((count / repos.length) * 1000) / 10 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

const SNAPSHOT_REPOS = snapshot.repos as Repo[];

function fromSnapshot(): GithubData {
  return {
    repos: SNAPSHOT_REPOS,
    languages: languageShare(SNAPSHOT_REPOS),
    isLive: false,
    capturedAt: snapshot.capturedAt,
  };
}

export async function getGithubData(): Promise<GithubData> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "portfolio-site",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_LOGIN}/repos?per_page=100&type=owner&sort=pushed`,
      { headers, signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: REVALIDATE_SECONDS } },
    );
    if (!res.ok) return fromSnapshot();

    const repos = toRepos(await res.json());
    if (!repos || repos.length === 0) return fromSnapshot();

    return {
      repos,
      languages: languageShare(repos),
      isLive: true,
      capturedAt: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return fromSnapshot();
  }
}
