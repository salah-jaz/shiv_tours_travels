import { ArrowRight, Calculator, Plus, Trash2 } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import type {
  PackageChargeKey,
  PackageExpenseKey,
  PackagePricingBasis,
  TravelPackage,
} from "@/lib/travel-data";
import {
  calculatePackageCostSummary,
  formatCurrency,
  PACKAGE_CHARGE_FIELDS,
  PACKAGE_EXPENSE_FIELDS,
} from "@/lib/travel-finance";

export type PackageCustomExpenseDraft = {
  id: string;
  label: string;
  amount: string;
};

export type PackageFormState = {
  title: string;
  country: string;
  category: string;
  departureCity: string;
  hotelCategory: string;
  mealPlan: string;
  pricingBasis: PackagePricingBasis;
  minPax: string;
  days: string;
  nights: string;
  status: "Published" | "Draft";
  price: string;
  autoPrice: boolean;
  expenses: Record<PackageExpenseKey, string>;
  charges: Record<PackageChargeKey, string>;
  customExpenses: PackageCustomExpenseDraft[];
  inclusions: string;
  exclusions: string;
  notes: string;
};

const PACKAGE_CATEGORIES = [
  "Leisure",
  "Family",
  "Honeymoon",
  "Luxury",
  "Group Tour",
  "Adventure",
  "Pilgrimage",
  "Corporate",
] as const;

const HOTEL_CATEGORIES = [
  "3-Star",
  "4-Star",
  "5-Star",
  "Luxury Resort / Villa",
  "Boutique / Homestay",
  "Custom",
] as const;

const MEAL_PLANS = [
  "EP (Room Only)",
  "CP (Breakfast)",
  "MAP (Breakfast + Dinner)",
  "AP (All Meals)",
  "AI (All Inclusive)",
] as const;

const PRICING_BASES: PackagePricingBasis[] = ["Per Person", "Per Couple", "Per Group"];

function emptyExpenseInputs(): Record<PackageExpenseKey, string> {
  return {
    flights: "",
    hotels: "",
    food: "",
    transport: "",
    activities: "",
    entryTickets: "",
    railCruise: "",
    visa: "",
    insurance: "",
    guide: "",
    permits: "",
    connectivity: "",
    tips: "",
    dmcCharges: "",
    other: "",
  };
}

function emptyChargeInputs(): Record<PackageChargeKey, string> {
  return {
    serviceCharge: "",
    gatewayFee: "",
    gst: "",
    tcs: "",
    discount: "",
  };
}

export function createEmptyPackageForm(): PackageFormState {
  return {
    title: "",
    country: "",
    category: "Leisure",
    departureCity: "",
    hotelCategory: "4-Star",
    mealPlan: "CP (Breakfast)",
    pricingBasis: "Per Person",
    minPax: "2",
    days: "",
    nights: "",
    status: "Draft",
    price: "",
    autoPrice: true,
    expenses: emptyExpenseInputs(),
    charges: emptyChargeInputs(),
    customExpenses: [],
    inclusions: "",
    exclusions: "",
    notes: "",
  };
}

function amountToInput(value?: number): string {
  return value && value > 0 ? String(value) : "";
}

export function packageToFormState(pkg: TravelPackage): PackageFormState {
  const expenses = emptyExpenseInputs();
  for (const field of PACKAGE_EXPENSE_FIELDS) {
    expenses[field.key] = amountToInput(pkg.expenses?.[field.key]);
  }

  const charges = emptyChargeInputs();
  for (const field of PACKAGE_CHARGE_FIELDS) {
    charges[field.key] = amountToInput(pkg.charges?.[field.key]);
  }

  return {
    title: pkg.title,
    country: pkg.country,
    category: pkg.category ?? "Leisure",
    departureCity: pkg.departureCity ?? "",
    hotelCategory: pkg.hotelCategory ?? "4-Star",
    mealPlan: pkg.mealPlan ?? "CP (Breakfast)",
    pricingBasis: pkg.pricingBasis ?? "Per Person",
    minPax: pkg.minPax ? String(pkg.minPax) : "2",
    days: String(pkg.days),
    nights: String(pkg.nights),
    status: pkg.status,
    price: String(pkg.price),
    autoPrice: false,
    expenses,
    charges,
    customExpenses: (pkg.customExpenses ?? []).map((item) => ({
      id: item.id,
      label: item.label,
      amount: amountToInput(item.amount),
    })),
    inclusions: pkg.inclusions.join(", "),
    exclusions: (pkg.exclusions ?? []).join(", "),
    notes: pkg.notes ?? "",
  };
}

