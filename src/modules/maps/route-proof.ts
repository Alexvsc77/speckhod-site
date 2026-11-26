import "server-only";

import { z } from "zod";

import { requestFingerprint, seal, unseal } from "@/lib/privacy";

const scopedProof = "yandex-route-v1";
const timeoutMs = 10 * 60_000;
const schema = z.object({
  addresses: z.string().regex(/^[a-f0-9]{64}$/),
  distanceMeters: z.number().int().positive().max(2_000_000),
  mode: z.enum(["truck", "driving"]),
  expiresAt: z.number().int(),
});
type RouteReading = Pick<z.infer<typeof schema>, "distanceMeters" | "mode">;
type CoordinatesInput = { pickup: string; destination: string };
const normalize = (text: string) =>
  text.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru-RU");

function digest({ pickup, destination }: CoordinatesInput) {
  return requestFingerprint(
    scopedProof,
    JSON.stringify([normalize(pickup), normalize(destination)]),
  );
}

export function issueRouteProof(
  input: CoordinatesInput,
  route: RouteReading,
  now = Date.now(),
): string {
  return seal(
    schema.parse({
      ...route,
      addresses: digest(input),
      expiresAt: now + timeoutMs,
    }),
    scopedProof,
  );
}

export function readRouteProof(
  proof: string | undefined,
  input: { pickup: string; destination?: string },
  now = Date.now(),
): RouteReading | null {
  if (
    !proof ||
    !input.destination ||
    process.env.YANDEX_MAPS_ENABLED !== "true" ||
    process.env.YANDEX_ROUTE_PRICING_ENABLED !== "true"
  )
    return null;
  try {
    const result = schema.parse(unseal(proof, scopedProof));
    if (
      result.expiresAt <= now ||
      result.addresses !==
        digest({ pickup: input.pickup, destination: input.destination })
    )
      return null;
    if (
      result.mode === "driving" &&
      process.env.YANDEX_ALLOW_DRIVING_FALLBACK !== "true"
    )
      return null;
    return { distanceMeters: result.distanceMeters, mode: result.mode };
  } catch {
    return null;
  }
}
