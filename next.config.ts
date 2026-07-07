import type { NextConfig } from "next";

import path from "path";

const nextConfig: NextConfig = {
  // Raise the serverless function timeout to 60s for the LangGraph pipeline
  // (default is 10s on Vercel Hobby, which is too short for multi-step AI agents)
  serverExternalPackages: ["yahoo-finance2"],
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
