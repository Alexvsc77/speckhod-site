import { describe, expect, it } from "vitest";

import {
  acquisitionChannel,
  attributionSchema,
} from "@/modules/orders/attribution";
import {
  campaignFromUrl,
  classifyOrigin,
} from "@/modules/orders/attribution-shared";

describe("Order acquisition", () => {
  const location = new URL("https://speckhod.example/");
  it("records the five supported tags and drops unsafe tracking values", () => {
    expect(
      campaignFromUrl(
        new URLSearchParams({
          utm_source: "Учебная_реклама",
          utm_campaign: "test-campaign",
          utm_term: "private@example.com",
          utm_content: "7999-005-1122",
          utm_medium: "x".repeat(81),
          another: "unknown",
        }),
      ),
    ).toEqual({ utm_source: "Учебная_реклама", utm_campaign: "test-campaign" });
    expect(
      attributionSchema.safeParse({ origin: "https://example.com/" }).success,
    ).toBe(false);
    expect(
      attributionSchema.safeParse({ campaign: { token: "redact" } }).success,
    ).toBe(false);
  });

  it("classifies direct, search, ad, partner and referral arrivals", () => {
    expect(acquisitionChannel({ origin: classifyOrigin("", location) })).toBe(
      "DIRECT",
    );
    expect(
      acquisitionChannel({
        origin: classifyOrigin(
          "https://yandex.ru/search/?text=private",
          location,
        ),
      }),
    ).toBe("ORGANIC");
    expect(
      acquisitionChannel({ origin: "search", campaign: { utm_medium: "CPC" } }),
    ).toBe("ADVERTISING");
    expect(
      acquisitionChannel({
        origin: "referral",
        campaign: { utm_medium: "partner" },
      }),
    ).toBe("PARTNER");
    expect(classifyOrigin("https://yandex.ru.example/search/", location)).toBe(
      "referral",
    );
    expect(acquisitionChannel({ origin: "referral" })).toBe("REFERRAL");
    expect(classifyOrigin("https://speckhod.example/orders", location)).toBe(
      "unknown",
    );
    expect(acquisitionChannel(undefined)).toBe("UNKNOWN");
  });
});
