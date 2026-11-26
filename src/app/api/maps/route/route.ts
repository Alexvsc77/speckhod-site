import { handleApi, readInput } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { mapsCapabilities } from "@/modules/maps/capabilities";
import { issueRouteProof } from "@/modules/maps/route-proof";
import { configuredYandex, routeQuery } from "@/modules/maps/yandex";

export async function POST(request: Request) {
  return handleApi(async () => {
    const input = await readInput(request, routeQuery);
    if (mapsCapabilities().route)
      await enforceLimit("maps-route", requestAddress(request), 30, 60);
    const route = await configuredYandex().route(input, request.signal);
    const proof =
      route.status === "estimated" &&
      process.env.YANDEX_ROUTE_PRICING_ENABLED === "true"
        ? issueRouteProof(input, {
            distanceMeters: route.distanceMeters,
            mode: route.mode,
          })
        : undefined;
    return Response.json(
      { data: { ...route, proof } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  });
}
