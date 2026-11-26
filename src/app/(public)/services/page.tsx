import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { listPublicCategories } from "@/modules/catalog/catalog";
import { categoryDetails } from "@/modules/catalog/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Каталог спецтехники",
  description: "Выбери технику для перевозки, подъёма груза и земляных работ.",
};

export default async function ServicesPage() {
  const categories = await listPublicCategories();

  return (
    <section className="section">
      <div className="wrap">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-current="page">Услуги</span>
        </nav>
        <h1 className="page-title">Каталог спецтехники</h1>
        <p className="lead">
          Техника для перевозок, земляных работ и погрузки в Москве и области.
        </p>
        {categories.length ? (
          <div className="catalog-grid">
            {categories.map((category) => {
              const detail = categoryDetails(category.slug);
              return (
                <Link
                  className="service-card"
                  data-service-category={category.slug}
                  href={`/services/${category.slug}`}
                  key={category.slug}
                >
                  {detail && (
                    <Image
                      src={detail.image}
                      alt={detail.alt}
                      width={960}
                      height={640}
                      sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"
                    />
                  )}
                  <div className="service-card-copy">
                    <h2>{category.title}</h2>
                    <p>{category.summary}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p role="status">Сейчас в каталоге нет доступных категорий.</p>
        )}
      </div>
    </section>
  );
}
