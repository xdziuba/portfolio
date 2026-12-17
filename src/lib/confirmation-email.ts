import { CONTACT, HERO } from "@/content/site";
import { PROFILE } from "@/content/projects";
import { SITE } from "@/lib/site";

/**
 * The confirmation sent to whoever used the contact form.
 *
 * Mail clients are not browsers: tables and inline styles only, no web fonts, and
 * the banner is a PNG because Gmail and Outlook drop SVG. Images are often blocked,
 * so everything that matters is live text. Takes no arguments on purpose: visitor
 * input must never reach this email (see lib/actions/contact.ts).
 */

const MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace";
const SANS = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const LINKS = [
  { label: new URL(SITE.url).host, href: SITE.url },
  { label: "github", href: PROFILE.githubUrl },
  { label: "instagram", href: PROFILE.instagramUrl },
];

export function confirmationEmail() {
  const { subject, paragraphs, cta, notice } = CONTACT.confirmation;

  const text = [
    ...paragraphs,
    PROFILE.name,
    `${cta}: ${SITE.url}/#projects`,
    LINKS.map((l) => l.href).join("\n"),
    `--\n${notice}`,
  ].join("\n\n");

  const body = paragraphs
    .map((p) => `<p style="margin:0 0 16px;font:400 16px/1.6 ${SANS};color:#c4c4ca">${p}</p>`)
    .join("");
  const links = LINKS.map(
    (l) => `<a href="${l.href}" style="color:#a1a1a8;text-decoration:none">${l.label}</a>`,
  ).join('<span style="color:#4a4a50"> / </span>');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0b">
<div style="display:none;max-height:0;overflow:hidden">${paragraphs[1]}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0a0a0b" style="background:#0a0a0b">
<tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#111113" style="width:100%;max-width:600px;background:#111113;border:1px solid #26262a;border-radius:14px;border-collapse:separate;overflow:hidden">
<tr><td style="padding:0;border-bottom:1px solid #26262a">
<a href="${SITE.url}" style="display:block;text-decoration:none"><img src="${SITE.url}/email/banner.png" width="600" alt="${HERO.name}, ${HERO.role}" style="display:block;width:100%;height:auto;border:0;border-radius:13px 13px 0 0;font:700 22px/2 ${SANS};color:#f2f2f3;text-align:center"></a>
</td></tr>
<tr><td style="padding:32px 32px 8px">
<p style="margin:0 0 10px;font:400 13px/1.5 ${MONO};color:#8a8a92"><span style="color:#7cffc4">$</span> cat reply.md</p>
<h1 style="margin:0 0 20px;font:700 28px/1.2 ${SANS};letter-spacing:-0.02em;color:#f2f2f3">${subject}</h1>
${body}
<p style="margin:0;font:600 16px/1.6 ${SANS};color:#f2f2f3">${PROFILE.name}</p>
</td></tr>
<tr><td style="padding:20px 32px 34px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#16221d" style="background:#16221d;border:1px solid #3f7f63;border-radius:999px">
<a href="${SITE.url}/#projects" style="display:inline-block;padding:13px 24px;font:400 14px/1 ${MONO};color:#f2f2f3;text-decoration:none"><span style="color:#7cffc4">$</span> ${cta}</a>
</td></tr></table>
</td></tr>
<tr><td bgcolor="#0c0c0e" style="padding:20px 32px 24px;background:#0c0c0e;border-top:1px solid #26262a;border-radius:0 0 13px 13px">
<p style="margin:0 0 12px;font:400 13px/1.6 ${MONO};color:#a1a1a8">${links}</p>
<p style="margin:0;font:400 12px/1.6 ${SANS};color:#8a8a92">${notice}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}
