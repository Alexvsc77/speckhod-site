import { describe, expect, it } from "vitest";

import { genericStatusTargets, mayTransition } from "@/modules/orders/statuses";

describe("CRM order workflow", () => {
  it("prevents skipped milestones and mutation of terminal orders", () => {
    expect(mayTransition("NEW", "ACCEPTED")).toBe(true);
    expect(mayTransition("NEW", "ASSIGNED")).toBe(false);
    expect(mayTransition("COMPLETED", "DISPUTED")).toBe(false);
    expect(mayTransition("CANCELLED", "NEW")).toBe(false);
  });

  it("requires separate commands to confirm price, book a vehicle or complete a job", () => {
    expect(genericStatusTargets("PRICE_NEGOTIATION")).not.toContain(
      "PRICE_CONFIRMED",
    );
    expect(genericStatusTargets("SEARCHING_PARTNER")).not.toContain("ASSIGNED");
    expect(genericStatusTargets("IN_PROGRESS")).not.toContain("COMPLETED");
    expect(mayTransition("ASSIGNED", "SEARCHING_PARTNER")).toBe(true);
    expect(genericStatusTargets("PARTNER_CONFIRMED")).toContain("EN_ROUTE");
  });
});
