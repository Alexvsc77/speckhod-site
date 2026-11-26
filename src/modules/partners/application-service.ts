import "server-only";

import { getDatabase } from "@/lib/db";
import { requireConsent } from "@/modules/orders/consent";
import type { ContactInput, PartnerInput } from "@/modules/orders/order-input";

export async function createPartnerApplication(
  input: PartnerInput,
): Promise<void> {
  await getDatabase().$transaction(async (tx) => {
    const consent = await requireConsent(input.consentVersion, tx);
    const application = await tx.partnerApplication.create({
      data: {
        name: input.name,
        phone: input.phone,
        region: input.region,
        equipment: input.equipment,
        consents: {
          create: { legalDocumentId: consent.id, purpose: "PARTNER" },
        },
      },
      select: { id: true },
    });
    await tx.outboxEvent.create({
      data: {
        type: "PARTNER_APPLIED",
        aggregateId: application.id,
        payload: {},
      },
    });
  });
}

export async function createContactRequest(input: ContactInput): Promise<void> {
  await getDatabase().$transaction(async (tx) => {
    const consent = await requireConsent(input.consentVersion, tx);
    const contact = await tx.contactRequest.create({
      data: {
        name: input.name,
        phone: input.phone,
        message: input.message,
        consents: {
          create: { legalDocumentId: consent.id, purpose: "CONTACT" },
        },
      },
      select: { id: true },
    });
    await tx.outboxEvent.create({
      data: { type: "CONTACT_CREATED", aggregateId: contact.id, payload: {} },
    });
  });
}
