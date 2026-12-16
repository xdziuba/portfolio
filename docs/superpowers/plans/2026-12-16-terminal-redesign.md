# Terminal Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the portfolio as an English one-page terminal/glass site with a Blender 3D background, GSAP motion, live public GitHub data and the existing contact action.

**Architecture:** One server-rendered page at `/` (ISR hourly via `fetch` revalidate). Client islands: intro overlay, R3F scene (lazy), coverflow, prompt, contact form. Pure logic (command parser, GitHub mapping) lives in `src/lib` with unit tests; copy and curated facts live in `src/content`.

**Tech Stack:** Next 16.2 App Router, React 19, Tailwind v4, GSAP 3.15 + @gsap/react, R3F 9 + drei 10, three 0.185, Resend + zod, Vitest, Playwright, Blender 5.3 (bpy script).

**Spec:** `docs/superpowers/specs/2026-12-16-terminal-redesign-design.md`

## Global Constraints

- English only; page lives at `/`; `/en` and `/pl` redirect permanently to `/`.
- Public, non-fork repositories only. No private repo names anywhere in the shipped code or snapshot.
- `src/lib/actions/contact.ts` and `src/lib/contact-state.ts` are not modified.
- Accent colour `#7cffc4` only for cursor, prompt, focus, status.
- Every animation has a `prefers-reduced-motion` path that shows final state.
- GLB ≤ 1.5 MB. Scene loads after first paint, never during the intro typing.
- Icons: Phosphor only (`@phosphor-icons/react`); no emoji in UI or copy; drop `lucide-react`.
- `npm run verify` passes at the end of every task that touches TS.

---

### Task 1: Strip i18n, mount `/`

**Files:** delete `src/i18n/`, `src/app/[locale]/`, `src/components/*` (old), `src/components/hero/*`; create `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/opengraph-image.tsx`; modify `next.config.ts`, `src/app/sitemap.ts`, `src/lib/og.tsx`, `src/app/globals.css`, `package.json` (drop `motion`).

- [ ] Root layout: `<html lang="en" className={fonts}>`, metadata (title, description, canonical `/`, OG), viewport themeColor `#0a0a0b`.
- [ ] `next.config.ts`: remove locale redirect; add `{ source: "/:l(en|pl)", destination: "/", permanent: true }`.
- [ ] `sitemap.ts` returns one entry `${SITE_URL}/`. `og.tsx` takes no locale, reads copy from `src/content/site.ts`.
- [ ] `globals.css`: tokens (`--bg #0a0a0b`, `--accent #7cffc4`, glass vars), grid background, `.glass` utility, reduced-motion rule.
- [ ] `npm run typecheck && npm run build` pass. Commit `refactor: drop i18n and serve single English page at /`.

### Task 2: GitHub data layer (live public repos)

**Files:** modify `src/lib/github.ts`, `src/content/github-snapshot.json`; test `tests/unit/github.test.ts`.

**Produces:** `type Repo = { name; description: string|null; url; language: string|null; stars; pushedAt: string /*YYYY-MM-DD*/; topics: string[] }`, `type GithubData = { repos: Repo[]; languages: {name; count; share}[]; publicCount: number; isLive: boolean; capturedAt: string }`, `getGithubData(): Promise<GithubData>`, `toRepos(raw: unknown): Repo[] | null`, `languageShare(repos: Repo[])`.

- [ ] Tests first: `toRepos` drops forks, private and malformed entries, sorts by `pushedAt` desc; `languageShare` counts by primary language, shares sum to 100 (±0.1); `getGithubData` falls back to snapshot on reject / non-OK / bad shape; uses token header only when `GITHUB_TOKEN` set; fetch called with `next.revalidate === 3600`.
- [ ] Implement: unauthenticated fetch allowed (60/h is enough at hourly ISR); 4s timeout; snapshot stores `Repo[]` already mapped.
- [ ] Regenerate snapshot with `gh api users/xdziuba/repos?per_page=100` filtered through the same mapping (script inline in step, not committed).
- [ ] Commit `feat(github): live public repo list with snapshot fallback`.

