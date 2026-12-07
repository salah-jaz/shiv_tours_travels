import { describe, expect, it } from "vitest";

import type { Account, AccountTransaction, Booking, Payment, Quote } from "@/lib/travel-data";
import {
  calculatePackageCostSummary,
  calculateTripTotals,
  computeAccountBalance,
  computeMonthlyRevenueTrend,
  computeRevenueTrend,
  createBankAccount,
  emptyExpenseBreakdown,
  emptyPackageCharges,
  emptyPackageExpenses,
  ensureDefaultCashAccount,
  getBookingEffectiveIsoDate,
  groupCurrencyAmounts,
  isIsoDateInRange,
  packageUnitCost,
  parseDeskIsoDate,
  removeAccountTransaction,
  resolveHeroDateRange,
  syncAccountBalances,
  upsertAccountTransaction,
  type ExpenseBreakdown,
} from "@/lib/travel-finance";

const sampleExpenses: ExpenseBreakdown = {
  flights: 35000,
  hotels: 30000,
  food: 10000,
  transport: 8000,
  activities: 7000,
  other: 10000,
};

describe("custom trip pricing", () => {
  it("calculates package total, expenses, gross profit, and margin", () => {
    expect(emptyExpenseBreakdown()).toEqual({
      flights: 0,
      hotels: 0,
      food: 0,
      transport: 0,
      activities: 0,
      other: 0,
    });

    const totals = calculateTripTotals(sampleExpenses, 50000);

    expect(totals.packageAmount).toBe(150000);
    expect(totals.totalExpenses).toBe(100000);
    expect(totals.grossProfit).toBe(50000);
    expect(totals.profitMarginPercent).toBeCloseTo(33.33, 2);
  });

  it("calculates profit from the edited customer price and expense total", () => {
    const changedExpenses = { ...sampleExpenses, hotels: 35000 };
    const totals = calculateTripTotals(changedExpenses, 50000, 160000);

    expect(totals.packageAmount).toBe(160000);
    expect(totals.totalExpenses).toBe(105000);
    expect(totals.grossProfit).toBe(55000);
    expect(totals.profitMarginPercent).toBeCloseTo(34.375, 3);
  });

  it("computes monthly revenue trend dynamically from DB records", () => {
    expect(computeMonthlyRevenueTrend([], [], [])).toEqual([]);

    const bookings: Booking[] = [
      {
        id: "SH-1",
        customer: "Test",
        initials: "T",
        destination: "Bali",
        travelDate: "14 Mar 2027",
        travellers: 2,
        amount: 150000,
        paid: 50000,
        status: "Partially paid",
        quoteId: "QT-1",
      },
    ];
    const quotes: Quote[] = [
      {
        id: "QT-1",
        leadId: "LD-1",
        customerName: "Test",
        email: "",
        phone: "",
        destination: "Bali",
        travellers: 2,
        travelDate: "14 Mar 2027",
        tripTitle: "Bali",
        sellingPrice: 150000,
        costTotal: 100000,
        status: "Accepted",
        notes: "",
        createdAt: "01 Dec 2026",
        bookingId: "SH-1",
      },
    ];
    const payments: Payment[] = [
      {
        id: "PY-1",
        bookingId: "SH-1",
        amount: 50000,
        method: "UPI",
        paidAt: "01 Dec 2026",
        note: "Advance",
      },
    ];

    expect(computeMonthlyRevenueTrend(bookings, quotes, payments)).toEqual([
      {
        key: "2026-12",
        month: "Dec 26",
        sales: 150000,
        profit: 50000,
        collected: 50000,
        marginPct: 33.3,
      },
    ]);
  });

  it("keeps partner balances grouped by their quoted currency", () => {
    const balances = groupCurrencyAmounts([
      { currency: "AED", amount: 42800 },
      { currency: "USD", amount: 680 },
      { currency: "EUR", amount: 1250 },
      { currency: "THB", amount: 14800 },
      { currency: "AED", amount: 1200 },
    ]);

    expect(balances["AED"]).toBe(44000);
    expect(balances["USD"]).toBe(680);
    expect(balances["EUR"]).toBe(1250);
    expect(balances["THB"]).toBe(14800);
    expect(Object.keys(balances).sort()).toEqual(["AED", "EUR", "THB", "USD"]);
  });
});

