import type { Metadata } from "next";

import { OrderFlow } from "@/components/forms/order-flow";
import { visibleConsent } from "@/modules/orders/consent";
import { calculationOptions } from "@/modules/pricing/pricing-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Срочный вызов эвакуатора" };

export default async function QuickOrderPage() {
  const [options, consent] = await Promise.all([
    calculationOptions(),
    visibleConsent(),
  ]);
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Срочный вызов эвакуатора</h1>
        <p className="lead">
          Укажи, где находится автомобиль и как с тобой связаться. Диспетчер
          уточнит маршрут, цену и время подачи.
        </p>
        <OrderFlow
          mode="quick"
          options={options.filter(({ slug }) => slug === "tow-truck")}
          consent={consent}
        />
      </div>
    </section>
  );
}
