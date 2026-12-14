import type { NextConfig } from "next";

// Static export keeps the app a pure client-side SPA, so the same build can be
// wrapped later with Capacitor (iOS/Android) without a Node server.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
