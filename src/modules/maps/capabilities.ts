import "server-only";

export function mapsCapabilities() {
  const enabled = process.env.YANDEX_MAPS_ENABLED === "true";
  return {
    suggest: enabled && Boolean(process.env.YANDEX_SUGGEST_KEY?.trim()),
    route:
      enabled &&
      Boolean(process.env.YANDEX_GEOCODER_KEY?.trim()) &&
      Boolean(process.env.YANDEX_ROUTER_KEY?.trim()),
  };
}
