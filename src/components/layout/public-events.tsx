"use client";

import { useEffect, useRef } from "react";

import { recordProductEvent } from "@/modules/analytics/events";
import { captureAttribution } from "@/modules/orders/browser-attribution";

export function PublicEvents() {
  useEffect(() => {
    captureAttribution();

    function trackLink(event: MouseEvent) {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (link?.protocol === "tel:") recordProductEvent("phone_clicked");
      else if (link?.dataset.serviceCategory)
        recordProductEvent("service_selected", {
          category: link.dataset.serviceCategory,
        });
    }

    document.addEventListener("click", trackLink, {
      capture: true,
      passive: true,
    });
    return () => document.removeEventListener("click", trackLink, true);
  }, []);
  return null;
}

export function ServiceViewEvent({ category }: { category: string }) {
  const viewed = useRef<string | null>(null);
  useEffect(() => {
    if (viewed.current === category) return;
    viewed.current = category;
    recordProductEvent("service_viewed", { category });
  }, [category]);
  return null;
}
