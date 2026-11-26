import type { Metadata } from "next";
import Link from "next/link";

import { OrderFlow } from "@/components/forms/order-flow";
import { visibleConsent } from "@/modules/orders/consent";
import { calculationOptions } from "@/modules/pricing/pricing-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Заказать технику" };

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [options, consent, query] = await Promise.all([
    calculationOptions(),
    visibleConsent(),
    searchParams,
  ]);
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Заказать технику</h1>
        <p className="lead">
          Выбери технику, опиши работу и укажи удобное время подачи.
        </p>
        <OrderFlow
          mode="order"
          preselect={query.category}
          options={options}
          consent={consent}
        />
        <Link className="text-link" href="/order/quick">
          Срочно нужен эвакуатор?
        </Link>
      </div>
    </section>
  );
}
