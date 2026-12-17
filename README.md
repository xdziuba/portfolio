# Paweł Dziuba — portfolio

A single-page developer portfolio themed as a modern terminal with light glass.
A first visit opens with a short boot sequence (a command types itself, a log
prints, the log collapses into a line of light that opens into the hero's glass
window). Behind the content sits a 3D scene built in Blender: a glass monolith
holding a terminal screen, orbited by glass keycaps, which follows the pointer and
moves its camera as you scroll. A real command line is pinned to the bottom of the
page (`help`, `cd stack`, `open lumashell`, Tab completion, history).

English only, served at `/`. The old `/en` and `/pl` URLs redirect permanently.

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 ·
GSAP (ScrollTrigger, ScrollTo) · React Three Fiber + drei · Blender 5 · Phosphor Icons.

---

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

Nothing needs configuring to run it. Project and profile data ship as a checked-in
snapshot, so the site renders complete with no API keys, no token and no network
access.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint, including the React Compiler rules |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest, single pass) |
| `npm run test:e2e` | End-to-end tests (Playwright) |
| `npm run verify` | lint → typecheck → unit → build, in order |

End-to-end tests run against the production build. Run `npm run build` first;
Playwright starts `npm run start` itself, or reuses a server already on port 3000.
On a fresh machine, `npx playwright install chromium` once.

## Environment variables

Every variable is optional — see `.env.example`. Copy it to `.env.local` to set
them.

| Variable | Needed for | Behaviour when unset |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL, Open Graph, sitemap, robots | Falls back to Vercel's production domain, then `http://localhost:3000` |
| `GOOGLE_SITE_VERIFICATION` | Search Console "HTML tag" check, read at build time | The tag is left out |
| `RESEND_API_KEY` | Delivering contact-form messages | Form validates input, then reports it is not configured |
| `CONTACT_TO_EMAIL` | Where messages are delivered | As above |
| `CONTACT_FROM_EMAIL` | Verified sender address; also turns on the confirmation email to the sender | Defaults to Resend's onboarding sender |
| `GITHUB_TOKEN` | Higher GitHub API rate limit | Unauthenticated requests (60/h), which hourly ISR stays well inside |

No secret is ever exposed to the browser. Only `NEXT_PUBLIC_SITE_URL` is public,
by definition.

## Deployment

Both pages are prerendered, but the contact form is a Server Action, so this needs
a Node process — not a static file host.

1. Set `NEXT_PUBLIC_SITE_URL` to the real origin. Without it, canonical and Open
   Graph URLs point at localhost.
2. Set `RESEND_API_KEY` and `CONTACT_TO_EMAIL` if the contact form should deliver.
3. `npm run build && npm run start`, or push to Vercel and accept the defaults.

`npm run verify` should pass before deploying.

### Deploying to a small VPS

`next.config.ts` sets `output: "standalone"`, so `npm run build` produces a
self-contained server in `.next/standalone` — about 21 MB including its traced
dependencies. The server never runs `npm install`, which is what makes this
practical on a box with little RAM.

Build on your own machine, not on the VPS. A Next build wants far more memory than
a small container has, and it is the step most likely to be killed by the OOM
reaper.

Next does not copy static assets into the standalone folder; do it yourself:

```bash
npm ci
npm run build
cp -r .next/static .next/standalone/.next/static
cp -r public       .next/standalone/public      # skip if public/ is empty
```

Ship `.next/standalone` to the server and run `node server.js` from inside it. It
reads `PORT` and `HOSTNAME`:

```bash
PORT=3000 HOSTNAME=0.0.0.0 node server.js
```

Keep it alive with a systemd unit (`/etc/systemd/system/portfolio.service`):

