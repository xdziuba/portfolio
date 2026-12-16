# Terminal redesign — design

Date: 2026-12-16 · Branch: `redesign-terminal`

## Goal

Replace the current bilingual portfolio with a single English one-page site themed as a
modern terminal with light glassmorphism, a Blender-made 3D background, GSAP motion and
live public GitHub data. The contact form keeps its current Server Action unchanged.

## Decisions

- Public repositories only. Private and client repositories never appear.
- English only. `/[locale]` routing and `src/i18n/*` are removed; the page lives at `/`.
  `/en` and `/pl` permanently redirect to `/`.
- GitHub data: server fetch of public repos with `revalidate: 3600`; forks filtered out;
  on any failure the checked-in snapshot is used. Featured-project prose is curated by hand.
- 3D: models built in local Blender 5.3, exported as GLB, rendered in R3F. A Cycles
  still of the same scene is the fallback for no-WebGL, small screens and reduced motion.
- Motion: GSAP (+ `@gsap/react`, ScrollTrigger, SplitText) replaces `motion`.

## Experience

### Intro (boot)

1. Black screen, prompt `pawel@dziuba:~$`, the command `./portfolio --launch` types itself.
2. Boot log lines print with real values: public repo count, latest pushed repo.
3. The log collapses into a horizontal line of light that expands into the glass terminal
   frame of the hero; the 3D scene fades in behind it.
4. Any key, click or the "skip intro" button jumps to the end. Plays once per session
   (`sessionStorage`). Reduced motion: not played.
5. The intro mounts over a fully server-rendered page, so content is in the HTML for
   crawlers and no-JS visitors.

### Page

Sections, each a glass terminal panel with a title bar (three dots + path) and a heading
that types as a shell command:

| id | path | content |
|---|---|---|
| `top` | `~/` | name, role, one-sentence summary, GitHub + contact links |
| `projects` | `~/projects` | coverflow of 6 featured projects; selecting one opens a detail "file" |
| `repos` | `~/repos` | `ls -la` table of all public non-fork repos + language share bar |
| `stack` | `~/stack` | capabilities grouped by problem, each linking to evidence repos |
| `about` | `~/about` | 2–3 paragraphs |
| `contact` | `~/contact` | form styled as a terminal session; same action |
| footer | — | tech ticker, big gradient headline, pill links, giant faded type, back-to-top |

Featured: prism-browser, LumaShell, ayot-player, mortal-t1-lightrom, raspi-gpt-companion,
what2buy. Every claim is taken from the repository's README/source.

### Command prompt

Fixed prompt (bottom bar on mobile). Commands: `help`, `ls`, `cd <section>`, a bare section
name, `open <project>`, `github`, `clear`, `intro` (replays boot). Unknown input prints
`command not found: x — try help`. Tab completes. The parser is a pure function
`runCommand(input) -> Action` with unit tests. Normal anchor navigation works without it.

## Visual system

- Background `#0a0a0b` with a faint 64px grid; glass panels `rgba(255,255,255,.04)`,
  `backdrop-filter: blur(20px) saturate(140%)`, 1px border `rgba(255,255,255,.08)` with a
  brighter top edge, layered soft shadow.
- One accent: phosphor mint `#7cffc4` for cursor, prompt, focus rings and status only.
- Type: JetBrains Mono (terminal, labels, data); Space Grotesk heavy for display headings
  with a white→grey gradient. Both already loaded in `src/app/fonts.ts`.
- Icons: Phosphor Icons only (`@phosphor-icons/react`, SSR import from `@phosphor-icons/react/dist/ssr` in server components). No emoji anywhere in UI or copy; `lucide-react` is removed.
- Motion: typed headings, clip-path panel reveals, magnetic pill buttons, camera moves
  between sections on scroll, footer ticker. All gated by `prefers-reduced-motion`.

## 3D scene

- "Glass monolith": a floating thick glass slab (terminal screen) with an emissive cursor
  block inside, surrounded by glass keycaps engraved `>`, `$`, `{}`, `~`, `/`.
- R3F: `MeshTransmissionMaterial` for glass, environment lighting, pointer parallax and
  monolith tilt, camera path keyed to ScrollTrigger progress per section.
- Budget: GLB ≤ 1.5 MB, no Draco (mesh is ~150 KB raw / ~45 KB gzipped, smaller than the decoder); loaded lazily after the intro; DPR capped at 1.5.
- Fallback: `public/renders/scene.avif|webp` from Cycles.

## Architecture

Kept: `src/lib/actions/contact.ts`, `src/lib/contact-state.ts`, `src/lib/og.tsx`,
`src/lib/site.ts`, `src/lib/use-media-query.ts`, sitemap/robots, Docker files.

Removed: `src/i18n/*`, `src/app/[locale]/*`, old section components, `motion` dependency.

New:
- `src/app/layout.tsx`, `src/app/page.tsx`, `opengraph-image.tsx`
- `src/content/copy.ts` (all site copy), `src/content/projects.ts` (featured facts + prose)
- `src/lib/github.ts` (live fetch + snapshot fallback, fork filter, language share)
- `src/lib/commands.ts` (pure parser)
- `src/components/`: `intro`, `terminal-panel`, `prompt`, `coverflow`, `project-file`,
  `repo-list`, `stack`, `about`, `contact`, `site-footer`, `hero`
- `src/components/scene/`: `scene-canvas`, `monolith`, `scene-fallback`
- `public/models/monolith.glb`, `public/renders/scene.*`
- `blender/build_scene.py` — script that builds the scene and exports GLB + render,
  so assets are reproducible.

## Error handling

- GitHub fetch: timeout 4s, any failure → snapshot; never renders empty.
- WebGL missing or context lost → static render.
- Contact: unchanged keys/messages; copy moves into `copy.ts`.

## Testing

- Vitest: command parser, GitHub filtering/fallback, content integrity (every featured
  repo exists in snapshot and is public, non-fork), contact action (existing tests kept).
- Playwright: intro skip, prompt navigation, contact form validation, no console errors,
  axe accessibility pass.
- `npm run verify` passes.
