import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ServiceViewEvent } from "@/components/layout/public-events";
import { publishedRegionalPages } from "@/modules/catalog/regional-pages";

import {
  getPublicCategory,
  listPublicCategories,
} from "@/modules/catalog/catalog";
import {
  categoryDetails,
  configuredPublicUrl,
} from "@/modules/catalog/content";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getPublicCategory(slug);
  if (!category) return { title: "Категория не найдена" };
  return {
    title: `${category.title} в Москве и области`,
    description: category.summary,
    ...(configuredPublicUrl() && {
      alternates: { canonical: `/services/${category.slug}` },
    }),
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [category, categories] = await Promise.all([
    getPublicCategory(slug),
    listPublicCategories(),
  ]);
  if (!category) notFound();
  const detail = categoryDetails(slug);
  const regions = publishedRegionalPages(new Set([slug]));

  return (
    <>
      <ServiceViewEvent category={slug} />
      <section className="section">
        <div className="wrap">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link href="/">Главная</Link>
            <Link href="/services">Услуги</Link>
            <span aria-current="page">{category.title}</span>
          </nav>
          <div className="category-hero">
            <div>
              <h1 className="page-title">{category.title}</h1>
              <p className="lead">{category.summary}</p>
              <div className="form-actions">
                <Link
                  className="button button-primary"
                  href={`/order?category=${category.slug}`}
                >
                  Заказать технику
                </Link>
                <Link
                  className="button button-secondary"
                  href={`/calculator?category=${category.slug}`}
                >
                  Рассчитать стоимость
                </Link>
              </div>
            </div>
            {detail && (
              <Image
                src={detail.image}
                alt={detail.alt}
                width={960}
                height={640}
                sizes="(max-width: 800px) 100vw, 55vw"
                preload
              />
            )}
          </div>
        </div>
      </section>
      <section className="section concrete">
        <div className="wrap split-section">
          <div>
            <h2>Виды работ</h2>
            <p>{detail?.uses}</p>
          </div>
          {category.services.length ? (
            <ul className="work-list">
              {category.services.map((service) => (
                <li key={service.slug}>{service.title}</li>
              ))}
            </ul>
          ) : (
            <p>Условия работ уточняются по запросу.</p>
          )}
        </div>
      </section>
      <section className="section">
        <div className="wrap split-section">
          <h2>Условия выполнения</h2>
          <div className="content-flow">
            <h3>Как подбирается техника</h3>
            <p>
              {detail?.equipment ?? "Параметры техники уточняются по задаче."}
            </p>
            <h3>Как определяется цена</h3>
            <p>
              {detail?.pricing ??
                "Стоимость зависит от задачи и согласовывается с диспетчером."}
            </p>
            <h3>Что сообщить диспетчеру</h3>
            <p>
              {detail?.preparation ??
                "Подготовь адрес, желаемое время и краткое описание работы."}
            </p>
            <h3>Территория обслуживания</h3>
            <p>
              Москва и Московская область. Доступность подачи проверяется для
              конкретного адреса.
            </p>
            {regions.length > 0 && (
              <ul className="work-list">
                {regions.map(({ region, regionName }) => (
                  <li key={region}>
                    <Link
                      className="text-link"
                      href={`/services/${slug}/${region}`}
                    >
                      {regionName}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
      <section className="section concrete">
        <div className="wrap split-section">
          <h2>Другая спецтехника</h2>
          <ul className="work-list">
            {categories
              .filter((item) => item.slug !== slug)
              .map((item) => (
                <li key={item.slug}>
                  <Link
                    className="text-link"
                    data-service-category={item.slug}
                    href={`/services/${item.slug}`}
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>
    </>
  );
}
