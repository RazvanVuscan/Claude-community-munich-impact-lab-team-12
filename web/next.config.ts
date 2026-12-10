import { existsSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

/**
 * The API key lives in a .env file at the repository root, next to web/, and
 * is never committed. Next.js only reads env files inside web/, so the root
 * file is loaded here. Values that are already set, from the shell or from a
 * web/.env.local, win over the root file.
 */
const rootEnvFile = path.join(process.cwd(), "..", ".env");
if (existsSync(rootEnvFile)) process.loadEnvFile(rootEnvFile);

const nextConfig: NextConfig = {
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
