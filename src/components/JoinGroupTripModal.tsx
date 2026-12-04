import { ChevronDown, ChevronUp, Sparkles, User, WalletCards } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { GROUP_MEMBER_STATUSES, ROOM_PREFERENCES } from "@/lib/group-trips";
import type {
  Account,
  Customer,
  GroupMemberStatus,
  GroupTrip,
  GroupTripMember,
  Lead,
  PaymentMethod,
  RoomPreference,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";

export type GroupMemberFormState = {
  customerId: string;
  leadId: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  gender: "" | "Male" | "Female" | "Other";
  age: string;
  seats: string;
  roomPreference: RoomPreference;
  pricePerSeat: string;
  totalAmount: string;
  status: GroupMemberStatus;
  collectNow: boolean;
  paymentAmount: string;
  paymentMethod: PaymentMethod;
  accountId: string;
  syncBooking: boolean;
  notes: string;
};

export function createEmptyGroupMemberForm(
  trip: GroupTrip,
  availableSeats: number,
  defaultAccountId: string,
): GroupMemberFormState {
  const isFull = availableSeats <= 0;
  const token = trip.tokenAmount && trip.tokenAmount > 0 ? trip.tokenAmount : 0;
  return {
    customerId: "",
    leadId: "",
    name: "",
    phone: "",
    email: "",
    city: "",
    gender: "",
    age: "",
    seats: "1",
    roomPreference: "Twin Sharing",
    pricePerSeat: String(Math.round(trip.pricePerPerson)),
    totalAmount: String(Math.round(trip.pricePerPerson)),
    status: isFull ? "Waitlist" : token > 0 ? "Advance Paid" : "Joined",
    collectNow: !isFull && token > 0,
    paymentAmount: token > 0 ? String(Math.round(token)) : "",
    paymentMethod: "UPI",
    accountId: defaultAccountId,
    syncBooking: !isFull,
    notes: "",
  };
}

export function groupMemberToFormState(
  member: GroupTripMember,
  trip: GroupTrip,
  defaultAccountId: string,
): GroupMemberFormState {
  const seats = Math.max(1, member.seats || 1);
  const perSeat =
    seats > 0
      ? Math.round((member.totalAmount || trip.pricePerPerson) / seats)
      : trip.pricePerPerson;
  return {
    customerId: member.customerId ?? "",
    leadId: member.leadId ?? "",
    name: member.name,
    phone: member.phone,
    email: member.email ?? "",
    city: member.city ?? "",
    gender: member.gender ?? "",
    age: member.age ? String(member.age) : "",
    seats: String(seats),
    roomPreference: member.roomPreference ?? "Twin Sharing",
    pricePerSeat: String(perSeat),
    totalAmount: String(Math.round(member.totalAmount)),
    status: member.status,
    collectNow: false,
    paymentAmount: "",
    paymentMethod: "UPI",
    accountId: defaultAccountId,
    syncBooking: Boolean(member.bookingId),
    notes: member.notes ?? "",
  };
}

type JoinGroupTripModalProps = {
  trip: GroupTrip;
  availableSeats: number;
  form: GroupMemberFormState;
  setForm: React.Dispatch<React.SetStateAction<GroupMemberFormState>>;
  editingMember: GroupTripMember | null;
  customers: Customer[];
  leads: Lead[];
  accounts: Account[];
  paymentMethods: PaymentMethod[];
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

export function JoinGroupTripModal({
  trip,
  availableSeats,
  form,
  setForm,
  editingMember,
  customers,
  leads,
  accounts,
  paymentMethods,
  onSubmit,
  onCancel,
}: JoinGroupTripModalProps) {
  const [showTravellerExtras, setShowTravellerExtras] = useState(() =>
    Boolean(editingMember && (editingMember.email?.trim() || editingMember.age)),
  );

  const requestedSeats = Math.max(1, Number(form.seats) || 1);
  const effectiveAvailable = editingMember
    ? availableSeats +
      (editingMember.status !== "Waitlist" && editingMember.status !== "Cancelled"
        ? editingMember.seats
        : 0)
    : availableSeats;
  const exceedsCapacity =
    form.status !== "Waitlist" &&
    form.status !== "Cancelled" &&
    requestedSeats > effectiveAvailable;
  const totalNumeric = Math.max(0, Number(form.totalAmount) || 0);
  const advanceNumeric =
    form.collectNow && form.status !== "Waitlist" && form.status !== "Cancelled"
      ? Math.min(totalNumeric, Math.max(0, Number(form.paymentAmount) || 0))
      : 0;
  const dueAfterAdvance = Math.max(0, totalNumeric - advanceNumeric);

  const handleSelectCustomer = (customerId: string) => {
    const customer = customers.find((item) => item.id === customerId);
    if (!customer) {
      setForm((current) => ({ ...current, customerId: "" }));
      return;
    }
    setForm((current) => ({
      ...current,
      customerId: customer.id,
      leadId: customer.leadId ?? current.leadId,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      city: customer.city ?? current.city,
    }));
  };

  const handleSelectLead = (leadId: string) => {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) {
      setForm((current) => ({ ...current, leadId: "" }));
      return;
    }
    const seats = Math.max(1, lead.travellers || 1);
    const perSeat = Math.max(0, Number(form.pricePerSeat) || trip.pricePerPerson);
    const token = trip.tokenAmount && trip.tokenAmount > 0 ? trip.tokenAmount : 0;
    setForm((current) => ({
      ...current,
      leadId: lead.id,
      customerId: lead.customerId ?? current.customerId,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      city: lead.city ?? current.city,
      seats: String(seats),
      roomPreference: lead.roomPreference ?? current.roomPreference,
      totalAmount: String(Math.round(perSeat * seats)),
      paymentAmount: token > 0 ? String(Math.round(token * seats)) : current.paymentAmount,
    }));
  };

  const handleSeatsOrRateChange = (nextSeatsRaw: string, nextRateRaw: string) => {
    const nextSeats = Math.max(1, Number(nextSeatsRaw) || 1);
    const nextRate = Math.max(0, Number(nextRateRaw) || 0);
    const token = trip.tokenAmount && trip.tokenAmount > 0 ? trip.tokenAmount : 0;
    setForm((current) => ({
      ...current,
      seats: nextSeatsRaw,
      pricePerSeat: nextRateRaw,
      totalAmount: String(Math.round(nextSeats * nextRate)),
      paymentAmount:
        !editingMember && token > 0 ? String(Math.round(nextSeats * token)) : current.paymentAmount,
    }));
  };

  return (
    <form className="modal-form-grid lead-adv-form" onSubmit={onSubmit}>
      <div className="lead-form-summary" aria-label="Group member summary">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {editingMember ? `Updating ${editingMember.id}` : `Joining ${trip.id}`} · {trip.title}
          </span>
          <strong className="lead-summary-title">
            {form.name.trim() || "New Batch Traveller"} · {trip.destination}
          </strong>
          <span className="lead-summary-meta">
            {requestedSeats} seat{requestedSeats === 1 ? "" : "s"} · {form.roomPreference} ·{" "}
            {effectiveAvailable} / {trip.totalSeats} seats open
          </span>
        </div>
        <div className="lead-form-summary-badges">
          <span className="lead-pax-pill">{formatCurrency(trip.pricePerPerson)} / seat</span>
          <div className="lead-summary-budget">
            <span>Total</span>
            <strong>{formatCurrency(totalNumeric)}</strong>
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
                    <User size={13} /> Traveller &amp; Rooming
                  </span>
                  <p className="lead-section-sub">Identity, pairing &amp; seat preference</p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={showTravellerExtras}
                onClick={() => setShowTravellerExtras((prev) => !prev)}
              >
                <span>{showTravellerExtras ? "Hide extras" : "+ Email & Age"}</span>
                {showTravellerExtras ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {!editingMember && (customers.length > 0 || leads.length > 0) && (
              <div className="lead-subpanel">
                <span className="lead-subpanel-label">Quick Link Client or Lead</span>
                <div className="lead-grid-2">
                  <label className="field-label">
                    Pick Existing Client (Optional)
                    <select
                      className="field-control"
                      value={form.customerId}
                      onChange={(event) => handleSelectCustomer(event.target.value)}
                    >
                      <option value="">New / walk-in traveller</option>
                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name} · {customer.phone}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field-label">
                    Or Link Inquiry / Lead
                    <select
                      className="field-control"
                      value={form.leadId}
                      onChange={(event) => handleSelectLead(event.target.value)}
                    >
                      <option value="">None</option>
                      {leads
                        .filter((lead) => lead.status !== "Lost")
                        .map((lead) => (
                          <option key={lead.id} value={lead.id}>
                            {lead.name} · {lead.destination} ({lead.travellers} pax)
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
              </div>
            )}

            <div className="lead-grid-2">
              <label className="field-label">
                Traveller Name
                <input
                  className="field-control"
                  required
                  placeholder="e.g. Karthik Subramanian"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                Phone / WhatsApp
                <input
                  className="field-control"
                  required
                  placeholder="+91 98..."
                  value={form.phone}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, phone: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                City
                <input
                  className="field-control"
                  placeholder="e.g. Chennai"
                  value={form.city}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, city: event.target.value }))
                  }
                />
              </label>

              <label className="field-label">
                Gender (for room pairing)
                <select
                  className="field-control"
                  value={form.gender}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      gender: event.target.value as GroupMemberFormState["gender"],
                    }))
                  }
                >
                  <option value="">Not specified</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </label>
            </div>

            {showTravellerExtras && (
              <div className="lead-subpanel lead-grid-2">
                <label className="field-label">
                  Email
                  <input
                    className="field-control"
                    type="email"
                    placeholder="traveller@email.com"
                    value={form.email}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, email: event.target.value }))
                    }
                  />
                </label>

                <label className="field-label">
                  Age
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={100}
                    placeholder="27"
                    value={form.age}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, age: event.target.value }))
                    }
                  />
                </label>
              </div>
            )}

            <label className="field-label">
              Notes / Pairing Request
              <input
                className="field-control"
                placeholder="Veg meal, window seat, roommate pairing..."
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
              />
            </label>
          </section>
        </div>

        <div className="lead-form-col lead-form-aside">
          <section className="lead-form-section">
            <div className="lead-section-head">
              <div className="lead-section-title">
                <span className="lead-step-badge" aria-hidden="true">
                  2
                </span>
                <div>
                  <span className="lead-section-eyebrow">
                    <WalletCards size={13} /> Seats &amp; Settlement
                  </span>
                  <p className="lead-section-sub">Room split, fee &amp; advance receipt</p>
                </div>
              </div>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Seats Booked
                <input
                  className="field-control"
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={form.seats}
                  onChange={(event) =>
                    handleSeatsOrRateChange(event.target.value, form.pricePerSeat)
                  }
                />
              </label>

              <label className="field-label">
                Room Preference
                <select
                  className="field-control"
                  value={form.roomPreference}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      roomPreference: event.target.value as RoomPreference,
                    }))
                  }
                >
                  {ROOM_PREFERENCES.map((pref) => (
                    <option key={pref} value={pref}>
                      {pref}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                Fee Per Seat (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  value={form.pricePerSeat}
                  onChange={(event) => handleSeatsOrRateChange(form.seats, event.target.value)}
                />
              </label>

              <label className="field-label">
                Total Amount (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  value={form.totalAmount}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, totalAmount: event.target.value }))
                  }
                />
              </label>
            </div>

            <label className="field-label">
              Member Status
              <select
                className="field-control"
                value={form.status}
                onChange={(event) => {
                  const nextStatus = event.target.value as GroupMemberStatus;
                  setForm((current) => ({
                    ...current,
                    status: nextStatus,
                    collectNow:
                      nextStatus === "Waitlist" || nextStatus === "Cancelled"
                        ? false
                        : current.collectNow,
                    syncBooking:
                      nextStatus === "Waitlist" || nextStatus === "Cancelled"
                        ? false
                        : current.syncBooking,
                  }));
                }}
              >
                {GROUP_MEMBER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            {exceedsCapacity && (
              <div className="group-capacity-warning" role="status">
                <span>
                  Only <strong>{effectiveAvailable}</strong> seat
                  {effectiveAvailable === 1 ? "" : "s"} remaining in this batch. Switch status to
                  Waitlist or increase batch capacity.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      status: "Waitlist",
                      collectNow: false,
                      syncBooking: false,
                    }))
                  }
                >
                  Move to Waitlist
                </Button>
              </div>
            )}

            {!editingMember && form.status !== "Waitlist" && form.status !== "Cancelled" && (
              <div className="group-join-sync-box">
                <label className="wizard-checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.syncBooking}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        syncBooking: event.target.checked,
                      }))
                    }
                  />
                  <span>Create linked Client &amp; Booking record automatically</span>
                </label>

                <label className="wizard-checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.collectNow}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        collectNow: event.target.checked,
                      }))
                    }
                  />
                  <span>Record advance / token payment now</span>
                </label>

                {form.collectNow && (
                  <div className="lead-grid-2">
                    <label className="field-label">
                      Advance Paid (₹)
                      <input
                        className="field-control"
                        type="number"
                        min={1}
                        max={Math.max(1, Number(form.totalAmount) || 1)}
                        required
                        value={form.paymentAmount}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            paymentAmount: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label className="field-label">
                      Method
                      <select
                        className="field-control"
                        value={form.paymentMethod}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            paymentMethod: event.target.value as PaymentMethod,
                          }))
                        }
                      >
                        {paymentMethods.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field-label book-span-2">
                      Deposit Account
                      <select
                        className="field-control"
                        value={
                          accounts.some((account) => account.id === form.accountId)
                            ? form.accountId
                            : (accounts[0]?.id ?? "")
                        }
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            accountId: event.target.value,
                          }))
                        }
                      >
                        {accounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name} (
                            {account.type === "Bank" ? account.bankName || "Bank" : "Cash"}) ·{" "}
                            {formatCurrency(account.balance)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="quote-margin-card">
              <div className="quote-margin-row">
                <span>Paying now</span>
                <strong>{formatCurrency(advanceNumeric)}</strong>
              </div>
              <div className="quote-margin-row is-total">
                <span>Balance due</span>
                <strong>{formatCurrency(dueAfterAdvance)}</strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <span className="lead-footer-hint">
          <Sparkles size={13} />
          <span>Updates live batch seats, rooming manifest &amp; linked booking ledger.</span>
        </span>
        <div className="lead-footer-actions">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" className="button-hero">
            {editingMember ? "Save Member" : "Add to Batch"}
          </Button>
        </div>
      </div>
    </form>
  );
}
