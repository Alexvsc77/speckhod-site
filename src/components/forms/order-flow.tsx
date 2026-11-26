"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useForm, useWatch, type UseFormRegister } from "react-hook-form";

import { recordProductEvent } from "@/modules/analytics/events";
import { captureAttribution } from "@/modules/orders/browser-attribution";

import {
  detailsSchema,
  orderInputSchema,
  type Details,
} from "@/modules/orders/order-input";
import { formatKopecks } from "@/modules/orders/statuses";
import type { PriceResult } from "@/modules/pricing/price";
import type { CalculationOption } from "@/modules/pricing/pricing-service";

import { AddressInput } from "./address-input";
import { useMapPreferences } from "./map-preferences";

type Mode = "calculator" | "order" | "quick";
type ConsentText = { version: string; text: string; isDemo: boolean };
type Props = {
  options: CalculationOption[];
  mode: Mode;
  preselect?: string;
  consent?: ConsentText | null;
};
type Form = {
  categorySlug: string;
  serviceSlug: string;
  vehicleType: string;
  workOption: string;
  task: string;
  vehicleMake: string;
  vehicleModel: string;
  weightKg: string;
  moving: boolean;
  accident: boolean;
  lockedWheels: boolean;
  lockedSteering: boolean;
  volumeLiters: string;
  bodyCapacityLiters: string;
  payloadCapacityKg: string;
  waitingMinutes: string;
  shifts: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  reachCm: string;
  capacityAtReachKg: string;
  minutes: string;
  depthCm: string;
  ground: string;
  bucketLiters: string;
  machine: string;
  equipment: string;
  delivery: boolean;
  shift: boolean;
  access: string;
  distanceKm: string;
  region: string;
  pickup: string;
  destination: string;
  scheduledAt: string;
  isUrgent: boolean;
  name: string;
  phone: string;
  comment: string;
  consentAccepted: boolean;
};
type NumericKey = {
  [Key in keyof Form]: Form[Key] extends string ? Key : never;
}[keyof Form];
type Field = readonly [
  key: NumericKey,
  label: string,
  type?: "number",
  unit?: string,
];
type Quote = PriceResult & {
  demo: boolean;
  manualDistance: boolean;
  verifiedDistance?: boolean;
};
type RouteReading = {
  pickup: string;
  destination: string;
  proof?: string;
  distanceMeters?: number;
  preview?: string;
  message: string;
};

const fieldsByKind = {
  ROUTE: [
    ["vehicleMake", "Марка"],
    ["vehicleModel", "Модель"],
    ["weightKg", "Масса автомобиля", "number", "кг"],
    ["access", "Особенности подъезда"],
  ],
  TRIP: [
    ["task", "Материал"],
    ["volumeLiters", "Объём груза", "number", "л"],
    ["weightKg", "Масса груза", "number", "кг"],
    ["bodyCapacityLiters", "Объём кузова", "number", "л"],
    ["payloadCapacityKg", "Грузоподъёмность", "number", "кг"],
    ["waitingMinutes", "Ожидание", "number", "мин"],
    ["shifts", "Количество смен", "number"],
    ["access", "Условия погрузки и разгрузки"],
  ],
  CRANE_HOUR: [
    ["task", "Что нужно перевезти"],
    ["weightKg", "Масса груза", "number", "кг"],
    ["lengthCm", "Длина груза", "number", "см"],
    ["widthCm", "Ширина груза", "number", "см"],
    ["heightCm", "Высота груза", "number", "см"],
    ["reachCm", "Вылет стрелы", "number", "см"],
    ["capacityAtReachKg", "Допустимая нагрузка на этом вылете", "number", "кг"],
    ["minutes", "Время работы крана", "number", "мин"],
    ["access", "Условия погрузки и разгрузки"],
  ],
  WORK_HOUR: [
    ["task", "Какие работы нужны"],
    ["ground", "Тип грунта"],
    ["volumeLiters", "Объём работ", "number", "л"],
    ["depthCm", "Глубина", "number", "см"],
    ["machine", "Тип экскаватора"],
    ["bucketLiters", "Размер ковша", "number", "л"],
    ["minutes", "Время работы", "number", "мин"],
    ["equipment", "Дополнительное оборудование"],
  ],
  MANUAL: [["task", "Какие работы нужны"]],
} satisfies Record<CalculationOption["pricingModel"], readonly Field[]>;

