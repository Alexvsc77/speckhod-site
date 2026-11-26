import type { OrderStatus } from "@/generated/prisma/client";

export const statusNames = {
  NEW: "Заявка принята",
  ACCEPTED: "Диспетчер взял заявку в работу",
  PRICE_NEGOTIATION: "Согласование стоимости",
  PRICE_CONFIRMED: "Стоимость согласована",
  SEARCHING_PARTNER: "Подбор исполнителя",
  ASSIGNED: "Исполнитель назначен",
  PARTNER_CONFIRMED: "Исполнитель подтвердил заказ",
  EN_ROUTE: "Исполнитель в пути",
  IN_PROGRESS: "Работы выполняются",
  COMPLETED: "Заказ выполнен",
  CANCELLED: "Заказ отменён",
  DISPUTED: "Диспетчер уточняет детали",
} satisfies Record<OrderStatus, string>;

export function formatOrderNumber(value: bigint): string {
  return `SH-${value.toString().padStart(6, "0")}`;
}

export function formatKopecks(value: string): string {
  const amount = BigInt(value);
  const rubles = new Intl.NumberFormat("ru-RU").format(amount / 100n);
  const remainder = amount % 100n;
  return `${rubles}${remainder ? `,${remainder.toString().padStart(2, "0")}` : ""} ₽`;
}

export const statusTransitions = {
  NEW: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PRICE_NEGOTIATION", "CANCELLED", "DISPUTED"],
  PRICE_NEGOTIATION: ["PRICE_CONFIRMED", "CANCELLED", "DISPUTED"],
  PRICE_CONFIRMED: [
    "SEARCHING_PARTNER",
    "PRICE_NEGOTIATION",
    "CANCELLED",
    "DISPUTED",
  ],
  SEARCHING_PARTNER: ["ASSIGNED", "PRICE_NEGOTIATION", "CANCELLED", "DISPUTED"],
  ASSIGNED: [
    "PARTNER_CONFIRMED",
    "SEARCHING_PARTNER",
    "PRICE_NEGOTIATION",
    "CANCELLED",
    "DISPUTED",
  ],
  PARTNER_CONFIRMED: [
    "EN_ROUTE",
    "SEARCHING_PARTNER",
    "PRICE_NEGOTIATION",
    "CANCELLED",
    "DISPUTED",
  ],
  EN_ROUTE: ["IN_PROGRESS", "SEARCHING_PARTNER", "CANCELLED", "DISPUTED"],
  IN_PROGRESS: ["COMPLETED", "DISPUTED"],
  DISPUTED: [
    "PRICE_NEGOTIATION",
    "SEARCHING_PARTNER",
    "IN_PROGRESS",
    "CANCELLED",
  ],
  COMPLETED: [],
  CANCELLED: [],
} satisfies Record<OrderStatus, readonly OrderStatus[]>;

export function mayTransition(from: OrderStatus, to: OrderStatus): boolean {
  const options: readonly OrderStatus[] = statusTransitions[from];
  return options.includes(to);
}

export const genericStatusTargets = (from: OrderStatus) =>
  statusTransitions[from].filter(
    (status) => !["PRICE_CONFIRMED", "ASSIGNED", "COMPLETED"].includes(status),
  );
