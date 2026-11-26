import type { Metadata, Viewport } from "next";

import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@/styles/globals.css";

import { configuredPublicUrl } from "@/modules/catalog/content";

export const dynamic = "force-dynamic";

const metadataBase = configuredPublicUrl();
const description =
  "Заказ спецтехники в Москве и Московской области. Эвакуаторы и манипуляторы.";

export const metadata: Metadata = {
  title: {
    default: "СпецХод — заказ спецтехники в Москве и области",
    template: "%s · СпецХод",
  },
  description,
  ...(metadataBase && { metadataBase }),
  robots: { index: Boolean(metadataBase), follow: Boolean(metadataBase) },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "СпецХод",
    title: "СпецХод — заказ спецтехники",
    description,
    ...(metadataBase && {
      images: [
        {
          url: "/images/social-card.webp",
          width: 1200,
          height: 630,
          alt: "Спецтехника СпецХод",
        },
      ],
    }),
  },
  other: { "page-type": "service", "site-kind": "other" },
};

export const viewport: Viewport = { themeColor: "#141619" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" data-type="service">
      <body>{children}</body>
    </html>
  );
}
