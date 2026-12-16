/**
 * Featured projects. Every sentence here was checked against the repository's
 * README or source in December 2026; where a project is unfinished, it says so.
 * Only public repositories appear on this site.
 */

export const PROFILE = {
  name: "Paweł Dziuba",
  handle: "xdziuba",
  githubUrl: "https://github.com/xdziuba",
  instagramUrl: "https://instagram.com/dziubahere",
} as const;

export type Project = {
  readonly slug: string;
  readonly name: string;
  readonly repo: string;
  readonly url: string;
  /** Short noun phrase shown on the card. */
  readonly kind: string;
  readonly year: number;
  readonly status: string;
  readonly tagline: string;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly stack: readonly string[];
  readonly detail: { readonly label: string; readonly body: string; readonly source: string };
};

const repoUrl = (repo: string) => `${PROFILE.githubUrl}/${repo}`;

export const FEATURED: readonly Project[] = [
  {
    slug: "prism-browser",
    name: "Prism Browser",
    repo: "prism-browser",
    url: repoUrl("prism-browser"),
    kind: "Chromium browser",
    year: 2026,
    status: "in progress",
    tagline: "A Chromium build for developers, with an AI assistant that has to ask before it touches a tab.",
    summary:
      "Built from full Chromium source against pinned upstream revisions. The AI layer sits on typed tool calls with task-scoped permissions, approvals, cancellation and an audit trail, and reaches the browser through Chromium adapters for tab operations, page snapshots and search. The Linux build and its browser smoke tests pass; Windows and a live model conversation are not verified yet.",
    highlights: [
      "chrome://prism-ai trusted WebUI and a native AI side panel",
      "Bounded page-context extraction, so a page cannot flood the model",
      "Optional OS credential storage for the API key",
    ],
    stack: ["Chromium", "C++", "TypeScript", "Python build tooling", "OpenAI Responses API"],
    detail: {
      label: "Permissions live in the tool layer, not in the prompt",
      body: "Every tool call is typed and checked against permissions scoped to the current task. Anything that changes state waits for an explicit approval, can be cancelled mid-flight, and leaves an audit entry, so the model never acts on the browser unsupervised.",
      source: "docs/design/ai-tool-foundation.md",
    },
  },
  {
    slug: "lumashell",
    name: "LumaShell",
    repo: "LumaShell",
    url: repoUrl("LumaShell"),
    kind: "Terminal emulator",
    year: 2026,
    status: "v1.0.0",
    tagline: "A Windows terminal that puts local shells, SSH, serial ports and sockets behind one byte-stream contract.",
    summary:
      "An Electron and React terminal rendering through xterm.js with the WebGL addon. Every session type (local PTY, SSH, serial, raw TCP/TLS, Telnet, WebSocket, UDP, Docker and Kubernetes exec) implements one TerminalTransport interface, so the UI never learns which protocol it is talking to. It ships a sandboxed plugin host and an AI agent that must ask before it acts.",
    highlights: [
      "Eight transports behind a single interface",
      "Plugins run in a sandboxed hidden window and can only post messages",
      "Tool calls are checked at registration and again at invocation",
    ],
    stack: ["Electron", "TypeScript", "React 19", "Vite", "Zustand", "xterm.js (WebGL)", "node-pty", "ssh2", "serialport"],
    detail: {
      label: "The host enforces plugin permissions, not the plugin",
      body: "A tool is rejected at registration unless the plugin holds the ai.tools permission and declared that exact id in its manifest. The same checks run again at invocation, and calls time out after 30 seconds so a hung plugin cannot stall the agent loop.",
      source: "src/main/plugins/plugin-manager.ts",
    },
  },
  {
    slug: "ayot-player",
    name: "Ayot Player",
    repo: "ayot-player",
    url: repoUrl("ayot-player"),
    kind: "Android TV app",
    year: 2026,
    status: "released",
    tagline: "An unofficial live-TV player for Android TV, driven entirely by the remote.",
    summary:
      "A thin Java shell around a WebView that runs the interface and plays streams through Shaka Player with Widevine. Channels, categories, favourites, a programme guide and audio and subtitle tracks, all on the remote's arrow keys. The APK builds with plain Android SDK tools, no Gradle, and the app updates itself from this repository's GitHub releases.",
    highlights: [
      "Log in from a phone by scanning a QR code instead of typing a password with the remote",
      "Self-update that accepts only release files of the exact expected size",
      "No telemetry; it talks only to the provider and to GitHub",
    ],
    stack: ["JavaScript", "Java", "Android WebView", "Shaka Player", "Widevine", "tweetnacl", "Android SDK"],
    detail: {
      label: "The password never crosses the network in clear text",
      body: "The QR code carries a one-time key in the URL fragment, which browsers never send. The phone encrypts the credentials with it and only the app on the TV can decrypt them. The code rotates every 10 minutes and after 5 failed attempts.",
      source: "docs/development.md",
    },
  },
  {
    slug: "mortal-t1-lightrom",
    name: "Mortal T1 LightROM",
    repo: "mortal-t1-lightrom",
    url: repoUrl("mortal-t1-lightrom"),
    kind: "Android firmware",
    year: 2026,
    status: "released",
    tagline: "Rebuilt Google TV firmware for a cheap RK3528 box whose stock image lies about its own hardware.",
    summary:
      "Dumping the stock image showed a kernel patched to report about 8 GB of RAM on a 1.5 GiB board, a framework blocklist that silently refused to install around 23 diagnostic apps, and a privileged app doing silent installs from remote servers. LightROM removes all of it, keeps Google TV, Play Store and Widevine L3, and adds a fix for the Bluetooth remote.",
    highlights: [
      "Honest /proc/meminfo: the RAM spoof is gone",
      "Custom launcher at about 37 MB against 125 MB for the stock home screen",
      "HDMI-CEC tuned so the box sleeps and wakes with the TV",
    ],
    stack: ["Android", "Java", "Rockchip RK3528", "rkdeveloptool", "Shell"],
    detail: {
      label: "The remote kept dropping clicks",
      body: "The Bluetooth remote disconnected on supervision timeouts. Limiting the connection parameters stopped the disconnects, so key presses stopped going missing. Persistent logcat writes to the eMMC on every boot were switched off as well.",
      source: "CHANGES.md",
    },
  },
  {
    slug: "raspi-gpt-companion",
    name: "Robot AI",
    repo: "raspi-gpt-companion",
    url: repoUrl("raspi-gpt-companion"),
    kind: "Robot brain prototype",
    year: 2026,
    status: "desktop prototype",
    tagline: "The brain of a small social robot, running on a PC before it moves to a Raspberry Pi.",
    summary:
      "Speech-to-speech conversation through OpenAI Realtime with barge-in, a camera frame attached to each turn, and SQLite memory with per-person profiles and full-text search. Everything that needs hard guarantees (identity, privacy, collisions and autonomy limits) stays in local code. Movement runs only in a 2D simulator with six virtual distance sensors until the hardware stage.",
    highlights: [
      "Local face recognition (YuNet + SFace) only after explicit consent; no raw photos stored",
      "State machine IDLE / LISTENING / THINKING / MOVING / BLOCKED / ERROR",
      "Autonomy is off by default and capped in steps per task",
    ],
    stack: ["Python", "OpenAI Realtime", "OpenCV", "SQLite FTS5", "pytest"],
    detail: {
      label: "The model never drives the hardware",
      body: "The model can only propose a high-level action. A local controller limits it to one second and executes it in the simulator. Face vectors never leave the machine, and the model cannot decide who someone is from how they look.",
      source: "README.md",
    },
  },
  {
    slug: "what2buy",
    name: "What2Buy",
    repo: "what2buy",
    url: repoUrl("what2buy"),
    kind: "AI web app",
    year: 2026,
    status: "bachelor's thesis",
    tagline: "Turns a plain-language product question into a spec-by-spec comparison across marketplaces.",
    summary:
      "A FastAPI backend drives a LangChain agent on gpt-4o, and a Quasar/Vue 3 frontend renders one column per marketplace. The agent reaches live marketplace data through a BrightData MCP server and is bound to a nested Pydantic schema, so the answer arrives as typed products and specifications rather than prose.",
    highlights: [
      "Answer bound to a Pydantic schema, not parsed from text",
      "Spec rows shaded where two products disagree",
      "Docker Compose with nginx in front",
    ],
    stack: ["FastAPI", "LangChain", "OpenAI gpt-4o", "MCP", "Pydantic 2", "Vue 3", "Quasar", "Docker"],
    detail: {
      label: "The scraping server is a subprocess, not a service",
      body: "Each request spawns the BrightData MCP server over stdio, discovers its tools at runtime and filters them to an allowlist before the agent sees them. That is why the Python backend image also installs Node: npx has to exist at runtime.",
      source: "backend/app/core/agent.py",
    },
  },
];

export const PROJECT_SLUGS = FEATURED.map((p) => p.slug);
