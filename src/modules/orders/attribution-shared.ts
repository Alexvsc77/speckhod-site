export const utmKeys = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export const arrivalOrigins = [
  "direct",
  "search",
  "referral",
  "unknown",
] as const;
export type ArrivalOrigin = (typeof arrivalOrigins)[number];
export type Campaign = Partial<Record<(typeof utmKeys)[number], string>>;
export type Attribution = { campaign?: Campaign; origin?: ArrivalOrigin };

export function validCampaignTag(tag: string) {
  return (
    tag.length <= 80 &&
    /^[\p{L}\p{N}_-]+$/u.test(tag) &&
    !/\d{9}/.test(tag.replace(/[_-]/g, ""))
  );
}

export function readCampaign(read: (key: (typeof utmKeys)[number]) => unknown) {
  const campaign: Campaign = {};
  for (const key of utmKeys) {
    const value = read(key);
    if (typeof value !== "string") continue;
    const tag = value.trim();
    if (validCampaignTag(tag)) campaign[key] = tag;
  }
  return Object.keys(campaign).length ? campaign : undefined;
}

export function campaignFromUrl(search: URLSearchParams) {
  return readCampaign((key) => search.get(key));
}

export function classifyOrigin(referrer: string, location: URL): ArrivalOrigin {
  if (!referrer) return "direct";
  try {
    const source = new URL(referrer);
    if (
      !["http:", "https:"].includes(source.protocol) ||
      source.origin === location.origin
    )
      return "unknown";
    const hostname = source.hostname.replace(/^www\./, "");
    if (
      [
        "yandex.ru",
        "ya.ru",
        "yandex.com",
        "google.com",
        "google.ru",
        "bing.com",
        "duckduckgo.com",
        "search.yahoo.com",
      ].includes(hostname)
    )
      return "search";
    return "referral";
  } catch {
    return "unknown";
  }
}
