import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ServiceViewEvent } from "@/components/layout/public-events";
import { getPublicCategory } from "@/modules/catalog/catalog";
import { configuredPublicUrl } from "@/modules/catalog/content";
import { publishedRegionalPages } from "@/modules/catalog/regional-pages";

type Props = { params: Promise<{ slug: string; region: string }> };
const readPage = cache(async (slug: string, region: string) => {
  const page = publishedRegionalPages(new Set([slug])).find(
    (entry) => entry.region === region,
  );
  if (!page) notFound();
  const category = await getPublicCategory(slug);
  if (!category) notFound();
  return { page, category };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, region } = await params;
  const { page } = await readPage(slug, region);
  const path = `/services/${slug}/${region}`;
  const publicUrl = configuredPublicUrl();
  return {
    title: page.title,
    description: page.description,
    ...(publicUrl && { alternates: { canonical: path } }),
    openGraph: {
      title: page.title,
      description: page.description,
      ...(publicUrl && { url: path }),
    },
  };
}

export default async function RegionalServicePage({ params }: Props) {
  const { slug, region } = await params;
  const { page, category } = await readPage(slug, region);
  const publicUrl = configuredPublicUrl();
  const breadcrumbs = [
    ["Главная", "/"],
    ["Услуги", "/services"],
    [category.title, `/services/${slug}`],
    [page.regionName, `/services/${slug}/${region}`],
  ];
  const structuredData = publicUrl && {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: page.title,
        serviceType: category.title,
        description: page.description,
        areaServed: { "@type": "AdministrativeArea", name: page.regionName },
        url: new URL(breadcrumbs[3][1], publicUrl).href,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map(([name, path], index) => ({
          "@type": "ListItem",
          position: index + 1,
          name,
          item: new URL(path, publicUrl).href,
        })),
      },
    ],
  };

  return (
    <section className="section">
      <ServiceViewEvent category={slug} />
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData).replace(/</g, "\\u003c")}
        </script>
      )}
      <div className="wrap content-flow">
        <nav className="crumbs" aria-label="Хлебные крошки">
          {breadcrumbs.slice(0, -1).map(([name, path]) => (
            <Link key={path} href={path}>
              {name}
            </Link>
          ))}
          <span aria-current="page">{page.regionName}</span>
        </nav>
        <h1 className="page-title">{page.title}</h1>
        <p className="lead">{page.description}</p>
        {page.sections.map(({ heading, text }) => (
          <div key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </div>
        ))}
        <Link
          className="button button-primary"
          href={`/order?category=${slug}`}
        >
          Оформить заявку
        </Link>
      </div>
    </section>
  );
}
