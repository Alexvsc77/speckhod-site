import type { Metadata } from "next";
import Link from "next/link";

import { LeadForm } from "@/components/forms/lead-form";
import { visibleConsent } from "@/modules/orders/consent";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Стать исполнителем",
  description: "Заявка для владельцев спецтехники Москвы и Московской области.",
};

export default async function PartnersPage() {
  return (
    <section className="section">
      <div className="wrap split-section">
        <div className="content-flow">
          <h1 className="page-title">Ваша техника. Наши заказы.</h1>
          <p className="lead">
            Работаешь в Москве или области? Расскажи о своей технике и работах,
            которые выполняешь.
          </p>
          <p>
            Диспетчер связывается с подходящими исполнителями под конкретную
            задачу. Цена и условия согласовываются до начала работ.
          </p>
          <Link className="text-link" href="/legal/partner-terms">
            Условия для исполнителей
          </Link>
        </div>
        <LeadForm kind="partner" consent={await visibleConsent()} />
      </div>
    </section>
  );
}
