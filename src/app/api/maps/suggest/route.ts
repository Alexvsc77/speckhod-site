import { ApiError, handleApi, readInput } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { mapsCapabilities } from "@/modules/maps/capabilities";
import { configuredYandex, suggestQuery } from "@/modules/maps/yandex";

async function send(request: Request, q: string) {
  if (mapsCapabilities().suggest)
    await enforceLimit("maps-suggest", requestAddress(request), 90, 60);
  return Response.json(
    { data: await configuredYandex().suggest(q, request.signal) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(request: Request) {
  return handleApi(async () => {
    const parsed = suggestQuery.safeParse({
      q: new URL(request.url).searchParams.get("q"),
    });
    if (!parsed.success)
      throw new ApiError(
        422,
        "MAP_QUERY_INVALID",
        "Введи от 3 до 130 символов.",
      );
    return send(request, parsed.data.q);
  });
}

// The site sends address text in the body so it does not appear in access URLs.
export async function POST(request: Request) {
  return handleApi(async () =>
    send(request, (await readInput(request, suggestQuery)).q),
  );
}
