/** @type {import('next').NextConfig} */

// Security headers per claude.md §9. CSP allows self + inline styles (Tailwind) and
// blob/data audio for the voice pipeline. Mic is restricted to the app origin.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob:",
  "connect-src 'self' https:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "microphone=(self), camera=(), geolocation=(self)",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Next 15.5.x's parallel static-generation worker crashes silently on
  // memory-constrained CI builders (e.g. Vercel's 2-core machine), aborting the
  // build during "Generating static pages" with no error. Generating pages in a
  // single process is reliable and fast enough for this app's page count.
  experimental: { workerThreads: false, cpus: 1 },
  eslint: {
    // Lint is run explicitly in CI via `npm run lint`; do not fail production builds on it.
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