### Task 3: Command parser

**Files:** create `src/lib/commands.ts`; test `tests/unit/commands.test.ts`.

**Produces:** `SECTIONS = ["top","projects","repos","stack","about","contact"] as const`, `type Action = {type:"goto";section} | {type:"open";slug} | {type:"link";href} | {type:"print";lines:string[]} | {type:"clear"} | {type:"intro"} | {type:"none"}`, `runCommand(input: string, slugs: readonly string[]): Action`, `complete(input: string, slugs): string`.

- [ ] Tests: `help` prints list; `projects`, `cd projects`, `cd ~/projects`, `ls` (→ print of sections) ; `cd ..`/`cd ~`/`home` → top; `open lumashell` → open; `open nope` → print error; `github` → link; `clear`; `intro`; empty → none; `sudo x` → print "command not found: sudo — try help"; case-insensitive; completion `pro`→`projects`, `open lu`→`open lumashell`, ambiguous unchanged.
- [ ] Implement, pass, commit `feat: terminal command parser`.

### Task 4: Content

**Files:** create `src/content/site.ts` (hero, about, stack, contact copy + error/messages maps keyed by `ContactErrorKey`/`ContactMessageKey`, footer, ticker); rewrite `src/content/projects.ts` (6 featured: prism-browser, LumaShell, ayot-player, mortal-t1-lightrom, raspi-gpt-companion, what2buy — `{slug,name,repo,url,year,kind,tagline,summary,highlights[3],stack[],detail:{label,body,source}}`); test `tests/unit/content.test.ts`.

- [ ] Facts read from each README/source via `gh api`. No adjectives without a fact behind them.
- [ ] Tests: every featured repo is in snapshot (public, non-fork); URLs = `https://github.com/xdziuba/<repo>`; slugs unique; every contact key has a message; no copy string contains banned filler words (`passionate`, `cutting-edge`, `seamless`, `innovative`, `leverage`).
- [ ] Commit `feat(content): English copy and featured projects`.

### Task 5: Blender assets

**Files:** create `blender/build_scene.py`; outputs `public/models/monolith.glb`, `public/renders/scene.webp` (+ `.avif` via sharp if available).

- [ ] Script (run `blender -b -P blender/build_scene.py`): clears scene; builds bevelled glass slab (2.2×1.4×0.18, bevel 0.04) named `Monolith`, inner emissive cursor block `Cursor`, five keycaps `Key_*` (rounded cube + extruded text glyph `> $ {} ~ /` joined), principled glass materials (transmission 1, roughness .08, IOR 1.45) and mint emissive; HDRI-free world with dark gradient; area lights; camera; exports GLB with Draco level 6, apply modifiers; renders 1920×1080 Cycles 64 samples denoised to PNG; converts to WebP.
- [ ] Verify GLB size ≤ 1.5 MB, inspect render visually. Commit `feat(3d): Blender scene build script and assets`.

### Task 6: R3F scene

**Files:** create `src/components/scene/scene-canvas.tsx`, `scene-root.tsx` (dynamic import + fallback decision), `scene-fallback.tsx`; uses `useWebglSupport` (recreate small hook in `src/lib/use-webgl.ts`) and `useMediaQuery`.

- [ ] Fixed full-viewport canvas behind content, `dpr={[1,1.5]}`, `useGLTF('/models/monolith.glb')` with drei Draco decoder (local `/draco/` copied from `three/examples/jsm/libs/draco/gltf`).
- [ ] Glass meshes swapped to `MeshTransmissionMaterial` (samples 6, resolution 512); keycaps float (drei `Float`); pointer parallax lerp; camera keyframes per section driven by GSAP ScrollTrigger on `#<section>` updating a ref read in `useFrame`.
- [ ] Fallback `<img>` of render when no WebGL, `(max-width: 767px)`, or reduced motion. Renders after `window` `load` + intro done event (`portfolio:ready`).
- [ ] Commit `feat(3d): interactive monolith scene with static fallback`.

