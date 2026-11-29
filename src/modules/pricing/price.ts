import { z } from "zod";

import {
  slugSchema,
  vehicleTypeSchema,
  type Details,
} from "@/modules/orders/order-input";

const kopecks = z
  .string()
  .regex(/^\d{1,12}$/)
  .transform(BigInt);
const optionalKopecks = kopecks.optional();
const publishedAmount = z
  .string()
  .regex(/^\d{1,12}$/)
  .refine((value) => /[1-9]/.test(value));
const rateMetadata = {
  label: z.string().trim().min(1).max(180),
  from: z.boolean().default(false),
};
const quotedDistanceKm = z.number().int().positive().max(2000);
const distanceRate = z.object({
  ...rateMetadata,
  key: vehicleTypeSchema.exclude(["unknown"]),
  priceKopecks: publishedAmount,
  quotedDistanceKm,
});
const specialRate = z.object({
  ...rateMetadata,
  key: slugSchema,
  baseKopecks: publishedAmount,
  unit: z.literal("ton").optional(),
  minimumKopecks: publishedAmount.optional(),
  quotedDistanceKm: quotedDistanceKm.optional(),
});
const distanceRateCard = z
  .object({
    distancePricing: z.literal("fixed-through-distance"),
    motorcycleUsesPassengerRate: z.boolean().default(true),
    transport: z.array(distanceRate).min(1).max(30),
    specialWork: z.array(specialRate).max(30).default([]),
    examples: z
      .array(distanceRate.extend({ key: slugSchema }))
      .max(20)
      .default([]),
  })
  .refine(
    ({ transport, specialWork }) =>
      new Set(transport.map(({ key }) => key)).size === transport.length &&
      new Set(specialWork.map(({ key }) => key)).size === specialWork.length,
  );

export function publicRateCard(rules: unknown) {
  const parsed = distanceRateCard.safeParse(rules);
  return parsed.success ? parsed.data : null;
}
type RateCard = NonNullable<ReturnType<typeof publicRateCard>>;
const routeRules = z.object({
  baseKopecks: kopecks,
  perKmKopecks: kopecks,
  includedMeters: z.number().int().nonnegative().max(2_000_000),
  suvKopecks: optionalKopecks,
  minibusKopecks: optionalKopecks,
  lockedWheelsKopecks: optionalKopecks,
  minimumKopecks: optionalKopecks,
});
const tripRules = z.object({
  mode: z.enum(["trip", "kilometer", "shift"]),
  perTripKopecks: optionalKopecks,
  perKmKopecks: optionalKopecks,
  perShiftKopecks: optionalKopecks,
  waitingPerHourKopecks: optionalKopecks,
});
const craneRules = z.object({
  baseKopecks: kopecks,
  perKmKopecks: kopecks,
  perHourKopecks: kopecks,
});
const workRules = z.object({
  deliveryKopecks: kopecks,
  perHourKopecks: kopecks,
  minimumMinutes: z.number().int().positive().max(1440),
  perShiftKopecks: optionalKopecks,
  shiftMinutes: z.number().int().positive().max(1440).optional(),
});

export type PriceLine = { label: string; amountKopecks: string };
export type PriceResult =
  | { status: "estimated"; totalKopecks: string; lines: PriceLine[] }
  | { status: "manual"; reason: string };

function manual(reason: string): PriceResult {
  return { status: "manual", reason };
}

function estimate(lines: Array<[label: string, amount: bigint]>): PriceResult {
  return {
    status: "estimated",
    totalKopecks: lines
      .reduce((sum, [, amount]) => sum + amount, 0n)
      .toString(),
    lines: lines
      .filter(([, amount]) => amount > 0n)
      .map(([label, amount]) => ({
        label,
        amountKopecks: amount.toString(),
      })),
  };
}

function proportional(
  rate: bigint,
  quantity: number,
  denominator: 60n | 1000n,
): bigint {
  return (rate * BigInt(quantity) + denominator / 2n) / denominator;
}

const missingDistance =
  "Стоимость уточнит диспетчер. Для расчёта нужно расстояние.";
