import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { TrackingPanel } from "@/components/forms/tracking-panel";
import { ApiError } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { trackingTokenPattern } from "@/lib/privacy";
import { publicTracking } from "@/modules/orders/tracking";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Статус заказа",
  robots: { index: false, follow: false },
};

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!trackingTokenPattern.test(token)) notFound();
  const request = new Request("http://localhost/tracking", {
    headers: await headers(),
  });
  try {
    await enforceLimit("tracking-page", requestAddress(request), 120, 60);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 429) throw error;
    return (
      <section className="section">
        <div className="wrap">
          <h1 className="page-title">Слишком много запросов</h1>
          <p className="lead">Попробуй открыть ссылку через минуту.</p>
        </div>
      </section>
    );
  }

  const tracking = await publicTracking(token);
  if (!tracking) notFound();

  return (
    <section className="section">
      <div className="wrap">
        <h1 className="page-title">Заявка {tracking.number}</h1>
        <p className="lead">Статус обновляется автоматически.</p>
        <TrackingPanel token={token} initial={tracking} />
      </div>
    </section>
  );
}
