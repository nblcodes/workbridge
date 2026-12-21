import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: false }];
  },
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