const privateKeys = [
  "region",
  "pickup",
  "destination",
  "scheduledAt",
  "name",
  "phone",
  "comment",
  "consentAccepted",
] as const;
const carryFields = [
  "categorySlug",
  "serviceSlug",
  "vehicleType",
  "workOption",
  "weightKg",
  "moving",
  "accident",
  "lockedWheels",
  "lockedSteering",
  "volumeLiters",
  "bodyCapacityLiters",
  "payloadCapacityKg",
  "waitingMinutes",
  "shifts",
  "lengthCm",
  "widthCm",
  "heightCm",
  "reachCm",
  "capacityAtReachKg",
  "minutes",
  "depthCm",
  "bucketLiters",
  "delivery",
  "shift",
  "task",
  "ground",
  "machine",
  "equipment",
  "access",
  "vehicleMake",
  "vehicleModel",
  "pickup",
  "destination",
] as const;
let calculationDraft: Partial<Pick<Form, (typeof carryFields)[number]>> | null =
  null;
const noSubscription = () => () => {};

function inputNumber(value?: string): number | undefined {
  return value?.trim() ? Number(value) : undefined;
}

function parseDetails(values: Form, kind: CalculationOption["pricingModel"]) {
  const n = (name: NumericKey) => inputNumber(values[name]);
  const access = values.access || undefined;

  switch (kind) {
    case "ROUTE":
      return detailsSchema.safeParse({
        kind,
        access,
        vehicleType: values.vehicleType,
        workOption: values.workOption || undefined,
        vehicleMake: values.vehicleMake || undefined,
        vehicleModel: values.vehicleModel || undefined,
        weightKg: n("weightKg"),
        moving: values.moving,
        accident: values.accident,
        lockedSteering: values.lockedSteering,
        lockedWheels: values.lockedWheels,
      });
    case "TRIP":
      return detailsSchema.safeParse({
        kind,
        access,
        material: values.task,
        weightKg: n("weightKg"),
        volumeLiters: n("volumeLiters"),
        bodyCapacityLiters: n("bodyCapacityLiters"),
        payloadCapacityKg: n("payloadCapacityKg"),
        waitingMinutes: n("waitingMinutes"),
        shifts: n("shifts"),
      });
    case "CRANE_HOUR":
      return detailsSchema.safeParse({
        kind,
        access,
        cargo: values.task,
        vehicleType:
          values.vehicleType === "unknown" ? undefined : values.vehicleType,
        workOption: values.workOption || undefined,
        weightKg: n("weightKg"),
        lengthCm: n("lengthCm"),
        widthCm: n("widthCm"),
        heightCm: n("heightCm"),
        reachCm: n("reachCm"),
        capacityAtReachKg: n("capacityAtReachKg"),
        minutes: n("minutes"),
      });
    case "WORK_HOUR":
      return detailsSchema.safeParse({
        kind,
        work: values.task,
        ground: values.ground || undefined,
        volumeLiters: n("volumeLiters"),
        depthCm: n("depthCm"),
        machine: values.machine || undefined,
        bucketLiters: n("bucketLiters"),
        minutes: n("minutes"),
        delivery: values.delivery,
        shift: values.shift,
        equipment: values.equipment || undefined,
      });
    case "MANUAL":
      return detailsSchema.safeParse({ kind, work: values.task });
  }
}

function formatDetailsError(path: string | undefined): string {
  if (path && ["work", "material", "cargo"].includes(path))
    return "Кратко опиши, какую работу нужно выполнить.";
  const field = Object.values(fieldsByKind)
    .flat()
    .find(([name]) => name === path);
  return field ? `Проверь поле «${field[1]}».` : "Проверь параметры техники.";
}

const defaultVehicleOptions = [
  { key: "car", label: "Легковой" },
  { key: "suv", label: "Внедорожник" },
  { key: "minibus", label: "Микроавтобус" },
  { key: "motorcycle", label: "Мотоцикл" },
];

