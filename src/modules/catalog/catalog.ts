import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { getDatabase } from "@/lib/db";

const publicCategory = {
  slug: true,
  title: true,
  summary: true,
  services: {
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
    select: { slug: true, title: true },
  },
} satisfies Prisma.ServiceCategorySelect;

export async function listPublicCategories() {
  return getDatabase().serviceCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
    select: publicCategory,
  });
}

export async function getPublicCategory(slug: string) {
  return getDatabase().serviceCategory.findUnique({
    where: { slug, isActive: true },
    select: publicCategory,
  });
}
