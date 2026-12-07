import { ArrowRight, Building2, Calculator, Check, Sparkles, Wallet } from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { CountrySelectField } from "@/components/CountrySelectField";
import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Vendor } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import {
  convertCurrencyToInr,
  formatVendorCurrency,
  getDefaultCurrencyForCountry,
  getExchangeRateToInr,
  VENDOR_COUNTRY_SUGGESTIONS,
  VENDOR_CURRENCY_OPTIONS,
  VENDOR_SERVICE_OPTIONS,
} from "@/lib/vendor-pricing";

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
  services: string[];
  flights: string;
  hotels: string;
  food: string;
  transport: string;
  activities: string;
  other: string;
  terms: string;
  pending: string;
};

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

/** Package-themed Add & Edit form for Country-Based Partner DMCs / Vendors. */
export function VendorForm({
  form,
  setForm,
  editingVendor,
  onSubmit,
  onCancel,
}: VendorFormProps) {
  const adultRate = Math.max(0, Number(form.adultRate) || Number(form.rate) || 0);
  const childRate = form.sameChildRate
    ? adultRate
    : Math.max(0, Number(form.childRate) || 0);
  const dailyRate = Math.max(0, Number(form.rate) || adultRate);
  const pendingDue = Math.max(0, Number(form.pending) || 0);
  const exchangeRate = getExchangeRateToInr(form.currency);
  const isForeignCurrency = form.currency.trim().toUpperCase() !== "INR";
  const rateCardTotal =
    (Number(form.flights) || 0) +
    (Number(form.hotels) || 0) +
    (Number(form.food) || 0) +
    (Number(form.transport) || 0) +
    (Number(form.activities) || 0) +
    (Number(form.other) || 0);

  const toggleService = (service: string) => {
    setForm((current) => {
      const exists = current.services.includes(service);
      const nextServices = exists
        ? current.services.filter((item) => item !== service)
        : [...current.services, service];
      return { ...current, services: nextServices };
    });
  };

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Vendor partner preview"
        kicker={editingVendor ? `Updating ${editingVendor.id}` : "Supplier Network"}
        title={`${form.company.trim() || "New Partner DMC"} · ${form.name.trim() || "Coordinator TBD"}`}
        meta={`${form.city.trim() || "City TBD"}, ${form.country.trim() || "Country TBD"} · ${form.terms} · ${form.currency}`}
        statusText={
          editingVendor
            ? editingVendor.rating === "New"
              ? "Onboarding"
              : `Rating ${editingVendor.rating}`
            : "New DMC"
        }
        statusActive={Boolean(editingVendor && editingVendor.rating !== "New")}
        metricLabel="Adult / Child Rate"
        metricValue={
          adultRate > 0
            ? `${formatVendorCurrency(adultRate, form.currency)}${
                form.sameChildRate
                  ? " (Same)"
                  : ` / ${formatVendorCurrency(childRate, form.currency)}`
              }`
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
                  setForm((current) => ({
                    ...current,
                    country: nextCountry,
                    ...(mappedCurrency ? { currency: mappedCurrency } : {}),
                  }));
                }}
                placeholder="Type or select any country (e.g. Dubai, Thailand, Vietnam)"
              />
              <label className="field-label">
                City
                <input
                  className="field-control"
                  required
                  value={form.city}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, city: event.target.value }))
                  }
                  placeholder="e.g. Dubai"
                />
              </label>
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
            icon={<Wallet size={13} />}
            title={`Services & Local Rate Card (${form.currency})`}
            subtitle={`Configure covered services & itemized unit rates · Sum ${formatVendorCurrency(rateCardTotal, form.currency)}`}
          >
            <div className="vendor-services-picker" role="group" aria-label="Services covered">
              {VENDOR_SERVICE_OPTIONS.map((service) => {
                const active = form.services.includes(service);
                return (
                  <button
                    key={service}
                    type="button"
                    className="vendor-service-chip"
                    data-active={active}
                    onClick={() => toggleService(service)}
                  >
                    {active && <Check size={11} />}
                    <span>{service}</span>
                  </button>
                );
              })}
            </div>

            <div className="package-expense-grid">
              {(
                [
                  ["flights", "Flights"],
                  ["hotels", "Hotels"],
                  ["food", "Food & Dining"],
                  ["transport", "Transfers"],
                  ["activities", "Excursions"],
                  ["other", "Other Arrangements"],
                ] as const
              ).map(([field, label]) => (
                <label className="field-label" key={field}>
                  {label}
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    step="any"
                    placeholder="0"
                    value={form[field]}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, [field]: event.target.value }))
                    }
                  />
                </label>
              ))}
            </div>
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={3}
            icon={<Calculator size={13} />}
            title="Passenger Pricing & Commercials"
            subtitle="Adult & child rates in local currency, settlement terms, and payables"
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Vendor summary">
              <div>
                <span>Adult Rate</span>
                <strong>
                  {formatVendorCurrency(adultRate, form.currency)}
                  {isForeignCurrency && adultRate > 0 && (
                    <small className="vendor-inr-sub">
                      {" "}
                      ≈ {formatCurrency(convertCurrencyToInr(adultRate, form.currency), "INR")}
                    </small>
                  )}
                </strong>
              </div>
              <div>
                <span>Child Rate</span>
                <strong>
                  {formatVendorCurrency(childRate, form.currency)}
                  {isForeignCurrency && childRate > 0 && (
                    <small className="vendor-inr-sub">
                      {" "}
                      ≈ {formatCurrency(convertCurrencyToInr(childRate, form.currency), "INR")}
                    </small>
                  )}
                </strong>
              </div>
              <div>
                <span>Rate Card Sum</span>
                <strong>{formatVendorCurrency(rateCardTotal, form.currency)}</strong>
              </div>
              <div>
                <span>Outstanding Due</span>
                <strong className={pendingDue > 0 ? "is-negative" : "is-positive"}>
                  {formatVendorCurrency(pendingDue, form.currency)}
                </strong>
              </div>
            </div>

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

            <div className="vendor-pax-rate-box">
              <div className="lead-grid-2">
                <label className="field-label">
                  Adult Rate ({form.currency})
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    step="any"
                    placeholder="0"
                    value={form.adultRate}
                    onChange={(event) => {
                      const nextAdult = event.target.value;
                      setForm((current) => ({
                        ...current,
                        adultRate: nextAdult,
                        childRate: current.sameChildRate ? nextAdult : current.childRate,
                        rate:
                          current.rate === "" || current.rate === current.adultRate
                            ? nextAdult
                            : current.rate,
                      }));
                    }}
                  />
                </label>
                <label className="field-label">
                  Child Rate ({form.currency})
                  <input
                    className="field-control"
                    type="number"
                    min={0}
                    step="any"
                    placeholder="0"
                    disabled={form.sameChildRate}
                    value={form.sameChildRate ? form.adultRate : form.childRate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        childRate: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>
              <label className="vendor-same-rate-toggle">
                <input
                  type="checkbox"
                  checked={form.sameChildRate}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setForm((current) => ({
                      ...current,
                      sameChildRate: checked,
                      childRate: checked ? current.adultRate : current.childRate,
                    }));
                  }}
                />
                <span>Same rate for Children as Adults</span>
              </label>
              {isForeignCurrency && (
                <p className="muted-copy vendor-fx-hint">
                  Reference FX: 1 {form.currency} = ₹{exchangeRate} INR
                </p>
              )}
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Contracted Daily Rate ({form.currency})
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  step="any"
                  value={form.rate}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      rate: event.target.value,
                      adultRate: current.adultRate === "" ? event.target.value : current.adultRate,
                    }))
                  }
                />
              </label>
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
            </div>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          Country rates ({form.currency}) sync into Lead Vendor &amp; Commission and Quote Creation
          {dailyRate > 0 ? ` · Base ${formatVendorCurrency(dailyRate, form.currency)}` : ""}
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