```ini
[Unit]
Description=portfolio
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/portfolio
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=0.0.0.0
EnvironmentFile=/opt/portfolio/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Put the secrets in `/opt/portfolio/.env` (`chmod 600`) rather than in the unit
file, so they do not end up in `systemctl show` output or the journal.

### Docker

`Dockerfile` builds a multi-stage image around the standalone output — roughly
315 MB, running as an unprivileged user, listening on `[::]:3000` so it serves an
IPv6-only host without extra configuration.

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain -t portfolio .
docker run -d -p 3000:3000 \
  -e RESEND_API_KEY=re_... \
  -e CONTACT_TO_EMAIL=you@example.com \
  portfolio
```

`NEXT_PUBLIC_SITE_URL` is a **build argument**, not a runtime variable: Next inlines
it into the client bundle, so changing it means rebuilding the image. The Resend
values are read at runtime and must never be baked in.

`docker-compose.yml` targets a host that already runs a reverse proxy: the
container publishes no ports, joins the proxy's existing network, and is reached
by container name. It also sets a 256 MB memory ceiling, which matters when the
box is shared with other services and has no swap.

```bash
cp .env.example .env      # RESEND_API_KEY, CONTACT_TO_EMAIL, PROXY_NETWORK
docker load < portfolio.tar.gz
docker compose up -d
```

Then point one vhost at it — with Caddy that is two lines:

```caddyfile
portfolio.example.com {
    reverse_proxy portfolio:3000
}
```

On a host with **no** reverse proxy and no usable inbound port, run a
`cloudflare/cloudflared` container alongside instead. The tunnel dials out, so
nothing needs to be published and IPv4-only visitors still reach an IPv6-only
origin.

Two things worth knowing before you deploy:

- **Build on a machine with memory to spare.** A Next build is far heavier than
  serving one, and on a small container it is the step that gets OOM-killed. Build
  locally or in CI, then ship the image (`docker push`, or export it to a file when
  a registry is awkward to reach).

- **On Windows, never pipe `docker save` through PowerShell.** PowerShell pipes
  text, not bytes: it prepends a UTF-8 BOM and rewrites line endings, so
  `docker save img | gzip > img.tar.gz` produces an archive that fails on the
  server with `archive/tar: invalid tar header`. Either write straight to a file
  with `docker save -o img.tar img`, or run the pipe in Git Bash, which is
  binary-safe. Verify before uploading — `gzip -t img.tar.gz` costs a second and
  saves a 78 MB round trip.
- **The build needs to reach Google Fonts.** `next/font/google` downloads the font
  files during `next build` and self-hosts them in the output. A flaky connection
  shows up as `Module not found: '@vercel/turbopack-next/internal/font/google/font'`
  — that is a failed download, not a code error, and retrying usually clears it.
  The running container never contacts Google.

---

## How the content works

- `src/content/site.ts`: all copy (hero, section titles, stack, about, contact
  messages, footer).
- `src/content/projects.ts`: the six featured projects. Every claim was checked
  against the repository's README or source; each technical detail cites the file
  it came from. Only public repositories appear on the site.
- `src/lib/github.ts`: the repository list. The page fetches
  `api.github.com/users/xdziuba/repos` on the server with `revalidate: 3600`, so it
  is regenerated at most hourly (ISR). Forks, private repositories and the profile
  README repo are filtered out. Any failure (timeout, rate limit, bad body, empty
  list) falls back to `src/content/github-snapshot.json`, so the list never renders
  empty.

`tests/unit/content.test.ts` enforces the rules mechanically: featured and
"seen in" repositories must be public and in the snapshot, URLs are built from the
repo name, every detail cites a source, and copy contains no emoji and no filler
words.

## 3D assets

`blender/build_scene.py` builds the whole scene from code and exports it, so the
assets are reproducible:

```bash
blender -b -P blender/build_scene.py -- "$PWD"              # GLB + Cycles render
blender -b -P blender/build_scene.py -- "$PWD" --no-render  # GLB only
blender -b -P blender/build_scene.py -- "$PWD" --preview    # GLB + quick low-sample still
```

