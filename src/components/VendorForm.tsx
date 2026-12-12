import {
  ArrowRight,
  Building2,
  Calculator,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { CountrySelectField } from "@/components/CountrySelectField";
import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { StateSelectField } from "@/components/StateSelectField";
import { Button } from "@/components/ui/button";
import { getStatesForCountry } from "@/lib/country-states";
import type { Vendor } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import {
  convertCurrencyToInr,
  formatVendorCurrency,
  getDefaultCurrencyForCountry,
  getExchangeRateToInr,
  VENDOR_COUNTRY_SUGGESTIONS,
  VENDOR_CURRENCY_OPTIONS,
  VENDOR_RATE_CARD_FIELDS,
} from "@/lib/vendor-pricing";

export type VendorCustomExpenseDraft = {
  id: string;
  label: string;
  amount: string;
  enabled: boolean;
};

export type VendorRateOptionDraft = {
  id: string;
  packageName: string;
  adultRate: string;
  childRate: string;
  sameChildRate: boolean;
};

export type VendorFormState = {
  name: string;
  company: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  currency: string;
  rate: string;
  adultRate: string;
  childRate: string;
  sameChildRate: boolean;
  rateOptions: VendorRateOptionDraft[];
  services: string[];
  flights: string;
  hotels: string;
  food: string;
  transport: string;
  activities: string;
  sightseeing: string;
  tourGuide: string;
  visaPermits: string;
  desertSafari: string;
  other: string;
  customExpenses: VendorCustomExpenseDraft[];
  terms: string;
  pending: string;
};

export function createEmptyRateOption(
  index = 1,
  packageName = "",
): VendorRateOptionDraft {
  return {
    id: `VOPT-${Date.now().toString(36)}-${index}`,
    packageName,
    adultRate: "",
    childRate: "",
    sameChildRate: false,
  };
}

export function createEmptyVendorForm(): VendorFormState {
  return {
    name: "",
    company: "",
    city: "",
    country: "",
    email: "",
    phone: "",
    currency: "INR",
    rate: "",
    adultRate: "",
    childRate: "",
    sameChildRate: false,
    rateOptions: [
      {
        id: "VOPT-1",
        packageName: "",
        adultRate: "",
        childRate: "",
        sameChildRate: false,
      },
    ],
    services: ["Hotels", "Transfers", "Activities"],
    flights: "",
    hotels: "",
    food: "",
    transport: "",
    activities: "",
    sightseeing: "",
    tourGuide: "",
    visaPermits: "",
    desertSafari: "",
    other: "",
    customExpenses: [],
    terms: "Net 14 days",
    pending: "0",
  };
}

export function isVendorServiceTicked(
  services: readonly string[],
  field: (typeof VENDOR_RATE_CARD_FIELDS)[number],
): boolean {
  const lowerSet = new Set(services.map((item) => item.trim().toLowerCase()));
  if (lowerSet.has(field.service.toLowerCase())) return true;
  if (field.aliases?.some((alias) => lowerSet.has(alias.toLowerCase()))) return true;
  return false;
}

export function computeVendorRateCardSum(form: VendorFormState): number {
  let sum = 0;
  for (const field of VENDOR_RATE_CARD_FIELDS) {
    if (isVendorServiceTicked(form.services, field)) {
      sum += Math.max(0, Number(form[field.key]) || 0);
    }
  }
  for (const item of form.customExpenses) {
    if (item.enabled) {
      sum += Math.max(0, Number(item.amount) || 0);
    }
  }
  return Math.round(sum * 100) / 100;
}

type VendorFormProps = {
  form: VendorFormState;
  setForm: Dispatch<SetStateAction<VendorFormState>>;
  editingVendor: Vendor | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

const SETTLEMENT_TERMS = [
  "Net 7 days",
  "Net 14 days",
  "Net 21 days",
  "Net 30 days",
  "50% on booking",
  "100% advance",
] as const;

const PACKAGE_NAME_SUGGESTIONS = [
  "Standard",
  "Premium",
  "Deluxe",
  "Luxury",
  "Budget",
  "Super Deluxe",
] as const;

/** Package-themed Add & Edit form for Country-Based Partner DMCs / Vendors. */
export function VendorForm({
  form,
  setForm,
  editingVendor,
  onSubmit,
  onCancel,
}: VendorFormProps) {
  const options =
    form.rateOptions && form.rateOptions.length > 0
      ? form.rateOptions
      : [
          {
            id: "VOPT-1",
            packageName: "",
            adultRate: form.adultRate || form.rate,
            childRate: form.childRate,
            sameChildRate: form.sameChildRate,
          },
        ];

  const primaryOption = options[0]!;
  const primaryAdultRate = Math.max(
    0,
    Number(primaryOption.adultRate) || Number(form.adultRate) || Number(form.rate) || 0,
  );
  const primaryChildRate = primaryOption.sameChildRate
    ? primaryAdultRate
    : Math.max(0, Number(primaryOption.childRate) || Number(form.childRate) || 0);
  const pendingDue = Math.max(0, Number(form.pending) || 0);
  const exchangeRate = getExchangeRateToInr(form.currency);
  const isForeignCurrency = form.currency.trim().toUpperCase() !== "INR";

  const syncPrimaryFields = (
    nextOptions: VendorRateOptionDraft[],
    current: VendorFormState,
  ): VendorFormState => {
    const first = nextOptions[0];
    const firstAdult = first?.adultRate ?? "";
    const firstChild = first?.sameChildRate ? firstAdult : (first?.childRate ?? "");
    return {
      ...current,
      rateOptions: nextOptions,
      adultRate: firstAdult,
      childRate: firstChild,
      sameChildRate: Boolean(first?.sameChildRate),
      rate: firstAdult,
    };
  };

  const updateRateOption = (
    optionId: string,
    patch: Partial<VendorRateOptionDraft>,
  ) => {
    setForm((current) => {
      const baseOptions =
        current.rateOptions && current.rateOptions.length > 0
          ? current.rateOptions
          : [
              {
                id: "VOPT-1",
                packageName: "",
                adultRate: current.adultRate || current.rate,
                childRate: current.childRate,
                sameChildRate: current.sameChildRate,
              },
            ];
      const nextOptions = baseOptions.map((item) => {
        if (item.id !== optionId) return item;
        const merged = { ...item, ...patch };
        if (merged.sameChildRate) {
          merged.childRate = merged.adultRate;
        }
        return merged;
      });
      return syncPrimaryFields(nextOptions, current);
    });
  };

  const addRateOption = () => {
    setForm((current) => {
      const baseOptions =
        current.rateOptions && current.rateOptions.length > 0
          ? current.rateOptions
          : [
              {
                id: "VOPT-1",
                packageName: "",
                adultRate: current.adultRate || current.rate,
                childRate: current.childRate,
                sameChildRate: current.sameChildRate,
              },
            ];
      const nextIndex = baseOptions.length + 1;
      const nextOptions = [
        ...baseOptions,
        createEmptyRateOption(nextIndex, ""),
      ];
      return syncPrimaryFields(nextOptions, current);
    });
  };

  const removeRateOption = (optionId: string) => {
    setForm((current) => {
      if ((current.rateOptions?.length ?? 0) <= 1) return current;
      const nextOptions = current.rateOptions.filter((item) => item.id !== optionId);
      return syncPrimaryFields(nextOptions, current);
    });
  };

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Vendor partner preview"
        kicker={editingVendor ? `Updating ${editingVendor.id}` : "Supplier Network"}
        title={`${form.company.trim() || "New Partner DMC"} · ${form.name.trim() || "Coordinator TBD"}`}
        meta={`${form.city.trim() || "State TBD"}, ${form.country.trim() || "Country TBD"} · ${form.terms} · ${form.currency}`}
        statusText={
          editingVendor
            ? editingVendor.rating === "New"
              ? "Onboarding"
              : `Rating ${editingVendor.rating}`
            : "New DMC"
        }
        statusActive={Boolean(editingVendor && editingVendor.rating !== "New")}
        metricLabel={options.length > 1 ? `Package Quotes (${options.length})` : "Adult / Child Rate"}
        metricValue={
          primaryAdultRate > 0
            ? `${formatVendorCurrency(primaryAdultRate, form.currency)}${
                primaryOption.sameChildRate
                  ? " (Same)"
                  : ` / ${formatVendorCurrency(primaryChildRate, form.currency)}`
              }${options.length > 1 ? ` (+${options.length - 1})` : ""}`
            : "Rate TBD"
        }
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<Building2 size={13} />}
            title="Partner Identity & Territory"
            subtitle="Primary coordinator, DMC company name, country, currency, and contact details"
            rightSlot={
              <span className="lead-pax-pill">
                {form.currency} · {form.terms}
              </span>
            }
          >
            <div className="lead-grid-2">
              <label className="field-label">
                Lead Coordinator
                <input
                  className="field-control"
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="e.g. Tariq Al Mansoor"
                />
              </label>
              <label className="field-label">
                Company Name
                <input
                  className="field-control"
                  required
                  value={form.company}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, company: event.target.value }))
                  }
                  placeholder="e.g. Desert Horizon DMC"
                />
              </label>
            </div>
            <div className="lead-grid-4">
              <CountrySelectField
                label="Country"
                required
                countries={VENDOR_COUNTRY_SUGGESTIONS}
                value={form.country}
                onChangeValue={(nextCountry) => {
                  const mappedCurrency = getDefaultCurrencyForCountry(nextCountry);
                  const nextStates = getStatesForCountry(nextCountry);
                  setForm((current) => {
                    const currentStateLower = current.city.trim().toLowerCase();
                    const stateStillValid =
                      !currentStateLower ||
                      nextStates.length === 0 ||
                      nextStates.some((s) => s.toLowerCase() === currentStateLower);
                    return {
                      ...current,
                      country: nextCountry,
                      ...(stateStillValid ? {} : { city: "" }),
                      ...(mappedCurrency ? { currency: mappedCurrency } : {}),
                    };
                  });
                }}
                placeholder="Type or select any country (e.g. Dubai, Thailand, Vietnam)"
              />
              <StateSelectField
                label="State"
                required
                country={form.country}
                value={form.city}
                onChangeValue={(nextState) =>
                  setForm((current) => ({ ...current, city: nextState }))
                }
              />
              <label className="field-label">
                Official Email
                <input
                  className="field-control"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, email: event.target.value }))
                  }
                  placeholder="ops@partnerdmc.com"
                />
              </label>
              <label className="field-label">
                Direct Phone
                <input
                  className="field-control"
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, phone: event.target.value }))
                  }
                  placeholder="+971 ..."
                />
              </label>
            </div>
          </PackageFormSection>

          <PackageFormSection
            step={2}
            icon={<Layers size={13} />}
            title={`Package Rates & Quote Options (${form.currency})`}
            subtitle="Add one or more quoted package tiers (e.g. Premium 1500/1300, Standard 1000/800)"
            rightSlot={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addRateOption}
              >
                <Plus size={13} /> Add Package Option
              </Button>
            }
          >
            <datalist id="vendor-package-name-suggestions">
              {PACKAGE_NAME_SUGGESTIONS.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>

            <div className="vendor-rate-options-list">
              {options.map((option, index) => {
                const optAdult = Math.max(0, Number(option.adultRate) || 0);
                const optChild = option.sameChildRate
                  ? optAdult
                  : Math.max(0, Number(option.childRate) || 0);
                const pkgInputId = `vendor-pkg-name-${option.id}`;
                const adultInputId = `vendor-adult-rate-${option.id}`;
                const childInputId = `vendor-child-rate-${option.id}`;

                return (
                  <div
                    className="vendor-pax-rate-box"
                    key={option.id}
                    role="group"
                    aria-label={option.packageName.trim() || `Package Option ${index + 1}`}
                  >
                    <div className="field-label-row">
                      <span className="lead-pax-pill">
                        Option {index + 1}
                        {option.packageName.trim() ? ` · ${option.packageName.trim()}` : ""}
                      </span>
                      {options.length > 1 && (
                        <button
                          type="button"
                          className="search-clear"
                          aria-label={`Remove package option ${option.packageName.trim() || index + 1}`}
                          title="Remove option"
                          onClick={() => removeRateOption(option.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    <div className="lead-grid-3">
                      <div className="field-label">
                        <label htmlFor={pkgInputId}>Package Name</label>
                        <input
                          id={pkgInputId}
                          className="field-control"
                          list="vendor-package-name-suggestions"
                          value={option.packageName}
                          onChange={(event) =>
                            updateRateOption(option.id, { packageName: event.target.value })
                          }
                          placeholder="e.g. Premium, Standard"
                        />
                      </div>

                      <div className="field-label">
                        <label htmlFor={adultInputId}>Adult Rate ({form.currency})</label>
                        <input
                          id={adultInputId}
                          className="field-control"
                          type="number"
                          min={0}
                          step="any"
                          placeholder="0"
                          value={option.adultRate}
                          onChange={(event) =>
                            updateRateOption(option.id, { adultRate: event.target.value })
                          }
                        />
                        {isForeignCurrency && optAdult > 0 && (
                          <small className="vendor-inr-sub">
                            ≈ {formatCurrency(convertCurrencyToInr(optAdult, form.currency), "INR")}
                          </small>
                        )}
                      </div>

                      <div className="field-label">
                        <label htmlFor={childInputId}>Child Rate ({form.currency})</label>
                        <input
                          id={childInputId}
                          className="field-control"
                          type="number"
                          min={0}
                          step="any"
                          placeholder="0"
                          disabled={option.sameChildRate}
                          value={option.sameChildRate ? option.adultRate : option.childRate}
                          onChange={(event) =>
                            updateRateOption(option.id, { childRate: event.target.value })
                          }
                        />
                        {isForeignCurrency && optChild > 0 && (
                          <small className="vendor-inr-sub">
                            ≈ {formatCurrency(convertCurrencyToInr(optChild, form.currency), "INR")}
                          </small>
                        )}
                      </div>
                    </div>

                    <label className="vendor-same-rate-toggle">
                      <input
                        type="checkbox"
                        checked={option.sameChildRate}
                        onChange={(event) =>
                          updateRateOption(option.id, {
                            sameChildRate: event.target.checked,
                            childRate: event.target.checked ? option.adultRate : option.childRate,
                          })
                        }
                      />
                      <span>Same rate for Children as Adults</span>
                    </label>
                  </div>
                );
              })}
            </div>

            {isForeignCurrency && (
              <p className="muted-copy vendor-fx-hint">
                Reference FX: 1 {form.currency} = ₹{exchangeRate} INR
              </p>
            )}
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={3}
            icon={<Calculator size={13} />}
            title="Commercials & Payables"
            subtitle="Operating currency, settlement terms, and outstanding payables"
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Vendor summary">
              <div>
                <span>Primary Adult Rate</span>
                <strong>
                  {formatVendorCurrency(primaryAdultRate, form.currency)}
                  {isForeignCurrency && primaryAdultRate > 0 && (
                    <small className="vendor-inr-sub">
                      {" "}
                      ≈ {formatCurrency(convertCurrencyToInr(primaryAdultRate, form.currency), "INR")}
                    </small>
                  )}
                </strong>
              </div>
              <div>
                <span>Primary Child Rate</span>
                <strong>
                  {formatVendorCurrency(primaryChildRate, form.currency)}
                  {isForeignCurrency && primaryChildRate > 0 && (
                    <small className="vendor-inr-sub">
                      {" "}
                      ≈ {formatCurrency(convertCurrencyToInr(primaryChildRate, form.currency), "INR")}
                    </small>
                  )}
                </strong>
              </div>
              <div>
                <span>Quoted Options</span>
                <strong>
                  {options.length} {options.length === 1 ? "package" : "packages"}
                </strong>
              </div>
              <div>
                <span>Outstanding Due</span>
                <strong className={pendingDue > 0 ? "is-negative" : "is-positive"}>
                  {formatVendorCurrency(pendingDue, form.currency)}
                </strong>
              </div>
            </div>

            {options.length > 0 && (
              <div className="view-detail-list" aria-label="Vendor package quotes overview">
                {options.map((opt, idx) => {
                  const a = Math.max(0, Number(opt.adultRate) || 0);
                  const c = opt.sameChildRate ? a : Math.max(0, Number(opt.childRate) || 0);
                  return (
                    <div className="view-detail-row" key={opt.id}>
                      <span>{opt.packageName.trim() || (idx === 0 ? "Standard" : `Option ${idx + 1}`)}</span>
                      <strong>
                        {formatVendorCurrency(a, form.currency)} /{" "}
                        {formatVendorCurrency(c, form.currency)}
                      </strong>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="lead-grid-2">
              <label className="field-label">
                Operating Currency
                <select
                  className="field-control"
                  value={form.currency}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, currency: event.target.value }))
                  }
                >
                  {VENDOR_CURRENCY_OPTIONS.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                  {!VENDOR_CURRENCY_OPTIONS.includes(
                    form.currency as (typeof VENDOR_CURRENCY_OPTIONS)[number],
                  ) && (
                    <option value={form.currency}>{form.currency}</option>
                  )}
                </select>
              </label>
              <label className="field-label">
                Settlement Terms
                <select
                  className="field-control"
                  value={form.terms}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, terms: event.target.value }))
                  }
                >
                  {SETTLEMENT_TERMS.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                  {!SETTLEMENT_TERMS.includes(
                    form.terms as (typeof SETTLEMENT_TERMS)[number],
                  ) && (
                    <option value={form.terms}>{form.terms}</option>
                  )}
                </select>
              </label>
            </div>

            <label className="field-label">
              Outstanding Payables ({form.currency})
              <input
                className="field-control"
                type="number"
                min={0}
                step="any"
                value={form.pending}
                onChange={(event) =>
                  setForm((current) => ({ ...current, pending: event.target.value }))
                }
              />
            </label>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          Package quote options ({form.currency}) sync into Packages, Lead Vendor &amp; Commission, and Quote Creation
          {primaryAdultRate > 0
            ? ` · Primary ${formatVendorCurrency(primaryAdultRate, form.currency)}`
            : ""}
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {editingVendor ? "Save Partner Changes" : "Register Partner DMC"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
