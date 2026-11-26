import { ApiError, handleApi } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { publicTracking } from "@/modules/orders/tracking";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  return handleApi(async () => {
    const { token } = await params;
    await enforceLimit("tracking", requestAddress(request), 160, 60);
    const tracking = await publicTracking(token);
    if (!tracking)
      throw new ApiError(
        404,
        "TRACKING_NOT_FOUND",
        "Ссылка отслеживания недоступна.",
      );
    return Response.json(
      { data: tracking },
      {
        headers: {
          "Cache-Control": "private, no-store",
          "Referrer-Policy": "no-referrer",
        },
      },
    );
  });
}
