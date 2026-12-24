import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  // *.dev.tsx pages (the still-image studio) exist only in local development
  pageExtensions: process.env.NODE_ENV === "development" ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
  async redirects() {
    return [
      { source: "/products", destination: "/pistons", permanent: false },
      { source: "/contact", destination: "/quote", permanent: false },
      { source: "/manufacturing", destination: "/#making", permanent: false },
      { source: "/quality", destination: "/about", permanent: false },
    ];
  },
  /** /api/... on this site goes to the NestJS backend, so the login cookie stays on one address. */
  async rewrites() {
    const api = process.env.API_URL?.replace(/\/+$/, "");
    return api ? [{ source: "/api/:path*", destination: `${api}/:path*` }] : [];
  },
  async headers() {
    return [{ source: "/models/:f*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }];
  },
};
export default config;
