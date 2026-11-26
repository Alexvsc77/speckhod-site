import "server-only";

import { acquisitionChannel } from "./attribution";

import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/lib/db";
import { ApiError } from "@/lib/http";
import {
  makeTrackingToken,
  requestFingerprint,
  seal,
  tokenHash,
  unseal,
} from "@/lib/privacy";
import { readRouteProof } from "@/modules/maps/route-proof";
import { writeAudit } from "@/modules/audit/audit";
import { priceForCategory } from "@/modules/pricing/pricing-service";

import { requireConsent } from "./consent";
import type { OrderInput, StaffOrderInput } from "./order-input";
import { formatOrderNumber } from "./statuses";

const resultTtl = 30 * 60 * 1000;
const tokenTtl = 30 * 24 * 60 * 60 * 1000;
const receiptSchema = z.object({
  number: z.string(),
  category: z.string(),
  estimatedPriceKopecks: z.string().nullable(),
  trackingPath: z.string(),
  demo: z.boolean(),
});

export type OrderReceipt = z.infer<typeof receiptSchema>;
export const idempotencySchema = z.uuid();
export const receiptLifetimeSeconds = resultTtl / 1000;

export function receiptCookieName(key: string): string {
  return `speckhod-receipt-${key}`;
}

const cookieSchema = z.object({
  receipt: receiptSchema,
  expiresAt: z.number().int(),
});

export function createReceiptCookie(
  receipt: OrderReceipt,
  key: string,
): string {
  return seal({ receipt, expiresAt: Date.now() + resultTtl }, `cookie:${key}`);
}

export function readReceipt(value: string, key: string): OrderReceipt {
  const { receipt, expiresAt } = cookieSchema.parse(
    unseal(value, `cookie:${key}`),
  );
  if (expiresAt <= Date.now()) throw new Error("Receipt expired");
  return receipt;
}

export async function findOrderReplay(key: string, fingerprint: string) {
  const previous = await getDatabase().idempotencyKey.findUnique({
    where: { key },
  });
  if (!previous) return null;

  if (previous.requestHash !== fingerprint) {
    throw new ApiError(
      409,
      "IDEMPOTENCY_CONFLICT",
      "Этот ключ уже использован с другими данными.",
    );
  }
  if (!previous.encryptedResult || previous.resultExpiresAt <= new Date()) {
    throw new ApiError(
      409,
      "RECEIPT_EXPIRED",
      "Заявка уже сохранена. Используй сохранённую ссылку отслеживания.",
    );
  }

  return receiptSchema.parse(unseal(previous.encryptedResult, `replay:${key}`));
}

export function orderFingerprint(
  input: OrderInput | StaffOrderInput,
  actorId?: string,
): string {
  const fields = { ...input };
  if ("attribution" in fields) delete fields.attribution;
  return requestFingerprint(
    actorId ? `staff-order:${actorId}` : "order",
    JSON.stringify(fields),
  );
}

