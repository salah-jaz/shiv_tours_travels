import {
  ChevronDown,
  ChevronUp,
  Compass,
  Megaphone,
  Sparkles,
  Users,
  WalletCards,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { GROUP_TRIP_STATUSES, SEAT_PRESETS } from "@/lib/group-trips";
import type { GroupTrip, GroupTripStatus, TravelPackage } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export type GroupTripFormState = {
  title: string;
  destination: string;
  departureCity: string;
  departureDate: string;
  returnDate: string;
  nights: string;
  days: string;
  totalSeats: string;
  minSeats: string;
  pricePerPerson: string;
  tokenAmount: string;
  captainName: string;
  captainPhone: string;
  packageId: string;
  status: GroupTripStatus;
  highlights: string;
  announcementText: string;
  notes: string;
};

export function createEmptyGroupTripForm(defaultDate = ""): GroupTripFormState {
  return {
    title: "",
    destination: "",
    departureCity: "",
    departureDate: defaultDate,
    returnDate: "",
    nights: "4",
    days: "5",
    totalSeats: "50",
    minSeats: "15",
    pricePerPerson: "",
    tokenAmount: "15000",
    captainName: "",
    captainPhone: "",
    packageId: "",
    status: "Announced",
    highlights: "",
    announcementText: "",
    notes: "",
  };
}

export function groupTripToFormState(
  trip: GroupTrip,
  toIsoDate: (value: string) => string,
): GroupTripFormState {
  return {
    title: trip.title,
    destination: trip.destination,
    departureCity: trip.departureCity ?? "",
    departureDate: toIsoDate(trip.departureDate) || trip.departureDate,
    returnDate: trip.returnDate ? toIsoDate(trip.returnDate) || trip.returnDate : "",
    nights: String(trip.nights),
    days: String(trip.days),
    totalSeats: String(trip.totalSeats),
    minSeats: trip.minSeats ? String(trip.minSeats) : "",
    pricePerPerson: String(trip.pricePerPerson),
    tokenAmount: trip.tokenAmount ? String(trip.tokenAmount) : "",
    captainName: trip.captainName ?? "",
    captainPhone: trip.captainPhone ?? "",
    packageId: trip.packageId ?? "",
    status: trip.status,
    highlights: (trip.highlights ?? []).join(", "),
    announcementText: trip.announcementText ?? "",
    notes: trip.notes ?? "",
  };
}

type GroupTripFormModalProps = {
  form: GroupTripFormState;
  setForm: React.Dispatch<React.SetStateAction<GroupTripFormState>>;
  editingTrip: GroupTrip | null;
  packages: TravelPackage[];
  destinationSuggestions: string[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

export function GroupTripFormModal({
  form,
  setForm,
  editingTrip,
  packages,
  destinationSuggestions,
  onSubmit,
  onCancel,
}: GroupTripFormModalProps) {
  const [showBatchExtras, setShowBatchExtras] = useState(() =>
    Boolean(
      editingTrip &&
      (editingTrip.packageId ||
        (editingTrip.highlights && editingTrip.highlights.length > 0) ||
        editingTrip.announcementText?.trim() ||
        editingTrip.notes?.trim()),
    ),
  );

  const numericSeats = Math.max(0, Number(form.totalSeats) || 0);
  const numericMinSeats = Math.max(0, Number(form.minSeats) || 0);
  const numericPrice = Math.max(0, Number(form.pricePerPerson) || 0);
  const numericToken = Math.max(0, Number(form.tokenAmount) || 0);
  const maxBatchRevenue = numericSeats * numericPrice;
  const quorumRevenue = numericMinSeats * numericPrice;

  const handlePackageChange = (packageId: string) => {
    const selectedPkg = packages.find((item) => item.id === packageId);
    setForm((current) => {
      if (!selectedPkg) {
        return { ...current, packageId: "" };
      }
      return {
        ...current,
        packageId,
        destination: current.destination.trim() || selectedPkg.country,
        departureCity: current.departureCity.trim() || selectedPkg.departureCity || "",
        nights: String(selectedPkg.nights),
        days: String(selectedPkg.days),
        pricePerPerson: current.pricePerPerson.trim() || String(Math.round(selectedPkg.price)),
        highlights: current.highlights.trim() || selectedPkg.inclusions.join(", "),
        title: current.title.trim() || `${selectedPkg.country} Strangers Trip`,
      };
    });
  };

  return (
    <form className="modal-form-grid lead-adv-form" onSubmit={onSubmit}>
      <div className="lead-form-summary" aria-label="Group batch preview">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {editingTrip ? `Editing ${editingTrip.id}` : "New Group Departure Batch"}
          </span>
          <strong className="lead-summary-title">
            {form.title.trim() ||
              (form.destination.trim()
                ? `${form.destination.trim()} Strangers Trip`
                : "Untitled Group Batch")}
          </strong>
          <span className="lead-summary-meta">
            {form.destination.trim() || "Destination TBD"}
            {form.departureCity.trim() ? ` · Ex-${form.departureCity.trim()}` : ""} ·{" "}
            {form.nights || "4"}N/{form.days || "5"}D · {numericSeats || 50} seats
            {numericMinSeats > 0 ? ` (Min ${numericMinSeats})` : ""}
          </span>
        </div>
        <div className="lead-form-summary-badges">
          {numericToken > 0 && (
            <span className="quotes-margin-pct">Token {formatCurrency(numericToken)}</span>
          )}
          <div className="lead-summary-budget">
            <span>Per Seat</span>
            <strong>{numericPrice > 0 ? formatCurrency(numericPrice) : "Rate TBD"}</strong>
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
                    <Compass size={13} /> Batch Route &amp; Schedule
                  </span>
                  <p className="lead-section-sub">Headline, departure dates &amp; trip duration</p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={showBatchExtras}
                onClick={() => setShowBatchExtras((prev) => !prev)}
              >
                <span>{showBatchExtras ? "Hide extras" : "+ Package, Highlights & Copy"}</span>
                {showBatchExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            <label className="field-label">
              Batch Title
              <input
                className="field-control"
                required
                placeholder="e.g. Dubai Strangers Trip — Dec 27"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
              />
            </label>

            <div className="lead-grid-2">
              <label className="field-label">
                Destination
                <input
                  className="field-control"
                  required
                  list="group-trip-destinations"
                  placeholder="e.g. Dubai"
                  value={form.destination}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, destination: event.target.value }))
                  }
                />
                <datalist id="group-trip-destinations">
                  {destinationSuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </label>

              <label className="field-label">
                Departure City
                <input
                  className="field-control"
                  placeholder="e.g. Chennai"
                  value={form.departureCity}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, departureCity: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="lead-subpanel">
              <span className="lead-subpanel-label">Schedule &amp; Duration</span>
              <div className="lead-grid-4">
                <label className="field-label">
                  Departure Date
                  <input
                    className="field-control"
                    type="date"
                    required
                    value={form.departureDate}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, departureDate: event.target.value }))
                    }
                  />
                </label>

                <label className="field-label">
                  Return Date
                  <input
                    className="field-control"
                    type="date"
                    value={form.returnDate}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, returnDate: event.target.value }))
                    }
                  />
                </label>

                <label className="field-label">
                  Nights
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={60}
                    value={form.nights}
                    onChange={(event) => {
                      const nights = Math.max(1, Number(event.target.value) || 1);
                      setForm((current) => ({
                        ...current,
                        nights: String(nights),
                        days: String(nights + 1),
                      }));
                    }}
                  />
                </label>

                <label className="field-label">
                  Days
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={61}
                    value={form.days}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, days: event.target.value }))
                    }
                  />
                </label>
              </div>
            </div>

            {showBatchExtras && (
              <div className="lead-subpanel">
                <span className="lead-subpanel-label">Linked Package &amp; Highlights</span>
                <div className="lead-grid-2">
                  <label className="field-label">
                    Link Package (Optional)
                    <select
                      className="field-control"
                      value={form.packageId}
                      onChange={(event) => handlePackageChange(event.target.value)}
                    >
                      <option value="">Custom batch (no linked package)</option>
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.country} · {pkg.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Trip Highlights (comma separated)
                    <input
                      className="field-control"
                      placeholder="Desert Safari, Burj Khalifa, Marina Cruise"
                      value={form.highlights}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, highlights: event.target.value }))
                      }
                    />
                  </label>
                </div>
              </div>
            )}
          </section>

          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  2
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <Megaphone size={13} /> Captain &amp; Operations
                  </span>
                  <p className="lead-section-sub">Tour lead contact &amp; internal instructions</p>
                </div>
              </div>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Trip Captain
                <input
                  className="field-control"
                  placeholder="e.g. Irfan"
                  value={form.captainName}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, captainName: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                Captain Phone
                <input
                  className="field-control"
                  placeholder="+91 ..."
                  value={form.captainPhone}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, captainPhone: event.target.value }))
                  }
                />
              </label>
            </div>

            {showBatchExtras && (
              <div className="lead-grid-2">
                <label className="field-label">
                  Announcement Copy (for WhatsApp / Instagram broadcast)
                  <textarea
                    className="field-control"
                    rows={2}
                    placeholder="Open batch for solo travellers & small groups. Twin-sharing stay + transfers included."
                    value={form.announcementText}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        announcementText: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className="field-label">
                  Internal Operations Notes
                  <textarea
                    className="field-control"
                    rows={2}
                    placeholder="Meet-up point, flight block deadline, rooming rules..."
                    value={form.notes}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, notes: event.target.value }))
                    }
                  />
                </label>
              </div>
            )}
          </section>
        </div>

        <div className="lead-form-col lead-form-aside">
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  3
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <Users size={13} /> Capacity &amp; Seat Pricing
                  </span>
                  <p className="lead-section-sub">Batch size, quorum &amp; per-seat rates</p>
                </div>
              </div>
            </div>

            <div className="field-label">
              <span>Total Group Seats</span>
              <div className="group-seat-input-row">
                <input
                  aria-label="Total Group Seats"
                  className="field-control"
                  type="number"
                  min={2}
                  max={500}
                  required
                  value={form.totalSeats}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, totalSeats: event.target.value }))
                  }
                />
                <div className="group-seat-presets" aria-label="Seat capacity presets">
                  {SEAT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="group-preset-chip"
                      data-active={Number(form.totalSeats) === preset}
                      onClick={() =>
                        setForm((current) => ({ ...current, totalSeats: String(preset) }))
                      }
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Min Quorum Seats
                <input
                  className="field-control"
                  type="number"
                  min={1}
                  max={500}
                  placeholder="e.g. 15"
                  value={form.minSeats}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, minSeats: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                Batch Status
                <select
                  className="field-control"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as GroupTripStatus,
                    }))
                  }
                >
                  {GROUP_TRIP_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Price Per Seat (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  placeholder="e.g. 68500"
                  value={form.pricePerPerson}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, pricePerPerson: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                Token / Advance Per Seat (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  placeholder="e.g. 15000"
                  value={form.tokenAmount}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, tokenAmount: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="quote-margin-card">
              <div className="quote-margin-row">
                <span>
                  <WalletCards size={12} style={{ display: "inline", marginRight: 5 }} />
                  Quorum target ({numericMinSeats} seats)
                </span>
                <strong>{formatCurrency(quorumRevenue)}</strong>
              </div>
              <div className="quote-margin-row is-total">
                <span>Full batch potential ({numericSeats} seats)</span>
                <strong>{formatCurrency(maxBatchRevenue)}</strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={13} />
          <span>Auto-generates live seat tracking &amp; WhatsApp broadcast text.</span>
        </span>
        <div className="lead-footer-actions">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" className="button-hero">
            {editingTrip ? "Save Batch Changes" : "Announce Strangers Trip"}
          </Button>
        </div>
      </div>
    </form>
  );
}