describe("accounts and transactions", () => {
  const cash: Account = {
    id: "AC-CASH",
    name: "Cash",
    type: "Cash",
    balance: 0,
    createdAt: "01 Nov 2026",
  };

  it("creates a bank account and shows opening balance as an in transaction", () => {
    const { account, openingTransaction } = createBankAccount({
      id: "AC-101",
      name: "HDFC Current",
      bankName: "HDFC",
      accountNumber: "****4218",
      openingBalance: 25000,
      createdAt: "30 Nov 2026",
      transactionId: "TX-OPEN-101",
    });

    expect(account.balance).toBe(25000);
    expect(openingTransaction).toMatchObject({
      id: "TX-OPEN-101",
      accountId: "AC-101",
      direction: "in",
      amount: 25000,
      kind: "opening",
      note: "Opening balance",
    });

    const synced = syncAccountBalances(
      [cash, account],
      openingTransaction ? [openingTransaction] : [],
    );
    expect(synced.find((item) => item.id === "AC-101")?.balance).toBe(25000);
  });

  it("adds money on in and subtracts on out", () => {
    const transactions: AccountTransaction[] = [
      {
        id: "TX-1",
        accountId: "AC-CASH",
        direction: "in",
        amount: 10000,
        note: "Float",
        kind: "entry",
        createdAt: "30 Nov 2026",
      },
      {
        id: "TX-2",
        accountId: "AC-CASH",
        direction: "out",
        amount: 3500,
        note: "Office expense",
        kind: "entry",
        createdAt: "30 Nov 2026",
      },
    ];

    expect(computeAccountBalance(transactions, "AC-CASH")).toBe(6500);
  });

  it("updates an existing transaction instead of creating a duplicate", () => {
    const original: AccountTransaction = {
      id: "TX-1",
      accountId: "AC-CASH",
      direction: "in",
      amount: 10000,
      note: "Float",
      kind: "entry",
      createdAt: "30 Nov 2026",
    };

    const updated = upsertAccountTransaction(
      [original],
      { ...original, amount: 12000, note: "Float corrected" },
    );

    expect(updated).toHaveLength(1);
    expect(updated[0]?.amount).toBe(12000);
    expect(computeAccountBalance(updated, "AC-CASH")).toBe(12000);
  });

  it("removes a deleted transaction and recalculates the account balance", () => {
    const transactions: AccountTransaction[] = [
      {
        id: "TX-OPEN",
        accountId: "AC-CASH",
        direction: "in",
        amount: 5000,
        note: "Opening balance",
        kind: "opening",
        createdAt: "01 Nov 2026",
      },
      {
        id: "TX-2",
        accountId: "AC-CASH",
        direction: "out",
        amount: 1500,
        note: "Taxi",
        kind: "entry",
        createdAt: "30 Nov 2026",
      },
    ];

    const remaining = removeAccountTransaction(transactions, "TX-2");
    const synced = syncAccountBalances([cash], remaining);

    expect(remaining).toHaveLength(1);
    expect(synced[0]?.balance).toBe(5000);
  });

  it("ensures a default Cash account exists when only bank accounts are present", () => {
    const bankOnly: Account[] = [
      {
        id: "AC-2082",
        name: "IRFANU",
        type: "Bank",
        bankName: "HDFC",
        accountNumber: "436456776775",
        balance: 2500,
        createdAt: "01 Dec 2026",
      },
    ];

    const withCash = ensureDefaultCashAccount(bankOnly, [], "01 Dec 2026");
    expect(withCash).toHaveLength(2);
    expect(withCash[0]).toMatchObject({
      id: "AC-CASH",
      name: "Cash",
      type: "Cash",
      balance: 0,
      createdAt: "01 Dec 2026",
    });

    // Does not duplicate when a Cash account already exists
    expect(ensureDefaultCashAccount(withCash, [], "01 Dec 2026")).toHaveLength(2);
  });

  it("calculates itemized package expenses, charges, taxes, and margin", () => {
    expect(Object.keys(emptyPackageExpenses())).toHaveLength(15);
    expect(emptyPackageCharges()).toEqual({
      serviceCharge: 0,
      gatewayFee: 0,
      gst: 0,
      tcs: 0,
      discount: 0,
    });

    const summary = calculatePackageCostSummary({
      expenses: {
        flights: 22000,
        hotels: 16000,
        food: 4000,
        transport: 3500,
        activities: 4500,
        visa: 3000,
        insurance: 1000,
        guide: 2000,
      },
      customExpenses: [{ id: "EXP-1", label: "Desert Safari", amount: 4000 }],
      charges: {
        serviceCharge: 6000,
        gatewayFee: 1000,
        gst: 3300,
        tcs: 0,
        discount: 800,
      },
    });

    expect(summary.baseExpenses).toBe(56000);
    expect(summary.customExpensesTotal).toBe(4000);
    expect(summary.totalExpenses).toBe(60000);
    expect(summary.totalTaxesAndFees).toBe(4300);
    expect(summary.netCost).toBe(64300);
    expect(summary.suggestedPrice).toBe(69500);
    expect(summary.estimatedProfit).toBe(5200);
    expect(
      packageUnitCost({
        expenses: { flights: 22000, hotels: 16000 },
        charges: { gst: 1900 },
      }),
    ).toBe(39900);
  });

  it("parses desk dates, resolves hero date ranges, and computes daily/monthly trends", () => {
    expect(parseDeskIsoDate("07 Dec 2026")).toBe("2026-12-07");
    expect(parseDeskIsoDate("2026-11-15")).toBe("2026-11-15");
    expect(parseDeskIsoDate("31 Feb 2026")).toBeNull();
    expect(parseDeskIsoDate("Live DB")).toBeNull();

    const ref = new Date(2026, 11, 7, 12, 0, 0, 0);
    expect(resolveHeroDateRange("month", "", "", ref)).toEqual({
      timeframe: "month",
      startIso: "2026-12-01",
      endIso: "2026-12-31",
      dayCount: 31,
      label: "Dec 2026",
      granularity: "day",
    });

    expect(resolveHeroDateRange("six_months", "", "", ref)).toEqual({
      timeframe: "six_months",
      startIso: "2026-07-01",
      endIso: "2026-12-31",
      dayCount: 184,
      label: "Jul – Dec 2026",
      granularity: "month",
    });

    expect(resolveHeroDateRange("custom", "2026-12-05", "2026-12-01", ref)).toEqual({
      timeframe: "custom",
      startIso: "2026-12-01",
      endIso: "2026-12-05",
      dayCount: 5,
      label: "01 Dec – 05 Dec 2026",
      granularity: "day",
    });

    expect(isIsoDateInRange("2026-12-03", "2026-12-01", "2026-12-05")).toBe(true);
    expect(isIsoDateInRange("2026-11-30", "2026-12-01", "2026-12-05")).toBe(false);
    expect(isIsoDateInRange(null, "2026-12-01", "2026-12-05")).toBe(false);

    const bookings: Booking[] = [
      {
        id: "SH-1",
        customer: "A",
        initials: "A",
        destination: "Bali",
        travelDate: "15 Dec 2026",
        travellers: 2,
        amount: 100000,
        paid: 50000,
        status: "Partially paid",
      },
    ];
    const payments: Payment[] = [
      {
        id: "PY-2",
        bookingId: "SH-1",
        amount: 25000,
        method: "UPI",
        paidAt: "06 Dec 2026",
        note: "Second",
      },
      {
        id: "PY-1",
        bookingId: "SH-1",
        amount: 25000,
        method: "UPI",
        paidAt: "02 Dec 2026",
        note: "First",
      },
    ];

    expect(getBookingEffectiveIsoDate(bookings[0]!, [], payments)).toBe("2026-12-02");
    expect(computeRevenueTrend(bookings, [], payments, { granularity: "day" })).toEqual([
      {
        key: "2026-12-02",
        month: "02 Dec",
        sales: 100000,
        profit: 0,
        collected: 50000,
        marginPct: 0,
      },
    ]);
  });
});
