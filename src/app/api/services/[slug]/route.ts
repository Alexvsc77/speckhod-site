import { randomUUID } from "node:crypto";

import { getPublicCategory } from "@/modules/catalog/catalog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  try {
    const category = /^[a-z0-9-]{1,80}$/.test(slug)
      ? await getPublicCategory(slug)
      : null;
    if (!category) {
      return Response.json(
        {
          code: "CATEGORY_NOT_FOUND",
          message: "Категория не найдена.",
          requestId: randomUUID(),
        },
        { status: 404 },
      );
    }
    return Response.json({ data: category });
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
