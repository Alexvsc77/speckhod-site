import catalog from "../../../prisma/public-catalog.json";
import {
  contactInputSchema,
  orderInputSchema,
  partnerInputSchema,
} from "../../../src/modules/orders/order-input";
import { publicRateCard } from "../../../src/modules/pricing/price";

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): void;
};

const pagesOrigin = "https://alexvsc77.github.io";
const previewVersion = "preview-2026-12-03";
const fixture = {
  name: "Тестовый клиент",
  phone: "+12025550134",
  pickup: "Тестовая улица, 1",
  destination: "Тестовый проезд, 2",
  text: "Тестовая заявка",
};
const consent = {
  version: previewVersion,
  isDemo: true,
  text:
    `Данные для проверки: имя «${fixture.name}», телефон ${fixture.phone}, ` +
    `адрес подачи «${fixture.pickup}», адрес назначения «${fixture.destination}». ` +
    `Для описания, обращения или названия техники введи «${fixture.text}». ` +
    "Проверочная запись попадёт в Excel. Вызов техники не оформляется.",
};
const options = catalog.map(
  ({ slug, title, pricingModel, services, rules }) => ({
    slug,
    title,
    pricingModel,
    services,
    rateCard: publicRateCard(rules),
  }),
);
const uuidPattern =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const regions = new Set(["Москва", "Московская область"]);
const freeDetailFields = new Set([
  "vehicleMake",
  "vehicleModel",
  "cargo",
  "material",
  "work",
  "access",
  "ground",
  "machine",
  "equipment",
]);
const maximumBodyBytes = 8 * 1024;
const excelPageSize = 250;
const encoder = new TextEncoder();

class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function json(data: unknown, status = 200, cors = false) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      Vary: "Origin",
      ...(cors && { "Access-Control-Allow-Origin": pagesOrigin }),
    },
  });
}

function fail(status: number, message: string): never {
  throw new RequestError(status, message);
}

function databaseKey() {
  const value = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!value) throw new Error("Missing Supabase service credentials");
  return value;
}

async function database<T>(resource: string, init?: RequestInit): Promise<T> {
  const base = Deno.env.get("SUPABASE_URL");
  if (!base) throw new Error("Missing Supabase URL");
  const key = databaseKey();
  const response = await fetch(new URL(`/rest/v1/${resource}`, base), {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok)
    throw new Error(`Database request failed (${response.status})`);
  return (await response.json()) as T;
}

async function hash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function trackingToken(kind: string, key: string) {
  const signingKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(databaseKey()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    signingKey,
    encoder.encode(`speckhod-request-tracking:${kind}:${key}`),
  );
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

async function readBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") || "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType))
    fail(415, "Отправь данные в формате JSON.");
  if (!request.body) fail(400, "Заполни форму.");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let raw = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBodyBytes) {
        await reader.cancel();
        fail(413, "Заявка слишком большая.");
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(raw);
  } catch {
    fail(400, "Не удалось прочитать данные формы.");
  }
}

type Submission = {
  kind: "order" | "quick" | "contact" | "partner";
  category: string;
  payload: Record<string, unknown>;
};

function validateFixture(value: {
  name: string;
  phone: string;
  consentVersion: string;
}) {
  if (value.consentVersion !== previewVersion)
    fail(409, "Обнови страницу, чтобы открыть действующие условия проверки.");
  if (value.name !== fixture.name || value.phone !== fixture.phone)
    fail(422, "Для проверки используй имя и телефон из текста согласия.");
}

function validateLead(path: string, raw: unknown): Submission {
  if (path === "/api/contact") {
    const { data } = contactInputSchema.safeParse(raw);
    if (!data) fail(422, "Проверь имя, телефон, обращение и согласие.");
    validateFixture(data);
    if (data.message !== fixture.text)
      fail(422, `Для обращения введи «${fixture.text}».`);
    return { kind: "contact", category: "Обращение", payload: data };
  }

  const { data } = partnerInputSchema.safeParse(raw);
  if (!data) fail(422, "Проверь имя, телефон, регион, технику и согласие.");
  validateFixture(data);
  if (!regions.has(data.region) || data.equipment !== fixture.text)
    fail(
      422,
      `Для проверки укажи регион «Москва» и технику «${fixture.text}».`,
    );
  return { kind: "partner", category: "Партнёрская анкета", payload: data };
}

function validateOrder(raw: unknown): Submission {
  const parsed = orderInputSchema.safeParse(raw);
  if (!parsed.success)
    fail(422, parsed.error.issues.map((issue) => issue.message).join(" "));
  const data = parsed.data;
  validateFixture(data);
  const category = options.find(({ slug }) => slug === data.categorySlug);
  if (
    !category ||
    data.details.kind !== category.pricingModel ||
    (data.serviceSlug &&
      !category.services.some(({ slug }) => slug === data.serviceSlug))
  )
    fail(422, "Выбери технику и услугу из каталога.");

  if (
    !regions.has(data.region) ||
    data.pickup !== fixture.pickup ||
    (data.destination && data.destination !== fixture.destination) ||
    (data.comment && data.comment !== fixture.text) ||
    Object.entries(data.details).some(
      ([key, value]) =>
        freeDetailFields.has(key) && value && value !== fixture.text,
    )
  )
    fail(422, "Подставь вымышленные адреса и описания из текста согласия.");

  const {
    name,
    phone,
    region,
    pickup,
    destination,
    comment,
    details,
    scheduledAt,
    isUrgent,
    serviceSlug,
    consentVersion,
  } = data;
  const service = category.services.find(
    ({ slug }) => slug === serviceSlug,
  )?.title;
  return {
    kind: data.source === "QUICK" ? "quick" : "order",
    category: category.title,
    payload: {
      name,
      phone,
      region,
      pickup,
      destination,
      comment,
      details,
      scheduledAt,
      isUrgent,
      service,
      consentVersion,
    },
  };
}

