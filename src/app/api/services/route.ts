import { randomUUID } from "node:crypto";

import { listPublicCategories } from "@/modules/catalog/catalog";

export async function GET(): Promise<Response> {
  try {
    return Response.json({ data: await listPublicCategories() });
  } catch {
    return Response.json(
      {
        code: "CATALOG_UNAVAILABLE",
        message: "Каталог временно недоступен.",
        requestId: randomUUID(),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
