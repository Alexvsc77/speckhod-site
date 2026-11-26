import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import {
  PrismaClient,
  type PricingModel,
  type Prisma,
} from "../src/generated/prisma/client";
import catalogue from "./public-catalog.json";

const connection = process.env.DATABASE_URL;
if (
  !connection ||
  process.env.ALLOW_DEMO_SEED !== "true" ||
  process.env.NODE_ENV === "production"
)
  throw new Error(
    "Разреши демонстрационное наполнение локальной базы через ALLOW_DEMO_SEED=true.",
  );
const url = new URL(connection);
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
  !["/speckhod_dev", "/speckhod_site_test"].includes(url.pathname)
)
  throw new Error(
    "Демонстрационное наполнение доступно только в локальной базе сайта.",
  );

const db = new PrismaClient({ adapter: new PrismaPg(connection) });
const publishedAt = new Date("2026-11-26T00:00:00.000Z");
try {
  await db.$transaction(async (tx) => {
    await tx.legalDocumentVersion.upsert({
      where: { kind_version: { kind: "PERSONAL_DATA", version: "demo-v1" } },
      update: {},
      create: {
        kind: "PERSONAL_DATA",
        version: "demo-v1",
        isDemo: true,
        text: "Локальное согласие для проверки СпецХода. Используй вымышленные контакты и адреса.",
        publishedAt,
      },
    });
    for (const [sortOrder, item] of catalogue.entries()) {
      const category = await tx.serviceCategory.upsert({
        where: { slug: item.slug },
        update: {},
        create: {
          slug: item.slug,
          title: item.title,
          summary: item.summary,
          pricingModel: item.pricingModel as PricingModel,
          sortOrder,
          isActive: true,
        },
      });
      await tx.service.createMany({
        data: item.services.map(({ slug, title }, index) => ({
          categoryId: category.id,
          slug,
          title,
          sortOrder: index,
          isActive: true,
        })),
        skipDuplicates: true,
      });
      const code = "public-demo-prices";
      const tariff = await tx.tariff.upsert({
        where: { categoryId_code: { categoryId: category.id, code } },
        update: {},
        create: {
          categoryId: category.id,
          code,
          title: "Публичный демонстрационный прайс",
          isActive: true,
        },
      });
      await tx.tariffVersion.upsert({
        where: { tariffId_version: { tariffId: tariff.id, version: 1 } },
        update: {},
        create: {
          tariffId: tariff.id,
          version: 1,
          rules: item.rules as Prisma.InputJsonObject,
          isDemo: true,
          publishedAt,
          effectiveFrom: publishedAt,
        },
      });
    }
  });
} finally {
  await db.$disconnect();
}
