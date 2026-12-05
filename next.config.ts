import path from "node:path";
import type { NextConfig } from "next";

// Pin the project root: there is an unrelated package-lock.json higher up in the home folder.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: root,
  turbopack: { root },
};

export default nextConfig;
