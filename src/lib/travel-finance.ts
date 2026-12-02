import type {
  Account,
  AccountTransaction,
  Booking,
  PackageChargeKey,
  PackageCharges,
  PackageCustomExpense,
  PackageExpenseKey,
  PackageExpenses,
  Payment,
  Quote,
  TransactionDirection,
  TravelPackage,
} from "@/lib/travel-data";

export type ExpenseCategory = "flights" | "hotels" | "food" | "transport" | "activities" | "other";

export type ExpenseBreakdown = Record<ExpenseCategory, number>;

export function emptyExpenseBreakdown(): ExpenseBreakdown {
  return {
    flights: 0,
    hotels: 0,
    food: 0,
    transport: 0,
    activities: 0,
    other: 0,
  };
}

export type MonthlyRevenuePoint = {
  key: string;
  month: string;
  sales: number;
  profit: number;
  collected: number;
  marginPct: number;
};

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function parseDeskDate(raw?: string | null): { year: number; month: number } | null {
  const value = (raw ?? "").trim();
  if (!value || value === "—") return null;

  const dmyMatch = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(value);
  if (dmyMatch) {
    const monthKey = dmyMatch[2]!.slice(0, 3).toLowerCase();
    const month = MONTH_INDEX[monthKey];
    const year = Number(dmyMatch[3]);
    if (month !== undefined && Number.isFinite(year)) {
      return { year, month };
    }
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    if (month >= 0 && month <= 11 && Number.isFinite(year)) {
      return { year, month };
    }
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return { year: parsed.getFullYear(), month: parsed.getMonth() };
  }

  return null;
}

export function computeMonthlyRevenueTrend(
  bookings: Booking[],
  quotes: Quote[],
  payments: Payment[],
): MonthlyRevenuePoint[] {
  const buckets = new Map<
    string,
    { key: string; month: string; sales: number; profit: number; collected: number }
  >();

  for (const booking of bookings) {
    const linkedQuote = quotes.find(
      (quote) =>
        (booking.quoteId && quote.id === booking.quoteId) || quote.bookingId === booking.id,
    );
    const firstPayment = payments.find((payment) => payment.bookingId === booking.id);
    const parsed =
      parseDeskDate(linkedQuote?.createdAt) ??
      parseDeskDate(firstPayment?.paidAt) ??
      parseDeskDate(booking.travelDate);

    const key = parsed ? `${parsed.year}-${String(parsed.month + 1).padStart(2, "0")}` : "0000-00";
    const monthLabel = parsed
      ? `${SHORT_MONTHS[parsed.month]} ${String(parsed.year).slice(-2)}`
      : "Other";

    const current = buckets.get(key) ?? {
      key,
      month: monthLabel,
      sales: 0,
      profit: 0,
      collected: 0,
    };

    const margin =
      linkedQuote && linkedQuote.costTotal > 0
        ? Math.max(0, booking.amount - linkedQuote.costTotal)
        : 0;

    current.sales += booking.amount;
    current.profit += margin;
    current.collected += booking.paid;
    buckets.set(key, current);
  }

  return Array.from(buckets.values())
    .sort((left, right) => left.key.localeCompare(right.key))
    .slice(-6)
    .map((point) => ({
      ...point,
      marginPct: point.sales > 0 ? Number(((point.profit / point.sales) * 100).toFixed(1)) : 0,
    }));
}

export function signedTransactionAmount(direction: TransactionDirection, amount: number) {
  const safeAmount = Math.max(0, amount);
  return direction === "in" ? safeAmount : -safeAmount;
}

export function computeAccountBalance(transactions: AccountTransaction[], accountId: string) {
  return transactions
    .filter((transaction) => transaction.accountId === accountId)
    .reduce(
      (total, transaction) =>
        total + signedTransactionAmount(transaction.direction, transaction.amount),
      0,
    );
}

export function syncAccountBalances(
  accounts: Account[],
  transactions: AccountTransaction[],
): Account[] {
  return accounts.map((account) => ({
    ...account,
    balance: computeAccountBalance(transactions, account.id),
  }));
}

export const DEFAULT_CASH_ACCOUNT_ID = "AC-CASH";

function defaultAccountCreatedLabel() {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());
}