const invalidTariff =
  "Стоимость уточнит диспетчер. Подходящий тариф недоступен.";

function calculateFixedDistance(
  details: Extract<Details, { kind: "ROUTE" | "CRANE_HOUR" }>,
  card: RateCard,
  distanceMeters?: number,
) {
  if (details.workOption)
    return manual("Стоимость спецработы уточнит диспетчер.");
  if (!details.vehicleType || details.vehicleType === "unknown")
    return manual("Для оценки выбери класс автомобиля.");
  if (
    (details.kind === "ROUTE" &&
      (details.accident || details.lockedSteering || details.lockedWheels)) ||
    (details.kind === "CRANE_HOUR" &&
      details.weightKg &&
      details.capacityAtReachKg &&
      details.capacityAtReachKg < details.weightKg)
  )
    return manual(
      "Стоимость уточнит диспетчер после проверки условий погрузки.",
    );

  const rate =
    card.transport.find(({ key }) => key === details.vehicleType) ??
    (details.kind === "ROUTE" &&
    card.motorcycleUsesPassengerRate &&
    details.vehicleType === "motorcycle"
      ? card.transport.find(({ key }) => key === "car")
      : undefined);
  if (!rate) return manual(invalidTariff);
  if (!distanceMeters) return manual(missingDistance);
  if (distanceMeters > rate.quotedDistanceKm * 1000)
    return manual(
      `Для маршрута свыше ${rate.quotedDistanceKm} км стоимость уточнит диспетчер.`,
    );
  return estimate([
    [
      rate.from
        ? `Минимальная стоимость до ${rate.quotedDistanceKm} км`
        : `Перевозка до ${rate.quotedDistanceKm} км`,
      BigInt(rate.priceKopecks),
    ],
  ]);
}

