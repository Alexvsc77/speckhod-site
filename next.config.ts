import type { NextConfig } from "next";

const staticPages = process.env.NEXT_PUBLIC_SPECKHOD_STATIC === "true";
const pagesOrigin = "https://alexvsc77.github.io";
const publicApiRoutes = [
  "/api/order-form",
  "/api/orders",
  "/api/contact",
  "/api/partners/apply",
  "/api/maps/suggest",
  "/api/maps/route",
  "/api/tracking/:token",
];
const pagesHeaders = [
  { key: "Access-Control-Allow-Origin", value: pagesOrigin },
  { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
  {
    key: "Access-Control-Allow-Headers",
    value: "Content-Type, Idempotency-Key",
  },
];

const privateHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const serverConfig: NextConfig = {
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
      ...publicApiRoutes.map((source) => ({
        source,
        headers: pagesHeaders,
      })),
    ];
  },
};

const staticConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_SPECKHOD_BASE_PATH,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default staticPages ? staticConfig : serverConfig;
