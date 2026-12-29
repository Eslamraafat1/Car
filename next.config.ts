import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts" },
  /* config options here */
  async redirects() {
    return [
      { source: "/electric", destination: "/explore", permanent: true },
      { source: "/performance", destination: "/explore", permanent: true },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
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
