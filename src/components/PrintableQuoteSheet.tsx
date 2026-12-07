import { CalendarDays, Check, Compass, MapPin, Minus, Users } from "lucide-react";

import type { Quote, TravelPackage } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { formatItineraryTime, sortSlotsChronologically } from "@/lib/travel-itinerary";

type PrintableQuoteSheetProps = {
  quote: Quote;
  matchedPackage?: TravelPackage | undefined;
};

/**
 * Print-only quotation document rendered inside `.quote-print-sheet` and revealed via `@media print`.
 */
export function PrintableQuoteSheet({ quote, matchedPackage }: PrintableQuoteSheetProps) {
  const inclusions = matchedPackage?.inclusions ?? [];
  const exclusions = matchedPackage?.exclusions ?? [];
  const itinerary = quote.itinerary ?? matchedPackage?.itinerary ?? [];
  const durationLabel =
    matchedPackage && matchedPackage.days > 0
      ? `${matchedPackage.days}D / ${matchedPackage.nights}N`
      : null;

  return (
    <section className="quote-print-sheet" aria-label={`Printable quotation ${quote.id}`}>
      <div className="quote-print-accent-bar" aria-hidden="true" />

      <header className="quote-print-header">
        <div className="quote-print-brand">
          <div className="quote-print-logo" aria-hidden="true">
            <Compass size={20} />
          </div>
          <div>
            <span className="quote-print-brand-kicker">Travel Desk Quotation</span>
            <h1>SHIV Travels</h1>
            <p className="quote-print-sub">Curated Holidays &amp; Bespoke Travel Planning</p>
          </div>
        </div>

        <div className="quote-print-meta-box">
          <div className="quote-print-meta-row">
            <span>Quote ID</span>
            <strong>{quote.id}</strong>
          </div>
          <div className="quote-print-meta-row">
            <span>Issue Date</span>
            <strong>{quote.createdAt}</strong>
          </div>
          <div className="quote-print-meta-row">
            <span>Status</span>
            <strong className="quote-print-status-tag" data-status={quote.status}>
              {quote.status}
            </strong>
          </div>
        </div>
      </header>

      <div className="quote-print-title-band">
        <div className="quote-print-title-copy">
          <span className="quote-print-eyebrow">
            {quote.destination}
            {durationLabel ? ` · ${durationLabel}` : ""} · {quote.travellers}{" "}
            {quote.travellers === 1 ? "Passenger" : "Passengers"}
          </span>
          <h2>{quote.tripTitle || `Trip to ${quote.destination}`}</h2>
          <div className="quote-print-pill-row">
            <span>
              <MapPin size={11} aria-hidden="true" /> {quote.destination}
            </span>
            <span>
              <CalendarDays size={11} aria-hidden="true" /> {quote.travelDate}
            </span>
            <span>
              <Users size={11} aria-hidden="true" /> {quote.travellers} pax
            </span>
          </div>
        </div>
        <div className="quote-print-hero-price">
          <span>Quoted Total</span>
          <strong>{formatCurrency(quote.sellingPrice)}</strong>
          {quote.pricePerPerson && quote.pricePerPerson > 0 && (
            <small>{formatCurrency(quote.pricePerPerson)} / seat</small>
          )}
        </div>
      </div>

      <div className="quote-print-grid">
        <div className="quote-print-card">
          <h3>Prepared For</h3>
          <dl className="quote-print-dl">
            <div>
              <dt>Client Name</dt>
              <dd>{quote.customerName}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{quote.phone || "—"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{quote.email || "—"}</dd>
            </div>
            {quote.leadId && (
              <div>
                <dt>Inquiry Ref</dt>
                <dd>{quote.leadId}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="quote-print-card">
          <h3>Trip Overview</h3>
          <dl className="quote-print-dl">
            <div>
              <dt>Destination</dt>
              <dd>{quote.destination}</dd>
            </div>
            <div>
              <dt>Travel Date</dt>
              <dd>{quote.travelDate}</dd>
            </div>
            <div>
              <dt>Travellers</dt>
              <dd>{quote.travellers} pax</dd>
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
            {quote.groupTripId && (
              <div>
                <dt>Group Batch</dt>
                <dd>{quote.groupTripId}</dd>
              </div>
            )}
            {quote.roomPreference && (
              <div>
                <dt>Room Sharing</dt>
                <dd>{quote.roomPreference}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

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

      {itinerary.length > 0 && (
        <div className="quote-print-section quote-print-itinerary-section">
          <h3>Day-by-Day Itinerary</h3>
          <div className="quote-print-itinerary">
            {itinerary.map((day) => {
              const filledSlots = sortSlotsChronologically(
                day.slots.filter((slot) => slot.activity.trim().length > 0),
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
                      {filledSlots.map((slot) => (
                        <li key={slot.id}>
                          <time>{formatItineraryTime(slot.time)}</time>
                          <span>{slot.activity.trim()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {quote.notes && (
        <div className="quote-print-section quote-print-notes-box">
          <h3>Proposal Notes &amp; Booking Terms</h3>
          <p className="quote-print-notes">{quote.notes}</p>
        </div>
      )}

      <div className="quote-print-total-bar">
        <div>
          <span>Total Quotation Investment</span>
          <small>
            For {quote.travellers} {quote.travellers === 1 ? "traveller" : "travellers"} ·{" "}
            {quote.destination}
            {quote.tokenAmount && quote.tokenAmount > 0
              ? ` · Token to confirm: ${formatCurrency(quote.tokenAmount)}`
              : ""}
          </small>
        </div>
        <strong>{formatCurrency(quote.sellingPrice)}</strong>
      </div>

      <footer className="quote-print-footer">
        <p>
          Prices and availability are subject to confirmation at the time of booking. Generated by
          SHIV Travels Desk.
        </p>
        <div className="quote-print-sign">
          <span>Authorized Signatory</span>
          <small>SHIV Travels</small>
        </div>
      </footer>
    </section>
  );
}
