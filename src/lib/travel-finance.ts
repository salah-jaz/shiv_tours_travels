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

export type HeroTimeframe = "month" | "six_months" | "all" | "custom";

export type HeroDateRange = {
  timeframe: HeroTimeframe;
  startIso: string | null;
  endIso: string | null;
  dayCount: number | null;
  label: string;
  granularity: "day" | "month";
};

function toIsoParts(year: number, monthIndex: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || !Number.isInteger(day)) {
    return null;
  }
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) {
    return null;
  }
  const check = new Date(year, monthIndex, day, 12, 0, 0, 0);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== monthIndex ||
    check.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Parses desk dates (e.g. "07 Dec 2026", "2026-12-07") into a local YYYY-MM-DD string. */
export function parseDeskIsoDate(raw?: string | null): string | null {
  const value = (raw ?? "").trim();
  if (!value || value === "—" || value === "TBD" || value === "Live DB") return null;

  const dmyMatch = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(value);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const monthKey = dmyMatch[2]!.slice(0, 3).toLowerCase();
    const month = MONTH_INDEX[monthKey];
    const year = Number(dmyMatch[3]);
    if (month !== undefined) {
      return toIsoParts(year, month, day);
    }
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/.exec(value);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    return toIsoParts(year, month, day);
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return toIsoParts(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  return null;
}

export function formatShortDeskDate(isoDate: string, includeYear = true): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = match[1]!;
  const monthIdx = Number(match[2]) - 1;
  const day = match[3]!;
  const monthName = SHORT_MONTHS[monthIdx] ?? match[2]!;
  return includeYear ? `${day} ${monthName} ${year}` : `${day} ${monthName}`;
}

function diffIsoDaysInclusive(startIso: string, endIso: string): number {
  const s = new Date(`${startIso}T12:00:00`);
  const e = new Date(`${endIso}T12:00:00`);
  const days = Math.round((e.getTime() - s.getTime()) / (24 * 60 * 60 * 1000));
  return Math.max(1, days + 1);
}

/** Resolves start/end ISO date bounds and display metadata for the homepage timeframe selector. */
export function resolveHeroDateRange(
  timeframe: HeroTimeframe,
  customFrom: string,
  customTo: string,
  now: Date = new Date(),
): HeroDateRange {
  if (timeframe === "all") {
    return {
      timeframe,
      startIso: null,
      endIso: null,
      dayCount: null,
      label: "All Time",
      granularity: "month",
    };
  }

  if (timeframe === "month") {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 12, 0, 0, 0);
    const startIso = formatLocalIsoDate(monthStart);
    const endIso = formatLocalIsoDate(monthEnd);
    return {
      timeframe,
      startIso,
      endIso,
      dayCount: diffIsoDaysInclusive(startIso, endIso),
      label: `${SHORT_MONTHS[now.getMonth()]} ${now.getFullYear()}`,
      granularity: "day",
    };
  }

  if (timeframe === "six_months") {
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1, 12, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 12, 0, 0, 0);
    const startIso = formatLocalIsoDate(start);
    const endIso = formatLocalIsoDate(end);
    const sameYear = start.getFullYear() === end.getFullYear();
    const label = sameYear
      ? `${SHORT_MONTHS[start.getMonth()]} – ${SHORT_MONTHS[end.getMonth()]} ${end.getFullYear()}`
      : `${SHORT_MONTHS[start.getMonth()]} ${String(start.getFullYear()).slice(-2)} – ${SHORT_MONTHS[end.getMonth()]} ${String(end.getFullYear()).slice(-2)}`;
    return {
      timeframe,
      startIso,
      endIso,
      dayCount: diffIsoDaysInclusive(startIso, endIso),
      label,
      granularity: "month",
    };
  }

  const fromIso = parseDeskIsoDate(customFrom);
  const toIso = parseDeskIsoDate(customTo);

  if (fromIso && toIso) {
    const startIso = fromIso <= toIso ? fromIso : toIso;
    const endIso = fromIso <= toIso ? toIso : fromIso;
    const dayCount = diffIsoDaysInclusive(startIso, endIso);
    const sameYear = startIso.slice(0, 4) === endIso.slice(0, 4);
    const label =
      startIso === endIso
        ? formatShortDeskDate(startIso, true)
        : sameYear
          ? `${formatShortDeskDate(startIso, false)} – ${formatShortDeskDate(endIso, true)}`
          : `${formatShortDeskDate(startIso, true)} – ${formatShortDeskDate(endIso, true)}`;
    return {
      timeframe,
      startIso,
      endIso,
      dayCount,
      label,
      granularity: dayCount <= 45 ? "day" : "month",
    };
  }

  if (fromIso) {
    return {
      timeframe,
      startIso: fromIso,
      endIso: null,
      dayCount: null,
      label: `From ${formatShortDeskDate(fromIso, true)}`,
      granularity: "month",
    };
  }

  if (toIso) {
    return {
      timeframe,
      startIso: null,
      endIso: toIso,
      dayCount: null,
      label: `Up to ${formatShortDeskDate(toIso, true)}`,
      granularity: "month",
    };
  }

  return {
    timeframe,
    startIso: null,
    endIso: null,
    dayCount: null,
    label: "Select dates",
    granularity: "month",
  };
}

