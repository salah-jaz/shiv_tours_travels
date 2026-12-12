import { CalendarDays, Check, Compass, FileCheck2, MapPin, Minus, Users } from "lucide-react";

import { loadAgencySettings, type AgencySettings } from "@/lib/agency-settings";
import type {
  Booking,
  Customer,
  Payment,
  Quote,
  TravelPackage,
  TravellerMember,
} from "@/lib/travel-data";
import { formatCurrency, PACKAGE_CHARGE_FIELDS } from "@/lib/travel-finance";
import { formatItineraryTime, sortSlotsChronologically } from "@/lib/travel-itinerary";

type PrintableBookingSheetProps = {
  booking: Booking;
  linkedCustomer?: Customer | undefined;
  linkedQuote?: Quote | undefined;
  matchedPackage?: TravelPackage | undefined;
  payments: Payment[];
  accountNameById: Record<string, string>;
  docsProgress: {
    readyMembers: number;
    expectedTravellers: number;
    isComplete: boolean;
    assignedMembers: TravellerMember[];
  };
  agencySettings?: AgencySettings;
};

/**
 * Print-only booking confirmation & payment statement rendered inside `.quote-print-sheet`
 * and revealed via `@media print`.
 */
export function PrintableBookingSheet({
  booking,
  linkedCustomer,
  linkedQuote,
  matchedPackage,
  payments,
  accountNameById,
  docsProgress,
  agencySettings,
}: PrintableBookingSheetProps) {
  const settings = agencySettings ?? loadAgencySettings();
  const brandName = settings.companyName.trim() || "Shiv Travels and Holidays";
  const brandTagline = settings.tagline.trim() || "Curated Holidays & Bespoke Travel Planning";
  const brandLogo = settings.logoDataUrl.trim();
  const inclusions = matchedPackage?.inclusions ?? [];
  const exclusions = matchedPackage?.exclusions ?? [];
  const itinerary = linkedQuote?.itinerary ?? matchedPackage?.itinerary ?? [];
  const remaining = Math.max(booking.amount - booking.paid, 0);
  const activeCharges = booking.charges ?? linkedQuote?.charges;
  const activeChargeRows = activeCharges
    ? PACKAGE_CHARGE_FIELDS.filter((field) => (activeCharges[field.key] ?? 0) > 0).map(
        (field) => ({
          key: field.key,
          label: field.label,
          amount: activeCharges[field.key] ?? 0,
        }),
      )
    : [];
  const durationLabel =
    matchedPackage && matchedPackage.days > 0
      ? `${matchedPackage.days}D / ${matchedPackage.nights}N`
      : null;

  return (
    <section
      className="quote-print-sheet booking-print-sheet"
      aria-label={`Printable booking ${booking.id}`}
    >
      <div className="quote-print-accent-bar booking-print-accent-bar" aria-hidden="true" />

      <header className="quote-print-header">
        <div className="quote-print-brand">
          <div
            className="quote-print-logo"
            data-has-logo={Boolean(brandLogo)}
            aria-hidden={!brandLogo}
          >
            {brandLogo ? (
              <img src={brandLogo} alt={brandName} className="quote-print-custom-logo" />
            ) : (
              <Compass size={20} />
            )}
          </div>
          <div>
            <span className="quote-print-brand-kicker">Booking Confirmation &amp; Statement</span>
            <h1>{brandName}</h1>
            <p className="quote-print-sub">{brandTagline}</p>
          </div>
        </div>

        <div className="quote-print-meta-box">
          <div className="quote-print-meta-row">
            <span>Booking ID</span>
            <strong>{booking.id}</strong>
          </div>
          <div className="quote-print-meta-row">
            <span>Travel Date</span>
            <strong>{booking.travelDate}</strong>
          </div>
          <div className="quote-print-meta-row">
            <span>Status</span>
            <strong className="quote-print-status-tag" data-status={booking.status}>
              {booking.status}
            </strong>
          </div>
          {booking.quoteId && (
            <div className="quote-print-meta-row">
              <span>Quote Ref</span>
              <strong>{booking.quoteId}</strong>
            </div>
          )}
        </div>
      </header>

      <div className="quote-print-title-band">
        <div className="quote-print-title-copy">
          <span className="quote-print-eyebrow">
            {booking.destination}
            {durationLabel ? ` · ${durationLabel}` : ""} · {booking.travellers}{" "}
            {booking.travellers === 1 ? "Passenger" : "Passengers"}
          </span>
          <h2>{linkedQuote?.tripTitle || `Trip to ${booking.destination}`}</h2>
          <div className="quote-print-pill-row">
            <span>
              <MapPin size={11} aria-hidden="true" /> {booking.destination}
            </span>
            <span>
              <CalendarDays size={11} aria-hidden="true" /> {booking.travelDate}
            </span>
            <span>
              <Users size={11} aria-hidden="true" /> {booking.travellers} pax
            </span>
            <span>
              <FileCheck2 size={11} aria-hidden="true" /> {docsProgress.readyMembers}/
              {docsProgress.expectedTravellers} docs ready
            </span>
          </div>
        </div>
        <div className="quote-print-hero-price">
          <span>Total Contract</span>
          <strong>{formatCurrency(booking.amount)}</strong>
          <small>
            {remaining > 0 ? `Balance: ${formatCurrency(remaining)}` : "Settled in Full"}
          </small>
        </div>
      </div>

      <div className="quote-print-grid">
        <div className="quote-print-card">
          <h3>Customer &amp; Contact</h3>
          <dl className="quote-print-dl">
            <div>
              <dt>Client Name</dt>
              <dd>{booking.customer}</dd>
            </div>
            {linkedCustomer?.id && (
              <div>
                <dt>Client ID</dt>
                <dd>{linkedCustomer.id}</dd>
              </div>
            )}
            <div>
              <dt>Phone</dt>
              <dd>{linkedCustomer?.phone || linkedQuote?.phone || "—"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{linkedCustomer?.email || linkedQuote?.email || "—"}</dd>
            </div>
            {linkedCustomer?.city && (
              <div>
                <dt>City</dt>
                <dd>{linkedCustomer.city}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="quote-print-card">
          <h3>Reservation Overview</h3>
          <dl className="quote-print-dl">
            <div>
              <dt>Destination</dt>
              <dd>{booking.destination}</dd>
            </div>
            <div>
              <dt>Travel Date</dt>
              <dd>{booking.travelDate}</dd>
            </div>
            <div>
              <dt>Travellers</dt>
              <dd>{booking.travellers} pax</dd>
            </div>
            {durationLabel && (
              <div>
                <dt>Duration</dt>
                <dd>{durationLabel}</dd>
              </div>
            )}
            {matchedPackage?.hotelCategory && (
              <div>
                <dt>Hotel Category</dt>
                <dd>{matchedPackage.hotelCategory}</dd>
              </div>
            )}
            {matchedPackage?.mealPlan && (
              <div>
                <dt>Meal Plan</dt>
                <dd>{matchedPackage.mealPlan}</dd>
              </div>
            )}
            {booking.groupTripId && (
              <div>
                <dt>Group Batch</dt>
                <dd>{booking.groupTripId}</dd>
              </div>
            )}
            {linkedQuote?.roomPreference && (
              <div>
                <dt>Room Sharing</dt>
                <dd>{linkedQuote.roomPreference}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {docsProgress.assignedMembers.length > 0 && (
        <div className="quote-print-section booking-print-block">
          <h3>Assigned Travellers ({docsProgress.assignedMembers.length})</h3>
          <table className="booking-print-table">
            <thead>
              <tr>
                <th>Traveller</th>
                <th>Relation</th>
                <th>Passport / ID</th>
                <th>Nationality</th>
              </tr>
            </thead>
            <tbody>
              {docsProgress.assignedMembers.map((member) => (
                <tr key={member.id}>
                  <td>
                    <strong>{member.name}</strong>
                  </td>
                  <td>{member.relation || "Traveller"}</td>
                  <td>
                    {member.passportNumber
                      ? `Passport ${member.passportNumber}${member.passportExpiry ? ` (Exp ${member.passportExpiry})` : ""}`
                      : member.aadharNumber
                        ? `Aadhar ${member.aadharNumber}`
                        : "On file"}
                  </td>
                  <td>{member.nationality || "Indian"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(inclusions.length > 0 || exclusions.length > 0) && (
        <div
          className={`quote-print-grid ${inclusions.length > 0 && exclusions.length > 0 ? "" : "quote-print-grid-single"}`}
        >
          {inclusions.length > 0 && (
            <div className="quote-print-section">
              <h3>What&apos;s Included</h3>
              <ul className="quote-print-inclusions">
                {inclusions.map((item) => (
                  <li key={item}>
                    <Check size={12} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {exclusions.length > 0 && (
            <div className="quote-print-section">
              <h3>What&apos;s Excluded</h3>
              <ul className="quote-print-exclusions">
                {exclusions.map((item) => (
                  <li key={item}>
                    <Minus size={12} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="quote-print-section booking-print-block">
        <h3>Payment Receipts &amp; Settlement</h3>
        {payments.length > 0 ? (
          <table className="booking-print-table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Date</th>
                <th>Method &amp; Account</th>
                <th>Note</th>
                <th className="booking-print-num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <strong>{payment.id}</strong>
                  </td>
                  <td>{payment.paidAt}</td>
                  <td>
                    {payment.method}
                    {payment.accountId && accountNameById[payment.accountId]
                      ? ` · ${accountNameById[payment.accountId]}`
                      : ""}
                  </td>
                  <td>{payment.note || "—"}</td>
                  <td className="booking-print-num">
                    <strong>{formatCurrency(payment.amount)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="quote-print-notes">No payments recorded against this booking yet.</p>
        )}
      </div>

      {itinerary.length > 0 && (
        <div className="quote-print-section quote-print-itinerary-section">
          <h3>Confirmed Itinerary</h3>
          <div className="quote-print-itinerary">
            {itinerary.map((day) => {
              const filledSlots = sortSlotsChronologically(
                day.slots.filter(
                  (slot) => (slot.title ?? "").trim().length > 0 || slot.activity.trim().length > 0,
                ),
              );
              return (
                <div className="quote-print-day" key={day.id}>
                  <div className="quote-print-day-head">
                    <span className="quote-print-day-badge">{day.day}</span>
                    <strong>{day.title || "Day schedule"}</strong>
                  </div>
                  {day.detail && <p className="quote-print-day-detail">{day.detail}</p>}
                  {filledSlots.length > 0 && (
                    <ul className="quote-print-slots">
                      {filledSlots.map((slot) => {
                        const slotTitle = (slot.title ?? "").trim();
                        const slotDesc = slot.activity.trim();
                        return (
                          <li key={slot.id}>
                            <time>{formatItineraryTime(slot.time)}</time>
                            <span>
                              {slotTitle && <strong>{slotTitle}</strong>}
                              {slotTitle && slotDesc ? " — " : ""}
                              {slotDesc}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeChargeRows.length > 0 && (
        <div className="quote-print-section booking-print-block">
          <h3>Charges, Taxes &amp; Discount</h3>
          <table className="booking-print-table">
            <tbody>
              {activeChargeRows.map((row) => (
                <tr key={row.key}>
                  <td>{row.label}</td>
                  <td className="booking-print-num">
                    <strong>
                      {row.key === "discount"
                        ? `−${formatCurrency(row.amount)}`
                        : formatCurrency(row.amount)}
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="quote-print-total-bar booking-print-summary-bar">
        <div>
          <span>Total Contract</span>
          <strong>{formatCurrency(booking.amount)}</strong>
        </div>
        <div>
          <span>Total Received</span>
          <strong>{formatCurrency(booking.paid)}</strong>
        </div>
        <div className="booking-print-balance">
          <span>{remaining > 0 ? "Balance Due" : "Settlement Status"}</span>
          <strong>{remaining > 0 ? formatCurrency(remaining) : "Settled in Full"}</strong>
        </div>
      </div>

      <footer className="quote-print-footer">
        <p>
          This confirmation and payment statement is generated by {brandName} Desk. All travel
          services are subject to airline, hotel, and supplier confirmation terms.
        </p>
        <div className="quote-print-sign">
          <span>Authorized Signatory</span>
          <small>{brandName}</small>
        </div>
      </footer>
    </section>
  );
}
