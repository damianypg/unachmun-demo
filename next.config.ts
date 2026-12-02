import type { NextConfig } from "next";

/** Demo estática para GitHub Pages: sin servidor, sin base de datos y sin API. */
const basePath = "/unachmun-demo";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  reactStrictMode: true,
};

export default nextConfig;
