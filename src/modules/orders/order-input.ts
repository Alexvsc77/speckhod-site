import { z } from "zod";

import { attributionSchema } from "./attribution";

// Browser schema validation runs under a CSP that blocks generated code.
if (typeof window !== "undefined") z.config({ jitless: true });

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(80);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const positive = (maximum: number) =>
  z.number().int().positive().max(maximum).optional();

export const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .transform((value) => {
    const compact = value.replace(/[\s().-]/g, "");
    if (/^8\d{10}$/.test(compact)) return `+7${compact.slice(1)}`;
    if (/^7\d{10}$/.test(compact)) return `+${compact}`;
    if (/^\d{10}$/.test(compact)) return `+7${compact}`;
    return compact;
  })
  .pipe(
    z
      .string()
      .regex(/^\+[1-9]\d{7,14}$/, "Введи телефон в международном формате."),
  );

export const vehicleTypeSchema = z.enum([
  "car",
  "crossover",
  "suv",
  "minibus",
  "motorcycle",
  "sports-car",
  "light-commercial",
  "short-van",
  "medium-van",
  "long-van",
  "high-partial",
  "heavy-suv",
  "unknown",
]);

export const detailsSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("ROUTE"),
      vehicleType: vehicleTypeSchema,
      workOption: slugSchema.optional(),
      vehicleMake: optionalText(80),
      vehicleModel: optionalText(80),
      weightKg: positive(12000),
      moving: z.boolean().optional(),
      lockedWheels: z.boolean().optional(),
      lockedSteering: z.boolean().optional(),
      accident: z.boolean().optional(),
      access: optionalText(300),
    })
    .strict(),
  z
    .object({
      kind: z.literal("TRIP"),
      material: z.string().trim().min(2).max(120),
      volumeLiters: positive(2_000_000),
      weightKg: positive(2_000_000),
      bodyCapacityLiters: positive(150_000),
      payloadCapacityKg: positive(120_000),
      waitingMinutes: positive(1440),
      shifts: positive(365),
      access: optionalText(300),
    })
    .strict(),
  z
    .object({
      kind: z.literal("CRANE_HOUR"),
      vehicleType: vehicleTypeSchema.optional(),
      workOption: slugSchema.optional(),
      cargo: z.string().trim().min(2).max(120),
      weightKg: positive(120_000),
      lengthCm: positive(4000),
      widthCm: positive(1500),
      heightCm: positive(1500),
      reachCm: positive(5000),
      capacityAtReachKg: positive(120_000),
      minutes: positive(21600),
      access: optionalText(300),
    })
    .strict(),
  z
    .object({
      kind: z.literal("WORK_HOUR"),
      work: z.string().trim().min(2).max(160),
      ground: optionalText(120),
      volumeLiters: positive(10_000_000),
      depthCm: positive(2000),
      machine: optionalText(80),
      bucketLiters: positive(8000),
      minutes: positive(21600),
      delivery: z.boolean(),
      shift: z.boolean().optional(),
      equipment: optionalText(120),
    })
    .strict(),
  z
    .object({
      kind: z.literal("MANUAL"),
      work: z.string().trim().min(2).max(300),
    })
    .strict(),
]);

export const calculationSchema = z
  .object({
    categorySlug: slugSchema,
    details: detailsSchema,
    distanceMeters: positive(2_000_000),
  })
  .strict();

const nameSchema = z.string().trim().min(2, "Укажи имя.").max(100);
const regionSchema = z.string().trim().min(2).max(100);
const consentSchema = z.object({
  consentAccepted: z.literal(true, { error: "Подтверди согласие." }),
  consentVersion: z.string().min(1).max(50),
});
const addressSchema = z.string().trim().min(5, "Укажи адрес.").max(350);

const orderSubmissionSchema = z
  .object({
    ...consentSchema.shape,
    source: z.enum(["WEB", "QUICK", "STAFF"]),
    categorySlug: slugSchema,
    serviceSlug: slugSchema.optional(),
    details: detailsSchema,
    region: regionSchema,
    pickup: addressSchema,
    destination: addressSchema.optional(),
    routeProof: z
      .string()
      .min(20)
      .max(960)
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    scheduledAt: z.iso.datetime({ offset: true }).optional(),
    isUrgent: z.boolean(),
    name: nameSchema,
    phone: phoneSchema,
    comment: optionalText(1200),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      value.source === "QUICK" &&
      (value.categorySlug !== "tow-truck" || !value.isUrgent)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["categorySlug"],
        message: "Быстрый вызов доступен для срочной эвакуации.",
      });
    }
    if (!value.isUrgent && !value.scheduledAt) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledAt"],
        message: "Выбери дату и время подачи.",
      });
    }
    if (value.isUrgent && value.scheduledAt) {
      ctx.addIssue({
        code: "custom",
        path: ["scheduledAt"],
        message: "Для срочной заявки указывать время не нужно.",
      });
    }
    if (
      value.source === "WEB" &&
      ["ROUTE", "TRIP", "CRANE_HOUR"].includes(value.details.kind) &&
      !value.destination
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["destination"],
        message: "Укажи адрес назначения.",
      });
    }
  });

export const orderInputSchema = orderSubmissionSchema.safeExtend({
  source: z.enum(["WEB", "QUICK"]),
  attribution: attributionSchema.optional(),
});
export const staffOrderInputSchema = orderSubmissionSchema.safeExtend({
  source: z.literal("STAFF"),
});

export const partnerInputSchema = z
  .object({
    ...consentSchema.shape,
    name: nameSchema,
    phone: phoneSchema,
    region: regionSchema,
    equipment: z.string().trim().min(5).max(300),
  })
  .strict();

export const contactInputSchema = z
  .object({
    ...consentSchema.shape,
    name: nameSchema,
    phone: phoneSchema,
    message: z.string().trim().min(5).max(1200),
  })
  .strict();

export type Details = z.infer<typeof detailsSchema>;
export type CalculationInput = z.infer<typeof calculationSchema>;
export type OrderInput = z.infer<typeof orderInputSchema>;
export type StaffOrderInput = z.infer<typeof staffOrderInputSchema>;
export type PartnerInput = z.infer<typeof partnerInputSchema>;
export type ContactInput = z.infer<typeof contactInputSchema>;
