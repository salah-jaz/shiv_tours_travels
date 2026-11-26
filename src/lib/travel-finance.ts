export type ExpenseCategory =
  | "flights"
  | "hotels"
  | "food"
  | "transport"
  | "activities"
  | "other";

export type ExpenseBreakdown = Record<ExpenseCategory, number>;

export const defaultJapanExpenses: ExpenseBreakdown = {
  flights: 35000,
  hotels: 30000,
  food: 10000,
  transport: 8000,
  activities: 7000,
  other: 10000,
};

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