import { ArrowRight, Globe2, MapPin, Sparkles } from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { PackageFormSection, PackageFormSummary } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import { packageImageFromKey } from "@/lib/desk-api";
import type { Destination, TravelPackage } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export type PlaceFormState = {
  originalCountry: string;
  country: string;
  city: string;
  starterTitle: string;
  nights: string;
  price: string;
  notes: string;
};

export function createEmptyPlaceForm(): PlaceFormState {
  return {
    originalCountry: "",
    country: "",
    city: "",
    starterTitle: "",
    nights: "4",
    price: "",
    notes: "",
  };
}

export function destinationToPlaceForm(
  destination: Destination,
  linkedPackages: TravelPackage[] = [],
): PlaceFormState {
  const primaryPkg = linkedPackages[0];
  return {
    originalCountry: destination.country,
    country: destination.country,
    city: destination.city,
    starterTitle: primaryPkg?.title ?? "",
    nights:
      destination.nights > 0
        ? String(destination.nights)
        : primaryPkg?.nights
          ? String(primaryPkg.nights)
          : "4",
    price:
      destination.price > 0
        ? String(destination.price)
        : primaryPkg?.price
          ? String(primaryPkg.price)
          : "",
    notes: primaryPkg?.notes ?? "",
  };
}

type PlaceFormProps = {
  mode: "create" | "edit";
  form: PlaceFormState;
  setForm: Dispatch<SetStateAction<PlaceFormState>>;
  linkedStats?: Destination | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

/** Package-themed Add & Edit form for Places / Destinations. */
export function PlaceForm({
  mode,
  form,
  setForm,
  linkedStats,
  onSubmit,
  onCancel,
}: PlaceFormProps) {
  const isEdit = mode === "edit";
  const displayCountry = form.country.trim() || "New Destination";
  const displayCity = form.city.trim() || displayCountry;
  const previewImage = linkedStats?.image ?? packageImageFromKey(undefined, displayCountry);
  const numericRate = Math.max(0, Number(form.price) || 0);
  const numericNights = Math.max(1, Number(form.nights) || 4);

  return (
    <form className="modal-form-grid lead-adv-form package-form-stack" onSubmit={onSubmit}>
      <PackageFormSummary
        ariaLabel="Destination preview"
        kicker={isEdit ? `Updating ${form.originalCountry}` : "Destination Catalogue"}
        title={`${displayCity} · ${displayCountry}`}
        meta={
          isEdit
            ? `${linkedStats?.packageCount ?? 0} packages · ${linkedStats?.vendorCount ?? 0} partner DMCs · ${linkedStats?.bookingCount ?? 0} bookings`
            : `${numericNights} nights starter template · Auto-linked to Packages & Trip Builder`
        }
        statusText={isEdit ? "Active Place" : "New Place"}
        statusActive={isEdit}
        metricLabel="Starting Rate"
        metricValue={numericRate > 0 ? formatCurrency(numericRate) : "Custom"}
      />

      <div className="lead-form-layout">
        <div className="lead-form-col">
          <PackageFormSection
            step={1}
            icon={<MapPin size={13} />}
            title="Place Identity & Geography"
            subtitle="Country, primary gateway city, and destination mapping"
          >
            <div className="lead-grid-2">
              <label className="field-label">
                Country / Destination
                <input
                  className="field-control"
                  required
                  value={form.country}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, country: event.target.value }))
                  }
                  placeholder="e.g. Bali, Switzerland, Maldives"
                />
              </label>
              <label className="field-label">
                Primary City
                <input
                  className="field-control"
                  value={form.city}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, city: event.target.value }))
                  }
                  placeholder="e.g. Ubud, Interlaken, Malé"
                />
              </label>
            </div>
          </PackageFormSection>

          <PackageFormSection
            step={2}
            icon={<Globe2 size={13} />}
            title={isEdit ? "Program & Pricing Defaults" : "Starter Program Defaults"}
            subtitle={
              isEdit
                ? "Primary program title, typical duration, starting rate, and destination notes"
                : "Creates a draft starter program so this place is immediately quotable"
            }
          >
            <div className="lead-grid-3">
              <label className="field-label">
                {isEdit ? "Featured Program Title" : "Starter Title"}
                <input
                  className="field-control"
                  value={form.starterTitle}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, starterTitle: event.target.value }))
                  }
                  placeholder={`e.g. ${displayCity} Escape`}
                />
              </label>
              <label className="field-label">
                Typical Nights
                <input
                  className="field-control"
                  type="number"
                  min={1}
                  value={form.nights}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, nights: event.target.value }))
                  }
                />
              </label>
              <div className="field-block">
                <label className="field-label" htmlFor="place-starting-rate">
                  Starting Rate (₹)
                </label>
                <div className="money-input-wrap">
                  <span aria-hidden="true">₹</span>
                  <input
                    id="place-starting-rate"
                    className="field-control"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={form.price}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, price: event.target.value }))
                    }
                  />
                </div>
              </div>
            </div>
            <label className="field-label">
              Destination Notes
              <textarea
                className="field-control field-textarea"
                rows={2}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Best season, visa guidance, airport hub, or key highlights..."
              />
            </label>
          </PackageFormSection>
        </div>

        <div className="lead-form-col package-right-sticky">
          <PackageFormSection
            step={3}
            icon={<Globe2 size={13} />}
            title="Catalogue Preview & Impact"
            subtitle={
              isEdit
                ? `Updates matching packages & DMCs for ${form.originalCountry}`
                : "Live destination card preview"
            }
          >
            <img className="view-detail-banner" src={previewImage} alt={displayCity} />
            <div className="package-summary-strip package-summary-2col" aria-label="Destination summary">
              <div>
                <span>Packages</span>
                <strong>{linkedStats?.packageCount ?? (isEdit ? 0 : 1)}</strong>
              </div>
              <div>
                <span>Partner DMCs</span>
                <strong>{linkedStats?.vendorCount ?? 0}</strong>
              </div>
              <div>
                <span>Active Bookings</span>
                <strong>{linkedStats?.bookingCount ?? 0}</strong>
              </div>
              <div>
                <span>Starting Rate</span>
                <strong>{numericRate > 0 ? formatCurrency(numericRate) : "Custom"}</strong>
              </div>
            </div>
          </PackageFormSection>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={14} />
          {isEdit
            ? `Updates matching packages and partner DMCs linked to ${form.originalCountry}.`
            : "Places sync across Packages, Trip Builder, and Partner DMCs."}
        </span>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button className="button-hero" type="submit">
            {isEdit ? "Save Destination" : "Create Place"} <ArrowRight />
          </Button>
        </div>
      </div>
    </form>
  );
}
