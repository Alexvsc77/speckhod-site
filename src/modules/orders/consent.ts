import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { usesDemoData } from "@/modules/pricing/pricing-service";

export async function currentConsent(
  db: Prisma.TransactionClient = getDatabase(),
) {
  if (process.env.PUBLIC_REQUESTS_ENABLED !== "true") return null;

  const now = new Date();
  return db.legalDocumentVersion.findFirst({
    where: {
      kind: "PERSONAL_DATA",
      isDemo: usesDemoData(),
      publishedAt: { lte: now },
      OR: [{ retiredAt: null }, { retiredAt: { gt: now } }],
    },
    orderBy: [{ publishedAt: "desc" }, { version: "desc" }],
    select: { id: true, version: true, text: true, isDemo: true },
  });
}

export async function requireConsent(
  version: string,
  db: Prisma.TransactionClient,
) {
  const document = await currentConsent(db);
  if (!document) {
    throw new ApiError(
      503,
      "REQUESTS_DISABLED",
      "Приём заявок сейчас недоступен.",
    );
  }
  if (document.version !== version) {
    throw new ApiError(
      409,
      "CONSENT_CHANGED",
      "Текст согласия обновился. Перезагрузи страницу и прочитай новую версию.",
    );
  }
  return document;
}

export async function visibleConsent() {
  const document = await currentConsent();
  if (!document) return null;
  const { version, text, isDemo } = document;
  return { version, text, isDemo };
}