export async function submitOrder(
  input: OrderInput | StaffOrderInput,
  key: string,
  fingerprint: string,
  actorId?: string,
) {
  if ((input.source === "STAFF") !== Boolean(actorId)) {
    throw new ApiError(
      403,
      "ACTOR_REQUIRED",
      "Создание заявки сотрудником требует авторизации.",
    );
  }
  const db = getDatabase();
  const now = new Date();
  const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : null;

  const existing = await findOrderReplay(key, fingerprint);
  if (existing) return { receipt: existing, replayed: true };
  if (scheduledAt && scheduledAt.getTime() <= now.getTime()) {
    throw new ApiError(
      422,
      "PAST_SCHEDULE",
      "Время подачи должно быть в будущем.",
      {
        scheduledAt: "Выбери будущую дату и время.",
      },
    );
  }

  try {
    const receipt = await db.$transaction(async (tx) => {
      await tx.idempotencyKey.create({
        data: {
          key,
          requestHash: fingerprint,
          resultExpiresAt: new Date(now.getTime() + resultTtl),
        },
      });
      const consent = await requireConsent(input.consentVersion, tx);
      const route = readRouteProof(input.routeProof, input, now.getTime());
      const price = await priceForCategory(
        {
          categorySlug: input.categorySlug,
          details: input.details,
          distanceMeters: route?.distanceMeters,
        },
        tx,
      );
      if (!price)
        throw new ApiError(404, "CATEGORY_NOT_FOUND", "Категория недоступна.");
      if (price.kindMismatch)
        throw new ApiError(
          422,
          "CATEGORY_FIELDS_MISMATCH",
          "Параметры не подходят к выбранной категории.",
        );

      const service = input.serviceSlug
        ? await tx.service.findUnique({
            where: {
              categoryId_slug: {
                categoryId: price.category.id,
                slug: input.serviceSlug,
              },
              isActive: true,
            },
            select: { id: true },
          })
        : null;
      if (input.serviceSlug && !service)
        throw new ApiError(
          422,
          "SERVICE_NOT_FOUND",
          "Эта услуга сейчас недоступна.",
        );

      const customer = await tx.customer.upsert({
        where: { phone: input.phone },
        create: { phone: input.phone, name: input.name },
        update: { phone: input.phone },
        select: { id: true },
      });
      const trackingToken = makeTrackingToken();
      const result = price.result;
      const total =
        result.status === "estimated" ? BigInt(result.totalKopecks) : null;
      const order = await tx.order.create({
        data: {
          categoryId: price.category.id,
          serviceId: service?.id,
          customerId: customer.id,
          dispatcherId: actorId,
          customerName: input.name,
          source: input.source,
          acquisitionChannel:
            input.source === "STAFF"
              ? "STAFF"
              : acquisitionChannel(input.attribution),
          campaign:
            input.source === "STAFF" ? undefined : input.attribution?.campaign,
          scheduledAt,
          isUrgent: input.isUrgent,
          region: input.region,
          comment: input.comment,
          estimatedPriceKopecks: total,
          details: { create: { parameters: input.details } },
          addresses: {
            create: [
              { kind: "PICKUP", address: input.pickup },
              ...(input.destination
                ? [{ kind: "DESTINATION" as const, address: input.destination }]
                : []),
            ],
          },
          history: { create: { status: "NEW", actorId } },
          consents: {
            create: { legalDocumentId: consent.id, purpose: "ORDER" },
          },
          trackingTokens: {
            create: {
              tokenHash: tokenHash(trackingToken),
              expiresAt: new Date(now.getTime() + tokenTtl),
            },
          },
          priceSnapshots: {
            create: {
              tariffVersionId: price.tariff?.id,
              totalKopecks: total,
              inputs: {
                ...input.details,
                ...(route
                  ? { routeSource: "yandex", routeMode: route.mode }
                  : {}),
              },
              breakdown: result,
            },
          },
        },
        select: { id: true, orderNumber: true },
      });

      if (actorId)
        await writeAudit(tx, {
          actorId,
          action: "ORDER_CREATED",
          entity: "order",
          entityId: order.id,
        });
      const number = formatOrderNumber(order.orderNumber);
      await tx.outboxEvent.create({
        data: {
          type: "ORDER_CREATED",
          aggregateId: order.id,
          payload: {
            number,
            category: price.category.title,
            urgent: input.isUrgent,
          },
        },
      });

      const responseData: OrderReceipt = {
        number,
        category: price.category.title,
        estimatedPriceKopecks: total?.toString() ?? null,
        trackingPath: `/tracking/${trackingToken}`,
        demo: consent.isDemo,
      };

      await tx.idempotencyKey.update({
        where: { key },
        data: { encryptedResult: seal(responseData, `replay:${key}`) },
      });
      return responseData;
    });
    return { receipt, replayed: false };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const replay = await findOrderReplay(key, fingerprint);
      if (replay) return { receipt: replay, replayed: true };
    }
    throw error;
  }
}
