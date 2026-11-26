import { NextResponse } from "next/server";

import { ApiError, handleApi, readInput } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { orderInputSchema } from "@/modules/orders/order-input";
import {
  createReceiptCookie,
  findOrderReplay,
  idempotencySchema,
  orderFingerprint,
  receiptCookieName,
  receiptLifetimeSeconds,
  submitOrder,
} from "@/modules/orders/order-service";

export async function POST(request: Request): Promise<Response> {
  return handleApi(async () => {
    if (process.env.PUBLIC_REQUESTS_ENABLED !== "true") {
      throw new ApiError(
        503,
        "REQUESTS_DISABLED",
        "Приём заявок сейчас недоступен.",
      );
    }
    const key = idempotencySchema.safeParse(
      request.headers.get("idempotency-key"),
    );
    if (!key.success)
      throw new ApiError(
        400,
        "IDEMPOTENCY_REQUIRED",
        "Для отправки заявки требуется ключ запроса.",
      );
    const input = await readInput(request, orderInputSchema);
    await enforceLimit("order-address", requestAddress(request), 120, 60);
    const fingerprint = orderFingerprint(input);
    const previous = await findOrderReplay(key.data, fingerprint);
    if (!previous) await enforceLimit("order-phone", input.phone, 12, 300);

    const result = previous
      ? { receipt: previous, replayed: true }
      : await submitOrder(input, key.data, fingerprint);
    const response = NextResponse.json(
      {
        data: {
          ...result.receipt,
          successPath: `/order/success?receipt=${key.data}`,
        },
      },
      {
        status: result.replayed ? 200 : 201,
        headers: { "Cache-Control": "no-store" },
      },
    );
    response.cookies.set(
      receiptCookieName(key.data),
      createReceiptCookie(result.receipt, key.data),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/order/success",
        maxAge: receiptLifetimeSeconds,
      },
    );

    return response;
  });
}
