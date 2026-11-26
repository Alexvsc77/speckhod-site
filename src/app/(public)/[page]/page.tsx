import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LeadForm } from "@/components/forms/lead-form";
import { visibleConsent } from "@/modules/orders/consent";

import { formatKopecks } from "@/modules/orders/statuses";
import { calculationOptions } from "@/modules/pricing/pricing-service";
import {
  categoryDetails,
  configuredPublicUrl,
  questions,
} from "@/modules/catalog/content";

const pages = {
  prices: {
    title: "Цены на спецтехнику",
    intro: "Стоимость согласовывается с диспетчером для конкретного заказа.",
  },
  faq: {
    title: "Частые вопросы",
    intro: "Как подобрать технику, согласовать цену и оплатить работу.",
  },
  about: {
    title: "О СпецХоде",
    intro:
      "Диспетчерский сервис заказа спецтехники в Москве и Московской области.",
  },
  contacts: {
    title: "Контакты",
    intro:
      "Диспетчерская СпецХода работает с заявками из Москвы и Московской области.",
  },
} as const;

type Props = { params: Promise<{ page: string }> };
export const dynamic = "force-dynamic";

function getPage(slug: string) {
  if (!Object.hasOwn(pages, slug)) notFound();
  return pages[slug as keyof typeof pages];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const content = getPage(page);
  return {
    title: content.title,
    description: content.intro,
    ...(configuredPublicUrl() && { alternates: { canonical: `/${page}` } }),
  };
}

export default async function InfoPage({ params }: Props) {
  const { page } = await params;
  const content = getPage(page);
  const categories = page === "prices" ? await calculationOptions() : [];
  const consent = page === "contacts" ? await visibleConsent() : null;

  return (
    <section className="section">
      <div className="wrap">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-current="page">{content.title}</span>
        </nav>
        <h1 className="page-title">{content.title}</h1>
        <p className="lead">{content.intro}</p>
        {page === "prices" && (
          <div className="price-list">
            {categories.length ? (
              categories.map((category) => (
                <article className="price-row" key={category.slug}>
                  <div>
                    <h2>
                      <Link
                        data-service-category={category.slug}
                        href={`/services/${category.slug}`}
                      >
                        {category.title}
                      </Link>
                    </h2>
                    <p>
                      {categoryDetails(category.slug)?.pricing ??
                        "Стоимость зависит от задачи."}
                    </p>
                    {category.rateCard && (
                      <>
                        <ul className="work-list">
                          {category.rateCard.transport.map((rate) => (
                            <li key={rate.key}>
                              {rate.label} · {rate.from && "от "}
                              {formatKopecks(rate.priceKopecks)} до{" "}
                              {rate.quotedDistanceKm} км
                            </li>
                          ))}
                        </ul>
                        {!!category.rateCard.specialWork.length && (
                          <details>
                            <summary>Цены на спецработы</summary>
                            <p>
                              Стоимость спецработ и условия погрузки согласует
                              диспетчер.
                            </p>
                            <ul className="work-list">
                              {category.rateCard.specialWork.map((rate) => (
                                <li key={rate.key}>
                                  {rate.label} · {rate.from && "от "}
                                  {formatKopecks(rate.baseKopecks)}
                                  {rate.unit === "ton" && " за тонну"}
                                  {rate.minimumKopecks &&
                                    `, минимум ${formatKopecks(rate.minimumKopecks)}`}
                                  {rate.quotedDistanceKm &&
                                    ` до ${rate.quotedDistanceKm} км`}
                                </li>
                              ))}
                              {category.rateCard.examples.map((rate) => (
                                <li key={rate.key}>
                                  {rate.label} · {rate.from && "от "}
                                  {formatKopecks(rate.priceKopecks)} до{" "}
                                  {rate.quotedDistanceKm} км
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </>
                    )}
                  </div>
                  <Link
                    className="text-link"
                    href={`/calculator?category=${category.slug}`}
                  >
                    Рассчитать
                  </Link>
                </article>
              ))
            ) : (
              <p role="status">Сейчас в каталоге нет доступных категорий.</p>
            )}
          </div>
        )}
        {page === "faq" && (
          <div className="accordion reading-width">
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        )}
        {page === "about" && (
          <div className="content-flow reading-width">
            <h2>Работа с исполнителями</h2>
            <p>
              СпецХод передаёт заказы сторонним владельцам техники. Диспетчер
              подбирает исполнителя, уточняет цену и время подачи. Клиент
              оплачивает работу напрямую исполнителю.
            </p>
            <Link className="text-link" href="/#how">
              Порядок заказа
            </Link>
          </div>
        )}
        {page === "contacts" && (
          <div className="content-flow reading-width">
            <h2>Диспетчерская</h2>
            {process.env.CONTACT_PHONE && (
              <p>
                <a
                  className="text-link"
                  href={`tel:${process.env.CONTACT_PHONE.replace(/[^+\d]/g, "")}`}
                >
                  {process.env.CONTACT_PHONE}
                </a>
              </p>
            )}
            {process.env.CONTACT_EMAIL && (
              <p>
                <a
                  className="text-link"
                  href={`mailto:${process.env.CONTACT_EMAIL}`}
                >
                  {process.env.CONTACT_EMAIL}
                </a>
              </p>
            )}
            {!process.env.CONTACT_PHONE && !process.env.CONTACT_EMAIL && (
              <p>
                Телефон и электронная почта диспетчерской пока не опубликованы.
              </p>
            )}
            <LeadForm kind="contact" consent={consent} />
            <Link className="text-link" href="/faq">
              Посмотреть частые вопросы
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
