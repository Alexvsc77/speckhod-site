import "server-only";

import { z } from "zod";

export const addressText = z.string().trim().min(5).max(300);
export const suggestQuery = z
  .object({ q: z.string().trim().min(3).max(130) })
  .strict();
export const routeQuery = z
  .object({ pickup: addressText, destination: addressText })
  .strict();

const endpoints = {
  suggest: "https://suggest-maps.yandex.ru/v1/suggest",
  geocode: "https://geocode-maps.yandex.ru/v1/",
  route: "https://api.routing.yandex.net/v2/route",
  preview: "https://static-maps.yandex.ru/v1",
};
const suggestSchema = z.object({
  results: z
    .array(
      z.object({
        title: z.object({ text: z.string().max(300) }),
        subtitle: z.object({ text: z.string().max(300) }).optional(),
        address: z
          .object({ formatted_address: z.string().max(300) })
          .optional(),
      }),
    )
    .max(10)
    .default([]),
});
const geocodeSchema = z.object({
  response: z.object({
    GeoObjectCollection: z.object({
      featureMember: z
        .array(
          z.object({
            GeoObject: z.object({
              Point: z.object({ pos: z.string() }),
              metaDataProperty: z.object({
                GeocoderMetaData: z.object({
                  kind: z.string(),
                  precision: z.string(),
                }),
              }),
            }),
          }),
        )
        .max(5),
    }),
  }),
});
const routeSchema = z.object({
  route: z.object({
    legs: z
      .array(
        z.object({
          status: z.literal("OK"),
          steps: z
            .array(
              z.object({
                length: z.number().finite().nonnegative(),
                polyline: z.unknown().optional(),
              }),
            )
            .min(1)
            .max(10000),
        }),
      )
      .min(1)
      .max(10),
  }),
});

const manual = {
  status: "manual",
  message: "Маршрут уточнит диспетчер. Укажи адреса вручную.",
} as const;

const mapPoint = z.tuple([
  z.number().min(-90).max(90),
  z.number().min(-180).max(180),
]);
const stepPolyline = z.object({ points: z.array(mapPoint).min(2).max(5000) });
type MapPoint = z.infer<typeof mapPoint>;
type Endpoint = keyof typeof endpoints;
const maxPreviewSize = 400 * 1024;

function staticCoordinates([latitude, longitude]: MapPoint) {
  return `${longitude.toFixed(6)},${latitude.toFixed(6)}`;
}
export type RouteMode = "truck" | "driving";
export type RouteEstimate =
  | typeof manual
  | {
      status: "estimated";
      distanceMeters: number;
      mode: RouteMode;
      preview?: string;
    };

export class YandexMaps {
  constructor(
    private readonly keys: Partial<Record<Endpoint, string>>,
    private readonly allowCarFallback = false,
    private readonly transport: typeof fetch = fetch,
    private readonly urls: Record<Endpoint, string> = endpoints,
  ) {}

