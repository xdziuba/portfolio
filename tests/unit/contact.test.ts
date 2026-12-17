import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_INITIAL_STATE } from "@/lib/contact-state";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

import { submitContact } from "@/lib/actions/contact";

const FROM = "Portfolio <form@example.com>";

function submit(fields: Record<string, string> = {}) {
  const data = new FormData();
  const values = { name: "Buy at spam.example", email: "anna@example.com", message: "Visit spam.example today", ...fields };
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return submitContact(CONTACT_INITIAL_STATE, data);
}

beforeEach(() => {
  send.mockReset().mockResolvedValue({ error: null });
  vi.stubEnv("RESEND_API_KEY", "test");
  vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");
  vi.stubEnv("CONTACT_FROM_EMAIL", FROM);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("submitContact", () => {
  it("delivers the message, then confirms to the sender", async () => {
    expect((await submit()).status).toBe("ok");
    expect(send.mock.calls.map(([m]) => m.to)).toEqual([["owner@example.com"], ["anna@example.com"]]);
    expect(send.mock.calls[0]![0]).toMatchObject({ from: FROM, replyTo: "anna@example.com" });
  });

  it("never puts visitor text or the owner's address in the confirmation", async () => {
    await submit();
    expect(JSON.stringify(send.mock.calls[1]![0])).not.toMatch(/spam\.example|owner@example\.com/);
  });

  it("sends the confirmation as HTML and text, with a banner that exists", async () => {
    await submit();
    const { html, text } = send.mock.calls[1]![0];
    expect(text).toContain("Your message reached me");
    expect(html).toContain("Your message reached me");
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) expect(url).toMatch(/^https?:\/\//);
    const banner = new URL(html.match(/<img src="([^"]+)"/)[1]).pathname;
    expect(existsSync(`public${banner}`)).toBe(true);
  });

  it("sends no confirmation from the onboarding sender", async () => {
    vi.stubEnv("CONTACT_FROM_EMAIL", undefined);
    expect((await submit()).status).toBe("ok");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("still succeeds when only the confirmation fails", async () => {
    send.mockResolvedValueOnce({ error: null }).mockRejectedValueOnce(new Error("down"));
    expect((await submit()).status).toBe("ok");
  });

  it("sends no confirmation when the message itself was not delivered", async () => {
    send.mockResolvedValue({ error: { name: "validation_error" } });
    expect(await submit()).toEqual({ status: "error", messageKey: "sendFailed" });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends nothing for bots or invalid input", async () => {
    expect((await submit({ company: "x" })).status).toBe("ok");
    expect((await submit({ email: "nope" })).status).toBe("error");
    expect(send).not.toHaveBeenCalled();
  });
});
