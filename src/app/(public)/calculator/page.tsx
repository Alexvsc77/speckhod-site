import type { Metadata } from "next";

import { OrderFlow } from "@/components/forms/order-flow";
import { calculationOptions } from "@/modules/pricing/pricing-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Калькулятор стоимости",
  description: "Предварительный расчёт заказа спецтехники.",
};

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [options, query] = await Promise.all([
    calculationOptions(),
    searchParams,
  ]);
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Калькулятор стоимости</h1>
        <p className="lead">
          Укажи параметры задачи. Окончательные условия согласует диспетчер.
        </p>
        <OrderFlow
          options={options}
          mode="calculator"
          preselect={query.category}
        />
      </div>
    </section>
  );
}