/** Ensures a default Cash account exists in the accounts list without duplicating an existing Cash account. */
export function ensureDefaultCashAccount(
  accounts: Account[],
  transactions: AccountTransaction[] = [],
  createdAt = defaultAccountCreatedLabel(),
): Account[] {
  if (accounts.some((account) => account.type === "Cash")) {
    return accounts;
  }

  const takenIds = new Set(accounts.map((account) => account.id));
  let id = DEFAULT_CASH_ACCOUNT_ID;
  let suffix = 1;
  while (takenIds.has(id)) {
    id = `${DEFAULT_CASH_ACCOUNT_ID}-${suffix}`;
    suffix += 1;
  }

  const cashAccount: Account = {
    id,
    name: "Cash",
    type: "Cash",
    balance: computeAccountBalance(transactions, id),
    createdAt,
  };

  return [cashAccount, ...accounts];
}

export function createBankAccount(input: {
  id: string;
  name: string;
  bankName?: string;
  accountNumber?: string;
  openingBalance: number;
  createdAt: string;
  transactionId?: string;
}): { account: Account; openingTransaction: AccountTransaction | null } {
  const openingBalance = Math.max(0, input.openingBalance);
  const openingTransaction: AccountTransaction | null =
    openingBalance > 0
      ? {
          id: input.transactionId ?? `TX-${input.id}`,
          accountId: input.id,
          direction: "in",
          amount: openingBalance,
          note: "Opening balance",
          kind: "opening",
          createdAt: input.createdAt,
        }
      : null;

  const cleanBankName = input.bankName?.trim();
  const cleanAccountNumber = input.accountNumber?.trim();

  return {
    account: {
      id: input.id,
      name: input.name.trim(),
      type: "Bank",
      ...(cleanBankName ? { bankName: cleanBankName } : {}),
      ...(cleanAccountNumber ? { accountNumber: cleanAccountNumber } : {}),
      balance: openingBalance,
      createdAt: input.createdAt,
    },
    openingTransaction,
  };
}

export function upsertAccountTransaction(
  transactions: AccountTransaction[],
  next: AccountTransaction,
): AccountTransaction[] {
  const exists = transactions.some((transaction) => transaction.id === next.id);
  if (exists) {
    return transactions.map((transaction) => (transaction.id === next.id ? next : transaction));
  }
  return [next, ...transactions];
}

export function removeAccountTransaction(
  transactions: AccountTransaction[],
  transactionId: string,
): AccountTransaction[] {
  return transactions.filter((transaction) => transaction.id !== transactionId);
}

export function calculateTripTotals(
  expenses: ExpenseBreakdown,
  serviceCharge: number,
  sellingPrice?: number,
) {
  const totalExpenses = Object.values(expenses).reduce((total, amount) => total + amount, 0);
  const packageAmount = sellingPrice ?? totalExpenses + serviceCharge;
  const grossProfit = packageAmount - totalExpenses;
  const profitMarginPercent = packageAmount > 0 ? (grossProfit / packageAmount) * 100 : 0;

  return { totalExpenses, packageAmount, grossProfit, profitMarginPercent };
}

export function groupCurrencyAmounts(entries: { currency: string; amount: number }[]) {
  return entries.reduce<Record<string, number>>((totals, entry) => {
    totals[entry.currency] = (totals[entry.currency] ?? 0) + entry.amount;
    return totals;
  }, {});
}

