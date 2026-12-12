import {
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Package,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { DayByDayItinerarySection } from "@/components/DayByDayItinerarySection";
import {
  createEmptyPackageVendorDraft,
  PackageVendorDetailsSection,
  packageVendorDraftToSelection,
  vendorSelectionToPackageDraft,
  type PackageVendorDraft,
} from "@/components/PackageVendorDetailsSection";
import { Button } from "@/components/ui/button";
import { packageImageFromKey } from "@/lib/desk-api";
import { normalizePackagePoints } from "@/lib/lead-utils";
import type {
  PackageChargeKey,
  PackageExpenseKey,
  PackagePricingBasis,
  TravelPackage,
  Vendor,
} from "@/lib/travel-data";
import {
  calculatePackageCostSummary,
  formatCurrency,
  PACKAGE_EXPENSE_FIELDS,
} from "@/lib/travel-finance";
import { convertCurrencyToInr, getExchangeRateToInr } from "@/lib/vendor-pricing";
import type { ItineraryDay } from "@/lib/travel-itinerary";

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
  days: string;
  nights: string;
  status: "Published" | "Draft";
  price: string;
  autoPrice: boolean;
  handlingMode: "vendor" | "direct";
  expenses: Record<PackageExpenseKey, string>;
  charges: Record<PackageChargeKey, string>;
  customExpenses: PackageCustomExpenseDraft[];
  vendorDetails: PackageVendorDraft;
  inclusions: string;
  exclusions: string;
  notes: string;
  itinerary: ItineraryDay[];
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

const PRICING_BASES: PackagePricingBasis[] = ["Per Person", "Per Couple", "Family"];

export function getDefaultPaxForPricingBasis(basis: PackagePricingBasis): {
  adults: string;
  children: string;
} {
  if (basis === "Per Couple") return { adults: "2", children: "0" };
  if (basis === "Family") return { adults: "2", children: "1" };
  return { adults: "1", children: "0" };
}

function normalizePricingBasis(basis?: string): PackagePricingBasis {
  if (basis === "Per Couple") return "Per Couple";
  if (basis === "Family" || basis === "Per Group") return "Family";
  return "Per Person";
}

const CORE_EXPENSE_KEYS = new Set<PackageExpenseKey>([
  "flights",
  "hotels",
  "food",
  "transport",
  "activities",
  "visa",
  "insurance",
]);

const CORE_EXPENSE_FIELDS = PACKAGE_EXPENSE_FIELDS.filter((field) =>
  CORE_EXPENSE_KEYS.has(field.key),
);

const ANCILLARY_EXPENSE_FIELDS = PACKAGE_EXPENSE_FIELDS.filter(
  (field) => !CORE_EXPENSE_KEYS.has(field.key),
);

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
    days: "",
    nights: "",
    status: "Draft",
    price: "",
    autoPrice: true,
    handlingMode: "vendor",
    expenses: emptyExpenseInputs(),
    charges: emptyChargeInputs(),
    customExpenses: [],
    vendorDetails: createEmptyPackageVendorDraft(),
    inclusions: "",
    exclusions: "",
    notes: "",
    itinerary: [],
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
  const baseSummary = calculatePackageCostSummary({
    expenses: pkg.expenses,
    customExpenses: pkg.customExpenses,
    charges: pkg.charges,
    vendorSelection: pkg.vendorSelection,
  });
  const matchesSuggested =
    pkg.price === 0 || Math.abs(pkg.price - baseSummary.suggestedPrice) <= 1;

  const resolvedBasis = normalizePricingBasis(pkg.pricingBasis);
  const basePax = getDefaultPaxForPricingBasis(resolvedBasis);
  const rawVendorDetails = vendorSelectionToPackageDraft(pkg.vendorSelection, pkg.country);
  const vendorDetails = pkg.vendorSelection?.vendorId
    ? rawVendorDetails
    : { ...rawVendorDetails, ...basePax };

  return {
    title: pkg.title,
    country: pkg.country,
    category: pkg.category ?? "Leisure",
    departureCity: pkg.departureCity ?? "",
    hotelCategory: pkg.hotelCategory ?? "4-Star",
    mealPlan: pkg.mealPlan ?? "CP (Breakfast)",
    pricingBasis: resolvedBasis,
    days: String(pkg.days),
    nights: String(pkg.nights),
    status: pkg.status,
    price: String(pkg.price),
    autoPrice: matchesSuggested,
    handlingMode: pkg.vendorSelection?.vendorId ? "vendor" : "direct",
    expenses,
    charges,
    customExpenses: (pkg.customExpenses ?? []).map((item) => ({
      id: item.id,
      label: item.label,
      amount: amountToInput(item.amount),
    })),
    vendorDetails,
    inclusions: normalizePackagePoints(pkg.inclusions).join("\n"),
    exclusions: normalizePackagePoints(pkg.exclusions).join("\n"),
    notes: pkg.notes ?? "",
    itinerary: (pkg.itinerary ?? []).map((day) => ({
      ...day,
      slots: day.slots.map((slot) => ({ ...slot })),
    })),
  };
}

