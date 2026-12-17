import { expect, test, type Page } from "@playwright/test";

/**
 * End-to-end checks for the single page. They cover what breaks silently: the
 * intro trapping the page, the prompt not navigating, the form losing input,
 * horizontal overflow on small screens, and content hidden without motion.
 */

const SECTIONS = ["top", "projects", "repos", "stack", "about", "contact"];

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Most tests are not about the intro: mark it as already seen. */
async function skipIntro(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("portfolio:intro-seen", "1"));
}

test.describe("page", () => {
  test.beforeEach(async ({ page }) => skipIntro(page));

  test("renders every section with one h1 and no console errors", async ({ page }) => {
    const errors = await collectErrors(page);
    await page.goto("/");

    await expect(page.locator("h1")).toHaveCount(1);
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeAttached();
    await expect(page.getByRole("heading", { name: "Prism Browser", level: 3 })).toBeAttached();

    expect(errors, errors.join(" | ")).toEqual([]);
  });

  test("lists public repositories", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#repos").getByText("LumaShell", { exact: true })).toBeAttached();
  });

  test("shows a few repositories and reveals the rest on demand", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    const more = page.locator("#more-repos");
    const toggle = page.getByRole("button", { name: /ls -la --all/ });
    await expect(more).toHaveJSProperty("inert", true);
    await toggle.click();
    await expect(page.getByRole("button", { name: /ls -la \| head/ })).toHaveAttribute("aria-expanded", "true");
    await expect(more).toHaveJSProperty("inert", false);
    await expect.poll(() => more.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(100);
  });

  test("typed paragraphs and split headings end as plain text", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    const about = page.locator("#about");
    await about.scrollIntoViewIfNeeded();
    const first = about.locator("[data-typewrite]").first();
    await expect(first).toContainText("Most of my time goes to the parts that connect things");
    await expect(about.locator(".tw-char, .tw-cursor, .split-word")).toHaveCount(0, { timeout: 10_000 });
    await expect(about.getByRole("heading", { name: "How I work" })).toBeVisible();
  });

  test("project cards show their screenshots", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    const cover = page.locator("#projects img").first();
    await cover.scrollIntoViewIfNeeded();
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  });

  for (const width of [320, 768, 1440]) {
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("old locale URLs", () => {
  test("redirect permanently to /", async ({ request }) => {
    for (const path of ["/en", "/pl"]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status()).toBe(308);
      expect(res.headers().location).toBe("/");
    }
  });
});

test.describe("intro", () => {
  test("plays on first visit and gets out of the way on a key press", async ({ page }) => {
    await page.goto("/");
    const intro = page.locator("#intro");
    await expect(intro).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(intro).toBeHidden();
    await expect(page.locator("h1")).toBeVisible();
  });

  test("does not play again in the same session", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Escape");
    await expect(page.locator("#intro")).toBeHidden();
    await page.reload();
    await expect(page.locator("#intro")).toHaveCount(0);
  });
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("shows content immediately with no intro", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#intro")).toHaveCount(0);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Get in touch" })).toBeAttached();
  });
});