The terminal is an aluminium frame with the screen opening cut in, a recessed
screen and a front glass pane. The keycaps are lofted between two rounded
rectangles (tapered sides), with a cylindrical dish, a hollow underside with a
cross stem, and a raised legend. It writes `public/models/monolith.glb` (no
texture coordinates and no Draco: ~250 KB gzipped) and `blender/out/scene.png`,
which is converted to `public/renders/scene.webp` for the static fallback. The
R3F scene looks objects up by name (`Screen`, `Key_<n>`), so keep those stable.

On the web the screen is a canvas texture (`scene/screen-texture.ts`): it types the
launch command, then mirrors whatever is run in the page's command line. Hovered
keycaps lift toward the camera and light up.

## Project covers

`public/covers/<slug>.webp` (600×750) are real captures: Prism's AI panel from its
own screenshot evidence, LumaShell and What2Buy run locally and captured with
Playwright, Ayot Player from its smoke-test screenshots. The two projects without
a GUI show real terminal output: the robot simulator's `/sim map`, and the
LightROM flashing commands with the stock-vs-ROM differences from its README.

## Notable implementation details

**Intro.** A pre-paint inline script in `layout.tsx` sets `data-intro="pending"` on
`<html>` only for a first visit in the session with motion allowed, so nobody else
ever sees content hidden. The intro reads that attribute through
`useSyncExternalStore`; any key or click jumps the timeline to its end. All content
is server-rendered underneath, so crawlers and no-JS visitors get the full page.

**3D scene.** Loaded with `next/dynamic` only after the intro finishes. Lit with
drei `Lightformer`s, so no HDRI is fetched from a CDN. Keycap glass uses three's
native transmission; the canvas clears to the page colour, because with a
transparent clear three fills the transmission buffer with half-white and every
glass surface turns milky. The thin front pane is plain alpha instead, which
keeps the screen text sharp. It
fades to an ambient 30% once panels sit over it. Phones, reduced motion, and
machines where WebGL would run in software (`failIfMajorPerformanceCaveat`) get the
Cycles render instead: compiling the glass shaders in software blocks the main
thread for seconds.

**Motion.** `src/components/motion.tsx` drives reveals, typed commands and magnetic
buttons from data attributes, so every section stays a Server Component. It only
sets `from` states, so a failure leaves content visible. In-page anchors and the
prompt scroll with GSAP ScrollTo rather than CSS `scroll-behavior: smooth`, which
fights per-frame scroll updates.

**Text and cards.** Section headings rise word by word out of a mask (GSAP
SplitText); paragraphs marked `data-typewrite` type themselves out with a block
cursor, sibling paragraphs taking turns. Both put the plain text back when done,
and SplitText's aria handling keeps the accessible text whole while split.
`data-tilt` cards lift and lean toward the pointer with a moving glare.

**Glass.** One `.glass` surface (tint, blur, specular rim, hairline border) and a
`.glass-inset` for surfaces inside it, never two stacked blurs. Without
`backdrop-filter` it falls back to an opaque panel.

**Contact form.** The Server Action (`src/lib/actions/contact.ts`) does zod
validation, honeypot and Resend delivery, with error keys resolved on the client.
With a verified sender it also confirms receipt to the visitor, in fixed text that
never repeats what they typed, so the form cannot be used to relay spam. The
HTML version is `src/lib/confirmation-email.ts`; its banner is `public/email/banner.png`,
loaded from the live site. The fields are controlled, so a validation error no longer wipes what was typed.

## Tests

- `tests/unit/github.test.ts`: filtering, sorting, language share, hourly
  revalidate, token handling, snapshot fallback on every failure path.
- `tests/unit/commands.test.ts`: the prompt's command parser and Tab completion.
- `tests/unit/content.test.ts`: content integrity and copy discipline.
- `tests/e2e/portfolio.spec.ts`: sections render with no console errors, old
  locale URLs redirect, intro plays once and skips on a key, reduced motion shows
  content with no intro, prompt navigation and `open`, contact validation keeps
  input, no horizontal overflow at 320/768/1440.

## Licence

Content and project descriptions belong to Paweł Dziuba.
