import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: "standalone" removed — use "next start" directly for reliable static file serving
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    "preview-chat-0a51fb36-ee13-4cd8-9c71-ee8346644030.space-z.ai",
  ],
};

export default nextConfig;