test.describe("prompt", () => {
  test.beforeEach(async ({ page }) => skipIntro(page));

  test("navigates to a section", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel(/Command line/);
    // The shortcut exists once the page has hydrated; retry until it takes.
    await expect(async () => {
      await page.keyboard.press("/");
      await expect(input).toBeFocused({ timeout: 200 });
    }).toPass();
    // A retry that lands after focus types a literal "/" into the field.
    await input.clear();
    await page.keyboard.type("cd stack");
    await page.keyboard.press("Enter");
    await expect(page.locator("#stack")).toBeInViewport();
    await expect(page).toHaveURL(/#stack$/);
  });

  test("completes and opens a project", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel(/Command line/);
    await input.fill("open lu");
    await input.press("Tab");
    await expect(input).toHaveValue("open lumashell");
    await input.press("Enter");
    await expect(page.locator("#project-file").getByRole("heading", { name: "LumaShell" })).toBeVisible();
  });

  test("stays open when the browser itself scrolls to the focused field", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel(/Command line/);
    const bar = page.locator("[data-state]").filter({ has: input });
    await page.mouse.move(200, 200);
    // The listener exists once the page has hydrated; keep scrolling until it takes.
    await expect(async () => {
      await page.mouse.wheel(0, 300);
      await expect(bar).toHaveAttribute("data-state", "collapsed", { timeout: 300 });
    }).toPass();
    await input.click();
    // What phones do to make room for the on-screen keyboard.
    await page.evaluate(() => window.scrollBy({ top: 200, behavior: "instant" }));
    await page.waitForTimeout(300);
    await expect(bar).toHaveAttribute("data-state", "open");
    await expect(input).toBeFocused();
    // The visitor's own scroll still folds it.
    await page.mouse.move(200, 200);
    await page.mouse.wheel(0, 300);
    await expect(bar).toHaveAttribute("data-state", "collapsed");
  });

  test("folds away when the visitor scrolls", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel(/Command line/);
    await input.fill("help");
    await input.press("Enter");
    const shell = page.locator("[data-state]").filter({ has: input });
    await expect(shell).toHaveAttribute("data-state", "open");
    await page.mouse.move(200, 200);
    await page.mouse.wheel(0, 600);
    await expect(shell).toHaveAttribute("data-state", "collapsed");
    await page.keyboard.press("/");
    await expect(shell).toHaveAttribute("data-state", "open");
  });

  test("answers an unknown command", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel(/Command line/);
    await input.fill("sudo make me a sandwich");
    await input.press("Enter");
    await expect(page.getByText("command not found: sudo. Try help")).toBeVisible();
  });
});

test.describe("search engines", () => {
  test("get every project, valid structured data and a sitemap without running JS", async ({ request }) => {
    const html = await (await request.get("/")).text();
    for (const name of ["Prism Browser", "LumaShell"]) expect(html).toMatch(new RegExp(`<h3[^>]*>${name}</h3>`));
    expect(html.match(/cat ~\/projects\//g)?.length).toBeGreaterThanOrEqual(6);

    const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]!);
    const nodes: Record<string, unknown>[] = jsonLd["@graph"];
    const ids = new Set(nodes.map((n) => n["@id"]));
    const page = nodes.find((n) => n["@type"] === "ProfilePage")!;
    expect(ids).toContain((page.mainEntity as { "@id": string })["@id"]);

    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)![1]!;
    expect(await (await request.get("/sitemap.xml")).text()).toContain(`<loc>${canonical.replace(/\/$/, "")}/</loc>`);
    expect(await (await request.get("/robots.txt")).text()).toContain("/sitemap.xml");
  });

  test("see the page straight away, without the intro", async ({ browser }) => {
    const page = await browser.newPage({ userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" });
    await page.goto("/");
    await expect(page.locator("#intro")).toHaveCount(0);
    await expect(page.locator("h1")).toBeVisible();
    await page.close();
  });
});

test.describe("contact form", () => {
  test.beforeEach(async ({ page }) => skipIntro(page));

  test("reads the message back as a draft and counts what is ready", async ({ page }) => {
    await page.goto("/#contact");
    const contact = page.locator("#contact");
    await expect(contact.getByText("0/3 ready")).toBeVisible();
    await contact.getByLabel("name:").fill("Anna");
    await contact.getByLabel("email:").fill("anna@example.com");
    await contact.getByLabel("message:").fill("Hello from the test suite");
    await expect(contact.getByText("3/3 ready")).toBeVisible();
    await expect(contact.getByText("25/5000")).toBeVisible();
  });

  test("reports errors next to the fields and keeps what was typed", async ({ page }) => {
    await page.goto("/#contact");
    await page.getByLabel("name:").fill("Test");
    await page.getByLabel("email:").fill("not-an-email");
    await page.getByLabel("message:").fill("hi");
    await page.getByRole("button", { name: "send" }).click();

    await expect(page.getByText("that email address does not look valid")).toBeVisible();
    await expect(page.getByText("message needs at least 10 characters")).toBeVisible();
    await expect(page.getByLabel("name:")).toHaveValue("Test");
    await expect(page.getByLabel("message:")).toHaveValue("hi");
  });
});
