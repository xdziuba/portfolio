import type { NextConfig } from "next";

/**
 * Security headers. These cost nothing at runtime and are what Lighthouse's
 * "Best Practices" audit looks for. No CSP is set here: the 3D scene compiles
 * shaders at runtime and Next injects inline bootstrap scripts, so a strict
 * policy would need nonce plumbing that this static site does not justify.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,

  /**
   * Bundles a self-contained server into .next/standalone with only the runtime
   * dependencies it actually traced. Built for deploying to a small VPS: the
   * server never needs `npm install`, which matters on a box with little RAM
   * where installing (or building) would be the thing that runs out of memory.
   */
  output: "standalone",

  // Every image ships from /public, so no remote loader config is needed.
  images: {
    formats: ["image/avif", "image/webp"],
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  // The site used to live at /en and /pl; keep old links and search results working.
  async redirects() {
    return [{ source: "/:locale(en|pl)", destination: "/", permanent: true }];
  },
};

export default nextConfig;
