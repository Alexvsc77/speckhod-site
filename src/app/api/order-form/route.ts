import { NextResponse } from "next/server";

import { handleApi } from "@/lib/http";
import { mapsCapabilities } from "@/modules/maps/capabilities";
import { visibleConsent } from "@/modules/orders/consent";
import { calculationOptions } from "@/modules/pricing/pricing-service";

export const dynamic = "force-dynamic";

export async function GET() {
  return handleApi(async () => {
    const consent = await visibleConsent();
    const activeConsent = consent && !consent.isDemo ? consent : null;
    return NextResponse.json(
      {
        data: {
          consent: activeConsent,
          options: activeConsent ? await calculationOptions() : [],
          maps: activeConsent
            ? mapsCapabilities()
            : { suggest: false, route: false },
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
