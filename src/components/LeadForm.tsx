import { ArrowRight, Flame, Snowflake, Sun } from "lucide-react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import { Button } from "@/components/ui/button";
import { addDaysToIsoDate } from "@/lib/lead-utils";
import type {
  Lead,
  LeadFollowUpChannel,
  LeadPriority,
  LeadSource,
  LeadStatus,
  TravelPackage,
} from "@/lib/travel-data";

export type LeadFormState = {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  company: string;
  destination: string;
  departureCity: string;
  tripType: string;
  packageId: string;
  travelDate: string;
  returnDate: string;
  nights: string;
  budget: string;
  budgetType: "Total Trip" | "Per Person";
  adults: string;
  children: string;
  infants: string;
  hotelCategory: string;
  mealPlan: string;
  visaRequired: string;
  flightRequired: string;
  source: LeadSource;
  priority: LeadPriority;
  assignedTo: string;
  status: LeadStatus;
  lostReason: string;
  followUp: string;
  followUpTime: string;
  followUpType: LeadFollowUpChannel;
  notes: string;
};

export const LEAD_SOURCES: LeadSource[] = [
  "Website",
  "WhatsApp",
  "Instagram",
  "Referral",
  "Walk-in",
  "Phone Call",
  "Google Ads",
  "Corporate",
];

export const LEAD_TRIP_TYPES = [
  "Leisure",
  "Family",
  "Honeymoon",
  "Group Tour",
  "Luxury",
  "Adventure",
  "Corporate",
  "Pilgrimage",
] as const;

export const LEAD_HOTEL_CATEGORIES = [
  "Any",
  "3-Star",
  "4-Star",
  "5-Star",
  "Luxury Resort / Villa",
  "Boutique / Homestay",
] as const;

export const LEAD_MEAL_PLANS = [
  "Any",
  "EP (Room Only)",
  "CP (Breakfast)",
  "MAP (Breakfast + Dinner)",
  "AP (All Meals)",
  "AI (All Inclusive)",
] as const;

export const LEAD_FOLLOW_UP_CHANNELS: LeadFollowUpChannel[] = [
  "Call",
  "WhatsApp",
  "Email",
  "Meeting",
  "Quote Follow-up",
];

export const LEAD_PRIORITIES: LeadPriority[] = ["Hot", "Warm", "Cold"];

export function createEmptyLeadForm(): LeadFormState {
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    name: "",
    email: "",
    phone: "",
    whatsapp: "",
    city: "",
    company: "",
    destination: "",
    departureCity: "",
    tripType: "Leisure",
    packageId: "",
    travelDate: "",
    returnDate: "",
    nights: "4",
    budget: "",
    budgetType: "Total Trip",
    adults: "2",
    children: "0",
    infants: "0",
    hotelCategory: "4-Star",
    mealPlan: "CP (Breakfast)",
    visaRequired: "Yes",
    flightRequired: "Included",
    source: "Website",
    priority: "Warm",
    assignedTo: "",
    status: "New",
    lostReason: "",
    followUp: addDaysToIsoDate(todayIso, 1),
    followUpTime: "11:00",
    followUpType: "Call",
    notes: "",
  };
}

