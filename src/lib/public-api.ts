"use client";

import { useEffect, useState } from "react";

import type { CalculationOption } from "@/modules/pricing/pricing-service";

export const isPages = process.env.NEXT_PUBLIC_SPECKHOD_STATIC === "true";
const basePath = process.env.NEXT_PUBLIC_SPECKHOD_BASE_PATH || "";
const apiOrigin = process.env.NEXT_PUBLIC_SPECKHOD_API_URL || "";
const functionUrl = process.env.NEXT_PUBLIC_SPECKHOD_FUNCTION_URL || "";

export function publicApiPath(path: `/api/${string}`) {
  if (isPages && functionUrl)
    return path.startsWith("/api/maps/") ? null : `${functionUrl}${path}`;

  return isPages ? (apiOrigin ? `${apiOrigin}${path}` : null) : path;
}

export function publicPath(path: string) {
  return `${basePath}${path}`;
}

export type PublicConsent = { version: string; text: string; isDemo: boolean };

type FormConfiguration = {
  consent: PublicConsent | null;
  options: CalculationOption[];
  maps: { suggest: boolean; route: boolean };
};

export function usePagesFormConfiguration() {
  const [configuration, setConfiguration] = useState<FormConfiguration | null>(
    null,
  );

  useEffect(() => {
    if (!isPages) return;
    if (functionUrl) {
      const previewKey = "speckhod-demo-forms";
      const previewRequested =
        new URLSearchParams(window.location.search).get("demo") === "1";
      try {
        if (previewRequested) sessionStorage.setItem(previewKey, "1");
        if (!previewRequested && sessionStorage.getItem(previewKey) !== "1")
          return;
      } catch {
        if (!previewRequested) return;
      }
    }

    const endpoint = publicApiPath("/api/order-form");
    if (!endpoint) return;
    const controller = new AbortController();

    async function load(url: string) {
      try {
        const response = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const { data } = (await response.json()) as { data: FormConfiguration };
        if (
          !controller.signal.aborted &&
          data.consent &&
          (data.consent.isDemo === false || Boolean(functionUrl)) &&
          data.consent.version &&
          data.consent.text &&
          Array.isArray(data.options)
        )
          setConfiguration(data);
      } catch {
        // The published catalog remains available during an API outage.
      }
    }

    void load(endpoint);
    return () => controller.abort();
  }, []);

  return configuration;
}
