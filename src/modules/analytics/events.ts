const eventName = "speckhod:product-event";

const categories = [
  "tow-truck",
  "dump-truck",
  "manipulator",
  "excavator",
] as const;
type Category = (typeof categories)[number];
type EventName =
  | "service_viewed"
  | "service_selected"
  | "calculator_started"
  | "calculator_completed"
  | "order_started"
  | "order_step_completed"
  | "order_submitted"
  | "order_submission_failed"
  | "quick_order_submitted"
  | "phone_clicked"
  | "partner_application_submitted";

type ProductEvent = Readonly<{
  name: EventName;
  category?: Category;
  mode?: "calculator" | "order" | "quick";
  step?: 1 | 2 | 3 | 4;
  result?: "estimated" | "manual";
}>;

export function recordProductEvent(
  name: EventName,
  context: Omit<ProductEvent, "name" | "category"> & { category?: string } = {},
) {
  const { category } = context;
  const allowedCategory = categories.find((value) => value === category);
  const detail: ProductEvent = Object.freeze({
    name,
    ...(allowedCategory && { category: allowedCategory }),
    ...(["calculator", "order", "quick"].some(
      (value) => value === context.mode,
    ) && { mode: context.mode }),
    ...((context.step === 1 ||
      context.step === 2 ||
      context.step === 3 ||
      context.step === 4) && { step: context.step }),
    ...((context.result === "estimated" || context.result === "manual") && {
      result: context.result,
    }),
  });
  window.dispatchEvent(new CustomEvent<ProductEvent>(eventName, { detail }));
}

export function subscribeToProductEvents(
  listener: (detail: ProductEvent) => void,
) {
  const handleEvent = (event: Event) =>
    listener((event as CustomEvent<ProductEvent>).detail);
  window.addEventListener(eventName, handleEvent);
  return () => window.removeEventListener(eventName, handleEvent);
}