export function LeadForm({
  form,
  setForm,
  editingLead,
  packages,
  destinationSuggestions,
  statusOptions,
  onSubmit,
  onCancel,
}: {
  form: LeadFormState;
  setForm: Dispatch<SetStateAction<LeadFormState>>;
  editingLead: Lead | null;
  packages: TravelPackage[];
  destinationSuggestions: string[];
  statusOptions: LeadStatus[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const totalPax = Math.max(
    1,
    (Number(form.adults) || 0) + (Number(form.children) || 0) + (Number(form.infants) || 0),
  );

  const handlePackageSelect = (packageId: string) => {
    const picked = packages.find((pkg) => pkg.id === packageId);
    setForm((current) => {
      if (!picked) {
        return { ...current, packageId: "" };
      }
      const nextAdults = Math.max(1, Number(current.adults) || 2);
      const estimatedBudget =
        picked.pricingBasis === "Per Group"
          ? picked.price
          : picked.pricingBasis === "Per Couple"
            ? picked.price * Math.max(1, Math.ceil(nextAdults / 2))
            : picked.price * Math.max(1, totalPax);

      return {
        ...current,
        packageId: picked.id,
        destination: current.destination.trim() || picked.country,
        nights: String(picked.nights),
        tripType: picked.category || current.tripType,
        hotelCategory: picked.hotelCategory || current.hotelCategory,
        mealPlan: picked.mealPlan || current.mealPlan,
        budget: current.budget.trim() ? current.budget : String(estimatedBudget),
      };
    });
  };

  return (
    <form className="modal-form-grid lead-adv-form" onSubmit={onSubmit}>
      <div className="lead-form-section">
        <div className="lead-section-head">
          <span className="eyebrow">1. Client &amp; Contact</span>
          <span className="muted-copy">Primary traveller and contact channels</span>
        </div>
        <div className="form-grid three">
          <label className="field-label">
            Full name
            <input
              className="field-control"
              required
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Client or couple name"
            />
          </label>
          <label className="field-label">
            Phone
            <input
              className="field-control"
              type="tel"
              required
              value={form.phone}
              onChange={(event) =>
                setForm((current) => ({ ...current, phone: event.target.value }))
              }
              placeholder="+91 98..."
            />
          </label>
          <label className="field-label">
            <span className="lead-label-row">
              <span>WhatsApp</span>
              {form.phone.trim() && form.whatsapp !== form.phone && (
                <button
                  type="button"
                  className="lead-inline-link"
                  onClick={() =>
                    setForm((current) => ({ ...current, whatsapp: current.phone }))
                  }
                >
                  Same as phone
                </button>
              )}
            </span>
            <input
              className="field-control"
              type="tel"
              value={form.whatsapp}
              onChange={(event) =>
                setForm((current) => ({ ...current, whatsapp: event.target.value }))
              }
              placeholder="WhatsApp number"
            />
          </label>
          <label className="field-label">
            Email
            <input
              className="field-control"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="client@email.com"
            />
          </label>
          <label className="field-label">
            Client city
            <input
              className="field-control"
              value={form.city}
              onChange={(event) =>
                setForm((current) => ({ ...current, city: event.target.value }))
              }
              placeholder="Chennai / Mumbai..."
            />
          </label>
          <label className="field-label">
            Company / Group name
            <input
              className="field-control"
              value={form.company}
              onChange={(event) =>
                setForm((current) => ({ ...current, company: event.target.value }))
              }
              placeholder="Optional corporate or family group"
            />
          </label>
        </div>
      </div>

      <div className="lead-form-section">
        <div className="lead-section-head">
          <span className="eyebrow">2. Trip &amp; Traveller Requirements</span>
          <span className="muted-copy">Total {totalPax} travellers</span>
        </div>
        <div className="form-grid three">
          <label className="field-label">
            Destination interest
            <input
              className="field-control"
              list="lead-destination-options"
              required
              value={form.destination}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  destination: event.target.value,
                }))
              }
              placeholder="Enter destination"
            />
            <datalist id="lead-destination-options">
              {destinationSuggestions.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </label>
          <label className="field-label">
            Departure city / airport
            <input
              className="field-control"
              value={form.departureCity}
              onChange={(event) =>
                setForm((current) => ({ ...current, departureCity: event.target.value }))
              }
              placeholder="e.g. Chennai (MAA)"
            />
          </label>
          <label className="field-label">
            Trip type / occasion
            <select
              className="field-control"
              value={form.tripType}
              onChange={(event) =>
                setForm((current) => ({ ...current, tripType: event.target.value }))
              }
            >
              {LEAD_TRIP_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Interested package (optional)
            <select
              className="field-control"
              value={form.packageId}
              onChange={(event) => handlePackageSelect(event.target.value)}
            >
              <option value="">Custom / Not selected</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.country} · {pkg.title} ({pkg.nights}N)
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Preferred travel date
            <input
              className="field-control"
              type="date"
              value={form.travelDate}
              onChange={(event) =>
                setForm((current) => ({ ...current, travelDate: event.target.value }))
              }
            />
          </label>
          <label className="field-label">
            Return date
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
            Duration (Nights)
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
          <label className="field-label">
            Adults (12+ yrs)
            <input
              className="field-control"
              type="number"
              min={1}
              value={form.adults}
              onChange={(event) =>
                setForm((current) => ({ ...current, adults: event.target.value }))
              }
            />
          </label>
          <div className="lead-pax-subgrid">
            <label className="field-label">
              Children
              <input
                className="field-control"
                type="number"
                min={0}
                value={form.children}
                onChange={(event) =>
                  setForm((current) => ({ ...current, children: event.target.value }))
                }
              />
            </label>
            <label className="field-label">
              Infants
              <input
                className="field-control"
                type="number"
                min={0}
                value={form.infants}
                onChange={(event) =>
                  setForm((current) => ({ ...current, infants: event.target.value }))
                }
              />
            </label>
          </div>
          <label className="field-label">
            Hotel category
            <select
              className="field-control"
              value={form.hotelCategory}
              onChange={(event) =>
                setForm((current) => ({ ...current, hotelCategory: event.target.value }))
              }
            >
              {LEAD_HOTEL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Meal plan
            <select
              className="field-control"
              value={form.mealPlan}
              onChange={(event) =>
                setForm((current) => ({ ...current, mealPlan: event.target.value }))
              }
            >
              {LEAD_MEAL_PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </label>
          <div className="lead-pax-subgrid">
            <label className="field-label">
              Flights
              <select
                className="field-control"
                value={form.flightRequired}
                onChange={(event) =>
                  setForm((current) => ({ ...current, flightRequired: event.target.value }))
                }
              >
                <option value="Included">Included</option>
                <option value="Excluded (Land only)">Land only</option>
                <option value="Flexible">Flexible</option>
              </select>
            </label>
            <label className="field-label">
              Visa
              <select
                className="field-control"
                value={form.visaRequired}
                onChange={(event) =>
                  setForm((current) => ({ ...current, visaRequired: event.target.value }))
                }
              >
                <option value="Yes">Required</option>
                <option value="No">Not needed</option>
                <option value="Already has visa">Has visa</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="lead-form-section">
        <div className="lead-section-head">
          <span className="eyebrow">3. Budget, Priority &amp; Follow-up</span>
          <span className="muted-copy">Qualification and next action schedule</span>
        </div>
        <div className="form-grid three">
          <label className="field-label">
            Budget (₹)
            <input
              className="field-control"
              type="number"
              min={0}
              required
              value={form.budget}
              onChange={(event) =>
                setForm((current) => ({ ...current, budget: event.target.value }))
              }
              placeholder="e.g. 250000"
            />
          </label>
          <label className="field-label">
            Budget basis
            <select
              className="field-control"
              value={form.budgetType}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  budgetType: event.target.value as "Total Trip" | "Per Person",
                }))
              }
            >
              <option value="Total Trip">Total Trip</option>
              <option value="Per Person">Per Person</option>
            </select>
          </label>
          <div className="field-label">
            <span>Lead temperature</span>
            <div className="lead-priority-pills" role="group" aria-label="Lead priority">
              {LEAD_PRIORITIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  className="lead-priority-btn"
                  data-priority={level}
                  data-active={form.priority === level}
                  onClick={() => setForm((current) => ({ ...current, priority: level }))}
                >
                  {level === "Hot" ? (
                    <Flame size={12} />
                  ) : level === "Warm" ? (
                    <Sun size={12} />
                  ) : (
                    <Snowflake size={12} />
                  )}
                  <span>{level}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="field-label">
            Source
            <select
              className="field-control"
              value={form.source}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  source: event.target.value as LeadSource,
                }))
              }
            >
              {LEAD_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Assigned agent
            <input
              className="field-control"
              value={form.assignedTo}
              onChange={(event) =>
                setForm((current) => ({ ...current, assignedTo: event.target.value }))
              }
              placeholder="e.g. Irfan / Sales Desk"
            />
          </label>
          {editingLead && (
            <label className="field-label">
              Stage
              <select
                className="field-control"
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    status: event.target.value as LeadStatus,
                  }))
                }
              >
                {statusOptions.map((status) => {
                  const isWonDisabled =
                    status === "Won" &&
                    (editingLead.status === "New" || editingLead.status === "Lost");
                  const isBackFromWonDisabled =
                    editingLead.status === "Won" &&
                    status !== "Won" &&
                    status !== "Lost";
                  return (
                    <option
                      key={status}
                      value={status}
                      disabled={isWonDisabled || isBackFromWonDisabled}
                    >
                      {status}
                    </option>
                  );
                })}
              </select>
            </label>
          )}
          <label className="field-label">
            <span className="lead-label-row">
              <span>Follow-up date</span>
              <span className="followup-date-presets">
                {(() => {
                  const todayIso = new Date().toISOString().slice(0, 10);
                  return (
                    <>
                      <button
                        type="button"
                        className="followup-preset-btn"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            followUp: todayIso,
                            followUpTime: current.followUpTime || "11:00",
                          }))
                        }
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        className="followup-preset-btn"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            followUp: addDaysToIsoDate(todayIso, 1),
                            followUpTime: current.followUpTime || "11:00",
                          }))
                        }
                      >
                        Tomorrow
                      </button>
                      <button
                        type="button"
                        className="followup-preset-btn"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            followUp: addDaysToIsoDate(todayIso, 3),
                            followUpTime: current.followUpTime || "11:00",
                          }))
                        }
                      >
                        +3D
                      </button>
                      <button
                        type="button"
                        className="followup-preset-btn"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            followUp: "",
                            followUpTime: "",
                          }))
                        }
                      >
                        Clear
                      </button>
                    </>
                  );
                })()}
              </span>
            </span>
            <input
              className="field-control"
              type="date"
              value={form.followUp}
              onChange={(event) =>
                setForm((current) => ({ ...current, followUp: event.target.value }))
              }
            />
          </label>
          <label className="field-label">
            Follow-up time
            <input
              className="field-control"
              type="time"
              value={form.followUpTime}
              onChange={(event) =>
                setForm((current) => ({ ...current, followUpTime: event.target.value }))
              }
            />
          </label>
          <label className="field-label">
            Next follow-up via
            <select
              className="field-control"
              value={form.followUpType}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  followUpType: event.target.value as LeadFollowUpChannel,
                }))
              }
            >
              {LEAD_FOLLOW_UP_CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {channel}
                </option>
              ))}
            </select>
          </label>
        </div>

        {editingLead && form.status === "Lost" && (
          <label className="field-label">
            Lost reason
            <input
              className="field-control"
              value={form.lostReason}
              onChange={(event) =>
                setForm((current) => ({ ...current, lostReason: event.target.value }))
              }
              placeholder="e.g. Budget mismatch, Booked elsewhere, Trip postponed..."
            />
          </label>
        )}

        <label className="field-label">
          Notes &amp; special requests
          <textarea
            className="field-control lead-notes-field"
            rows={3}
            value={form.notes}
            onChange={(event) =>
              setForm((current) => ({ ...current, notes: event.target.value }))
            }
            placeholder="Special occasions, room preferences, dietary needs, constraints..."
          />
        </label>
      </div>

      <div className="modal-footer">
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button className="button-hero" type="submit">
          {editingLead ? "Update Lead" : "Save Lead"} <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
