import type { ReactNode } from "react";
import {
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  Compass,
  FileCheck2,
  HandCoins,
  Hotel,
  Link2,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Plane,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Utensils,
  Wallet,
} from "lucide-react";

import type {
  Booking,
  Customer,
  Lead,
  Payment,
  Quote,
  TravelPackage,
} from "@/lib/travel-data";
import { formatCurrency, PACKAGE_CHARGE_FIELDS } from "@/lib/travel-finance";
import { formatVendorCurrency } from "@/lib/vendor-pricing";

type LeadDetailCardProps = {
  lead: Lead;
  linkedPackage?: TravelPackage | undefined;
  renderStatusPill: (status: string) => ReactNode;
  actions?: ReactNode | undefined;
};

export function LeadDetailCard({
  lead,
  linkedPackage,
  renderStatusPill,
  actions,
}: LeadDetailCardProps) {
  const followUpHistory = [...(lead.followUps ?? [])].reverse();
  const paxDetail =
    lead.adults !== undefined
      ? `${lead.adults} Adults${lead.children ? `, ${lead.children} Children` : ""}${lead.infants ? `, ${lead.infants} Infants` : ""}`
      : `${lead.travellers} pax`;

  const travelRange = `${lead.travelDate || "Flexible"}${lead.returnDate ? ` → ${lead.returnDate}` : ""}`;
  const locationParts = [
    lead.city,
    lead.departureCity ? `From ${lead.departureCity}` : "",
  ].filter(Boolean);

  const preferenceChips = [
    lead.hotelCategory ? { icon: Hotel, label: lead.hotelCategory } : null,
    lead.mealPlan ? { icon: Utensils, label: lead.mealPlan } : null,
    lead.flightRequired
      ? { icon: Plane, label: `Flights: ${lead.flightRequired}` }
      : null,
    lead.visaRequired
      ? { icon: ShieldCheck, label: `Visa: ${lead.visaRequired}` }
      : null,
  ].filter((item): item is { icon: typeof Hotel; label: string } => item !== null);

  return (
    <article className="record-detail-shell" aria-label={`Lead ${lead.id}`}>
      <div className="record-hero-card">
        <div className="record-hero-top">
          <div className="record-hero-identity">
            <div className="record-hero-icon" aria-hidden="true">
              <Compass size={22} />
            </div>
            <div className="record-hero-copy">
              <div className="record-hero-title-row">
                <h3>
                  {lead.destination.trim() || "Destination TBD"}
                  {lead.nights ? ` · ${lead.nights}N` : ""}
                </h3>
                <span className="booking-code">{lead.id}</span>
                {renderStatusPill(lead.status)}
                {lead.priority && (
                  <span className="lead-priority-pill" data-priority={lead.priority}>
                    {lead.priority}
                  </span>
                )}
                {lead.tripType && (
                  <span className="client-status-pill">{lead.tripType}</span>
                )}
                {lead.groupTripId && (
                  <span className="booking-code">Batch {lead.groupTripId}</span>
                )}
                {lead.roomPreference && (
                  <span className="client-info-chip">{lead.roomPreference}</span>
                )}
              </div>
              <div className="client-hero-pills">
                <span className="client-info-chip">
                  <Users size={12} /> {lead.name}
                  {lead.company ? ` (${lead.company})` : ""}
                </span>
                {lead.phone && (
                  <span className="client-info-chip">
                    <Phone size={12} /> {lead.phone}
                  </span>
                )}
                {lead.whatsapp && lead.whatsapp !== lead.phone && (
                  <span className="client-info-chip">
                    <Phone size={12} /> WA: {lead.whatsapp}
                  </span>
                )}
                {lead.email && (
                  <span className="client-info-chip">
                    <Mail size={12} /> {lead.email}
                  </span>
                )}
                {locationParts.length > 0 && (
                  <span className="client-info-chip">
                    <MapPin size={12} /> {locationParts.join(" · ")}
                  </span>
                )}
              </div>
            </div>
          </div>
          {actions && <div className="journey-record-actions">{actions}</div>}
        </div>

        <div className="client-hero-kpis">
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="indigo" aria-hidden="true">
              <CalendarDays size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Travel Dates</span>
              <strong title={travelRange}>{travelRange}</strong>
            </div>
          </div>
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="sky" aria-hidden="true">
              <Users size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Travellers</span>
              <strong title={paxDetail}>{paxDetail}</strong>
            </div>
          </div>
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="emerald" aria-hidden="true">
              <Wallet size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">
                Budget{lead.budgetType ? ` · ${lead.budgetType}` : ""}
              </span>
              <strong>{formatCurrency(lead.budget)}</strong>
            </div>
          </div>
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="amber" aria-hidden="true">
              <UserCheck size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Source &amp; Owner</span>
              <strong>
                {lead.source}
                {lead.assignedTo ? ` · ${lead.assignedTo}` : ""}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="record-bento-grid">
        <section className="client-section-card" aria-label="Trip preferences and notes">
          <div className="client-section-head">
            <div className="client-section-title">
              <span className="client-section-icon" aria-hidden="true">
                <Sparkles size={15} />
              </span>
              <div>
                <h4>Stay, Services &amp; Schedule</h4>
                <p className="muted-copy">Preferences, package interest &amp; follow-up plan</p>
              </div>
            </div>
          </div>

          {preferenceChips.length > 0 ? (
            <div className="record-pref-pills">
              {preferenceChips.map((chip) => {
                const Icon = chip.icon;
                return (
                  <span key={chip.label} className="record-pref-pill">
                    <Icon size={13} />
                    {chip.label}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="muted-copy">No stay or service preferences specified yet.</p>
          )}

          <div className="record-meta-strip">
            <div className="record-meta-pill">
              <span className="price-caption">Next Follow-up</span>
              <strong>
                {lead.followUp}
                {lead.followUpTime ? ` ${lead.followUpTime}` : ""}
                {lead.followUpType ? ` (${lead.followUpType})` : ""}
              </strong>
            </div>
            <div className="record-meta-pill">
              <span className="price-caption">Captured</span>
              <strong>{lead.createdAt}</strong>
            </div>
          </div>

          {linkedPackage && (
            <div className="record-package-card">
              <div className="record-package-icon" aria-hidden="true">
                <PackageCheck size={16} />
              </div>
              <div className="record-package-copy">
                <span className="eyebrow">Interested Package</span>
                <strong>
                  {linkedPackage.id} · {linkedPackage.title}
                </strong>
                <span className="muted-copy">
                  {linkedPackage.nights}N/{linkedPackage.days}D ·{" "}
                  {formatCurrency(linkedPackage.price)}
                </span>
              </div>
            </div>
          )}

          {lead.vendorSelection && (
            <div className="record-package-card">
              <div className="record-package-icon" aria-hidden="true">
                <Building2 size={16} />
              </div>
              <div className="record-package-copy">
                <span className="eyebrow">
                  Assigned Vendor · {lead.vendorSelection.country}
                </span>
                <strong>
                  {lead.vendorSelection.vendorCompany || lead.vendorSelection.vendorName} (
                  {lead.vendorSelection.currency})
                </strong>
                <span className="muted-copy">
                  Adult {formatVendorCurrency(lead.vendorSelection.adultRate, lead.vendorSelection.currency)} · Child{" "}
                  {formatVendorCurrency(lead.vendorSelection.childRate, lead.vendorSelection.currency)} · Company Comm{" "}
                  {lead.vendorSelection.commissionType === "percentage"
                    ? `${lead.vendorSelection.commissionValue}%`
                    : formatVendorCurrency(
                        lead.vendorSelection.commissionValue,
                        lead.vendorSelection.currency,
                      )}
                </span>
              </div>
            </div>
          )}

          {lead.lostReason && lead.status === "Lost" && (
            <div className="record-callout is-danger">
              <span className="eyebrow">Lost Reason</span>
              <p>{lead.lostReason}</p>
            </div>
          )}

          {lead.notes && (
            <div className="record-callout">
              <span className="eyebrow">Notes</span>
              <p>{lead.notes}</p>
            </div>
          )}
        </section>

        <section className="client-section-card" aria-label="Follow-up history">
          <div className="client-section-head">
            <div className="client-section-title">
              <span className="client-section-icon" aria-hidden="true">
                <CalendarClock size={15} />
              </span>
              <div>
                <h4>Follow-up History</h4>
                <p className="muted-copy">Calls, WhatsApp &amp; email touchpoints</p>
              </div>
            </div>
            <span className="leads-kanban-col-count">{followUpHistory.length}</span>
          </div>

          {followUpHistory.length === 0 ? (
            <div className="record-empty-inline">
              <p className="muted-copy">No follow-ups logged yet.</p>
            </div>
          ) : (
            <div className="followup-timeline">
              {followUpHistory.map((item) => (
                <div key={item.id} className="followup-timeline-item">
                  <div className="followup-timeline-top">
                    <div className="followup-timeline-badges">
                      <span className="vault-relation-pill">{item.channel}</span>
                      <span className="followup-outcome-pill">{item.outcome}</span>
                    </div>
                    <span className="muted-copy">{item.date}</span>
                  </div>
                  <p className="followup-timeline-note">{item.note}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </article>
  );
}

type BookingDetailCardProps = {
  booking: Booking;
  linkedCustomer?: Customer | undefined;
  linkedQuote?: Quote | undefined;
  docsProgress: { readyMembers: number; expectedTravellers: number };
  bookingPayments: Payment[];
  accountNameById: Record<string, string>;
  renderStatusPill: (status: string) => ReactNode;
  actions?: ReactNode | undefined;
};

export function BookingDetailCard({
  booking,
  linkedCustomer,
  linkedQuote,
  docsProgress,
  bookingPayments,
  accountNameById,
  renderStatusPill,
  actions,
}: BookingDetailCardProps) {
  const remaining = Math.max(booking.amount - booking.paid, 0);
  const paidPct =
    booking.amount > 0
      ? Math.min(100, Math.round((booking.paid / booking.amount) * 100))
      : booking.paid > 0
        ? 100
        : 0;

  return (
    <article className="record-detail-shell" aria-label={`Booking ${booking.id}`}>
      <div className="record-hero-card">
        <div className="record-hero-top">
          <div className="record-hero-identity">
            <div className="record-hero-icon" aria-hidden="true">
              <Plane size={22} />
            </div>
            <div className="record-hero-copy">
              <div className="record-hero-title-row">
                <h3>{linkedQuote?.tripTitle || booking.destination}</h3>
                <span className="booking-code">{booking.id}</span>
                {renderStatusPill(booking.status)}
              </div>
              <div className="client-hero-pills">
                <span className="client-info-chip">
                  <Users size={12} /> {booking.customer}
                </span>
                <span className="client-info-chip">
                  <MapPin size={12} /> {booking.destination}
                </span>
                <span className="client-info-chip">
                  <CalendarDays size={12} /> {booking.travelDate}
                </span>
                <span className="client-info-chip">
                  <Users size={12} /> {booking.travellers} pax
                </span>
              </div>
            </div>
          </div>
          {actions && <div className="journey-record-actions">{actions}</div>}
        </div>

        <div className="client-hero-kpis">
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="indigo" aria-hidden="true">
              <Wallet size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Contract Value</span>
              <strong>{formatCurrency(booking.amount)}</strong>
            </div>
          </div>
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="emerald" aria-hidden="true">
              <Check size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Paid Amount</span>
              <strong>{formatCurrency(booking.paid)}</strong>
            </div>
          </div>
          <div className="client-kpi-tile">
            <span
              className="client-kpi-icon"
              data-tone={remaining > 0 ? "amber" : "emerald"}
              aria-hidden="true"
            >
              <HandCoins size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Balance Due</span>
              <strong className={remaining > 0 ? "is-due-amount" : "is-settled-amount"}>
                {remaining > 0 ? formatCurrency(remaining) : "Settled"}
              </strong>
            </div>
          </div>
          <div className="client-kpi-tile">
            <span className="client-kpi-icon" data-tone="sky" aria-hidden="true">
              <FileCheck2 size={15} />
            </span>
            <div className="record-kpi-body">
              <span className="price-caption">Docs &amp; Pax</span>
              <strong>
                Docs {docsProgress.readyMembers}/{docsProgress.expectedTravellers}
              </strong>
            </div>
          </div>
        </div>

        <div className="booking-progress-strip">
          <div className="booking-progress-head">
            <span className="price-caption">Collection Progress</span>
            <span className="booking-progress-pct">
              {paidPct}% collected ·{" "}
              {remaining > 0 ? `${formatCurrency(remaining)} remaining` : "Fully paid"}
            </span>
          </div>
          <div className="booking-progress-track" aria-hidden="true">
            <div className="booking-progress-fill" style={{ width: `${paidPct}%` }} />
          </div>
        </div>
      </div>

      <div className="record-bento-grid">
        <section className="client-section-card" aria-label="Linked workflow records">
          <div className="client-section-head">
            <div className="client-section-title">
              <span className="client-section-icon" aria-hidden="true">
                <Link2 size={15} />
              </span>
              <div>
                <h4>Linked Records</h4>
                <p className="muted-copy">Customer, enquiry &amp; proposal trail</p>
              </div>
            </div>
          </div>

          <div className="record-linked-list">
            <div className="record-linked-item">
              <span className="price-caption">Client Profile</span>
              <strong>
                {linkedCustomer
                  ? `${linkedCustomer.id} · ${booking.customer}`
                  : booking.customer}
              </strong>
            </div>
            <div className="record-linked-item">
              <span className="price-caption">Linked Lead</span>
              <strong>{booking.leadId || "—"}</strong>
            </div>
            <div className="record-linked-item">
              <span className="price-caption">Linked Quote</span>
              <strong>
                {booking.quoteId
                  ? `${booking.quoteId}${linkedQuote ? ` · ${linkedQuote.tripTitle}` : ""}`
                  : !booking.leadId
                    ? "Direct booking"
                    : "—"}
              </strong>
            </div>
            {booking.closedAt && (
              <div className="record-linked-item">
                <span className="price-caption">Closed On</span>
                <strong>{booking.closedAt}</strong>
              </div>
            )}
            {(linkedQuote?.vendorPricing ?? booking.vendorPricing) &&
              (() => {
                const vp = linkedQuote?.vendorPricing ?? booking.vendorPricing!;
                return (
                  <div className="record-linked-item">
                    <span className="price-caption">Vendor &amp; Company Commission</span>
                    <strong>
                      {vp.vendorCompany || vp.vendorName} ({vp.country}) · Cost{" "}
                      {formatVendorCurrency(vp.totalVendorCostLocal, vp.currency)} (
                      {formatCurrency(vp.totalVendorCostInr, "INR")}) · Comm{" "}
                      {formatCurrency(vp.commissionInr, "INR")}
                    </strong>
                  </div>
                );
              })()}
            {(() => {
              const activeCharges = booking.charges ?? linkedQuote?.charges;
              const chargeRows = activeCharges
                ? PACKAGE_CHARGE_FIELDS.filter((field) => (activeCharges[field.key] ?? 0) > 0)
                : [];
              if (chargeRows.length === 0 || !activeCharges) return null;
              return (
                <div className="record-linked-item">
                  <span className="price-caption">Charges, Taxes &amp; Discount</span>
                  <strong>
                    {chargeRows
                      .map((field) => {
                        const val = activeCharges[field.key] ?? 0;
                        return `${field.label}: ${field.key === "discount" ? `−${formatCurrency(val)}` : formatCurrency(val)}`;
                      })
                      .join(" · ")}
                  </strong>
                </div>
              );
            })()}
          </div>
        </section>

        <section className="client-section-card" aria-label="Recorded payments">
          <div className="client-section-head">
            <div className="client-section-title">
              <span className="client-section-icon" aria-hidden="true">
                <Building2 size={15} />
              </span>
              <div>
                <h4>Recorded Payments</h4>
                <p className="muted-copy">Receipts &amp; settlement history</p>
              </div>
            </div>
            <span className="leads-kanban-col-count">{bookingPayments.length}</span>
          </div>

          {bookingPayments.length === 0 ? (
            <div className="record-empty-inline">
              <p className="muted-copy">No payments recorded yet.</p>
            </div>
          ) : (
            <div className="record-payments-list">
              {bookingPayments.map((payment) => (
                <div className="record-payment-card" key={payment.id}>
                  <div className="record-payment-main">
                    <div className="record-payment-top">
                      <span className="booking-code">{payment.id}</span>
                      <span className="vault-relation-pill">{payment.method}</span>
                      <span className="muted-copy">{payment.paidAt}</span>
                    </div>
                    <span className="muted-copy">
                      {payment.accountId
                        ? (accountNameById[payment.accountId] ?? "Account")
                        : "Unlinked account"}
                      {payment.note ? ` · ${payment.note}` : ""}
                    </span>
                  </div>
                  <strong className="record-payment-amount">
                    {formatCurrency(payment.amount)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