  private async request(
    endpoint: Endpoint,
    query: Record<string, string>,
    signal?: AbortSignal,
  ): Promise<Response> {
    const key = this.keys[endpoint];
    if (!key) throw new Error("MAPS_KEY_UNAVAILABLE");
    const url = new URL(this.urls[endpoint]);
    url.search = new URLSearchParams({ apikey: key, ...query }).toString();
    const timeout = AbortSignal.timeout(3000);
    const response = await this.transport(url, {
      method: "GET",
      cache: "no-store",
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new Error("MAPS_PROVIDER_UNAVAILABLE");
    return response;
  }

  private async load(
    endpoint: Exclude<Endpoint, "preview">,
    query: Record<string, string>,
    signal?: AbortSignal,
  ) {
    return (
      await this.request(endpoint, query, signal)
    ).json() as Promise<unknown>;
  }

  private async mapPreview(
    stops: [MapPoint, MapPoint],
    polylines: unknown[],
    signal?: AbortSignal,
  ) {
    if (!this.keys.preview || signal?.aborted) return undefined;
    try {
      const points: MapPoint[] = [];
      for (const line of polylines) {
        const parsed = stepPolyline.safeParse(line);
        if (
          !parsed.success ||
          points.length + parsed.data.points.length > 50_000
        )
          return undefined;
        points.push(...parsed.data.points);
      }
      if (points.length < 2) return undefined;
      const length = Math.min(points.length, 80);
      const sampled = Array.from({ length }, (_, index) =>
        staticCoordinates(
          points[Math.round(((points.length - 1) * index) / (length - 1))],
        ),
      );
      const response = await this.request(
        "preview",
        {
          size: "600,320",
          lang: "ru_RU",
          pt: `${staticCoordinates(stops[0])},pm2am~${staticCoordinates(stops[1])},pm2bm`,
          pl: `c:244CCBFF,w:5,${sampled.join(",")}`,
        },
        signal,
      );
      const contentType = response.headers.get("content-type")?.split(";")[0];
      if (
        !response.body ||
        contentType !== "image/png" ||
        Number(response.headers.get("content-length")) > maxPreviewSize
      ) {
        await response.body?.cancel().catch(() => undefined);
        return undefined;
      }
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > maxPreviewSize) {
            await reader.cancel();
            return undefined;
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      const bytes = Buffer.concat(chunks);
      if (
        !bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      )
        return undefined;
      return `data:image/png;base64,${bytes.toString("base64")}`;
    } catch {
      return undefined;
    }
  }

  async suggest(q: string, signal?: AbortSignal) {
    if (!this.keys.suggest)
      return { status: "manual" as const, suggestions: [] };
    try {
      const payload = await this.load(
        "suggest",
        {
          text: q,
          lang: "ru",
          results: "5",
          highlight: "0",
          ll: "37.62,55.75",
          spn: "5.5,4",
          strict_bounds: "1",
          countries: "ru",
          types: "house,street,locality",
          print_address: "1",
        },
        signal,
      );
      const { results } = suggestSchema.parse(payload);
      const suggestions = [
        ...new Set(
          results.flatMap((item) => {
            const full =
              item.address?.formatted_address ??
              [item.title.text, item.subtitle?.text].filter(Boolean).join(", ");
            return full.trim().length >= 5 && full.length <= 300
              ? [full.trim()]
              : [];
          }),
        ),
      ];
      return { status: "available" as const, suggestions };
    } catch {
      return { status: "manual" as const, suggestions: [] };
    }
  }

  private async point(address: string, signal?: AbortSignal) {
    const response = await this.load(
      "geocode",
      {
        geocode: address,
        format: "json",
        lang: "ru_RU",
        results: "1",
        ll: "37.62,55.75",
        spn: "5.5,4",
        rspn: "1",
      },
      signal,
    );
    const object =
      geocodeSchema.parse(response).response.GeoObjectCollection
        .featureMember[0]?.GeoObject;
    const metadata = object?.metaDataProperty.GeocoderMetaData;
    if (
      !object ||
      metadata?.kind !== "house" ||
      !["exact", "number"].includes(metadata.precision)
    )
      return null;
    const [lon, lat, extra] = object.Point.pos.trim().split(/\s+/);
    const longitude = Number(lon);
    const latitude = Number(lat);
    if (
      extra ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      latitude < 54 ||
      latitude > 57.2 ||
      longitude < 34.5 ||
      longitude > 41
    )
      return null;
    return [latitude, longitude] satisfies MapPoint;
  }

  private async travel(
    stops: [MapPoint, MapPoint],
    mode: RouteMode,
    signal?: AbortSignal,
  ) {
    const waypoints = stops.map(([lat, lon]) => `${lat},${lon}`).join("|");
    const response = await this.load(
      "route",
      { waypoints, mode, traffic: "disabled" },
      signal,
    );
    const { route } = routeSchema.parse(response);
    const meters = Math.round(
      route.legs.reduce(
        (total, leg) =>
          total + leg.steps.reduce((part, step) => part + step.length, 0),
        0,
      ),
    );
    if (!Number.isSafeInteger(meters) || meters <= 0 || meters > 2_000_000)
      throw new Error("MAPS_ROUTE_INVALID");
    const preview = this.keys.preview
      ? await this.mapPreview(
          stops,
          route.legs.flatMap(({ steps }) =>
            steps.map(({ polyline }) => polyline),
          ),
          signal,
        )
      : undefined;
    return {
      status: "estimated" as const,
      distanceMeters: meters,
      mode,
      ...(preview && { preview }),
    };
  }

  async route(
    input: z.infer<typeof routeQuery>,
    signal?: AbortSignal,
  ): Promise<RouteEstimate> {
    if (!this.keys.geocode || !this.keys.route) return manual;
    try {
      const [from, to] = await Promise.all([
        this.point(input.pickup, signal),
        this.point(input.destination, signal),
      ]);
      if (!from || !to || (from[0] === to[0] && from[1] === to[1]))
        return manual;
      try {
        return await this.travel([from, to], "truck", signal);
      } catch (error) {
        if (!this.allowCarFallback || signal?.aborted) throw error;
        return await this.travel([from, to], "driving", signal);
      }
    } catch {
      return manual;
    }
  }
}

export function configuredYandex(): YandexMaps {
  const enabled = process.env.YANDEX_MAPS_ENABLED === "true";
  return new YandexMaps(
    enabled
      ? {
          suggest: process.env.YANDEX_SUGGEST_KEY,
          geocode: process.env.YANDEX_GEOCODER_KEY,
          route: process.env.YANDEX_ROUTER_KEY,
          preview: process.env.YANDEX_STATIC_MAPS_KEY,
        }
      : {},
    process.env.YANDEX_ALLOW_DRIVING_FALLBACK === "true",
  );
}
