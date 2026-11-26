import { z } from "zod";

import {
  arrivalOrigins,
  validCampaignTag,
  type Attribution,
} from "./attribution-shared";

const tag = z.string().trim().refine(validCampaignTag);

const campaignSchema = z.strictObject({
  utm_source: tag.optional(),
  utm_medium: tag.optional(),
  utm_campaign: tag.optional(),
  utm_content: tag.optional(),
  utm_term: tag.optional(),
});

export const attributionSchema = z.strictObject({
  campaign: campaignSchema.optional(),
  origin: z.enum(arrivalOrigins).optional(),
});

export function acquisitionChannel(attribution?: Attribution) {
  const medium = attribution?.campaign?.utm_medium?.toLowerCase();
  if (
    medium &&
    [
      "cpc",
      "ppc",
      "cpm",
      "paid",
      "paid_search",
      "paid_social",
      "display",
      "ads",
    ].includes(medium)
  )
    return "ADVERTISING";
  if (medium && ["affiliate", "partner", "partners"].includes(medium))
    return "PARTNER";
  if (medium === "organic" || (!medium && attribution?.origin === "search"))
    return "ORGANIC";
  if (medium === "referral" || attribution?.origin === "referral")
    return "REFERRAL";
  if (attribution?.campaign || medium) return "UNKNOWN";
  if (attribution?.origin === "direct") return "DIRECT";
  return "UNKNOWN";
}
