import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const documents = {
  privacy: {
    title: "Политика конфиденциальности",
    body: "СпецХод использует имя, телефон, адреса и другие сведения из формы для рассмотрения заявки и связи с отправителем. Заявки хранятся в закрытом реестре, к которому имеет доступ владелец сервиса. Вопросы по обработке данных можно направить на почту, указанную в разделе «Контакты».",
  },
  terms: {
    title: "Условия использования",
    body: "После отправки заявки сайт показывает её номер и ссылку для отслеживания. Диспетчер уточняет детали заказа и согласовывает стоимость и время подачи отдельно. Выезд техники требует подтверждения.",
  },
  consent: {
    title: "Согласие на обработку данных",
    body: "Отмечая согласие в форме, я соглашаюсь на обработку указанных в ней данных для рассмотрения моей заявки и связи со мной. Отозвать согласие можно по почте, указанной в разделе «Контакты».",
  },
  "partner-terms": {
    title: "Условия для исполнителей",
    body: "Исполнитель может оставить контакты и сведения о технике в разделе «Партнёрам». Назначение заказов, порядок расчётов и другие условия сотрудничества стороны согласовывают отдельно.",
  },
} as const;

type Props = { params: Promise<{ document: string }> };

function getDocument(slug: string) {
  if (!Object.hasOwn(documents, slug)) notFound();
  return documents[slug as keyof typeof documents];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { document } = await params;
  return {
    title: getDocument(document).title,
    robots: { index: false, follow: false },
  };
}

export default async function LegalPage({ params }: Props) {
  const { document } = await params;
  const content = getDocument(document);

  return (
    <section className="section">
      <div className="wrap">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-current="page">Документы</span>
        </nav>
        <h1 className="page-title">{content.title}</h1>
        <div className="content-flow reading-width">
          <p>{content.body}</p>
        </div>
      </div>
    </section>
  );
}
