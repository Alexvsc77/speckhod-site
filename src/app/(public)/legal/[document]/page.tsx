import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const documents = {
  privacy: {
    title: "Политика конфиденциальности",
    body: "В рабочем проекте заявки содержат контактные данные, адреса и сведения о задаче. Окончательная политика должна описывать владельца сервиса, основания и цели обработки, сроки хранения, порядок обращения и условия передачи данных исполнителю.",
  },
  terms: {
    title: "Условия использования",
    body: "Диспетчер СпецХода организует связь с исполнителем. Принятие заявки, согласование окончательной стоимости и оплата работы исполнителю относятся к разным этапам заказа. Условия ответственности и отмены подлежат утверждению.",
  },
  consent: {
    title: "Согласие на обработку данных",
    body: "В тексте для публикации должны быть определены оператор, цели обработки, состав данных, сроки действия согласия и порядок отзыва. Публичный сбор заявок зависит от утверждения действующей версии согласия.",
  },
  "partner-terms": {
    title: "Условия для исполнителей",
    body: "До подключения партнёров нужно утвердить порядок назначения заказов, подтверждения выполнения, проверки документов, начисления комиссии, выплаты и урегулирования споров.",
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
          <p className="notice">Проект документа до юридической проверки.</p>
          <p>{content.body}</p>
        </div>
      </div>
    </section>
  );
}
