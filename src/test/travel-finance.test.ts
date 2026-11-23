import { describe, expect, it } from "vitest";

import { calculateTripTotals, defaultJapanExpenses } from "@/lib/travel-finance";

describe("custom trip pricing", () => {
  it("calculates the example package total, expenses, gross profit, and margin", () => {
    const totals = calculateTripTotals(defaultJapanExpenses, 50000);

    expect(totals.packageAmount).toBe(150000);
    expect(totals.totalExpenses).toBe(100000);
    expect(totals.grossProfit).toBe(50000);
    expect(totals.profitMarginPercent).toBeCloseTo(33.33, 2);
  });
});