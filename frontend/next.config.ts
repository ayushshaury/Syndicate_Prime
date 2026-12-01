import type { NextConfig } from "next";

const backendOrigin = (process.env.BACKEND_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: false,
  },
  async rewrites() {
    if (!backendOrigin) return [];
    const normalizedBackend = backendOrigin.endsWith("/api")
      ? backendOrigin.slice(0, -4)
      : backendOrigin;
    return [
      {
        source: "/api/:path*",
        destination: `${normalizedBackend}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
