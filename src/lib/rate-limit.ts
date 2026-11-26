import "server-only";

import { isIP } from "node:net";

import { getDatabase } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { requestFingerprint } from "@/lib/privacy";

export function requestAddress(request: Request): string {
  if (process.env.TRUST_PROXY_REAL_IP !== "true") return "anonymous";
  const address = request.headers.get("x-real-ip") ?? "";
  return isIP(address) ? address : "anonymous";
}

export async function enforceLimit(
  scope: string,
  identifier: string,
  maximum: number,
  windowSeconds: number,
): Promise<void> {
  const key = requestFingerprint("rate-limit", `${scope}:${identifier}`);
  const db = getDatabase();
  const windowMilliseconds = windowSeconds * 1000;
  const now = Date.now();
  const window = new Date(
    Math.floor(now / windowMilliseconds) * windowMilliseconds,
  );

  const [row] = await db.$queryRaw<Array<{ hits: number }>>`
    INSERT INTO "RateLimitBucket" ("key", "window", "hits")
    VALUES (${key}, ${window}, 1)
    ON CONFLICT ("key", "window") DO UPDATE
    SET "hits" = LEAST("RateLimitBucket"."hits", ${maximum}) + 1
    RETURNING "hits"
  `;

  if (!row || row.hits > maximum) {
    const retryAfter = Math.ceil(
      (window.getTime() + windowMilliseconds - now) / 1000,
    );
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Слишком много запросов. Попробуй позже.",
      undefined,
      {
        "Retry-After": String(retryAfter),
      },
    );
  }
}
