import type { ContactErrorKey, ContactMessageKey } from "@/lib/contact-state";

/** All site copy in one place. English only. */

export const META = {
  title: "Paweł Dziuba · Full-stack developer",
  description:
    "Paweł Dziuba, junior full-stack developer. Web apps, desktop and Android TV software, and AI integrations in TypeScript, Python, Java and C#.",
  role: "Junior Full-stack AI Developer",
} as const;

export const HERO = {
  prompt: "whoami",
  name: "Paweł Dziuba",
  role: META.role,
  lede: "I build software across the stack: web apps, an Electron terminal, Android TV apps and firmware, and AI features where the model has to ask before it acts.",
  cta: { projects: "ls ~/projects", contact: "mail me" },
} as const;

export const SECTION_COMMANDS = {
  projects: { path: "~/projects", command: "ls ~/projects --featured", title: "Selected work" },
  repos: { path: "~/repos", command: "gh repo list xdziuba --public", title: "Every public repository" },
  stack: { path: "~/stack", command: "cat stack.toml", title: "What I reach for" },
  about: { path: "~/about", command: "cat about.md", title: "How I work" },
  contact: { path: "~/contact", command: "./contact --interactive", title: "Get in touch" },
} as const;

export const STACK: readonly { id: string; title: string; note: string; items: readonly string[]; evidence: readonly string[] }[] = [
  {
    id: "interfaces",
    title: "Interfaces",
    note: "Web, desktop and TV UIs, including ones driven only by a remote or a keyboard.",
    items: ["React 19", "Next.js", "Vue 3", "Quasar", "Electron", "xterm.js", "Android WebView", "Tailwind CSS"],
    evidence: ["LumaShell", "ayot-player", "what2buy"],
  },
  {
    id: "ai",
    title: "AI integration",
    note: "Typed tool calls, schemas and approval gates instead of free-form prompting.",
    items: ["OpenAI Realtime", "OpenAI Responses", "LangChain", "Model Context Protocol", "Pydantic", "Local models"],
    evidence: ["prism-browser", "raspi-gpt-companion", "what2buy"],
  },
  {
    id: "backend",
    title: "APIs and backend",
    note: "Validated request layers with auth and a service layer between controller and database.",
    items: ["FastAPI", "ASP.NET Core", "Entity Framework Core", "Node.js", "REST", "JWT"],
    evidence: ["what2buy", "CarPartsEShop"],
  },
  {
    id: "systems",
    title: "Systems and hardware",
    note: "Pseudo-terminals, serial ports, Android firmware images and things that are not HTTP.",
    items: ["node-pty", "ssh2", "serialport", "Android / AOSP", "Rockchip tooling", "Chromium build", "C++"],
    evidence: ["LumaShell", "mortal-t1-lightrom", "prism-browser"],
  },
  {
    id: "data",
    title: "Data and storage",
    note: "Modelling data once it lands, and getting it out of places it was not meant to leave.",
    items: ["SQLite FTS5", "T-SQL", "Firestore", "pandas", "BeautifulSoup"],
    evidence: ["raspi-gpt-companion", "zaawansowane-bazy-danych", "GeoPic"],
  },
  {
    id: "delivery",
    title: "Shipping",
    note: "Getting a project to run somewhere other than the machine it was written on.",
    items: ["Docker", "nginx", "GitHub Releases", "electron-builder", "Vitest / pytest / xUnit", "Linux VPS"],
    evidence: ["what2buy", "ayot-player", "LumaShell"],
  },
];

export const ABOUT = {
  paragraphs: [
    "Most of my time goes to the parts that connect things: a transport interface, an API contract, a schema that forces a model's answer into a shape the UI can trust.",
    "Lately that means software that runs where it is not expected to. A live-TV app for a remote with six buttons, firmware for a box whose stock image lied about its RAM, a robot brain that keeps identity and movement out of the model's hands.",
    "I write tests around the logic that matters, ship things in containers that run the same everywhere, and document why a decision was made rather than restating the code.",
  ],
  facts: [
    { k: "studies", v: "Uniwersytet Ekonomiczny w Krakowie" },
    { k: "languages", v: "TypeScript, Python, Java, C#" },
    { k: "off hours", v: "electronics, Raspberry Pi, audio" },
  ],
} as const;

export const CONTACT = {
  lede: "Work, a project, or a question about something on this page. The form goes straight to my inbox.",
  fields: { name: "name", email: "email", message: "message" },
  placeholders: { name: "Your name", email: "you@example.com", message: "What would you like to talk about?" },
  send: "send",
  sending: "sending…",
  errors: {
    nameRequired: "name is required",
    nameTooLong: "name is too long",
    emailInvalid: "that email address does not look valid",
    messageTooShort: "message needs at least 10 characters",
    messageTooLong: "message must be under 5000 characters",
  } satisfies Record<ContactErrorKey, string>,
  messages: {
    idle: "",
    fixErrors: "error: fix the fields above and try again",
    notConfigured: "error: the mail relay is not configured. Reach me on GitHub for now",
    sendFailed: "error: sending failed. Try again in a moment",
    sent: "ok: message delivered. I will reply by email",
  } satisfies Record<ContactMessageKey, string>,
  /** Sent to whoever used the form. Fixed text on purpose, see lib/actions/contact.ts. */
  confirmation: {
    subject: "I got your message",
    text: [
      "Hi,",
      "Thanks for writing through the form on my portfolio. Your message reached me and I will reply from my own address.",
      "This confirmation is automatic and nobody reads replies to it. If you did not use the form, someone typed your address by mistake and you can ignore this email.",
      "Paweł Dziuba",
    ].join("\n\n"),
  },
} as const;

export const FOOTER = {
  ticker: ["TypeScript", "Python", "Java", "C#", "React", "Next.js", "Electron", "FastAPI", "Android TV", "Chromium", "Blender", "Docker"],
  headline: "Let's build something.",
  backdrop: "DZIUBA",
  crafted: "Built with Next.js, GSAP, three.js and Blender",
} as const;
