import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/lib/db";
import type { CalculationInput } from "@/modules/orders/order-input";

import { calculatePrice, publicRateCard, type PriceResult } from "./price";

export function usesDemoData() {
  if (process.env.ALLOW_DEMO_DATA !== "true") return false;
  const url = process.env.DATABASE_URL;
  const dbHost = url && new URL(url).hostname;
  return (
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(dbHost || "")
  );
}

export async function priceForCategory(
  input: CalculationInput,
  db: Prisma.TransactionClient = getDatabase(),
) {
  const category = await db.serviceCategory.findUnique({
    where: { slug: input.categorySlug, isActive: true },
    select: { id: true, title: true, pricingModel: true },
  });

  if (!category) return null;
  if (category.pricingModel !== input.details.kind)
    return { category, kindMismatch: true as const };
  const tariff = await activeTariff(db, category.id, new Date());
  const result: PriceResult = tariff
    ? calculatePrice(input.details, tariff.rules, input.distanceMeters)
    : { status: "manual", reason: "Стоимость уточнит диспетчер." };
  return { category, tariff, result, kindMismatch: false as const };
}

function activeTariff(
  db: Prisma.TransactionClient,
  categoryId: string,
  now: Date,
) {
  return db.tariffVersion.findFirst({
    where: {
      tariff: { categoryId, isActive: true },
      publishedAt: { lte: now },
      effectiveFrom: { lte: now },
      ...(usesDemoData() ? {} : { isDemo: false }),
    },
    orderBy: [
      { isDemo: "asc" },
      { effectiveFrom: "desc" },
      { publishedAt: "desc" },
      { id: "asc" },
    ],
    select: { id: true, rules: true, isDemo: true },
  });
}

export async function calculationOptions() {
  const db = getDatabase();
  const now = new Date();
  const categories = await db.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      pricingModel: true,
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
        select: { slug: true, title: true },
      },
    },
  });
  return Promise.all(
    categories.map(async ({ id, ...category }) => {
      const tariff = await activeTariff(db, id, now);
      return { ...category, rateCard: publicRateCard(tariff?.rules) };
    }),
  );
}

export type CalculationOption = Awaited<
  ReturnType<typeof calculationOptions>
>[number];
