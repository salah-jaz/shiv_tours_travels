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

  it("calculates profit from the edited customer price and expense total", () => {
    const changedExpenses = { ...defaultJapanExpenses, hotels: 35000 };
    const totals = calculateTripTotals(changedExpenses, 50000, 160000);

    expect(totals.packageAmount).toBe(160000);
    expect(totals.totalExpenses).toBe(105000);
    expect(totals.grossProfit).toBe(55000);
    expect(totals.profitMarginPercent).toBeCloseTo(34.375, 3);
  });
});