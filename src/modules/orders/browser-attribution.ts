import {
  arrivalOrigins,
  readCampaign,
  campaignFromUrl,
  classifyOrigin,
  type Attribution,
} from "./attribution-shared";

const storageKey = "speckhod.order-attribution.v1";

export function captureAttribution(): Attribution {
  const location = new URL(window.location.href);
  const current = {
    campaign: campaignFromUrl(location.searchParams),
    origin: classifyOrigin(document.referrer, location),
  };
  try {
    const stored = window.sessionStorage.getItem(storageKey);
    if (stored) {
      const data = JSON.parse(stored);
      const origin = arrivalOrigins.find((item) => item === data?.origin);
      if (origin)
        return {
          origin,
          campaign: readCampaign((key) => data.campaign?.[key]),
        };
    }
    window.sessionStorage.setItem(storageKey, JSON.stringify(current));
  } catch {
    // The form remains usable when browser storage is unavailable.
  }
  return current;
}
