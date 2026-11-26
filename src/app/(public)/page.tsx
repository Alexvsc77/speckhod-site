import Image from "next/image";
import Link from "next/link";

import { HomeCalculator } from "@/components/home/home-calculator";
import { calculationOptions } from "@/modules/pricing/pricing-service";

import { Hero } from "@/components/home/hero";
import { listPublicCategories } from "@/modules/catalog/catalog";
import { categoryDetails, questions } from "@/modules/catalog/content";

export const dynamic = "force-dynamic";

const steps = [
  ["Выберите технику", "Укажите вид работ, место и желаемое время подачи."],
  ["Согласуйте стоимость", "Диспетчер уточнит условия и согласует цену."],
  ["Получите исполнителя", "Диспетчер подберёт технику по параметрам задачи."],
  [
    "Примите и оплатите работу",
    "Рассчитайтесь напрямую с исполнителем после выполнения.",
  ],
] as const;

export default async function HomePage() {
  const [categories, options] = await Promise.all([
    listPublicCategories(),
    calculationOptions(),
  ]);

  return (
    <>
      <Hero />
      <section id="catalog" className="section">
        <div className="wrap">
          <div className="section-heading">
            <h2>Какая техника нужна?</h2>
            <Link className="text-link" href="/services">
              Весь каталог
            </Link>
          </div>
          {categories.length ? (
            <div className="catalog-grid">
              {categories.map((category) => {
                const detail = categoryDetails(category.slug);
                return (
                  <a
                    className="service-card"
                    data-service-category={category.slug}
                    href={`/services/${category.slug}`}
                    key={category.slug}
                  >
                    {detail && (
                      <Image
                        alt={detail.alt}
                        src={detail.image}
                        width={960}
                        height={640}
                        sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"
                      />
                    )}
                    <div className="service-card-copy">
                      <h3>{category.title}</h3>
                      <p>{detail?.uses ?? category.summary}</p>
                    </div>
                  </a>
                );
              })}
            </div>
          ) : (
            <p role="status">Сейчас в каталоге нет доступных категорий.</p>
          )}
        </div>
      </section>
      <section id="calculator" className="section concrete">
        <div className="wrap split-section">
          <div className="content-flow">
            <h2>Предварительный расчёт</h2>
            <p>
              Укажи параметры задачи и узнай, из чего складывается стоимость.
            </p>
          </div>
          <HomeCalculator options={options} />
        </div>
      </section>
      <section id="how" className="section concrete">
        <div className="wrap">
          <h2>Как проходит заказ</h2>
          <ol className="steps">
            {steps.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section">
        <div className="wrap split-section">
          <h2>Москва и Московская область</h2>
          <div className="content-flow">
            <p>
              Диспетчер проверит доступность техники по адресу подачи и уточнит
              условия подъезда.
            </p>
            <Link className="text-link" href="/order">
              Оформить заявку
            </Link>
          </div>
        </div>
      </section>
      <section id="partners" className="section partner-band">
        <div className="wrap split-section">
          <h2>
            Ваша техника.
            <br />
            Наши заказы.
          </h2>
          <div>
            <p>
              СпецХод работает со сторонними владельцами техники. Диспетчер
              подбирает подходящего исполнителя для каждой заявки.
            </p>
            <Link className="text-link" href="/partners">
              Стать исполнителем
            </Link>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap split-section">
          <h2>Частые вопросы</h2>
          <div className="accordion">
            {questions.slice(0, 4).map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
            <Link className="text-link" href="/faq">
              Все вопросы
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
