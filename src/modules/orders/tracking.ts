import "server-only";

import { getDatabase } from "@/lib/db";
import { tokenHash, trackingTokenPattern } from "@/lib/privacy";

import { formatOrderNumber, statusNames } from "./statuses";

export async function publicTracking(token: string) {
  if (!trackingTokenPattern.test(token)) return null;

  const match = await getDatabase().orderTrackingToken.findUnique({
    where: {
      tokenHash: tokenHash(token),
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: {
      order: {
        select: {
          orderNumber: true,
          status: true,
          agreedPriceKopecks: true,
          category: { select: { title: true } },
          history: {
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            select: { status: true, createdAt: true },
          },
        },
      },
    },
  });
  if (!match) return null;

  const { order } = match;
  return {
    number: formatOrderNumber(order.orderNumber),
    category: order.category.title,
    status: statusNames[order.status],
    agreedPriceKopecks: order.agreedPriceKopecks?.toString() ?? null,
    history: order.history.map(({ status, createdAt }) => ({
      status: statusNames[status],
      at: createdAt.toISOString(),
    })),
  };
}

export type PublicTracking = NonNullable<
  Awaited<ReturnType<typeof publicTracking>>
>;