export function parsePackageFormNumbers(form: PackageFormState, vendors: Vendor[] = []) {
  const expensesNumeric: Partial<Record<PackageExpenseKey, number>> = {};
  for (const field of PACKAGE_EXPENSE_FIELDS) {
    const val = Math.max(0, Number(form.expenses[field.key]) || 0);
    if (val > 0) {
      expensesNumeric[field.key] = val;
    }
  }

  const chargesNumeric: Partial<Record<PackageChargeKey, number>> = {};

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

  const vendorSelection = packageVendorDraftToSelection(form.vendorDetails, vendors);
  const manualPrice = form.price.trim() !== "" ? Math.max(0, Number(form.price) || 0) : undefined;

  const summary = calculatePackageCostSummary({
    expenses: expensesNumeric,
    customExpenses: customExpensesNumeric,
    charges: chargesNumeric,
    vendorSelection,
    sellingPrice: manualPrice,
  });

  return {
    expensesNumeric,
    chargesNumeric,
    customExpensesNumeric,
    vendorSelection,
    summary,
  };
}

type PackageFormProps = {
  form: PackageFormState;
  setForm: React.Dispatch<React.SetStateAction<PackageFormState>>;
  editingPackage: TravelPackage | null;
  destinationSuggestions: string[];
  vendors?: Vendor[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

export function PackageForm({
  form,
  setForm,
  editingPackage,
  destinationSuggestions,
  vendors = [],
  onSubmit,
  onCancel,
}: PackageFormProps) {
  const [showExtraExpenses, setShowExtraExpenses] = useState(false);
  const vendorSyncedRef = useRef<{
    fields: Partial<Record<PackageExpenseKey, string>>;
  }>({ fields: {} });
  const { summary } = parsePackageFormNumbers(form, vendors);
  const hasAncillaryExpenses = ANCILLARY_EXPENSE_FIELDS.some(
    (field) => (Number(form.expenses[field.key]) || 0) > 0,
  );
  const ancillaryOpen = showExtraExpenses || hasAncillaryExpenses;
  const ancillaryCount = ANCILLARY_EXPENSE_FIELDS.filter(
    (field) => (Number(form.expenses[field.key]) || 0) > 0,
  ).length;

  const syncPriceIfAuto = (next: PackageFormState): PackageFormState => {
    if (!next.autoPrice) return next;
    const { summary: nextSummary } = parsePackageFormNumbers({ ...next, price: "" }, vendors);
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

  const handleVendorDraftChange = (
    nextVendorDetails: PackageVendorDraft,
    options?: { syncExpenses?: boolean; cleared?: boolean; selectedVendor?: Vendor },
  ) => {
    setForm((current) => {
      let nextExpenses = { ...current.expenses };
      let nextCustomExpenses = [...current.customExpenses];

      const clearPreviousVendorSynced = () => {
        for (const [k, prevVal] of Object.entries(vendorSyncedRef.current.fields)) {
          const key = k as PackageExpenseKey;
          if (nextExpenses[key] === prevVal) {
            nextExpenses[key] = "";
          }
        }
        nextCustomExpenses = nextCustomExpenses.filter((item) => !item.id.startsWith("VEND-"));
        vendorSyncedRef.current = { fields: {} };
      };

      if (options?.cleared) {
        clearPreviousVendorSynced();
      } else if (options?.syncExpenses) {
        const vendor =
          options.selectedVendor ?? vendors.find((item) => item.id === nextVendorDetails.vendorId);
        clearPreviousVendorSynced();

        if (vendor) {
          const adults = Math.max(0, Math.floor(Number(nextVendorDetails.adults) || 0));
          const children = Math.max(0, Math.floor(Number(nextVendorDetails.children) || 0));
          const adultRate = Math.max(0, Number(nextVendorDetails.adultRate) || 0);
          const childRate = Math.max(0, Number(nextVendorDetails.childRate) || 0);
          const fx =
            Number(nextVendorDetails.exchangeRate) > 0
              ? Number(nextVendorDetails.exchangeRate)
              : getExchangeRateToInr(vendor.currency);
          const totalLocal = adults * adultRate + children * childRate;

          const rc = vendor.rateCard ?? {};
          const customRc = (vendor.customRateCard ?? []).filter(
            (item) => item.enabled !== false && item.amount > 0,
          );
          const baseRcSum =
            Object.values(rc).reduce<number>((sum, val) => sum + (Number(val) || 0), 0) +
            customRc.reduce<number>((sum, item) => sum + (Number(item.amount) || 0), 0);

          const syncedFields: Partial<Record<PackageExpenseKey, string>> = {};
          const scale = baseRcSum > 0 && totalLocal > 0 ? totalLocal / baseRcSum : 1;
          const toInr = (amt: number) =>
            convertCurrencyToInr(amt * scale, vendor.currency, fx);

          if (baseRcSum > 0 && totalLocal > 0) {
            const hasActivities = Number(rc.activities) > 0;
            const hasSightseeing = Number(rc.sightseeing) > 0;

            const fieldAmounts: Partial<Record<PackageExpenseKey, number>> = {
              ...(Number(rc.flights) > 0 ? { flights: toInr(Number(rc.flights)) } : {}),
              ...(Number(rc.hotels) > 0 ? { hotels: toInr(Number(rc.hotels)) } : {}),
              ...(Number(rc.food) > 0 ? { food: toInr(Number(rc.food)) } : {}),
              ...(Number(rc.transport) > 0 ? { transport: toInr(Number(rc.transport)) } : {}),
              ...(hasActivities
                ? { activities: toInr(Number(rc.activities)) }
                : hasSightseeing
                  ? { activities: toInr(Number(rc.sightseeing)) }
                  : {}),
              ...(Number(rc.tourGuide) > 0 ? { guide: toInr(Number(rc.tourGuide)) } : {}),
              ...(Number(rc.visaPermits) > 0 ? { visa: toInr(Number(rc.visaPermits)) } : {}),
              ...(Number(rc.other) > 0 ? { other: toInr(Number(rc.other)) } : {}),
            };

            for (const [k, amt] of Object.entries(fieldAmounts)) {
              if (amt && amt > 0) {
                const key = k as PackageExpenseKey;
                const valStr = String(amt);
                nextExpenses[key] = valStr;
                syncedFields[key] = valStr;
              }
            }

            if (hasActivities && hasSightseeing) {
              const amt = toInr(Number(rc.sightseeing));
              if (amt > 0) {
                nextCustomExpenses.push({
                  id: "VEND-sightseeing",
                  label: "Sightseeing",
                  amount: String(amt),
                });
              }
            }
          } else if (totalLocal > 0) {
            const totalInr = convertCurrencyToInr(totalLocal, vendor.currency, fx);
            if (totalInr > 0) {
              const valStr = String(totalInr);
              nextExpenses.dmcCharges = valStr;
              syncedFields.dmcCharges = valStr;
            }
          }

          const addedCustomLabels = new Set<string>(
            nextCustomExpenses.map((c) => c.label.trim().toLowerCase()),
          );

          const hasDesertSafariService = (vendor.services ?? []).some(
            (s) => s.trim().toLowerCase() === "desert safari",
          );
          if (Number(rc.desertSafari) > 0 || hasDesertSafariService) {
            const amt =
              Number(rc.desertSafari) > 0 && totalLocal > 0
                ? toInr(Number(rc.desertSafari))
                : 0;
            nextCustomExpenses.push({
              id: "VEND-desertSafari",
              label: "Desert Safari",
              amount: amt > 0 ? String(amt) : "",
            });
            addedCustomLabels.add("desert safari");
          }

          for (const item of vendor.customRateCard ?? []) {
            if (item.enabled === false) continue;
            const amt = item.amount > 0 && totalLocal > 0 ? toInr(item.amount) : 0;
            nextCustomExpenses.push({
              id: `VEND-${item.id}`,
              label: item.label,
              amount: amt > 0 ? String(amt) : "",
            });
            addedCustomLabels.add(item.label.trim().toLowerCase());
          }

          const standardHandledLower = new Set([
            "flights",
            "hotels",
            "stays",
            "meals",
            "dining",
            "food",
            "transfers",
            "transport",
            "activities",
            "excursions",
            "sightseeing",
            "tour guide",
            "guides",
            "visa & permits",
            "desert safari",
            "other",
          ]);

          (vendor.services ?? []).forEach((service, idx) => {
            const lower = service.trim().toLowerCase();
            if (!lower || standardHandledLower.has(lower) || addedCustomLabels.has(lower)) {
              return;
            }
            nextCustomExpenses.push({
              id: `VEND-srv-${idx}`,
              label: service.trim(),
              amount: "",
            });
            addedCustomLabels.add(lower);
          });

          vendorSyncedRef.current = { fields: syncedFields };
        }
      }

      const isVendorOrOptionSwitch =
        nextVendorDetails.vendorId !== current.vendorDetails.vendorId ||
        nextVendorDetails.rateOptionId !== current.vendorDetails.rateOptionId;

      return syncPriceIfAuto({
        ...current,
        ...(isVendorOrOptionSwitch ? { autoPrice: true } : {}),
        vendorDetails: nextVendorDetails,
        expenses: nextExpenses,
        customExpenses: nextCustomExpenses,
      });
    });
  };

  const handlePricingBasisChange = (nextBasis: PackagePricingBasis) => {
    const nextPax = getDefaultPaxForPricingBasis(nextBasis);
    const nextVendorDetails: PackageVendorDraft = {
      ...form.vendorDetails,
      adults: nextPax.adults,
      children: nextPax.children,
    };
    setForm((current) => ({
      ...current,
      pricingBasis: nextBasis,
    }));
    if (form.handlingMode === "vendor" && form.vendorDetails.vendorId) {
      handleVendorDraftChange(nextVendorDetails, { syncExpenses: true });
    } else {
      setForm((current) => ({
        ...current,
        pricingBasis: nextBasis,
        vendorDetails: {
          ...current.vendorDetails,
          adults: nextPax.adults,
          children: nextPax.children,
        },
      }));
    }
  };

  const handleHandlingModeChange = (nextMode: "vendor" | "direct") => {
    setForm((current) => {
      if (current.handlingMode === nextMode) return current;
      const basisPax = getDefaultPaxForPricingBasis(current.pricingBasis);
      if (nextMode === "direct") {
        const nextExpenses = { ...current.expenses };
        for (const [k, prevVal] of Object.entries(vendorSyncedRef.current.fields)) {
          const key = k as PackageExpenseKey;
          if (nextExpenses[key] === prevVal) {
            nextExpenses[key] = "";
          }
        }
        const nextCustomExpenses = current.customExpenses.filter(
          (item) => !item.id.startsWith("VEND-"),
        );
        vendorSyncedRef.current = { fields: {} };
        return syncPriceIfAuto({
          ...current,
          handlingMode: "direct",
          vendorDetails: {
            ...createEmptyPackageVendorDraft(current.country),
            ...basisPax,
          },
          expenses: nextExpenses,
          customExpenses: nextCustomExpenses,
        });
      }
      vendorSyncedRef.current = { fields: {} };
      return syncPriceIfAuto({
        ...current,
        handlingMode: "vendor",
        vendorDetails: {
          ...current.vendorDetails,
          ...basisPax,
        },
        expenses: emptyExpenseInputs(),
        customExpenses: [],
      });
    });
  };

  const renderExpenseField = (field: (typeof PACKAGE_EXPENSE_FIELDS)[number]) => {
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
  };

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <div className="lead-form-summary" aria-label="Turnkey package preview">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {editingPackage ? `Updating ${editingPackage.id}` : "Turnkey Package Builder"}
          </span>
          <strong className="lead-summary-title">
            {form.title.trim() || "Untitled Package"} · {form.country.trim() || "Destination TBD"}
          </strong>
          <span className="lead-summary-meta">
            {form.category} · {form.nights || "—"}N / {form.days || "—"}D
            {form.handlingMode === "direct" ? ` · ${form.hotelCategory} · ${form.mealPlan}` : ""}
            {form.departureCity.trim() ? ` · From ${form.departureCity.trim()}` : ""}
          </span>
        </div>
        <div className="lead-form-summary-badges">
          <span className="vault-ready-pill" data-ready={form.status === "Published"}>
            {form.status}
          </span>
          <div className="lead-summary-budget">
            <span>{form.pricingBasis}</span>
            <strong>
              {summary.sellingPrice > 0 ? formatCurrency(summary.sellingPrice) : "Rate TBD"}
            </strong>
          </div>
        </div>
      </div>

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  1
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <Package size={13} /> Program Identity &amp; Stay Setup
                  </span>
                  <p className="lead-section-sub">
                    Title, route, duration, hotel tier, and publishing status
                  </p>
                </div>
              </div>
              <span className="lead-pax-pill">{form.pricingBasis}</span>
            </div>

            <div className="lead-grid-3">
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
                  onChange={(event) => {
                    const nextCountry = event.target.value;
                    setForm((current) => ({
                      ...current,
                      country: nextCountry,
                      ...(!current.vendorDetails.vendorId &&
                      (!current.vendorDetails.country ||
                        current.vendorDetails.country === current.country)
                        ? {
                            vendorDetails: {
                              ...current.vendorDetails,
                              country: nextCountry,
                            },
                          }
                        : {}),
                    }));
                  }}
                  placeholder="e.g. Bali, Goa, Paris, Dubai"
                />
                <datalist id="package-destination-options">
                  {destinationSuggestions.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </label>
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
            </div>

            <div className="lead-grid-3">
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
                Pricing Basis
                <select
                  className="field-control"
                  value={form.pricingBasis}
                  onChange={(event) =>
                    handlePricingBasisChange(event.target.value as PackagePricingBasis)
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

            <div className={form.handlingMode === "direct" ? "lead-grid-4" : "lead-grid-2"}>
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
              {form.handlingMode === "direct" && (
                <>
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
                </>
              )}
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
          </section>

          <PackageVendorDetailsSection
            step={2}
            packageCountry={form.country}
            vendors={vendors}
            handlingMode={form.handlingMode}
            onChangeHandlingMode={handleHandlingModeChange}
            draft={form.vendorDetails}
            onChangeDraft={handleVendorDraftChange}
          />

          {form.handlingMode === "direct" && (
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  3
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <Wallet size={13} /> Package Expenses ({form.pricingBasis})
                  </span>
                  <p className="lead-section-sub">
                    Total Expenses: {formatCurrency(summary.totalExpenses)}
                    {summary.conversionAmountInr > 0
                      ? ` (Expenses ${formatCurrency(summary.directExpenses)} + Conversion ${formatCurrency(summary.conversionAmountInr)})`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={ancillaryOpen}
                onClick={() => setShowExtraExpenses((prev) => !prev)}
              >
                <span>
                  {ancillaryOpen
                    ? "Hide ground & ancillary costs"
                    : `+ Tickets, Cruise, Guide & DMC (${ancillaryCount > 0 ? `${ancillaryCount} filled` : ANCILLARY_EXPENSE_FIELDS.length})`}
                </span>
                {ancillaryOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            <div className="package-expense-grid">
              {CORE_EXPENSE_FIELDS.map(renderExpenseField)}
            </div>

            {ancillaryOpen && (
              <div className="lead-subpanel">
                <span className="lead-subpanel-label">
                  Additional Ground, Permits &amp; Handling Expenses
                </span>
                <div className="package-expense-grid">
                  {ANCILLARY_EXPENSE_FIELDS.map(renderExpenseField)}
                </div>
              </div>
            )}

            <div className="package-custom-expenses">
              <div className="package-section-head">
                <span className="muted-copy">Extra / Custom Expense Items</span>
                <Button type="button" variant="outline" size="sm" onClick={addCustomExpenseRow}>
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
          </section>
          )}

          <DayByDayItinerarySection
            step={form.handlingMode === "direct" ? 4 : 3}
            defaultImage={
              editingPackage?.image ||
              (form.country.trim() ? packageImageFromKey(undefined, form.country) : undefined)
            }
            itinerary={form.itinerary}
            onUpdate={(updater) =>
              setForm((current) => ({
                ...current,
                itinerary: updater(current.itinerary),
              }))
            }
          />

          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  {form.handlingMode === "direct" ? 5 : 4}
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <ListChecks size={13} /> Inclusions, Exclusions &amp; Terms
                  </span>
                  <p className="lead-section-sub">
                    Enter one point per line or comma-separated — printed as bullet points on quotes
                  </p>
                </div>
              </div>
            </div>
            <div className="lead-grid-2">
              <label className="field-label">
                Inclusions (comma-separated)
                <textarea
                  className="field-control field-textarea"
                  rows={3}
                  value={form.inclusions}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, inclusions: event.target.value }))
                  }
                  placeholder={"Return flights\n4-Star Stay\nBreakfast\nAirport Transfers"}
                />
              </label>
              <label className="field-label">
                Exclusions (comma-separated)
                <textarea
                  className="field-control field-textarea"
                  rows={3}
                  value={form.exclusions}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, exclusions: event.target.value }))
                  }
                  placeholder={"Personal expenses\nTips\nOptional rides"}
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
          </section>
        </div>

        <div className="lead-form-col package-right-sticky">
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  {form.handlingMode === "direct" ? 6 : 5}
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <Calculator size={13} /> Expense Summary &amp; Rate
                  </span>
                  <p className="lead-section-sub">
                    Total Expenses: {formatCurrency(summary.totalExpenses)}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="package-summary-strip package-summary-2col"
              aria-label="Package pricing summary"
            >
              <div>
                <span>Total Expenses</span>
                <strong>{formatCurrency(summary.totalExpenses)}</strong>
              </div>
              <div>
                <span>Base Rate</span>
                <strong>{formatCurrency(summary.sellingPrice)}</strong>
              </div>
              {summary.conversionAmountInr > 0 && (
                <>
                  <div>
                    <span>Package Expenses</span>
                    <strong>{formatCurrency(summary.directExpenses)}</strong>
                  </div>
                  <div>
                    <span>Conversion Amount</span>
                    <strong>{formatCurrency(summary.conversionAmountInr)}</strong>
                  </div>
                </>
              )}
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
                    const { summary: nextSummary } = parsePackageFormNumbers(
                      {
                        ...form,
                        price: "",
                      },
                      vendors,
                    );
                    setForm((current) => ({
                      ...current,
                      autoPrice: true,
                      price:
                        nextSummary.suggestedPrice > 0
                          ? String(nextSummary.suggestedPrice)
                          : current.price,
                    }));
                  }}
                  title="Auto-calculate Base Rate from total expenses"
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
          </section>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          Itemized expenses &amp; pricing auto-sync when generating Quotes or Bookings
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingPackage ? "Save Changes" : "Save as Active Program"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
