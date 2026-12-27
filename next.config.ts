import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  images: {
    // Seller products can carry image URLs from any host, not just Unsplash.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  // Browsers still probe /favicon.ico even though the icon is an SVG;
  // serve the same icon there instead of a 404.
  async rewrites() {
    return [
      { source: "/favicon.ico", destination: "/chahida-icon.svg" },
      { source: "/apple-touch-icon.png", destination: "/chahida-icon.svg" },
    ];
  },
};
export default nextConfig;
