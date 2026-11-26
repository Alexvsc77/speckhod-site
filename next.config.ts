import type { NextConfig } from "next";

const privateHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  logging: {
    incomingRequests: {
      ignore: [
        /\/(?:api\/)?tracking(?:\/|\?|$)/,
        /\/order\/success(?:\?|$)/,
        /\/api\/maps\/suggest(?:\?|$)/,
        /[?&]utm_(?:source|medium|campaign|content|term)=/i,
      ],
    },
  },
  reactStrictMode: true,
  images: { qualities: [75, 85] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      { source: "/tracking/:path*", headers: privateHeaders },
      { source: "/api/tracking/:path*", headers: privateHeaders },
      { source: "/order/success", headers: privateHeaders },
      { source: "/api/orders", headers: privateHeaders },
    ];
  },
};

export default nextConfig;
