import { ApiError, handleApi, readInput } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { partnerInputSchema } from "@/modules/orders/order-input";
import { createPartnerApplication } from "@/modules/partners/application-service";

export async function POST(request: Request): Promise<Response> {
  return handleApi(async () => {
    if (process.env.PUBLIC_REQUESTS_ENABLED !== "true") {
      throw new ApiError(
        503,
        "REQUESTS_DISABLED",
        "Приём заявок сейчас недоступен.",
      );
    }
    const input = await readInput(request, partnerInputSchema);
    await enforceLimit("partner-address", requestAddress(request), 60, 60);
    await enforceLimit("partner-phone", input.phone, 5, 600);
    await createPartnerApplication(input);
    return Response.json({ data: { accepted: true } }, { status: 201 });
  });
}
