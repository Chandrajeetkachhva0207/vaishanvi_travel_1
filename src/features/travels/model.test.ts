import { describe, expect, it } from "vitest";
import { createDemoDuties } from "./demo-data";
import {
  startDuty,
  stopDuty,
  completeDuty,
  distance,
  expenseTotals,
  validateDuty,
  assignedDuties,
  type Duty,
} from "./model";
function duty(): Duty {
  const row = createDemoDuties().find((d) => d.status === "upcoming");
  if (!row) throw new Error("Missing fixture");
  return row;
}
describe("Duty workflow rules", () => {
  it("driver demo dashboard shows only duties assigned to that driver", () => {
    const rows = createDemoDuties();
    const assigned = assignedDuties(rows, "d1");
    expect(assigned.map((d) => d.id)).toEqual(["VT-2026-0108", "VT-2026-0111", "VT-2026-0105"]);
    expect(assignedDuties(rows, "missing")).toEqual([]);
  });
  it("starts an upcoming duty using the entered starting odometer", () => {
    const d = startDuty(duty(), 24580, "2026-12-02T09:00:00Z");
    expect(d.status).toBe("ongoing");
    expect(d.startKm).toBe(24580);
    expect(d.startedAt).toBe("2026-12-02T09:00:00Z");
  });
  it("rejects a negative starting odometer", () => {
    expect(() => startDuty(duty(), -1)).toThrow("valid starting");
  });
  it("prevents starting an already ongoing duty", () => {
    expect(() => startDuty(startDuty(duty(), 24580), 24580)).toThrow("Only upcoming");
  });
  it("calculates travelled distance from entered odometers only", () => {
    const d = stopDuty(startDuty(duty(), 24580), 24760);
    expect(distance(d)).toBe(180);
  });
  it("does not invent distance before the ending reading exists", () => {
    expect(distance(startDuty(duty(), 24580))).toBeNull();
  });
  it("rejects an ending reading below the starting reading", () => {
    expect(() => stopDuty(startDuty(duty(), 24580), 24579)).toThrow("at least");
  });
  it("stopping preserves ongoing status until signature and completion", () => {
    const d = stopDuty(startDuty(duty(), 24580), 24760);
    expect(d.status).toBe("ongoing");
    expect(d.endedAt).not.toBe("");
  });
  it("requires a signature to complete a stopped duty", () => {
    expect(() => completeDuty(stopDuty(startDuty(duty(), 24580), 24760))).toThrow(
      "customer signature",
    );
  });
  it("requires the duty to be stopped before completion", () => {
    expect(() =>
      completeDuty({ ...startDuty(duty(), 24580), signature: "data:image/png;base64,test" }),
    ).toThrow("Stop the duty");
  });
  it("completes a stopped, signed duty", () => {
    const d = completeDuty({
      ...stopDuty(startDuty(duty(), 24580), 24760),
      signature: "data:image/png;base64,test",
    });
    expect(d.status).toBe("completed");
  });
  it("automatically totals fuel, parking, toll, and other expenses", () => {
    const d = {
      ...duty(),
      fuel: [{ id: "f", amount: 1900, litres: 20, date: "2026-12-02", receipt: "", station: "" }],
      expenses: [
        { id: "p", kind: "Parking" as const, amount: 100, description: "Parking", receipt: "" },
        { id: "t", kind: "Toll" as const, amount: 320, description: "Toll", receipt: "" },
        { id: "o", kind: "Other" as const, amount: 50, description: "Other", receipt: "" },
      ],
    };
    expect(expenseTotals(d)).toEqual({
      fuel: 1900,
      parking: 100,
      toll: 320,
      other: 50,
      total: 2370,
    });
  });
  it("requires a valid passenger mobile", () => {
    expect(validateDuty({ ...duty(), mobile: "123" })).toContain("valid passenger mobile");
  });
  it("rejects end dates before start dates", () => {
    expect(validateDuty({ ...duty(), startDate: "2026-12-03", endDate: "2026-12-02" })).toBe(
      "End date cannot be before start date.",
    );
  });
  it("requires driver and vehicle selection", () => {
    expect(validateDuty({ ...duty(), driverId: "", vehicleId: "" })).toBe(
      "Please complete all required fields.",
    );
  });
});