export function parsePackageFormNumbers(form: PackageFormState) {
  const expensesNumeric: Partial<Record<PackageExpenseKey, number>> = {};
  for (const field of PACKAGE_EXPENSE_FIELDS) {
    const val = Math.max(0, Number(form.expenses[field.key]) || 0);
    if (val > 0) {
      expensesNumeric[field.key] = val;
    }
  }

  const chargesNumeric: Partial<Record<PackageChargeKey, number>> = {};
  for (const field of PACKAGE_CHARGE_FIELDS) {
    const val = Math.max(0, Number(form.charges[field.key]) || 0);
    if (val > 0) {
      chargesNumeric[field.key] = val;
    }
  }

  const customExpensesNumeric = form.customExpenses
    .map((item, idx) => ({
      id: item.id || `EXP-${idx + 1}`,
      label: item.label.trim(),
      amount: Math.max(0, Number(item.amount) || 0),
    }))
    .filter((item) => item.label.length > 0 || item.amount > 0)
    .map((item) => ({
      ...item,
      label: item.label || "Extra Expense",
    }));

  const manualPrice =
    form.price.trim() !== "" ? Math.max(0, Number(form.price) || 0) : undefined;

  const summary = calculatePackageCostSummary({
    expenses: expensesNumeric,
    customExpenses: customExpensesNumeric,
    charges: chargesNumeric,
    sellingPrice: manualPrice,
  });

  return {
    expensesNumeric,
    chargesNumeric,
    customExpensesNumeric,
    summary,
  };
}

