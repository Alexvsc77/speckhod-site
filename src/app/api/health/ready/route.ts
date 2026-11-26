import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };

  try {
    const [schema] = await getDatabase().$queryRaw<{ ready: boolean }[]>`
      SELECT
        EXISTS (
          SELECT 1 FROM "_prisma_migrations"
          WHERE migration_name = '20261126000800_order_attribution'
            AND finished_at IS NOT NULL AND rolled_back_at IS NULL
        )
        AND to_regclass('public."WorkerHeartbeat"') IS NOT NULL
        AND to_regclass('public."Attachment"') IS NOT NULL AS ready
    `;
    if (!schema?.ready) throw new Error("Schema unavailable");
    return Response.json({ status: "ready" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { headers, status: 503 });
  }
}
