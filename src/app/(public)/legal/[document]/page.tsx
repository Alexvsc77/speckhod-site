import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

const documents = {
  privacy: {
    title: "Политика конфиденциальности",
    body: "Сейчас формы доступны в режиме проверки. Вводи только вымышленные контакты и адреса из подсказок в форме. Проверочные записи хранятся в Supabase и появляются в локальной книге Excel владельца проекта.",
  },
  terms: {
    title: "Условия использования",
    body: "Диспетчер СпецХода организует связь с исполнителем. Принятие заявки, согласование окончательной стоимости и оплата работы исполнителю относятся к разным этапам заказа. Условия ответственности и отмены подлежат утверждению.",
  },
  consent: {
    title: "Согласие на обработку данных",
    body: "Отметка в проверочной форме подтверждает отправку вымышленных данных в тестовый реестр. Подача формы в этом режиме не оформляет вызов техники и не создаёт заказ у исполнителя.",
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
          <p className="notice">
            {document === "privacy" || document === "consent"
              ? "Условия проверки форм"
              : "Проект документа до юридической проверки."}
          </p>
          <p>{content.body}</p>
        </div>
      </div>
    </section>
  );
}
