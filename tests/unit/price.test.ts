import { describe, expect, it } from "vitest";

import { calculatePrice } from "@/modules/pricing/price";

describe("server-side preliminary pricing", () => {
  it("deducts included towing distance and adds approved extras using integer kopecks", () => {
    const result = calculatePrice(
      { kind: "ROUTE", vehicleType: "suv", lockedWheels: true },
      {
        baseKopecks: "300000",
        perKmKopecks: "8000",
        includedMeters: 5000,
        suvKopecks: "100000",
        lockedWheelsKopecks: "100000",
      },
      12750,
    );
    expect(result).toMatchObject({
      status: "estimated",
      totalKopecks: "562000",
    });
  });

  it("requires a towing route and routes difficult loading to manual confirmation", () => {
    const rules = {
      baseKopecks: "300000",
      perKmKopecks: "8000",
      includedMeters: 0,
    };
    expect(
      calculatePrice({ kind: "ROUTE", vehicleType: "car" }, rules),
    ).toMatchObject({ status: "manual" });
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "car", accident: true },
        rules,
        1000,
      ),
    ).toMatchObject({ status: "manual" });
  });

  it("uses whichever trip count is larger and never assumes unknown cargo weight", () => {
    const rules = {
      mode: "trip",
      perTripKopecks: "400000",
      perKmKopecks: "12000",
    };
    const load = {
      kind: "TRIP" as const,
      material: "Песок",
      volumeLiters: 12000,
      bodyCapacityLiters: 12000,
      payloadCapacityKg: 10000,
    };
    expect(
      calculatePrice({ ...load, weightKg: 30000 }, rules, 10000),
    ).toMatchObject({ status: "estimated", totalKopecks: "1560000" });
    expect(calculatePrice(load, rules, 10000)).toMatchObject({
      status: "manual",
    });
  });

  it("checks the crane load chart at the selected reach before quoting", () => {
    const rules = {
      baseKopecks: "500000",
      perKmKopecks: "10000",
      perHourKopecks: "200000",
    };
    const cargo = {
      kind: "CRANE_HOUR" as const,
      cargo: "Бытовка",
      weightKg: 1750,
      lengthCm: 500,
      widthCm: 260,
      heightCm: 240,
      reachCm: 400,
      minutes: 90,
    };
    expect(
      calculatePrice({ ...cargo, capacityAtReachKg: 1500 }, rules, 20000),
    ).toMatchObject({ status: "manual" });
    expect(
      calculatePrice({ ...cargo, capacityAtReachKg: 2000 }, rules, 20000),
    ).toMatchObject({ status: "estimated", totalKopecks: "1000000" });
  });

  it("applies the excavator minimum, delivery, and explicitly configured shift rates", () => {
    const rules = {
      deliveryKopecks: "600000",
      perHourKopecks: "250000",
      minimumMinutes: 240,
      perShiftKopecks: "1300000",
      shiftMinutes: 480,
    };
    const work = {
      kind: "WORK_HOUR" as const,
      work: "Траншея",
      minutes: 60,
      delivery: true,
    };
    expect(calculatePrice(work, rules)).toMatchObject({
      status: "estimated",
      totalKopecks: "1600000",
    });
    expect(calculatePrice({ ...work, shift: true }, rules)).toMatchObject({
      status: "estimated",
      totalKopecks: "1900000",
    });
  });
});

describe("fixed-distance vehicle tariffs", () => {
  const towRate = {
    distancePricing: "fixed-through-distance",
    transport: [
      {
        key: "car",
        label: "Легковой автомобиль или мотоцикл",
        priceKopecks: "400000",
        quotedDistanceKm: 100,
      },
      {
        key: "crossover",
        label: "Паркетник",
        priceKopecks: "450000",
        quotedDistanceKm: 100,
      },
    ],
    specialWork: [
      { key: "stuck-ditch", label: "Кювет", baseKopecks: "500000", from: true },
    ],
  };

  it("charges the same amount at 50 and 100 km and routes a longer trip to the dispatcher", () => {
    const car = { kind: "ROUTE", vehicleType: "car", moving: false } as const;
    for (const meters of [50_000, 100_000]) {
      expect(calculatePrice(car, towRate, meters)).toMatchObject({
        status: "estimated",
        totalKopecks: "400000",
      });
    }
    expect(calculatePrice(car, towRate, 100_001)).toMatchObject({
      status: "manual",
      reason: expect.stringContaining("свыше 100 км"),
    });
  });

  it("uses the selected class and passes additional or unpriced work to the dispatcher", () => {
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "motorcycle" },
        towRate,
        100_000,
      ),
    ).toMatchObject({ status: "estimated", totalKopecks: "400000" });
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "crossover" },
        towRate,
        100_000,
      ),
    ).toMatchObject({ status: "estimated", totalKopecks: "450000" });
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "minibus" },
        towRate,
        100_000,
      ),
    ).toMatchObject({ status: "manual" });
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "car", workOption: "stuck-ditch" },
        towRate,
        50_000,
      ),
    ).toMatchObject({ status: "manual" });
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "car", lockedWheels: true },
        towRate,
        50_000,
      ),
    ).toMatchObject({ status: "manual" });
  });

  it("sends motorcycles to manual pricing when the rates do not list them", () => {
    expect(
      calculatePrice(
        { kind: "ROUTE", vehicleType: "motorcycle" },
        { ...towRate, motorcycleUsesPassengerRate: false },
        100_000,
      ),
    ).toMatchObject({ status: "manual" });
  });

  it("uses the configured limit for a manipulator and checks a declared overload", () => {
    const rules = {
      distancePricing: "fixed-through-distance",
      transport: [
        {
          key: "heavy-suv",
          label: "Тяжёлый внедорожник",
          priceKopecks: "1500000",
          quotedDistanceKm: 150,
        },
      ],
    };
    const load = {
      kind: "CRANE_HOUR",
      cargo: "Внедорожник",
      vehicleType: "heavy-suv",
      weightKg: 2250,
    } as const;
    expect(calculatePrice(load, rules, 150_000)).toMatchObject({
      status: "estimated",
      totalKopecks: "1500000",
    });
    expect(calculatePrice(load, rules, 150_001)).toMatchObject({
      status: "manual",
    });
    expect(
      calculatePrice({ ...load, capacityAtReachKg: 2000 }, rules, 50_000),
    ).toMatchObject({ status: "manual" });
  });
});
