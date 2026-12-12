import { describe, expect, it } from "vitest";

import type { Account, AccountTransaction, Booking, Expense, Income, Payment, Quote, Vendor } from "@/lib/travel-data";
import {
  calculateChargeSummary,
  calculatePackageCostSummary,
  calculatePackageQuoteAmounts,
  calculateTripTotals,
  chargesToInputs,
  computeAccountBalance,
  computeMonthlyRevenueTrend,
  computeRevenueTrend,
  createBankAccount,
  deleteExpenseWithLedger,
  deleteIncomeWithLedger,
  emptyExpenseBreakdown,
  emptyPackageCharges,
  emptyPackageExpenses,
  ensureDefaultCashAccount,
  extractBaseAmountFromTotal,
  getBookingEffectiveIsoDate,
  groupCurrencyAmounts,
  isIsoDateInRange,
  packageUnitCost,
  parseChargeInputs,
  parseDeskIsoDate,
  removeAccountTransaction,
  resolveHeroDateRange,
  syncAccountBalances,
  syncExpenseFromAccountTransaction,
  syncExpenseWithLedger,
  syncIncomeFromAccountTransaction,
  syncIncomeWithLedger,
  unlinkExpenseForDeletedTransaction,
  unlinkIncomeForDeletedTransaction,
  upsertAccountTransaction,
  type ExpenseBreakdown,
} from "@/lib/travel-finance";
import { calculateVendorPricingBreakdown } from "@/lib/vendor-pricing";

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

  it("calculates and round-trips quote/booking charges, taxes, and discounts", () => {
    const inputs = chargesToInputs({
      serviceCharge: 2500,
      gatewayFee: 500,
      gst: 2625,
      discount: 1000,
    });
    expect(inputs).toEqual({
      serviceCharge: "2500",
      gatewayFee: "500",
      gst: "2625",
      tcs: "",
      discount: "1000",
    });

    const parsed = parseChargeInputs(inputs);
    expect(parsed).toEqual({
      serviceCharge: 2500,
      gatewayFee: 500,
      gst: 2625,
      discount: 1000,
    });

    const summary = calculateChargeSummary(50000, parsed);
    expect(summary.totalTaxesAndFees).toBe(3125);
    expect(summary.netAdjustment).toBe(4625);
    expect(summary.finalAmount).toBe(54625);
    expect(summary.hasAnyCharge).toBe(true);
    expect(extractBaseAmountFromTotal(54625, parsed)).toBe(50000);
  });

  it("calculates package quote amounts accurately for adult/child vendor rates and vendor switches", () => {
    const vendors: Vendor[] = [
      {
        id: "VD-1",
        name: "Tariq",
        company: "Desert Horizon DMC",
        city: "Dubai",
        country: "Dubai",
        services: ["Hotels"],
        currency: "AED",
        rate: 400,
        adultRate: 400,
        childRate: 250,
        sameChildRate: false,
        terms: "Net 14 days",
        pending: 0,
        rating: "4.9",
      },
      {
        id: "VD-2",
        name: "Nadia",
        company: "Skyline Arabia Tours",
        city: "Dubai",
        country: "Dubai",
        services: ["Hotels"],
        currency: "AED",
        rate: 500,
        adultRate: 500,
        childRate: 500,
        sameChildRate: true,
        terms: "Net 7 days",
        pending: 0,
        rating: "4.8",
      },
    ];

    // Package with 1 adult baseline (400 AED * 23 = 9200) + Flights 25000 + 3000 markup => price 37200
    const pkg = {
      price: 37200,
      pricingBasis: "Per Person" as const,
      expenses: {
        flights: 25000,
        dmcCharges: 9200,
      },
      vendorSelection: {
        country: "Dubai",
        vendorId: "VD-1",
        vendorName: "Tariq",
        vendorCompany: "Desert Horizon DMC",
        currency: "AED",
        adultRate: 400,
        childRate: 250,
        sameChildRate: false,
        adults: 1,
        children: 0,
        commissionType: "percentage" as const,
        commissionValue: 0,
        exchangeRate: 23,
      },
    };

    // 2 Adults + 1 Child (3 pax) with VD-1:
    // Non-vendor cost: 25000 * 3 = 75000; Vendor: (2*400 + 1*250) * 23 = 24150 => costTotal = 99150
    // Non-vendor sell: (37200 - 9200) * 3 = 84000; Vendor: 24150 => sellingPrice = 108150
    const bdSplit = calculateVendorPricingBreakdown({
      vendorId: "VD-1",
      vendorName: "Tariq",
      vendorCompany: "Desert Horizon DMC",
      country: "Dubai",
      currency: "AED",
      exchangeRate: 23,
      adults: 2,
      children: 1,
      adultRate: 400,
      childRate: 250,
      commissionType: "percentage",
      commissionValue: 0,
    });
    const splitRes = calculatePackageQuoteAmounts({
      pkg,
      pax: 3,
      activeVendorBreakdown: bdSplit,
      vendors,
    });
    expect(splitRes.costTotal).toBe(99150);
    expect(splitRes.sellingPrice).toBe(108150);

    // Switch to VD-2 (same adult & child rate 500 AED): (2*500 + 1*500) * 23 = 34500
    const bdSame = calculateVendorPricingBreakdown({
      vendorId: "VD-2",
      vendorName: "Nadia",
      vendorCompany: "Skyline Arabia Tours",
      country: "Dubai",
      currency: "AED",
      exchangeRate: 23,
      adults: 2,
      children: 1,
      adultRate: 500,
      childRate: 500,
      commissionType: "percentage",
      commissionValue: 0,
    });
    const sameRes = calculatePackageQuoteAmounts({
      pkg,
      pax: 3,
      activeVendorBreakdown: bdSame,
      vendors,
    });
    expect(sameRes.costTotal).toBe(109500);
    expect(sameRes.sellingPrice).toBe(118500);
  });

  it("syncs Paid and Pending expenses with the account ledger and reverses on delete", () => {
    const accounts: Account[] = [
      {
        id: "AC-CASH",
        name: "Cash",
        type: "Cash",
        balance: 50000,
        createdAt: "01 Dec 2026",
      },
    ];
    const openingTxns: AccountTransaction[] = [
      {
        id: "TX-OPEN",
        accountId: "AC-CASH",
        direction: "in",
        amount: 50000,
        note: "Opening balance",
        kind: "opening",
        createdAt: "01 Dec 2026",
      },
    ];

    const paidExpense: Expense = {
      id: "EX-1001",
      title: "Dubai Visa Processing",
      category: "Visa & Permits",
      amount: 12000,
      date: "09 Dec 2026",
      status: "Paid",
      paymentMethod: "UPI",
      accountId: "AC-CASH",
      createdAt: "09 Dec 2026",
    };

    const afterPaid = syncExpenseWithLedger({
      expense: paidExpense,
      expenses: [],
      accounts,
      accountTransactions: openingTxns,
    });
    expect(afterPaid.expense.transactionId).toBe("TX-EX-1001");
    expect(afterPaid.accountTransactions).toHaveLength(2);
    expect(afterPaid.accounts[0]?.balance).toBe(38000);

    // Updating transaction amount syncs back to the linked expense
    const updatedTxn: AccountTransaction = {
      ...afterPaid.accountTransactions[0]!,
      amount: 10000,
    };
    const syncedExpenses = syncExpenseFromAccountTransaction({
      transaction: updatedTxn,
      expenses: afterPaid.expenses,
    });
    expect(syncedExpenses[0]?.amount).toBe(10000);

    // Switching expense to Pending removes the ledger transaction and restores balance
    const afterPending = syncExpenseWithLedger({
      expense: { ...afterPaid.expense, status: "Pending" },
      expenses: afterPaid.expenses,
      accounts: afterPaid.accounts,
      accountTransactions: afterPaid.accountTransactions,
    });
    expect(afterPending.expense.transactionId).toBeUndefined();
    expect(afterPending.accountTransactions).toHaveLength(1);
    expect(afterPending.accounts[0]?.balance).toBe(50000);

    // Deleting a paid expense also removes its ledger entry and restores balance
    const rePaid = syncExpenseWithLedger({
      expense: { ...afterPending.expense, status: "Paid", amount: 5000 },
      expenses: afterPending.expenses,
      accounts: afterPending.accounts,
      accountTransactions: afterPending.accountTransactions,
    });
    expect(rePaid.accounts[0]?.balance).toBe(45000);

    const afterDelete = deleteExpenseWithLedger({
      expenseId: "EX-1001",
      expenses: rePaid.expenses,
      accounts: rePaid.accounts,
      accountTransactions: rePaid.accountTransactions,
    });
    expect(afterDelete.expenses).toHaveLength(0);
    expect(afterDelete.accountTransactions).toHaveLength(1);
    expect(afterDelete.accounts[0]?.balance).toBe(50000);

    // Unlinking when transaction is deleted from Transactions module marks expense Pending
    const unlinked = unlinkExpenseForDeletedTransaction({
      transaction: rePaid.accountTransactions[0]!,
      expenses: rePaid.expenses,
    });
    expect(unlinked[0]?.status).toBe("Pending");
    expect(unlinked[0]?.transactionId).toBeUndefined();
  });

  it("syncs Received and Pending income with the account ledger and reverses on delete", () => {
    const accounts: Account[] = [
      {
        id: "AC-CASH",
        name: "Cash",
        type: "Cash",
        balance: 10000,
        createdAt: "01 Dec 2026",
      },
    ];
    const openingTxns: AccountTransaction[] = [
      {
        id: "TX-OPEN",
        accountId: "AC-CASH",
        direction: "in",
        amount: 10000,
        note: "Opening balance",
        kind: "opening",
        createdAt: "01 Dec 2026",
      },
    ];

    const receivedIncome: Income = {
      id: "IN-1001",
      title: "Dubai DMC Commission",
      category: "Vendor Commission",
      amount: 15000,
      date: "10 Dec 2026",
      status: "Received",
      paymentMethod: "Bank transfer",
      accountId: "AC-CASH",
      vendorId: "VD-1",
      vendorName: "Skyline Arabia",
      createdAt: "10 Dec 2026",
    };

    const afterReceived = syncIncomeWithLedger({
      income: receivedIncome,
      incomes: [],
      accounts,
      accountTransactions: openingTxns,
    });
    expect(afterReceived.income.transactionId).toBe("TX-IN-1001");
    expect(afterReceived.accountTransactions).toHaveLength(2);
    expect(afterReceived.accounts[0]?.balance).toBe(25000);

    // Updating transaction amount syncs back to the linked income
    const updatedTxn: AccountTransaction = {
      ...afterReceived.accountTransactions[0]!,
      amount: 18000,
    };
    const syncedIncomes = syncIncomeFromAccountTransaction({
      transaction: updatedTxn,
      incomes: afterReceived.incomes,
    });
    expect(syncedIncomes[0]?.amount).toBe(18000);

    // Switching income to Pending removes the ledger transaction and restores balance
    const afterPending = syncIncomeWithLedger({
      income: { ...afterReceived.income, status: "Pending" },
      incomes: afterReceived.incomes,
      accounts: afterReceived.accounts,
      accountTransactions: afterReceived.accountTransactions,
    });
    expect(afterPending.income.transactionId).toBeUndefined();
    expect(afterPending.accountTransactions).toHaveLength(1);
    expect(afterPending.accounts[0]?.balance).toBe(10000);

    // Re-marking Received and deleting removes its ledger entry and restores balance
    const reReceived = syncIncomeWithLedger({
      income: { ...afterPending.income, status: "Received", amount: 7500 },
      incomes: afterPending.incomes,
      accounts: afterPending.accounts,
      accountTransactions: afterPending.accountTransactions,
    });
    expect(reReceived.accounts[0]?.balance).toBe(17500);

    const afterDelete = deleteIncomeWithLedger({
      incomeId: "IN-1001",
      incomes: reReceived.incomes,
      accounts: reReceived.accounts,
      accountTransactions: reReceived.accountTransactions,
    });
    expect(afterDelete.incomes).toHaveLength(0);
    expect(afterDelete.accountTransactions).toHaveLength(1);
    expect(afterDelete.accounts[0]?.balance).toBe(10000);

    // Unlinking when transaction is deleted from Transactions module marks income Pending
    const unlinked = unlinkIncomeForDeletedTransaction({
      transaction: reReceived.accountTransactions[0]!,
      incomes: reReceived.incomes,
    });
    expect(unlinked[0]?.status).toBe("Pending");
    expect(unlinked[0]?.transactionId).toBeUndefined();
  });

  it("places newly added and updated transactions at index 0 via upsertAccountTransaction", () => {
    const t1: AccountTransaction = {
      id: "TX-1",
      accountId: "AC-CASH",
      direction: "in",
      amount: 1000,
      note: "First",
      kind: "entry",
      createdAt: "10 Dec 2026",
    };
    const t2: AccountTransaction = {
      id: "TX-2",
      accountId: "AC-CASH",
      direction: "in",
      amount: 2000,
      note: "Second",
      kind: "entry",
      createdAt: "10 Dec 2026",
    };
    const list1 = upsertAccountTransaction([t1], t2);
    expect(list1.map((t) => t.id)).toEqual(["TX-2", "TX-1"]);

    // Updating TX-1 moves it to the top (most recent activity)
    const list2 = upsertAccountTransaction(list1, { ...t1, amount: 1500 });
    expect(list2.map((t) => t.id)).toEqual(["TX-1", "TX-2"]);
    expect(list2[0]?.amount).toBe(1500);
  });
});
