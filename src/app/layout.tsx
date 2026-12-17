import type { Metadata, Viewport } from "next";
import { inter, jetbrainsMono, spaceGrotesk } from "./fonts";
import { SITE } from "@/lib/site";
import { META } from "@/content/site";
import { INTRO_KEY } from "@/lib/intro";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: META.title,
  description: META.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.name, url: "https://github.com/xdziuba" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE.name,
    title: META.title,
    description: META.description,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: META.title, description: META.description },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  // Search Console's "HTML tag" method; the tag is left out while the variable is unset.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  colorScheme: "dark",
};

/**
 * Runs before first paint: marks the intro as pending only for a first visit
 * with motion allowed and JS on, so nobody else ever sees content hidden.
 * Crawlers skip it too: they render with an empty sessionStorage every time, and
 * could capture the page while the intro still covers it.
 */
const introGate = `try{if(!sessionStorage.getItem(${JSON.stringify(INTRO_KEY)})&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!/bot|crawler|spider/i.test(navigator.userAgent))document.documentElement.dataset.intro="pending"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGate }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