function VehiclePricingFields({
  rateCard,
  register,
}: {
  rateCard: CalculationOption["rateCard"] | undefined;
  register: UseFormRegister<Form>;
}) {
  return (
    <div className="field-grid">
      <label className="field">
        Тип автомобиля
        <select {...register("vehicleType")}>
          <option value="unknown">Не знаю</option>
          {(rateCard?.transport ?? defaultVehicleOptions).map(
            ({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ),
          )}
        </select>
      </label>
      {!!rateCard?.specialWork.length && (
        <label className="field">
          Спецработы
          <select {...register("workOption")}>
            <option value="">Обычная перевозка</option>
            {rateCard.specialWork.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
            <option value="other">Другая задача</option>
          </select>
        </label>
      )}
    </div>
  );
}

function ParameterFields({
  kind,
  rateCard,
  register,
}: {
  kind: CalculationOption["pricingModel"];
  rateCard: CalculationOption["rateCard"];
  register: UseFormRegister<Form>;
}) {
  return (
    <>
      {(kind === "ROUTE" || (kind === "CRANE_HOUR" && rateCard)) && (
        <VehiclePricingFields rateCard={rateCard} register={register} />
      )}
      {kind === "ROUTE" && (
        <div className="checkboxes">
          <label>
            <input type="checkbox" {...register("moving")} /> Автомобиль на ходу
          </label>
          <label>
            <input type="checkbox" {...register("lockedWheels")} /> Колёса
            заблокированы
          </label>
          <label>
            <input type="checkbox" {...register("lockedSteering")} /> Руль
            заблокирован
          </label>
          <label>
            <input type="checkbox" {...register("accident")} /> Автомобиль после
            ДТП
          </label>
        </div>
      )}
      <div className="field-grid">
        {fieldsByKind[kind].map(([key, label, type, unit]) => (
          <label className="field" key={key}>
            {unit ? `${label}, ${unit}` : label}
            <input
              type={type ?? "text"}
              min={type === "number" ? 1 : undefined}
              step={type === "number" ? 1 : undefined}
              {...register(key)}
            />
          </label>
        ))}
      </div>
      {kind === "WORK_HOUR" && (
        <div className="checkboxes">
          <label>
            <input type="checkbox" defaultChecked {...register("delivery")} />{" "}
            Нужна доставка техники
          </label>
          <label>
            <input type="checkbox" {...register("shift")} /> Расчёт по сменам
          </label>
        </div>
      )}
    </>
  );
}

function QuoteResult({ quote }: { quote: Quote }) {
  return (
    <div className="quote-results" role="status">
      {quote.demo && (
        <p className="notice">Демонстрационный тариф для локальной проверки.</p>
      )}
      {quote.status === "estimated" ? (
        <>
          <p className="quote-total">{formatKopecks(quote.totalKopecks)}</p>
          <ul>
            {quote.lines.map((entry) => (
              <li key={entry.label}>
                <span>{entry.label}</span>
                <strong>{formatKopecks(entry.amountKopecks)}</strong>
              </li>
            ))}
          </ul>
          <p>
            Стоимость предварительная. Окончательная цена согласовывается с
            диспетчером.
          </p>
          {quote.verifiedDistance && (
            <p>Расчёт учитывает расстояние по данным Яндекс Карт.</p>
          )}
          {quote.manualDistance && (
            <p>
              Расчёт учитывает введённое тобой расстояние. Маршрут проверит
              диспетчер.
            </p>
          )}
        </>
      ) : (
        <p>{quote.reason}</p>
      )}
    </div>
  );
}

export function OrderFlow({ options, mode, preselect, consent }: Props) {
  const router = useRouter();
  const maps = useMapPreferences();
  const [mapsAllowed, setMapsAllowed] = useState(false);
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const form = useForm<Form>({
    defaultValues: {
      categorySlug:
        options.find(({ slug }) => slug === preselect)?.slug ??
        options[0]?.slug,
      serviceSlug: "",
      vehicleType: "unknown",
      workOption: "",
      isUrgent: mode === "quick",
      region: "Москва",
      delivery: true,
    },
  });
  const { register, control, getValues, setValue, trigger, formState } = form;
  const categorySlug = useWatch({ control, name: "categorySlug" });
  const urgent = useWatch({ control, name: "isUrgent" });
  const pickup = useWatch({ control, name: "pickup" }) ?? "";
  const destination = useWatch({ control, name: "destination" }) ?? "";
  const [checkedRoute, setCheckedRoute] = useState<RouteReading | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const currentRoute =
    mapsAllowed &&
    checkedRoute?.pickup === pickup.trim() &&
    checkedRoute.destination === destination.trim()
      ? checkedRoute
      : null;
  const category = options.find(({ slug }) => slug === categorySlug);
  const [step, setStep] = useState(0);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const started = useRef(false);
  const reportedSteps = useRef(new Set<number>());
  const submitted = useRef(false);
  const requestKey = useRef<{ signature: string; id: string } | null>(null);
  const quick = mode === "quick";
  const calculator = mode === "calculator";
  const canPlanRoute =
    category && ["ROUTE", "TRIP", "CRANE_HOUR"].includes(category.pricingModel);

  useEffect(() => {
    if (mode !== "order") return;
    const draft = calculationDraft;
    calculationDraft = null;
    if (
      !draft ||
      !options.some(({ slug }) => slug === draft.categorySlug) ||
      (preselect && draft.categorySlug !== preselect)
    )
      return;
    for (const field of carryFields) {
      const value = draft[field];
      if (value !== undefined) setValue(field, value);
    }
  }, [mode, options, preselect, setValue]);

  function recordStart() {
    if (started.current) return;
    started.current = true;
    recordProductEvent(calculator ? "calculator_started" : "order_started", {
      mode,
      category: getValues("categorySlug"),
    });
  }

  function resetQuote() {
    revision.current += 1;
    setQuote(null);
    setError("");
  }

  function detailsFor(values: Form): Details | null {
    if (!category) {
      setError("Выбери категорию техники.");
      return null;
    }
    const parsed = parseDetails(values, category.pricingModel);
    if (!parsed.success) {
      setError(
        formatDetailsError(String(parsed.error.issues[0]?.path[0] || "")),
      );
      return null;
    }
    return parsed.data;
  }

  async function calculate() {
    const values = getValues();
    const details = detailsFor(values);
    if (!details) return;
    const distanceKm = inputNumber(values.distanceKm);
    if (
      distanceKm !== undefined &&
      (!Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > 2000)
    ) {
      setError("Укажи расстояние от 0,01 до 2 000 км.");
      return;
    }
    const verifiedDistance =
      distanceKm === undefined ? currentRoute?.distanceMeters : undefined;
    await send(
      "/api/calculate",
      {
        categorySlug: values.categorySlug,
        details,
        distanceMeters:
          distanceKm === undefined
            ? verifiedDistance
            : Math.round(distanceKm * 1000),
      },
      (data) => {
        const calculation = data as Quote;
        recordProductEvent("calculator_completed", {
          mode,
          category: values.categorySlug,
          result: calculation.status === "estimated" ? "estimated" : "manual",
        });
        setQuote({
          ...calculation,
          manualDistance: distanceKm !== undefined,
          verifiedDistance: verifiedDistance !== undefined,
        });
      },
    );
  }

  async function send(
    path: string,
    input: object,
    done: (data: unknown) => void,
    key?: string,
  ): Promise<boolean> {
    const currentRevision = revision.current;
    setBusy(true);
    setError("");

    try {
      const response = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(key && { "Idempotency-Key": key }),
        },
        body: JSON.stringify(input),
      });
      const body = await response.json();
      if (currentRevision !== revision.current) return true;
      if (!response.ok) {
        const details = body.fieldErrors
          ? Object.values(body.fieldErrors).join(" ")
          : "";
        setError([body.message, details].filter(Boolean).join(" "));
        return false;
      }
      done(body.data);
      return true;
    } catch {
      setError("Не удалось связаться с сервером. Попробуй ещё раз.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function checkRoute() {
    const input = { pickup: pickup.trim(), destination: destination.trim() };
    if (
      !mapsAllowed ||
      !maps.route ||
      input.pickup.length < 5 ||
      input.destination.length < 5
    )
      return;
    setRouteLoading(true);
    const fallback =
      "Маршрут уточнит диспетчер. Можно продолжить с указанными адресами.";
    try {
      const response = await fetch("/api/maps/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("Route unavailable");
      const { data } = (await response.json()) as {
        data: {
          status: "manual" | "estimated";
          distanceMeters?: number;
          mode?: "truck" | "driving";
          proof?: string;
          preview?: string;
        };
      };
      if (
        data.status === "estimated" &&
        typeof data.distanceMeters === "number"
      ) {
        const km = new Intl.NumberFormat("ru-RU", {
          maximumFractionDigits: 1,
        }).format(data.distanceMeters / 1000);
        if (calculator) resetQuote();
        setCheckedRoute({
          ...input,
          proof: data.proof,
          distanceMeters: data.proof ? data.distanceMeters : undefined,
          preview: data.preview?.startsWith("data:image/png;base64,")
            ? data.preview
            : undefined,
          message: `${km} км по данным Яндекс Карт. ${
            data.mode === "driving"
              ? "Это предварительный маршрут для легкового автомобиля. Проезд техники проверит диспетчер."
              : "Проезд и ограничения техники подтвердит диспетчер."
          }`,
        });
      } else setCheckedRoute({ ...input, message: fallback });
    } catch {
      setCheckedRoute({ ...input, message: fallback });
    } finally {
      setRouteLoading(false);
    }
  }

  async function advanceOrSubmit() {
    if (busy) return;
    if (calculator) {
      await calculate();
      return;
    }
    const values = getValues();
    if (!quick && step < 3) {
      if (step === 0 && !category) return setError("Выбери категорию техники.");
      if (step === 1 && !detailsFor(values)) return;
      if (step === 2) {
        const required: (keyof Form)[] = ["pickup"];
        if (!urgent) required.push("scheduledAt");
        if (
          category &&
          ["ROUTE", "TRIP", "CRANE_HOUR"].includes(category.pricingModel)
        )
          required.push("destination");
        if (!(await trigger(required))) return;
      }
      setError("");
      const completedStep = ([1, 2, 3] as const)[step];
      if (completedStep && !reportedSteps.current.has(completedStep)) {
        reportedSteps.current.add(completedStep);
        recordProductEvent("order_step_completed", {
          mode,
          category: values.categorySlug,
          step: completedStep,
        });
      }
      setStep(step + 1);
      return;
    }

    if (!consent || !(await trigger([...privateKeys]))) return;
    const details = detailsFor(values);
    if (!details) return;

    const parsed = orderInputSchema.safeParse({
      source: quick ? "QUICK" : "WEB",
      attribution: captureAttribution(),
      categorySlug: values.categorySlug,
      serviceSlug: values.serviceSlug || undefined,
      consentVersion: consent.version,
      consentAccepted: values.consentAccepted,
      details,
      region: values.region,
      pickup: values.pickup,
      destination: values.destination || undefined,
      routeProof: currentRoute?.proof,
      scheduledAt:
        !values.isUrgent && values.scheduledAt
          ? `${values.scheduledAt}:00+03:00`
          : undefined,
      isUrgent: values.isUrgent,
      name: values.name,
      phone: values.phone,
      comment: values.comment || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues.map((issue) => issue.message).join(" "));
      return;
    }
    const signature = JSON.stringify(parsed.data);
    if (requestKey.current?.signature !== signature) {
      requestKey.current = { signature, id: crypto.randomUUID() };
    }
    const success = await send(
      "/api/orders",
      parsed.data,
      (data) => {
        const receipt = data as { successPath: string };
        if (!submitted.current) {
          submitted.current = true;
          if (!quick)
            recordProductEvent("order_step_completed", {
              mode,
              category: values.categorySlug,
              step: 4,
            });
          recordProductEvent("order_submitted", {
            mode,
            category: values.categorySlug,
          });
          if (quick)
            recordProductEvent("quick_order_submitted", {
              mode,
              category: values.categorySlug,
            });
        }
        window.location.assign(receipt.successPath);
      },
      requestKey.current.id,
    );
    if (!success)
      recordProductEvent("order_submission_failed", {
        mode,
        category: values.categorySlug,
      });
  }

  function continueFromQuote() {
    const values = getValues();
    calculationDraft = Object.fromEntries(
      carryFields.map((field) => [field, values[field]]),
    );
    router.push(`/order?category=${encodeURIComponent(values.categorySlug)}`);
  }

  if (!options.length)
    return <p className="notice">Сейчас в каталоге нет доступной техники.</p>;
  if (!calculator && !consent)
    return (
      <p className="notice">
        Приём заявок сейчас недоступен.{" "}
        <Link className="text-link" href="/contacts">
          Открыть контакты
        </Link>
      </p>
    );

  const mapChoice = (maps.suggest ||
    (maps.route && !quick && canPlanRoute)) && (
    <div className="checkboxes">
      <label>
        <input
          type="checkbox"
          disabled={routeLoading}
          checked={mapsAllowed}
          onChange={(event) => {
            setMapsAllowed(event.target.checked);
            setCheckedRoute(null);
          }}
        />
        Отправить адреса в Яндекс Карты{" "}
        {maps.suggest && maps.route && !quick
          ? "для подсказок и проверки маршрута"
          : maps.suggest
            ? "для подсказок"
            : "для проверки маршрута"}
      </label>
    </div>
  );
  const routeCheck = mapsAllowed &&
    maps.route &&
    pickup.trim().length >= 5 &&
    destination.trim().length >= 5 && (
      <div className="route-estimate">
        <button
          className="button button-secondary"
          type="button"
          disabled={routeLoading}
          onClick={() => void checkRoute()}
        >
          {routeLoading ? "Проверяем маршрут…" : "Проверить маршрут"}
        </button>
        {currentRoute && <p role="status">{currentRoute.message}</p>}
        {currentRoute?.preview && (
          <figure className="route-preview">
            <Image
              src={currentRoute.preview}
              width={600}
              height={320}
              unoptimized
              alt="Предварительный маршрут между метками A и B на Яндекс Картах"
            />
            <figcaption>
              Метка A — адрес подачи. Метка B — адрес назначения.
            </figcaption>
          </figure>
        )}
      </div>
    );

  return (
    <form
      className="service-form"
      method="post"
      noValidate
      onChange={() => {
        recordStart();
        resetQuote();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        recordStart();
        void advanceOrSubmit();
      }}
    >
      {!calculator && !quick && (
        <ol className="form-progress" aria-label="Шаги оформления">
          {["Техника", "Параметры", "Адрес и время", "Контакты"].map(
            (label, index) => (
              <li
                key={label}
                aria-current={step === index ? "step" : undefined}
              >
                {label}
              </li>
            ),
          )}
        </ol>
      )}
      <fieldset disabled={!hydrated || busy}>
        {(calculator || step === 0) && !quick && (
          <div className="field-grid">
            <label className="field">
              Категория
              <select
                defaultValue={categorySlug}
                {...register("categorySlug", {
                  onChange: (event) => {
                    setValue("serviceSlug", "");
                    setValue("vehicleType", "unknown");
                    setValue("workOption", "");
                    recordProductEvent("service_selected", {
                      mode,
                      category: event.target.value,
                    });
                  },
                })}
              >
                {options.map(({ slug, title }) => (
                  <option key={slug} value={slug}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            {!calculator && Boolean(category?.services.length) && (
              <label className="field">
                Услуга
                <select {...register("serviceSlug")}>
                  <option value="">Уточню с диспетчером</option>
                  {category?.services.map(({ slug, title }) => (
                    <option key={slug} value={slug}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
        {category && (calculator || step === 1) && !quick && (
          <ParameterFields
            kind={category.pricingModel}
            rateCard={category.rateCard}
            register={register}
          />
        )}
        {calculator && canPlanRoute && (
          <>
            <label className="field">
              Расстояние, км <span>Если известно</span>
              <input
                type="number"
                min={0.01}
                max={2000}
                step={0.01}
                {...register("distanceKm")}
              />
            </label>
            {(maps.suggest || maps.route) && (
              <details className="calculator-route">
                <summary>
                  {maps.route
                    ? "Проверить расстояние по адресам"
                    : "Посмотреть подсказки адресов"}
                </summary>
                <div className="calculator-route-fields">
                  {mapChoice}
                  <AddressInput
                    suggestionsEnabled={mapsAllowed && maps.suggest}
                    label="Адрес подачи"
                    value={pickup}
                    binding={register("pickup", { maxLength: 300 })}
                    choose={(value) =>
                      setValue("pickup", value, { shouldDirty: true })
                    }
                  />
                  <AddressInput
                    suggestionsEnabled={mapsAllowed && maps.suggest}
                    label="Адрес назначения"
                    value={destination}
                    binding={register("destination", { maxLength: 300 })}
                    choose={(value) =>
                      setValue("destination", value, { shouldDirty: true })
                    }
                  />
                  {routeCheck}
                </div>
              </details>
            )}
          </>
        )}
        {!calculator && (quick || step === 2) && (
          <>
            {quick && (
              <VehiclePricingFields
                rateCard={category?.rateCard}
                register={register}
              />
            )}
            <label className="field">
              Город или район
              <input
                {...register("region", {
                  required: true,
                  minLength: 2,
                  maxLength: 100,
                })}
              />
            </label>
            {mapChoice}
            <AddressInput
              suggestionsEnabled={mapsAllowed && maps.suggest}
              label="Адрес подачи"
              value={pickup}
              binding={register("pickup", {
                required: "Укажи адрес подачи.",
                minLength: { value: 5, message: "Укажи полный адрес." },
                maxLength: 350,
              })}
              choose={(value) =>
                setValue("pickup", value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
            {formState.errors.pickup && (
              <p className="form-error">{formState.errors.pickup.message}</p>
            )}
            {category?.pricingModel !== "WORK_HOUR" && (
              <AddressInput
                suggestionsEnabled={mapsAllowed && maps.suggest}
                label="Адрес назначения"
                hint={quick ? "Если известен" : undefined}
                value={destination}
                binding={register("destination", {
                  required:
                    !quick && category?.pricingModel !== "MANUAL"
                      ? "Укажи адрес назначения."
                      : false,
                  maxLength: 350,
                })}
                choose={(value) =>
                  setValue("destination", value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            )}
            {!quick && canPlanRoute && routeCheck}
            {formState.errors.destination && (
              <p className="form-error">
                {formState.errors.destination.message}
              </p>
            )}
            {!quick && (
              <div className="checkboxes">
                <label>
                  <input type="checkbox" {...register("isUrgent")} /> Как можно
                  скорее
                </label>
              </div>
            )}
            {!quick && !urgent && (
              <label className="field">
                Дата и время подачи по Москве
                <input
                  type="datetime-local"
                  {...register("scheduledAt", {
                    required: urgent ? false : "Выбери дату и время.",
                  })}
                />
              </label>
            )}
            {formState.errors.scheduledAt && !urgent && (
              <p className="form-error">
                {formState.errors.scheduledAt.message}
              </p>
            )}
          </>
        )}
        {!calculator && (quick || step === 3) && consent && (
          <>
            <div className="field-grid">
              <label className="field">
                Имя
                <input
                  autoComplete="given-name"
                  {...register("name", {
                    required: "Укажи имя.",
                    minLength: 2,
                    maxLength: 100,
                  })}
                />
              </label>
              <label className="field">
                Телефон
                <input
                  type="tel"
                  autoComplete="tel"
                  {...register("phone", { required: "Укажи телефон." })}
                />
              </label>
            </div>
            {formState.errors.name && (
              <p className="form-error">
                {formState.errors.name.message || "Проверь имя."}
              </p>
            )}
            {formState.errors.phone && (
              <p className="form-error">{formState.errors.phone.message}</p>
            )}
            <label className="field">
              Комментарий <span>Если есть</span>
              <textarea rows={3} maxLength={1200} {...register("comment")} />
            </label>
            {consent.isDemo && (
              <p className="notice">
                Локальная проверка. Используй вымышленные контакты и адреса.
              </p>
            )}
            <details className="consent-text">
              <summary>Текст согласия на обработку данных</summary>
              <p>{consent.text}</p>
            </details>
            <div className="checkboxes">
              <label>
                <input
                  type="checkbox"
                  {...register("consentAccepted", {
                    required: "Подтверди согласие.",
                  })}
                />{" "}
                Даю согласие на обработку данных
              </label>
            </div>
            {formState.errors.consentAccepted && (
              <p className="form-error">
                {formState.errors.consentAccepted.message}
              </p>
            )}
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          {!calculator && !quick && step > 0 && (
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setStep(step - 1);
                setError("");
              }}
            >
              Назад
            </button>
          )}
          <button className="button button-primary" type="submit">
            {busy
              ? "Обрабатываем…"
              : calculator
                ? "Рассчитать"
                : !quick && step < 3
                  ? "Продолжить"
                  : "Отправить заявку"}
          </button>
        </div>
      </fieldset>
      {quote && calculator && (
        <>
          <QuoteResult quote={quote} />
          <button
            type="button"
            className="button button-secondary"
            onClick={continueFromQuote}
          >
            Перейти к заявке
          </button>
        </>
      )}
    </form>
  );
}
