import "server-only";

import { randomUUID } from "node:crypto";
import type { ZodType } from "zod";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors?: Record<string, string>,
    readonly headers?: HeadersInit,
  ) {
    super(message);
  }
}

export async function readInput<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<T> {
  const type = request.headers.get("content-type")?.split(";")[0]?.trim();
  if (type !== "application/json" || !request.body) {
    throw new ApiError(400, "INVALID_JSON", "Отправь данные в формате JSON.");
  }
  const origin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  const host = request.headers.get("host");
  const configuredOrigin = new URL(
    process.env.PUBLIC_APP_URL ||
      (host ? `${requestUrl.protocol}//${host}` : request.url),
  ).origin;
  if (origin && origin !== configuredOrigin) {
    throw new ApiError(
      403,
      "ORIGIN_DENIED",
      "Запрос должен быть отправлен со страницы СпецХода.",
    );
  }
  const limit = 16 * 1024;
  if (Number(request.headers.get("content-length")) > limit) {
    throw new ApiError(
      413,
      "BODY_TOO_LARGE",
      "Данные запроса слишком большие.",
    );
  }
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const reader = request.body.getReader();
  let body = "";
  let length = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new ApiError(
          413,
          "BODY_TOO_LARGE",
          "Данные запроса слишком большие.",
        );
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      400,
      "INVALID_JSON",
      "Не удалось прочитать данные запроса.",
    );
  } finally {
    reader.releaseLock();
  }

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new ApiError(
      400,
      "INVALID_JSON",
      "Не удалось прочитать данные запроса.",
    );
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    const fields: Record<string, string> = Object.create(null);
    for (const issue of parsed.error.issues) {
      const key = issue.path.map(String).join(".") || "form";
      fields[key] ??= issue.message;
    }
    throw new ApiError(422, "VALIDATION_FAILED", "Проверь поля формы.", fields);
  }
  return parsed.data;
}

export async function handleApi(
  operation: () => Promise<Response>,
): Promise<Response> {
  const requestId = randomUUID();

  try {
    const response = await operation();
    response.headers.set("X-Request-Id", requestId);
    return response;
  } catch (error) {
    const apiError =
      error instanceof ApiError
        ? error
        : new ApiError(
            500,
            "INTERNAL_ERROR",
            "Не удалось обработать запрос. Попробуй ещё раз.",
          );

    if (!(error instanceof ApiError)) {
      console.error(
        JSON.stringify({ event: "api_error", requestId, code: apiError.code }),
      );
    }
    const headers = new Headers(apiError.headers);
    headers.set("Cache-Control", "no-store");
    headers.set("X-Request-Id", requestId);
    return Response.json(
      {
        code: apiError.code,
        message: apiError.message,
        fieldErrors: apiError.fieldErrors,
        requestId,
      },
      { status: apiError.status, headers },
    );
  }
}
