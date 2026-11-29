import { permanentRedirect } from "next/navigation";

import { readCampaign } from "@/modules/orders/attribution-shared";

export default async function LegacyBookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const target = new URLSearchParams();
  if (typeof query.category === "string" && query.category)
    target.set("category", query.category);

  const campaign = readCampaign((key) => query[key]);
  for (const [key, value] of Object.entries(campaign ?? {}))
    target.set(key, value);

  permanentRedirect(target.size ? `/order?${target}` : "/order");
}
