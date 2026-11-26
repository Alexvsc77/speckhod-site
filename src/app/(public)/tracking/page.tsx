import type { Metadata } from "next";

import { TrackingSearch } from "@/components/forms/tracking-panel";

export const metadata: Metadata = {
  title: "Статус заявки",
  robots: { index: false, follow: false },
};

export default function TrackingPage() {
  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Статус заявки</h1>
        <p className="lead">
          Открой защищённую ссылку, которую получил после оформления.
        </p>
        <TrackingSearch />
      </div>
    </section>
  );
}
