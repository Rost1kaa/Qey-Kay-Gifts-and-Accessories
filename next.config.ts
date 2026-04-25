import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

function getMediaRemotePattern() {
  const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_URL || "https://cdn.qey.ge";

  try {
    const parsed = new URL(mediaUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return {
        protocol: parsed.protocol.replace(":", "") as "https" | "http",
        hostname: parsed.hostname,
        pathname: "/**",
      };
    }
  } catch {
    // Fall back to default CDN host.
  }

  return {
    protocol: "https" as const,
    hostname: "cdn.qey.ge",
    pathname: "/**",
  };
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      getMediaRemotePattern(),
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.imgur.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
