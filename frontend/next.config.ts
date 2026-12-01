import type { NextConfig } from "next";

const configuredBackend = (process.env.BACKEND_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

const backendOrigin =
  configuredBackend ||
  (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_API_BASE_URL
    ? "https://syndicate-prime.onrender.com"
    : "");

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
