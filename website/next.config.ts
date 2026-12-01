import type { NextConfig } from "next";
import { macbookModelUrl } from "./app/services/custom-video-platform/macbookAsset";

const nextConfig: NextConfig = {
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-*",
      },
    ],
  },
  async headers() {
    return [
      // Content-hashed scene assets can be reused across visits without a download.
      ...[
        macbookModelUrl,
        "/video-platform/macbook-entry.4dcf7a0d.webp",
        "/video-platform/powered-by-optiflowz.fa79794a.svg",
      ].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      })),
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
