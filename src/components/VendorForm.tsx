import { ArrowRight, Building2, Calculator, Sparkles, Wallet } from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import type { Vendor } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export type VendorFormState = {
  name: string;
  company: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  currency: string;
  rate: string;
  hotels: string;
  food: string;
  transport: string;
  activities: string;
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

const CURRENCY_OPTIONS = ["USD", "AED", "EUR", "THB", "INR", "JPY"] as const;
const SETTLEMENT_TERMS = ["Net 7 days", "Net 14 days", "Net 30 days", "50% on booking"] as const;

/** Package-themed Add & Edit form for Partner DMCs / Vendors. */
export function VendorForm({
  form,
  setForm,
  editingVendor,
  onSubmit,
  onCancel,
}: VendorFormProps) {
  const dailyRate = Math.max(0, Number(form.rate) || 0);
  const pendingDue = Math.max(0, Number(form.pending) || 0);
  const rateCardTotal =
    (Number(form.hotels) || 0) +
    (Number(form.food) || 0) +
    (Number(form.transport) || 0) +
    (Number(form.activities) || 0);

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Vendor partner preview"
        kicker={editingVendor ? `Updating ${editingVendor.id}` : "Supplier Network"}
        title={`${form.company.trim() || "New Partner DMC"} · ${form.name.trim() || "Coordinator TBD"}`}
        meta={`${form.city.trim() || "City TBD"}, ${form.country.trim() || "Country TBD"} · ${form.terms} · ${form.currency}`}
        statusText={editingVendor ? (editingVendor.rating === "New" ? "Onboarding" : `Rating ${editingVendor.rating}`) : "New DMC"}
        statusActive={Boolean(editingVendor && editingVendor.rating !== "New")}
        metricLabel="Daily Rate"
        metricValue={dailyRate > 0 ? formatCurrency(dailyRate, form.currency) : "Rate TBD"}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<Building2 size={13} />}
            title="Partner Identity & Territory"
            subtitle="Primary coordinator, DMC company name, territory, and contact details"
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
                  placeholder="e.g. Made Wijaya"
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
                  placeholder="e.g. Island Trails DMC"
                />
              </label>
            </div>
            <div className="lead-grid-4">
              <label className="field-label">
                City
                <input
                  className="field-control"
                  required
                  value={form.city}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, city: event.target.value }))
                  }
                  placeholder="e.g. Ubud"
                />
              </label>
              <label className="field-label">
                Country
                <input
                  className="field-control"
                  required
                  value={form.country}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, country: event.target.value }))
                  }
                  placeholder="e.g. Bali"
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
                  placeholder="+62 ..."
                />
              </label>
            </div>
          </PackageFormSection>

          <PackageFormSection
            step={2}
            icon={<Wallet size={13} />}
            title={`Local Service Rate Card (${form.currency})`}
            subtitle={`Itemized ground unit rates · Total ${formatCurrency(rateCardTotal, form.currency)}`}
          >
            <div className="package-expense-grid">
              {(
                [
                  ["hotels", "Hotels"],
                  ["food", "Food & Dining"],
                  ["transport", "Transfers"],
                  ["activities", "Excursions"],
                ] as const
              ).map(([field, label]) => (
                <label className="field-label" key={field}>
                  {label}
                  <input
                    className="field-control"
                    type="number"
                    min={0}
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
            title="Commercials & Payables"
            subtitle="Settlement terms, contracted daily rate, and pending balance"
          >
            <div className="package-summary-strip package-summary-2col" aria-label="Vendor summary">
              <div>
                <span>Daily Rate</span>
                <strong>{formatCurrency(dailyRate, form.currency)}</strong>
              </div>
              <div>
                <span>Rate Card Sum</span>
                <strong>{formatCurrency(rateCardTotal, form.currency)}</strong>
              </div>
              <div>
                <span>Settlement</span>
                <strong>{form.terms}</strong>
              </div>
              <div>
                <span>Outstanding Due</span>
                <strong className={pendingDue > 0 ? "is-negative" : "is-positive"}>
                  {formatCurrency(pendingDue, form.currency)}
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
                  {CURRENCY_OPTIONS.map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Contracted Daily Rate
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  value={form.rate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, rate: event.target.value }))
                  }
                />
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
                    <option key={term}>{term}</option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Outstanding Payables ({form.currency})
                <input
                  className="field-control"
                  type="number"
                  min={0}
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
          Partner rate cards &amp; currency sync automatically into Trip Builder costing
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
