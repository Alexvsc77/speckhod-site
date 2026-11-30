const pagesOrigin = "https://alexvsc77.github.io";
const maximumBodyBytes = 512;
const uuidV4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const scenarios = new Set(["tow_car", "cargo_crane"]);

function headers(allowOrigin: boolean) {
  const values = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
  });
  if (allowOrigin) {
    values.set("Access-Control-Allow-Origin", pagesOrigin);
    values.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    values.set(
      "Access-Control-Allow-Headers",
      "authorization, apikey, content-type",
    );
    values.set("Access-Control-Max-Age", "120");
  }
  return values;
}

function reply(
  body: Record<string, unknown>,
  status: number,
  allowOrigin = true,
) {
  return Response.json(body, { status, headers: headers(allowOrigin) });
}

async function readRequest(request: Request) {
  if (
    !request.body ||
    Number(request.headers.get("Content-Length")) > maximumBodyBytes
  ) {
    return null;
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBodyBytes) return null;
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const data: unknown = JSON.parse(body);
    if (!data || typeof data !== "object" || Object.keys(data).length !== 2) {
      return null;
    }
    const input = data as Record<string, unknown>;
    if (
      typeof input.requestId !== "string" ||
      !uuidV4.test(input.requestId) ||
      typeof input.scenario !== "string" ||
      !scenarios.has(input.scenario)
    )
      return null;
    return {
      requestId: input.requestId.toLowerCase(),
      scenario: input.scenario,
    };
  } catch {
    return null;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

function backendAuth(): Record<string, string> {
  const configured = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (configured) {
    const keys: unknown = JSON.parse(configured);
    if (
      keys &&
      typeof keys === "object" &&
      "default" in keys &&
      typeof keys.default === "string" &&
      keys.default.startsWith("sb_secret_")
    ) {
      return { apikey: keys.default };
    }
  }
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return { apikey: legacy, Authorization: "Bearer " + legacy };
  throw new Error("Missing database credentials");
}

Deno.serve(async (request: Request) => {
  if (request.headers.get("Origin") !== pagesOrigin) {
    return reply({ error: "origin_not_allowed" }, 403, false);
  }
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: headers(true) });
  if (request.method !== "POST")
    return reply({ error: "method_not_allowed" }, 405);
  const mediaType = request.headers
    .get("Content-Type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (mediaType !== "application/json")
    return reply({ error: "unsupported_media_type" }, 415);
  const input = await readRequest(request);
  if (!input) return reply({ error: "invalid_scenario" }, 400);

  try {
    const base = Deno.env.get("SUPABASE_URL");
    if (!base) throw new Error("Missing project URL");
    const endpoint = new URL("/rest/v1/rpc/speckhod_submit_excel_demo", base);
    const stored = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(6_000),
      headers: { ...backendAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({
        p_request_id: input.requestId,
        p_demo_case: input.scenario,
      }),
    });
    if (!stored.ok) return reply({ error: "storage_unavailable" }, 503);
    const result = await stored.json();

    if (result.state === "accepted" || result.state === "replayed") {
      if (result.id !== input.requestId)
        return reply({ error: "storage_unavailable" }, 503);
      return reply(
        { id: result.id, replayed: result.state === "replayed" },
        result.state === "accepted" ? 201 : 200,
      );
    }
    if (result.state === "busy") return reply({ error: "try_later" }, 429);
    if (result.state === "conflict")
      return reply({ error: "request_conflict" }, 409);
    if (result.state === "full") return reply({ error: "demo_full" }, 409);
    return reply({ error: "invalid_scenario" }, 400);
  } catch {
    return reply({ error: "storage_unavailable" }, 503);
  }
});