export function isIsoDateInRange(
  isoDate: string | null,
  startIso: string | null,
  endIso: string | null,
): boolean {
  if (!startIso && !endIso) return true;
  if (!isoDate) return false;
  if (startIso && isoDate < startIso) return false;
  if (endIso && isoDate > endIso) return false;
  return true;
}

export function parseDeskDate(raw?: string | null): { year: number; month: number } | null {
  const iso = parseDeskIsoDate(raw);
  if (!iso) return null;
  return {
    year: Number(iso.slice(0, 4)),
    month: Number(iso.slice(5, 7)) - 1,
  };
}

/** Resolves a booking's effective activity date consistently with revenue trend bucketing. */
export function getBookingEffectiveIsoDate(
  booking: Booking,
  quotes: Quote[],
  payments: Payment[],
): string | null {
  const linkedQuote = quotes.find(
    (quote) =>
      (booking.quoteId && quote.id === booking.quoteId) || quote.bookingId === booking.id,
  );
  const quoteIso = parseDeskIsoDate(linkedQuote?.createdAt);
  if (quoteIso) return quoteIso;

  let earliestPaymentIso: string | null = null;
  for (const payment of payments) {
    if (payment.bookingId !== booking.id) continue;
    const paidIso = parseDeskIsoDate(payment.paidAt);
    if (paidIso && (!earliestPaymentIso || paidIso < earliestPaymentIso)) {
      earliestPaymentIso = paidIso;
    }
  }
  if (earliestPaymentIso) return earliestPaymentIso;

  return parseDeskIsoDate(booking.travelDate);
}

export function computeRevenueTrend(
  bookings: Booking[],
  quotes: Quote[],
  payments: Payment[],
  options: { granularity?: "day" | "month"; limit?: number | null } = {},
): MonthlyRevenuePoint[] {
  const granularity = options.granularity ?? "month";
  const limit = options.limit === undefined ? null : options.limit;

  const buckets = new Map<
    string,
    { key: string; month: string; sales: number; profit: number; collected: number }
  >();

  for (const booking of bookings) {
    const linkedQuote = quotes.find(
      (quote) =>
        (booking.quoteId && quote.id === booking.quoteId) || quote.bookingId === booking.id,
    );
    const isoDate = getBookingEffectiveIsoDate(booking, quotes, payments);

    let key = "0000-00";
    let label = "Other";
    if (isoDate) {
      if (granularity === "day") {
        key = isoDate;
        label = formatShortDeskDate(isoDate, false);
      } else {
        const year = isoDate.slice(0, 4);
        const monthIdx = Number(isoDate.slice(5, 7)) - 1;
        key = `${year}-${isoDate.slice(5, 7)}`;
        label = `${SHORT_MONTHS[monthIdx] ?? isoDate.slice(5, 7)} ${year.slice(-2)}`;
      }
    }

    const current = buckets.get(key) ?? {
      key,
      month: label,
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

  const sorted = Array.from(buckets.values()).sort((left, right) =>
    left.key.localeCompare(right.key),
  );
  const sliced = limit && limit > 0 ? sorted.slice(-limit) : sorted;

  return sliced.map((point) => ({
    ...point,
    marginPct: point.sales > 0 ? Number(((point.profit / point.sales) * 100).toFixed(1)) : 0,
  }));
}

export function computeMonthlyRevenueTrend(
  bookings: Booking[],
  quotes: Quote[],
  payments: Payment[],
): MonthlyRevenuePoint[] {
  return computeRevenueTrend(bookings, quotes, payments, {
    granularity: "month",
    limit: 6,
  });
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
