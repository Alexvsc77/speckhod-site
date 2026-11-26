import type { MetadataRoute } from "next";

import { listPublicCategories } from "@/modules/catalog/catalog";
import { publishedRegionalPages } from "@/modules/catalog/regional-pages";
import { configuredPublicUrl } from "@/modules/catalog/content";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = configuredPublicUrl();
  if (!url) return [];
  const categories = await listPublicCategories();
  const regions = publishedRegionalPages(
    new Set(categories.map(({ slug }) => slug)),
  );
  const paths = [
    "/",
    "/services",
    "/prices",
    "/about",
    "/contacts",
    "/faq",
    "/calculator",
    "/partners",
    ...categories.map(({ slug }) => `/services/${slug}`),
    ...regions.map(({ category, region }) => `/services/${category}/${region}`),
  ];
  return paths.map((path) => ({ url: new URL(path, url).toString() }));
}
