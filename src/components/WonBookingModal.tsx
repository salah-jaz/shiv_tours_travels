import {
  CalendarDays,
  FileText,
  MapPin,
  Plus,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  NewQuoteForm,
  type NewPackageQuotePayload,
  type TripBuilderPrefill,
} from "@/components/NewQuoteForm";
import { Button } from "@/components/ui/button";
import { toIsoDateInput } from "@/lib/group-trips";
import type {
  Customer,
  GroupTrip,
  Lead,
  Quote,
  TravelPackage,
  Vendor,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { getQuoteTypeMeta } from "@/lib/travel-pipeline";

type WonBookingModalProps = {
  lead: Lead;
  quotes: Quote[];
  packages: TravelPackage[];
  groupTrips: GroupTrip[];
  vendors?: Vendor[] | undefined;
  customers: Customer[];
  leads: Lead[];
  destinationSuggestions: string[];
  defaultTravelDate: string;
  renderStatusPill: (status: string) => ReactNode;
  onConvertQuote: (quote: Quote) => void;
  onSaveNewQuote: (payload: NewPackageQuotePayload) => void;
  onCreateCustomer: (customer: Customer) => void;
  onOpenTripBuilder: (prefill?: TripBuilderPrefill) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
};

/**
 * Popup shown when moving a Proposal sent lead to Won with 0 bookings.
 * Lets staff select/convert an existing quotation or create a new quotation
 * (which immediately appears in the list to convert to a trip booking & Won).
 */
export function WonBookingModal({
  lead,
  quotes,
  packages,
  groupTrips,
  vendors = [],
  customers,
  leads,
  destinationSuggestions,
  defaultTravelDate,
  renderStatusPill,
  onConvertQuote,
  onSaveNewQuote,
  onCreateCustomer,
  onOpenTripBuilder,
  onNotify,
  onClose,
}: WonBookingModalProps) {
  const [mode, setMode] = useState<"quotes" | "newQuote">(
    quotes.length > 0 ? "quotes" : "newQuote",
  );
  const [formResetKey, setFormResetKey] = useState(0);

  const openNewQuoteTab = () => {
    setFormResetKey((current) => current + 1);
    setMode("newQuote");
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`modal-dialog modal-dialog-wide won-booking-dialog${
          mode === "newQuote" ? " won-booking-dialog-wide" : ""
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="won-booking-modal-title"
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">Move to Won · {lead.id}</span>
            <h2 id="won-booking-modal-title">Book Trip for {lead.name}</h2>
            <p className="muted-copy won-modal-subtitle">
              {[
                lead.destination,
                `${Math.max(1, lead.travellers || 1)} pax`,
                lead.phone || lead.email,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>

        <div className="won-mode-tabs" role="tablist" aria-label="Booking options">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "quotes"}
            className="won-mode-tab"
            data-active={mode === "quotes"}
            onClick={() => setMode("quotes")}
          >
            <FileText size={14} />
            <span>Quotations ({quotes.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "newQuote"}
            className="won-mode-tab"
            data-active={mode === "newQuote"}
            onClick={openNewQuoteTab}
          >
            <Plus size={14} />
            <span>New Quote</span>
          </button>
        </div>

        {mode === "quotes" ? (
          <div className="modal-form-grid won-quotes-panel">
            {quotes.length === 0 ? (
              <div className="empty-state won-empty-quotes">
                <FileText size={20} />
                <span>No quotations found for {lead.name}.</span>
                <Button
                  type="button"
                  size="sm"
                  className="button-hero"
                  onClick={openNewQuoteTab}
                >
                  <Plus size={14} /> New Quote
                </Button>
              </div>
            ) : (
              <>
                <div className="won-quote-list" aria-label={`Quotations for ${lead.name}`}>
                  {quotes.map((quote) => {
                    const margin = quote.sellingPrice - quote.costTotal;
                    const marginPct =
                      quote.sellingPrice > 0
                        ? Math.round((margin / quote.sellingPrice) * 100)
                        : 0;
                    const canConvert =
                      quote.status !== "Declined" &&
                      !(quote.status === "Accepted" && quote.bookingId);
                    const quoteType = getQuoteTypeMeta(quote, packages, groupTrips);

                    return (
                      <article
                        key={quote.id}
                        className="won-quote-card"
                        aria-label={`Quotation ${quote.id}`}
                      >
                        <div className="won-quote-card-main">
                          <div className="won-quote-badges">
                            <span className="booking-code">{quote.id}</span>
                            <span
                              className="quote-kind-pill"
                              data-kind={quoteType.kind}
                            >
                              {quoteType.label}
                              {quoteType.referenceId ? ` · ${quoteType.referenceId}` : ""}
                            </span>
                            {renderStatusPill(quote.status)}
                          </div>
                          <h3 className="won-quote-title">
                            {quote.tripTitle || quote.destination}
                          </h3>
                          <div className="won-quote-meta">
                            <span>
                              <MapPin size={12} /> {quote.destination}
                            </span>
                            <span>
                              <CalendarDays size={12} /> {quote.travelDate}
                            </span>
                            <span>
                              <Users size={12} /> {quote.travellers} pax
                            </span>
                          </div>
                        </div>

                        <div className="won-quote-card-side">
                          <div className="won-quote-price-box">
                            <span className="price-caption">Selling Price</span>
                            <strong>{formatCurrency(quote.sellingPrice)}</strong>
                            <span className="won-quote-margin">
                              Cost {formatCurrency(quote.costTotal)} ·{" "}
                              <span className={margin < 0 ? "is-negative" : "is-positive"}>
                                {marginPct}%
                              </span>
                            </span>
                          </div>
                          {canConvert ? (
                            <Button
                              type="button"
                              size="sm"
                              className="convert-trip-btn"
                              onClick={() => onConvertQuote(quote)}
                            >
                              <span>Convert to Trip</span>
                              <span className="convert-trip-arrows" aria-hidden="true">
                                <span>&gt;</span>
                                <span>&gt;</span>
                                <span>&gt;</span>
                              </span>
                            </Button>
                          ) : (
                            <span className="muted-copy">{quote.status}</span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="modal-footer lead-form-footer">
                  <span className="lead-footer-hint">
                    <Sparkles size={13} />
                    <span>
                      Convert any quotation or create a new quote to open the booking form and move to Won.
                    </span>
                  </span>
                  <div className="lead-footer-actions">
                    <Button variant="outline" type="button" onClick={onClose}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={openNewQuoteTab}
                    >
                      <Plus size={14} /> New Quote
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="won-new-quote-panel">
            <NewQuoteForm
              key={`${lead.id}-${formResetKey}`}
              packages={packages}
              groupTrips={groupTrips}
              vendors={vendors}
              customers={customers}
              leads={leads}
              destinationSuggestions={destinationSuggestions}
              defaultTravelDate={defaultTravelDate}
              initialPackageId={lead.packageId || undefined}
              initialGroupTripId={lead.groupTripId || undefined}
              initialLeadId={lead.id}
              initialTravelDate={toIsoDateInput(lead.travelDate ?? "") || undefined}
              onSaveQuote={(payload) => {
                onSaveNewQuote(payload);
                setMode("quotes");
              }}
              onCreateCustomer={onCreateCustomer}
              onOpenTripBuilder={onOpenTripBuilder}
              onNotify={onNotify}
              onCancel={() => {
                if (quotes.length > 0) {
                  setMode("quotes");
                } else {
                  onClose();
                }
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
