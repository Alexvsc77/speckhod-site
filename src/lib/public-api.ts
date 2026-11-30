"use client";

import { useEffect, useState } from "react";

import type { CalculationOption } from "@/modules/pricing/pricing-service";

export const isPages = process.env.NEXT_PUBLIC_SPECKHOD_STATIC === "true";
const basePath = process.env.NEXT_PUBLIC_SPECKHOD_BASE_PATH || "";
const apiOrigin = process.env.NEXT_PUBLIC_SPECKHOD_API_URL || "";

export function publicApiPath(path: `/api/${string}`) {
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
          data.consent?.isDemo === false &&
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