function displayNumber(id: number) {
  return `TEST-${String(id).padStart(6, "0")}`;
}

async function submit(path: string, request: Request) {
  const key = request.headers.get("idempotency-key")?.toLowerCase() || "";
  if (!uuidPattern.test(key)) fail(400, "Обнови форму и повтори отправку.");
  const raw = await readBody(request);
  const data =
    path === "/api/orders" ? validateOrder(raw) : validateLead(path, raw);
  const token =
    path === "/api/orders" ? await trackingToken(data.kind, key) : null;
  const saved = await database<{
    state: "created" | "replayed" | "conflict" | "limited";
    id?: number;
  }>("rpc/speckhod_write_preview", {
    method: "POST",
    body: JSON.stringify({
      p_kind: data.kind,
      p_category: data.category,
      p_key: key,
      p_payload_hash: await hash(JSON.stringify(data)),
      p_tracking_hash: token ? await hash(token) : null,
      p_payload: data.payload,
    }),
  });

  if (saved.state === "conflict")
    fail(409, "Данные этой отправки изменились. Обнови форму.");
  if (saved.state === "limited")
    fail(429, "Лимит проверок исчерпан. Попробуй позже.");
  if (!saved.id) throw new Error("Missing saved request ID");
  const receipt = token
    ? {
        number: displayNumber(saved.id),
        category: data.category,
        estimatedPriceKopecks: null,
        trackingPath: `/tracking/${token}`,
        demo: false,
      }
    : { accepted: true, number: displayNumber(saved.id) };
  return json({ data: receipt }, saved.state === "created" ? 201 : 200, true);
}

async function track(token: string) {
  if (!tokenPattern.test(token)) fail(404, "Заявка не найдена.");
  const query = new URLSearchParams({
    select: "id,category,created_at",
    tracking_hash: `eq.${await hash(token)}`,
    limit: "1",
  });
  const [row] = await database<
    {
      id: number;
      category: string;
      created_at: string;
    }[]
  >(`speckhod_requests?${query}`);
  if (!row) fail(404, "Заявка не найдена.");
  const status = "Проверочная заявка сохранена";
  return json(
    {
      data: {
        number: displayNumber(row.id),
        category: row.category,
        status,
        agreedPriceKopecks: null,
        history: [{ status, at: row.created_at }],
      },
    },
    200,
    true,
  );
}

async function excel(url: URL, request: Request) {
  const key = request.headers.get("x-speckhod-excel-key") || "";
  if (!tokenPattern.test(key)) fail(401, "Требуется ключ синхронизации.");
  const access = new URLSearchParams({
    select: "client",
    client: "eq.mac",
    key_hash: `eq.${await hash(key)}`,
  });
  const [client] = await database<{ client: string }[]>(
    `speckhod_excel_access?${access}`,
  );
  if (!client) fail(401, "Требуется ключ синхронизации.");
  const after = url.searchParams.get("after") || "0";
  if (!/^\d{1,15}$/.test(after)) fail(400, "Неверный номер последней строки.");
  const query = new URLSearchParams({
    select: "id,created_at,kind,category,payload",
    id: `gt.${after}`,
    order: "id.asc",
    limit: String(excelPageSize + 1),
  });
  const result = await database<{ id: number }[]>(`speckhod_requests?${query}`);
  const rows = result.slice(0, excelPageSize);
  const next = result.length > excelPageSize ? rows.at(-1)?.id : null;
  return json({ data: { rows, next } });
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin");
  const cors = origin === pagesOrigin;
  const url = new URL(request.url);
  const path = url.pathname
    .replace(/^\/(?:functions\/v1\/)?speckhod-requests(?=\/|$)/, "")
    .replace(/\/$/, "");

  try {
    if (path === "/api/excel" && request.method === "GET" && !origin)
      return await excel(url, request);
    if (!cors) fail(403, "Запрос доступен на сайте СпецХода.");
    if (request.method === "OPTIONS")
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": pagesOrigin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key",
          Vary: "Origin",
        },
      });
    if (request.method === "GET" && path === "/api/order-form")
      return json(
        { data: { consent, options, maps: { suggest: false, route: false } } },
        200,
        true,
      );
    if (request.method === "GET" && path.startsWith("/api/tracking/"))
      return await track(path.slice("/api/tracking/".length));
    if (
      request.method === "POST" &&
      ["/api/orders", "/api/contact", "/api/partners/apply"].includes(path)
    )
      return await submit(path, request);
    fail(404, "Действие недоступно.");
  } catch (error) {
    if (error instanceof RequestError)
      return json({ message: error.message }, error.status, cors);
    console.error("Speckhod request processing failed");
    return json(
      { message: "Сервис временно недоступен. Попробуй позже." },
      503,
      cors,
    );
  }
});
