import { ApiError, handleApi, readInput } from "@/lib/http";
import { enforceLimit, requestAddress } from "@/lib/rate-limit";
import { calculationSchema } from "@/modules/orders/order-input";
import { priceForCategory } from "@/modules/pricing/pricing-service";

export async function POST(request: Request): Promise<Response> {
  return handleApi(async () => {
    const input = await readInput(request, calculationSchema);
    await enforceLimit("calculate", requestAddress(request), 120, 60);
    const quote = await priceForCategory(input);
    if (!quote)
      throw new ApiError(404, "CATEGORY_NOT_FOUND", "Категория недоступна.");
    if (quote.kindMismatch)
      throw new ApiError(
        422,
        "CATEGORY_FIELDS_MISMATCH",
        "Параметры не подходят к выбранной категории.",
      );

    return Response.json({
      data: {
        ...quote.result,
        demo: quote.tariff?.isDemo ?? false,
        manualDistance: Boolean(input.distanceMeters),
      },
    });
  });
}
