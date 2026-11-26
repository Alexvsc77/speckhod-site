import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";

import { CopyTrackingLink } from "@/components/forms/tracking-panel";
import {
  idempotencySchema,
  readReceipt,
  receiptCookieName,
  type OrderReceipt,
} from "@/modules/orders/order-service";
import { formatKopecks } from "@/modules/orders/statuses";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Подтверждение заявки",
  robots: { index: false, follow: false },
};

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ receipt?: string }>;
}) {
  const query = await searchParams;
  const key = idempotencySchema.safeParse(query.receipt);
  const sessionCookies = await cookies();
  let receipt: OrderReceipt | undefined;
  if (key.success) {
    const value = sessionCookies.get(receiptCookieName(key.data))?.value;
    if (value) {
      try {
        receipt = readReceipt(value, key.data);
      } catch {
        receipt = undefined;
      }
    }
  }

  return (
    <section className="section">
      <div className="wrap">
        {receipt ? (
          <>
            <h1 className="page-title">Заявка принята</h1>
            <p className="lead">
              {receipt.category} · {receipt.number}
            </p>
            <div className="content-flow reading-width">
              {receipt.demo && (
                <p className="notice">Заявка создана в локальном режиме.</p>
              )}
              <p>
                {receipt.estimatedPriceKopecks === null
                  ? "Стоимость уточнит диспетчер."
                  : `Предварительная стоимость ${formatKopecks(receipt.estimatedPriceKopecks)}.`}
              </p>
              <p>
                Диспетчер проверит детали заявки и согласует окончательную
                стоимость. Сохрани ссылку, чтобы следить за статусом.
              </p>
              <div className="form-actions">
                <a
                  className="button button-primary"
                  href={receipt.trackingPath}
                >
                  Отслеживать заявку
                </a>
                <CopyTrackingLink path={receipt.trackingPath} />
              </div>
            </div>
          </>
        ) : (
          <>
            <h1 className="page-title">Квитанция недоступна</h1>
            <p className="lead">
              Если у тебя есть ссылка отслеживания, по ней можно посмотреть
              статус заявки.
            </p>
            <Link className="button button-primary" href="/tracking">
              Проверить статус
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