export function calculatePrice(
  details: Details,
  rules: unknown,
  distanceMeters?: number,
): PriceResult {
  switch (details.kind) {
    case "ROUTE": {
      const card = publicRateCard(rules);
      if (card) return calculateFixedDistance(details, card, distanceMeters);
      const parsed = routeRules.safeParse(rules);
      if (!parsed.success) return manual(invalidTariff);
      if (!distanceMeters) return manual(missingDistance);
      if (
        details.vehicleType === "unknown" ||
        details.accident ||
        details.lockedSteering
      ) {
        return manual(
          "Стоимость уточнит диспетчер после оценки условий погрузки.",
        );
      }
      if (
        !["car", "suv", "minibus", "motorcycle"].includes(
          details.vehicleType,
        ) ||
        details.workOption
      )
        return manual(invalidTariff);
      const tariff = parsed.data;
      const vehicleExtra =
        details.vehicleType === "suv"
          ? tariff.suvKopecks
          : details.vehicleType === "minibus"
            ? tariff.minibusKopecks
            : 0n;
      if (
        vehicleExtra === undefined ||
        (details.lockedWheels && tariff.lockedWheelsKopecks === undefined)
      )
        return manual(invalidTariff);
      const distanceCost = proportional(
        tariff.perKmKopecks,
        Math.max(0, distanceMeters - tariff.includedMeters),
        1000n,
      );
      const lockedWheels = details.lockedWheels
        ? (tariff.lockedWheelsKopecks ?? 0n)
        : 0n;
      const subtotal =
        tariff.baseKopecks + distanceCost + vehicleExtra + lockedWheels;
      const minimum = tariff.minimumKopecks ?? 0n;
      return estimate([
        ["Подача техники", tariff.baseKopecks],
        ["Расстояние", distanceCost],
        ["Тип автомобиля", vehicleExtra],
        ["Заблокированные колёса", lockedWheels],
        [
          "Доплата до минимальной цены",
          minimum > subtotal ? minimum - subtotal : 0n,
        ],
      ]);
    }
    case "TRIP": {
      const parsed = tripRules.safeParse(rules);
      if (!parsed.success) return manual(invalidTariff);
      const tariff = parsed.data;
      const {
        volumeLiters,
        weightKg,
        bodyCapacityLiters,
        payloadCapacityKg,
        waitingMinutes,
        shifts,
      } = details;
      if (
        !volumeLiters ||
        !weightKg ||
        !bodyCapacityLiters ||
        !payloadCapacityKg
      ) {
        return manual(
          "Стоимость уточнит диспетчер. Для числа рейсов нужны объём, масса и допустимая загрузка.",
        );
      }
      const trips = Math.max(
        Math.ceil(volumeLiters / bodyCapacityLiters),
        Math.ceil(weightKg / payloadCapacityKg),
      );
      if (waitingMinutes && tariff.waitingPerHourKopecks === undefined)
        return manual(invalidTariff);
      const waitingCost = proportional(
        tariff.waitingPerHourKopecks ?? 0n,
        waitingMinutes ?? 0,
        60n,
      );
      if (tariff.mode === "shift") {
        if (!shifts || tariff.perShiftKopecks === undefined)
          return manual(
            "Стоимость уточнит диспетчер после согласования числа смен.",
          );
        return estimate([
          ["Работа по сменам", tariff.perShiftKopecks * BigInt(shifts)],
          ["Ожидание", waitingCost],
        ]);
      }
      if (tariff.mode === "kilometer" && tariff.perKmKopecks === undefined)
        return manual(invalidTariff);
      if (tariff.mode === "trip" && tariff.perTripKopecks === undefined)
        return manual(invalidTariff);
      if (!distanceMeters && tariff.perKmKopecks)
        return manual(missingDistance);
      return estimate([
        [
          `Подача, рейсов: ${trips}`,
          (tariff.perTripKopecks ?? 0n) * BigInt(trips),
        ],
        [
          `Расстояние, рейсов: ${trips}`,
          proportional(
            (tariff.perKmKopecks ?? 0n) * BigInt(trips),
            distanceMeters ?? 0,
            1000n,
          ),
        ],
        ["Ожидание", waitingCost],
      ]);
    }
    case "CRANE_HOUR": {
      const card = publicRateCard(rules);
      if (card) return calculateFixedDistance(details, card, distanceMeters);
      if (details.workOption) return manual(invalidTariff);
      const parsed = craneRules.safeParse(rules);
      if (!parsed.success) return manual(invalidTariff);
      if (!distanceMeters) return manual(missingDistance);
      const {
        weightKg,
        lengthCm,
        widthCm,
        heightCm,
        reachCm,
        capacityAtReachKg,
        minutes,
      } = details;
      if (
        !weightKg ||
        !lengthCm ||
        !widthCm ||
        !heightCm ||
        !reachCm ||
        !capacityAtReachKg ||
        capacityAtReachKg < weightKg ||
        !minutes
      ) {
        return manual(
          "Стоимость уточнит диспетчер после проверки размеров и нагрузки на нужном вылете стрелы.",
        );
      }
      return estimate([
        ["Подача техники", parsed.data.baseKopecks],
        [
          "Расстояние",
          proportional(parsed.data.perKmKopecks, distanceMeters, 1000n),
        ],
        [
          "Время работы крана",
          proportional(parsed.data.perHourKopecks, minutes, 60n),
        ],
      ]);
    }
    case "WORK_HOUR": {
      const parsed = workRules.safeParse(rules);
      if (!parsed.success) return manual(invalidTariff);
      if (!details.minutes || details.equipment) {
        return manual(
          "Стоимость уточнит диспетчер после согласования длительности и оборудования.",
        );
      }
      const {
        perHourKopecks,
        minimumMinutes,
        perShiftKopecks,
        shiftMinutes,
        deliveryKopecks,
      } = parsed.data;
      const minutes = Math.max(details.minutes, minimumMinutes);
      if (details.shift && (!perShiftKopecks || !shiftMinutes))
        return manual(invalidTariff);
      const work =
        details.shift && perShiftKopecks && shiftMinutes
          ? BigInt(Math.ceil(minutes / shiftMinutes)) * perShiftKopecks
          : proportional(perHourKopecks, minutes, 60n);
      return estimate([
        ["Доставка техники", details.delivery ? deliveryKopecks : 0n],
        ["Работа экскаватора", work],
      ]);
    }
    case "MANUAL":
      return manual("Стоимость уточнит диспетчер.");
  }
}