### Task 7: Terminal shell sections

**Files:** create `src/components/terminal-panel.tsx` (title bar dots + path, typed `$ cmd` heading using GSAP when in view), `hero.tsx`, `repo-list.tsx`, `stack.tsx`, `about.tsx`, `site-nav.tsx` (top-right path links), `site-footer.tsx` (ticker, gradient headline, pill links, giant faded text, back-to-top), `use-reveal.ts` hook (ScrollTrigger clip-path reveal, no-op on reduced motion).

- [ ] Content SSR'd fully; animations only set `from` states in `useGSAP` so no-JS shows content.
- [ ] Repo list: sortable-free `ls -la` grid; columns `perm`, `lang`, `★`, `pushed`, `name`, description on second line on mobile. Language bar from `languages`.
- [ ] Commit `feat(ui): terminal panels, hero, repos, stack, about, footer`.

### Task 8: Coverflow + project file

**Files:** create `src/components/coverflow.tsx` (adapted from coverflow-cards: rAF settle, drag, keys, loop; cards are generated glass "covers" with repo name, kind, year, language colour — no images), `src/components/project-file.tsx` (glass folder-style panel opening below/over carousel with summary, highlights, stack, detail, links). Exposes `openProject(slug)` via a `window` CustomEvent `portfolio:open` for the prompt.

- [ ] Keyboard: ←/→ move, Enter opens; `aria-roledescription="carousel"`; reduced motion snaps.
- [ ] Commit `feat(ui): project coverflow and detail file`.

### Task 9: Contact

**Files:** create `src/components/contact.tsx` using `useActionState(submitContact, CONTACT_INITIAL_STATE)`; fields rendered as `name: ▌` prompt lines; honeypot `company`; errors from `site.ts`; output line `→ sent` / error in mint/red; `aria-live="polite"`.

- [ ] Existing contact unit/e2e expectations preserved (field names `name`,`email`,`message`,`company`).
- [ ] Commit `feat(ui): terminal-style contact form`.

### Task 10: Prompt

**Files:** create `src/components/prompt.tsx`. Uses `runCommand`/`complete`. Output scrollback (max 6 lines), `Tab` completes, `↑/↓` history, `/` focuses from anywhere (not when typing in a field). Executes actions: goto → `scrollIntoView` + `history.replaceState('#id')`; open → dispatch `portfolio:open` and scroll; link → `window.open(_, '_blank','noopener')`; intro → dispatch `portfolio:intro`.

- [ ] Commit `feat(ui): interactive command prompt`.

### Task 11: Intro

**Files:** create `src/components/intro.tsx`. Fixed overlay; GSAP timeline: type command (TextPlugin-free manual char loop on timeline), print boot lines (repo count, latest repo from props), collapse to 1px mint line (scaleY), expand to hero panel rect (measured via `#hero-panel` bounding box, `clip-path inset` tween), fade overlay, dispatch `portfolio:ready`. Skip on key/click/button. `sessionStorage['intro-seen']`. Reduced motion or seen → render nothing and dispatch ready immediately. Server renders overlay hidden by default with an inline script setting `data-intro` on `<html>` before paint to avoid flash (only when not seen).

- [ ] Commit `feat(ui): boot intro sequence`.

### Task 12: E2E, polish, docs

**Files:** rewrite `tests/e2e/portfolio.spec.ts`; update `README.md`.

- [ ] E2E: `/` renders all section ids, one h1, no console errors; `/en` → 308 to `/`; skip intro via Escape; prompt `projects` scrolls (`#projects` in viewport); `open lumashell` shows detail; contact empty submit shows field errors; no horizontal overflow at 320/768/1440; reduced-motion context shows content with no overlay.
- [ ] Visual check in browser at 1440 and 390 widths; fix issues.
- [ ] `npm run verify` + `npm run test:e2e`. Commit.
