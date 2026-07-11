import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure the Excel template is bundled into the serverless functions that
  // read it at runtime (Vercel doesn't trace files opened via a dynamic path).
  outputFileTracingIncludes: {
    "/api/export": ["./templates/**"],
    "/api/email": ["./templates/**"],
    "/api/invoice-preview": ["./templates/**"],
  },
};

export default nextConfig;
