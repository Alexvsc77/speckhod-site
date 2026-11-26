import "server-only";

import type { Prisma } from "@/generated/prisma/client";

type Audit = {
  actorId?: string;
  entity: string;
  entityId?: string;
  action: string;
  metadata?: Prisma.InputJsonObject;
};

export async function writeAudit(
  db: Prisma.TransactionClient,
  entry: Audit,
): Promise<void> {
  await db.auditLog.create({ data: entry, select: { id: true } });
}
