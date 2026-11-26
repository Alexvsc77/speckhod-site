import { ApiError, handleApi, readInput } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { contactInputSchema } from "@/modules/orders/order-input";
import { createContactRequest } from "@/modules/partners/application-service";

export async function POST(request: Request): Promise<Response> {
  return handleApi(async () => {
    if (process.env.PUBLIC_REQUESTS_ENABLED !== "true") {
      throw new ApiError(
        503,
        "REQUESTS_DISABLED",
        "Приём обращений сейчас недоступен.",
      );
    }
    const input = await readInput(request, contactInputSchema);
    await enforceLimit("contact-address", requestAddress(request), 60, 60);
    await enforceLimit("contact-phone", input.phone, 5, 600);
    await createContactRequest(input);
    return Response.json({ data: { accepted: true } }, { status: 201 });
  });
}