export function formatCurrency(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactINR(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${Math.round(abs / 1000)}K`;
  return `${sign}₹${abs}`;
}

export const PACKAGE_EXPENSE_FIELDS: ReadonlyArray<{
  key: PackageExpenseKey;
  label: string;
}> = [
  { key: "flights", label: "Flights / Airfare" },
  { key: "hotels", label: "Hotels / Stay" },
  { key: "food", label: "Meals & Dining" },
  { key: "transport", label: "Local Transport & Transfers" },
  { key: "activities", label: "Sightseeing & Activities" },
  { key: "entryTickets", label: "Entry Tickets & Passes" },
  { key: "railCruise", label: "Train / Cruise / Ferry" },
  { key: "visa", label: "Visa & Embassy Fees" },
  { key: "insurance", label: "Travel Insurance" },
  { key: "guide", label: "Tour Guide / Escort" },
  { key: "permits", label: "Tolls, Parking & Permits" },
  { key: "connectivity", label: "SIM, Lounge & Porterage" },
  { key: "tips", label: "Tips & Gratuities" },
  { key: "dmcCharges", label: "DMC / Partner Handling" },
  { key: "other", label: "Misc / Contingency" },
];

export const PACKAGE_CHARGE_FIELDS: ReadonlyArray<{
  key: PackageChargeKey;
  label: string;
}> = [
  { key: "serviceCharge", label: "Service / Agency Fee" },
  { key: "gatewayFee", label: "Payment Gateway / Card Fee" },
  { key: "gst", label: "GST" },
  { key: "tcs", label: "TCS" },
  { key: "discount", label: "Discount" },
];

export function emptyPackageExpenses(): PackageExpenses {
  return {
    flights: 0,
    hotels: 0,
    food: 0,
    transport: 0,
    activities: 0,
    entryTickets: 0,
    railCruise: 0,
    visa: 0,
    insurance: 0,
    guide: 0,
    permits: 0,
    connectivity: 0,
    tips: 0,
    dmcCharges: 0,
    other: 0,
  };
}

export function emptyPackageCharges(): PackageCharges {
  return {
    serviceCharge: 0,
    gatewayFee: 0,
    gst: 0,
    tcs: 0,
    discount: 0,
  };
}

export function calculatePackageCostSummary(input: {
  expenses?: Partial<PackageExpenses> | undefined;
  customExpenses?: ReadonlyArray<PackageCustomExpense> | undefined;
  charges?: Partial<PackageCharges> | undefined;
  sellingPrice?: number | undefined;
}) {
  const baseExpenses = PACKAGE_EXPENSE_FIELDS.reduce(
    (sum, field) => sum + Math.max(0, Number(input.expenses?.[field.key]) || 0),
    0,
  );
  const customExpensesTotal = (input.customExpenses ?? []).reduce(
    (sum, item) => sum + Math.max(0, Number(item.amount) || 0),
    0,
  );
  const totalExpenses = baseExpenses + customExpensesTotal;

  const serviceCharge = Math.max(0, Number(input.charges?.serviceCharge) || 0);
  const gatewayFee = Math.max(0, Number(input.charges?.gatewayFee) || 0);
  const gst = Math.max(0, Number(input.charges?.gst) || 0);
  const tcs = Math.max(0, Number(input.charges?.tcs) || 0);
  const discount = Math.max(0, Number(input.charges?.discount) || 0);

  const totalTaxesAndFees = gatewayFee + gst + tcs;
  const netCost = totalExpenses + totalTaxesAndFees;
  const suggestedPrice = Math.max(0, netCost + serviceCharge - discount);
  const sellingPrice =
    input.sellingPrice !== undefined
      ? Math.max(0, Number(input.sellingPrice) || 0)
      : suggestedPrice;
  const estimatedProfit = sellingPrice - netCost;
  const marginPct = sellingPrice > 0 ? (estimatedProfit / sellingPrice) * 100 : 0;

  return {
    baseExpenses,
    customExpensesTotal,
    totalExpenses,
    serviceCharge,
    gatewayFee,
    gst,
    tcs,
    discount,
    totalTaxesAndFees,
    netCost,
    suggestedPrice,
    sellingPrice,
    estimatedProfit,
    marginPct,
  };
}

export function packageUnitCost(
  pkg: Pick<TravelPackage, "expenses" | "customExpenses" | "charges" | "costTotal">,
): number {
  const summary = calculatePackageCostSummary({
    expenses: pkg.expenses,
    customExpenses: pkg.customExpenses,
    charges: pkg.charges,
  });
  if (summary.netCost > 0) {
    return summary.netCost;
  }
  return Math.max(0, Number(pkg.costTotal) || 0);
}

/** Return the unit multiplier for a package pricing basis and traveller count. */
export function packagePriceMultiplier(
  pricingBasis: TravelPackage["pricingBasis"] | undefined,
  pax: number,
): number {
  const safePax = Math.max(1, Math.floor(pax) || 1);
  if (pricingBasis === "Per Group") return 1;
  if (pricingBasis === "Per Couple") return Math.max(1, Math.ceil(safePax / 2));
  return safePax;
}