type PackageFormProps = {
  form: PackageFormState;
  setForm: React.Dispatch<React.SetStateAction<PackageFormState>>;
  editingPackage: TravelPackage | null;
  destinationSuggestions: string[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

export function PackageForm({
  form,
  setForm,
  editingPackage,
  destinationSuggestions,
  onSubmit,
  onCancel,
}: PackageFormProps) {
  const { summary } = parsePackageFormNumbers(form);

  const syncPriceIfAuto = (next: PackageFormState): PackageFormState => {
    if (!next.autoPrice) return next;
    const { summary: nextSummary } = parsePackageFormNumbers({ ...next, price: "" });
    return {
      ...next,
      price: nextSummary.suggestedPrice > 0 ? String(nextSummary.suggestedPrice) : "",
    };
  };

  const updateExpense = (key: PackageExpenseKey, value: string) => {
    setForm((current) =>
      syncPriceIfAuto({
        ...current,
        expenses: { ...current.expenses, [key]: value },
      }),
    );
  };

  const updateCharge = (key: PackageChargeKey, value: string) => {
    setForm((current) =>
      syncPriceIfAuto({
        ...current,
        charges: { ...current.charges, [key]: value },
      }),
    );
  };

  const applyTaxPercent = (key: "gst" | "tcs", percent: number) => {
    const base = summary.totalExpenses + summary.serviceCharge;
    const calculated = Math.round((base * percent) / 100);
    updateCharge(key, calculated > 0 ? String(calculated) : "");
  };

  const addCustomExpenseRow = () => {
    setForm((current) => ({
      ...current,
      customExpenses: [
        ...current.customExpenses,
        {
          id: `EXP-${Date.now().toString(36)}-${current.customExpenses.length + 1}`,
          label: "",
          amount: "",
        },
      ],
    }));
  };

  const updateCustomExpenseRow = (
    id: string,
    patch: Partial<Pick<PackageCustomExpenseDraft, "label" | "amount">>,
  ) => {
    setForm((current) =>
      syncPriceIfAuto({
        ...current,
        customExpenses: current.customExpenses.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }),
    );
  };

  const removeCustomExpenseRow = (id: string) => {
    setForm((current) =>
      syncPriceIfAuto({
        ...current,
        customExpenses: current.customExpenses.filter((item) => item.id !== id),
      }),
    );
  };

  return (
    <form className="modal-form-grid package-form-stack" onSubmit={onSubmit}>
      <div className="package-form-section">
        <div className="package-section-head">
          <span className="eyebrow">01 · Program Details</span>
        </div>
        <div className="form-grid">
          <label className="field-label">
            Title
            <input
              className="field-control"
              required
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="e.g. Bali Heritage Retreat"
            />
          </label>
          <label className="field-label">
            Destination
            <input
              className="field-control"
              list="package-destination-options"
              required
              value={form.country}
              onChange={(event) =>
                setForm((current) => ({ ...current, country: event.target.value }))
              }
              placeholder="e.g. Bali, Goa, Paris, Dubai"
            />
            <datalist id="package-destination-options">
              {destinationSuggestions.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </label>
        </div>

        <div className="form-grid three">
          <label className="field-label">
            Departure City
            <input
              className="field-control"
              value={form.departureCity}
              onChange={(event) =>
                setForm((current) => ({ ...current, departureCity: event.target.value }))
              }
              placeholder="e.g. Chennai / Mumbai"
            />
          </label>
          <label className="field-label">
            Category
            <select
              className="field-control"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
            >
              {PACKAGE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Status
            <select
              className="field-control"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as "Published" | "Draft",
                }))
              }
            >
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
            </select>
          </label>
        </div>

        <div className="form-grid four">
          <label className="field-label">
            Days
            <input
              className="field-control"
              type="number"
              min={2}
              required
              value={form.days}
              onChange={(event) =>
                setForm((current) => ({ ...current, days: event.target.value }))
              }
            />
          </label>
          <label className="field-label">
            Nights
            <input
              className="field-control"
              type="number"
              min={1}
              required
              value={form.nights}
              onChange={(event) =>
                setForm((current) => ({ ...current, nights: event.target.value }))
              }
            />
          </label>
          <label className="field-label">
            Min Pax
            <input
              className="field-control"
              type="number"
              min={1}
              value={form.minPax}
              onChange={(event) =>
                setForm((current) => ({ ...current, minPax: event.target.value }))
              }
            />
          </label>
          <label className="field-label">
            Pricing Basis
            <select
              className="field-control"
              value={form.pricingBasis}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  pricingBasis: event.target.value as PackagePricingBasis,
                }))
              }
            >
              {PRICING_BASES.map((basis) => (
                <option key={basis} value={basis}>
                  {basis}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label className="field-label">
            Hotel Category
            <select
              className="field-control"
              value={form.hotelCategory}
              onChange={(event) =>
                setForm((current) => ({ ...current, hotelCategory: event.target.value }))
              }
            >
              {HOTEL_CATEGORIES.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Meal Plan
            <select
              className="field-control"
              value={form.mealPlan}
              onChange={(event) =>
                setForm((current) => ({ ...current, mealPlan: event.target.value }))
              }
            >
              {MEAL_PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="package-form-section">
        <div className="package-section-head">
          <span className="eyebrow">02 · Package Expenses ({form.pricingBasis})</span>
          <strong className="package-section-total">
            Total Expenses: {formatCurrency(summary.totalExpenses)}
          </strong>
        </div>

        <div className="package-expense-grid">
          {PACKAGE_EXPENSE_FIELDS.map((field) => {
            const inputId = `pkg-expense-${field.key}`;
            return (
              <div className="field-block" key={field.key}>
                <label className="field-label" htmlFor={inputId}>
                  {field.label}
                </label>
                <div className="money-input-wrap">
                  <span aria-hidden="true">₹</span>
                  <input
                    id={inputId}
                    className="field-control"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={form.expenses[field.key]}
                    onChange={(event) => updateExpense(field.key, event.target.value)}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="package-custom-expenses">
          <div className="package-section-head">
            <span className="muted-copy">Extra / Custom Expense Items</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addCustomExpenseRow}
            >
              <Plus size={14} /> Add Expense Item
            </Button>
          </div>
          {form.customExpenses.length > 0 && (
            <div className="package-custom-expense-list">
              {form.customExpenses.map((item) => (
                <div className="package-custom-expense-row" key={item.id}>
                  <input
                    className="field-control"
                    aria-label="Custom expense name"
                    placeholder="e.g. Desert camp, Honeymoon setup, Ferry pass"
                    value={item.label}
                    onChange={(event) =>
                      updateCustomExpenseRow(item.id, { label: event.target.value })
                    }
                  />
                  <div className="money-input-wrap">
                    <span aria-hidden="true">₹</span>
                    <input
                      className="field-control"
                      type="number"
                      min={0}
                      aria-label="Custom expense amount"
                      placeholder="0"
                      value={item.amount}
                      onChange={(event) =>
                        updateCustomExpenseRow(item.id, { amount: event.target.value })
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove expense item"
                    onClick={() => removeCustomExpenseRow(item.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="package-form-section">
        <div className="package-section-head">
          <span className="eyebrow">03 · Charges, Taxes & Pricing</span>
          <span className="muted-copy">
            Suggested Rate: {formatCurrency(summary.suggestedPrice)}
          </span>
        </div>

        <div className="package-expense-grid">
          <div className="field-block">
            <label className="field-label" htmlFor="pkg-charge-service">
              Service / Agency Fee
            </label>
            <div className="money-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="pkg-charge-service"
                className="field-control"
                type="number"
                min={0}
                placeholder="0"
                value={form.charges.serviceCharge}
                onChange={(event) => updateCharge("serviceCharge", event.target.value)}
              />
            </div>
          </div>
          <div className="field-block">
            <label className="field-label" htmlFor="pkg-charge-gateway">
              Payment Gateway / Card Fee
            </label>
            <div className="money-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="pkg-charge-gateway"
                className="field-control"
                type="number"
                min={0}
                placeholder="0"
                value={form.charges.gatewayFee}
                onChange={(event) => updateCharge("gatewayFee", event.target.value)}
              />
            </div>
          </div>
          <div className="field-block">
            <div className="field-label-row">
              <label className="field-label" htmlFor="pkg-charge-gst">
                GST
              </label>
              <button
                type="button"
                className="inline-chip-btn"
                onClick={() => applyTaxPercent("gst", 5)}
                title="Apply 5% GST on expenses + service fee"
              >
                5%
              </button>
            </div>
            <div className="money-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="pkg-charge-gst"
                className="field-control"
                type="number"
                min={0}
                placeholder="0"
                value={form.charges.gst}
                onChange={(event) => updateCharge("gst", event.target.value)}
              />
            </div>
          </div>
          <div className="field-block">
            <div className="field-label-row">
              <label className="field-label" htmlFor="pkg-charge-tcs">
                TCS
              </label>
              <button
                type="button"
                className="inline-chip-btn"
                onClick={() => applyTaxPercent("tcs", 5)}
                title="Apply 5% TCS on expenses + service fee"
              >
                5%
              </button>
            </div>
            <div className="money-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="pkg-charge-tcs"
                className="field-control"
                type="number"
                min={0}
                placeholder="0"
                value={form.charges.tcs}
                onChange={(event) => updateCharge("tcs", event.target.value)}
              />
            </div>
          </div>
          <div className="field-block">
            <label className="field-label" htmlFor="pkg-charge-discount">
              Discount
            </label>
            <div className="money-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="pkg-charge-discount"
                className="field-control"
                type="number"
                min={0}
                placeholder="0"
                value={form.charges.discount}
                onChange={(event) => updateCharge("discount", event.target.value)}
              />
            </div>
          </div>
          <div className="field-block">
            <div className="field-label-row">
              <label className="field-label" htmlFor="pkg-base-rate">
                Base Rate (₹)
              </label>
              <button
                type="button"
                className={`inline-chip-btn ${form.autoPrice ? "is-active" : ""}`}
                onClick={() => {
                  const { summary: nextSummary } = parsePackageFormNumbers({
                    ...form,
                    price: "",
                  });
                  setForm((current) => ({
                    ...current,
                    autoPrice: true,
                    price:
                      nextSummary.suggestedPrice > 0
                        ? String(nextSummary.suggestedPrice)
                        : current.price,
                  }));
                }}
                title="Auto-calculate Base Rate from expenses + charges - discount"
              >
                <Calculator size={11} /> Auto-calc
              </button>
            </div>
            <div className="money-input-wrap">
              <span aria-hidden="true">₹</span>
              <input
                id="pkg-base-rate"
                className="field-control"
                type="number"
                min={0}
                required
                placeholder="0"
                value={form.price}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    autoPrice: false,
                    price: event.target.value,
                  }))
                }
              />
            </div>
          </div>
        </div>

        <div className="package-summary-strip" aria-label="Package pricing summary">
          <div>
            <span>Expenses</span>
            <strong>{formatCurrency(summary.totalExpenses)}</strong>
          </div>
          <div>
            <span>Taxes & Gateway</span>
            <strong>{formatCurrency(summary.totalTaxesAndFees)}</strong>
          </div>
          <div>
            <span>Base Rate</span>
            <strong>{formatCurrency(summary.sellingPrice)}</strong>
          </div>
          <div>
            <span>Est. Profit</span>
            <strong className={summary.estimatedProfit < 0 ? "is-negative" : "is-positive"}>
              {formatCurrency(summary.estimatedProfit)} ({summary.marginPct.toFixed(1)}%)
            </strong>
          </div>
        </div>
      </div>

      <div className="package-form-section">
        <div className="package-section-head">
          <span className="eyebrow">04 · Inclusions, Exclusions & Terms</span>
        </div>
        <div className="form-grid">
          <label className="field-label">
            Inclusions (comma-separated)
            <input
              className="field-control"
              value={form.inclusions}
              onChange={(event) =>
                setForm((current) => ({ ...current, inclusions: event.target.value }))
              }
              placeholder="Flights, 4-Star Stay, Breakfast, Transfers"
            />
          </label>
          <label className="field-label">
            Exclusions (comma-separated)
            <input
              className="field-control"
              value={form.exclusions}
              onChange={(event) =>
                setForm((current) => ({ ...current, exclusions: event.target.value }))
              }
              placeholder="Personal expenses, Tips, Optional rides"
            />
          </label>
        </div>
        <label className="field-label">
          Package Notes / Terms
          <textarea
            className="field-control field-textarea"
            rows={2}
            value={form.notes}
            onChange={(event) =>
              setForm((current) => ({ ...current, notes: event.target.value }))
            }
            placeholder="Cancellation policy, visa turnaround, flight baggage allowance, or payment terms..."
          />
        </label>
      </div>

      <div className="modal-footer">
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button className="button-hero" type="submit">
          {editingPackage ? "Save Changes" : "Save as Active Program"} <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
