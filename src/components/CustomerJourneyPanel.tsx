import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FileCheck2,
  FileText,
  Globe2,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  HandCoins,
  Pencil,
  Plane,
  Plus,
  Phone,
  Printer,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { LeadDetailCard } from "@/components/RecordDetailCards";
import { VendorCommissionPanel } from "@/components/VendorCommissionPanel";
import { Button } from "@/components/ui/button";
import { countCustomerDocuments, getBookingDocsProgress } from "@/lib/customer-documents";
import type { CustomerJourneyData, JourneyStep, TripBatch } from "@/lib/customer-journey";
import type {
  Booking,
  Customer,
  GroupTrip,
  Lead,
  LeadVendorSelection,
  Payment,
  Quote,
  QuoteStatus,
  TravelPackage,
  TravellerDocument,
  Vendor,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { formatVendorCurrency } from "@/lib/vendor-pricing";
import { getQuoteTypeMeta, paymentsForBooking } from "@/lib/travel-pipeline";

type CustomerJourneyPanelProps = {
  step: JourneyStep;
  journey: CustomerJourneyData;
  packages: TravelPackage[];
  groupTrips?: GroupTrip[];
  vendors?: Vendor[];
  accountNameById: Record<string, string>;
  renderStatusPill: (status: string) => ReactNode;
  onSaveLeadVendorSelection?: (
    leadId: string,
    selection: LeadVendorSelection | undefined,
    pax?: { adults: number; children: number },
  ) => void;
  onProceedVendorToQuote?: (lead: Lead) => void;
  onNotify?: (message: string) => void;
  onEditLead: (lead: Lead) => void;
  onOpenFollowUp: (lead: Lead) => void;
  onNewLeadForCustomer: (journey: CustomerJourneyData) => void;
  onOpenLeadInTripBuilder: (lead: Lead) => void;
  onBookLead: (lead: Lead) => void;
  onEditQuote: (quote: Quote) => void;
  onPrintQuote?: (quote: Quote) => void;
  onShareQuoteWhatsApp?: (quote: Quote) => void;
  onAcceptQuote: (quote: Quote) => void;
  onChangeQuoteStatus: (quote: Quote, status: QuoteStatus) => void;
  onDeleteQuote: (quote: Quote) => void;
  onNewQuoteForCustomer: (journey: CustomerJourneyData) => void;
  onAddQuoteToBatch?: (lead: Lead) => void;
  onEditCustomerVault: (customer: Customer) => void;
  onCreateCustomerVault: (journey: CustomerJourneyData) => void;
  onBookForCustomer: (journey: CustomerJourneyData) => void;
  onEditBooking: (booking: Booking) => void;
  onPrintBooking?: (booking: Booking) => void;
  onDeleteBooking: (booking: Booking) => void;
  onOpenBookingVault: (booking: Booking) => void;
  onOpenPayment: (booking: Booking, payment?: Payment) => void;
  onPreviewDocument: (doc: TravellerDocument, memberName: string) => void;
};

export function CustomerJourneyPanel({
  step,
  journey,
  packages,
  groupTrips = [],
  vendors = [],
  accountNameById,
  renderStatusPill,
  onSaveLeadVendorSelection,
  onProceedVendorToQuote,
  onNotify,
  onEditLead,
  onOpenFollowUp,
  onNewLeadForCustomer,
  onOpenLeadInTripBuilder,
  onBookLead,
  onEditQuote,
  onPrintQuote,
  onShareQuoteWhatsApp,
  onAcceptQuote,
  onChangeQuoteStatus,
  onDeleteQuote,
  onNewQuoteForCustomer,
  onAddQuoteToBatch,
  onEditCustomerVault,
  onCreateCustomerVault,
  onBookForCustomer,
  onEditBooking,
  onPrintBooking,
  onDeleteBooking,
  onOpenBookingVault,
  onOpenPayment,
  onPreviewDocument,
}: CustomerJourneyPanelProps) {
  const [flippedCardIds, setFlippedCardIds] = useState<Record<string, boolean>>({});
  const [frontPinnedCardIds, setFrontPinnedCardIds] = useState<Record<string, boolean>>({});
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>("all");
  const [selectedLeadFilter, setSelectedLeadFilter] = useState<string>("all");
  const [batchExpandOverrides, setBatchExpandOverrides] = useState<Record<string, boolean>>({});

  const batchContainsAnchor = (batch: TripBatch): boolean => {
    const { anchor } = journey;
    if (anchor.kind === "lead") return batch.lead?.id === anchor.id;
    if (anchor.kind === "quote") return batch.quotes.some((q) => q.id === anchor.id);
    if (anchor.kind === "booking") return batch.bookings.some((b) => b.id === anchor.id);
    return false;
  };

  const isBatchExpanded = (batch: TripBatch, totalBatches: number): boolean => {
    if (totalBatches <= 1 || selectedBatchFilter === batch.id) return true;
    const override = batchExpandOverrides[batch.id];
    if (override !== undefined) return override;
    if (batchContainsAnchor(batch)) return true;
    if (batch.isEnded) return false;
    // Collapse older already-booked batches when a newer open enquiry exists
    const hasOpenBatch = journey.batches.some(
      (item) => item.id !== batch.id && !item.isEnded && item.bookings.length === 0,
    );
    if (hasOpenBatch && batch.bookings.length > 0) return false;
    return true;
  };

  const toggleBatchExpand = (batch: TripBatch, totalBatches: number) => {
    const currentlyExpanded = isBatchExpanded(batch, totalBatches);
    setBatchExpandOverrides((current) => ({
      ...current,
      [batch.id]: !currentlyExpanded,
    }));
  };

  const batchByLeadId = new Map<string, TripBatch>();
  const batchByBookingId = new Map<string, TripBatch>();
  for (const batch of journey.batches) {
    if (batch.lead) batchByLeadId.set(batch.lead.id, batch);
    for (const booking of batch.bookings) {
      batchByBookingId.set(booking.id, batch);
    }
  }

  const flipCardToBack = (cardKey: string) => {
    setFrontPinnedCardIds((current) => ({ ...current, [cardKey]: false }));
    setFlippedCardIds((current) => ({ ...current, [cardKey]: !current[cardKey] }));
  };

  const flipCardToFront = (cardKey: string) => {
    setFlippedCardIds((current) => ({ ...current, [cardKey]: false }));
    setFrontPinnedCardIds((current) => ({ ...current, [cardKey]: true }));
  };

  const clearCardFrontPin = (cardKey: string) => {
    if (frontPinnedCardIds[cardKey]) {
      setFrontPinnedCardIds((current) => ({ ...current, [cardKey]: false }));
    }
  };
  if (step === "lead") {
    const orderedLeads = [...journey.leads].sort((a, b) => {
      const batchA = batchByLeadId.get(a.id)?.batchNumber ?? Number.MAX_SAFE_INTEGER;
      const batchB = batchByLeadId.get(b.id)?.batchNumber ?? Number.MAX_SAFE_INTEGER;
      if (batchA !== batchB) return batchA - batchB;
      return a.id.localeCompare(b.id);
    });
    const activeLeadFilter = orderedLeads.some((item) => item.id === selectedLeadFilter)
      ? selectedLeadFilter
      : "all";
    const visibleLeads =
      activeLeadFilter === "all"
        ? orderedLeads
        : orderedLeads.filter((item) => item.id === activeLeadFilter);

    return (
      <div className="journey-panel" aria-label={`Leads for ${journey.customerName}`}>
        <div className="journey-panel-head">
          <div>
            <span className="eyebrow">Step 1 · Leads &amp; Inquiries</span>
            <h2>
              Leads for {journey.customerName} ({journey.leads.length})
            </h2>
          </div>
          <Button type="button" variant="outline" onClick={() => onNewLeadForCustomer(journey)}>
            <Plus size={14} /> New Lead
          </Button>
        </div>

        {orderedLeads.length > 1 && (
          <div
            className="journey-batch-switcher"
            role="group"
            aria-label="Switch between customer leads"
          >
            <div className="journey-batch-switcher-head">
              <span className="journey-batch-switcher-title">
                <Layers size={14} /> {orderedLeads.length} Lead Enquiries
              </span>
            </div>
            <div className="journey-batch-switcher-grid">
              <button
                type="button"
                className="journey-batch-switch-card"
                data-all="true"
                data-active={activeLeadFilter === "all"}
                onClick={() => setSelectedLeadFilter("all")}
              >
                <div className="journey-batch-switch-top">
                  <span className="journey-batch-switch-num">All Leads</span>
                  <span className="journey-batch-switch-count">{orderedLeads.length}</span>
                </div>
                <strong className="journey-batch-switch-dest">
                  Show all {orderedLeads.length} leads
                </strong>
                <span className="journey-batch-switch-meta">
                  Compare every inquiry side by side
                </span>
              </button>

              {orderedLeads.map((lead, idx) => {
                const batch = batchByLeadId.get(lead.id);
                const leadNum = idx + 1;
                const isAnchoredLead =
                  journey.anchor.kind === "lead" && journey.anchor.id === lead.id;
                return (
                  <button
                    key={lead.id}
                    type="button"
                    className="journey-batch-switch-card"
                    data-active={activeLeadFilter === lead.id}
                    data-status={batch?.status}
                    onClick={() => setSelectedLeadFilter(lead.id)}
                  >
                    <div className="journey-batch-switch-top">
                      <span className="journey-batch-switch-num">
                        Lead #{leadNum} · {lead.id}
                      </span>
                      {renderStatusPill(lead.status)}
                    </div>
                    <strong className="journey-batch-switch-dest">
                      {lead.destination}
                      {lead.nights ? ` · ${lead.nights}N` : ""}
                    </strong>
                    <span className="journey-batch-switch-meta">
                      {lead.travelDate || "Flexible"} · {lead.travellers} pax ·{" "}
                      {formatCurrency(lead.budget)}
                      {isAnchoredLead ? " · Opened" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {journey.leads.length === 0 ? (
          <div className="journey-empty-card">
            <p className="muted-copy">
              No lead enquiries are linked to {journey.customerName} yet.
            </p>
            <Button
              type="button"
              className="button-hero"
              onClick={() => onNewLeadForCustomer(journey)}
            >
              <Plus size={14} /> Create Lead for {journey.customerName}
            </Button>
          </div>
        ) : (
          <div className="journey-records-list">
            {visibleLeads.map((lead) => {
              const linkedPkg = lead.packageId
                ? packages.find((pkg) => pkg.id === lead.packageId)
                : undefined;
              const batch = batchByLeadId.get(lead.id);
              const leadIndex = orderedLeads.findIndex((item) => item.id === lead.id);
              const leadNumber = leadIndex >= 0 ? leadIndex + 1 : 1;
              const isAnchoredLead =
                journey.anchor.kind === "lead" && journey.anchor.id === lead.id;

              return (
                <div key={lead.id} className="journey-lead-batch-wrap">
                  {(orderedLeads.length > 1 || (batch && journey.batches.length > 1)) && (
                    <div className="journey-lead-batch-strip">
                      <span className="journey-batch-pill">
                        <Layers size={12} />{" "}
                        {orderedLeads.length > 1
                          ? `Lead #${leadNumber} of ${orderedLeads.length}`
                          : `Batch #${batch?.batchNumber ?? 1}`}
                      </span>
                      {orderedLeads.length > 1 && <span className="booking-code">{lead.id}</span>}
                      {batch && (
                        <span className="journey-batch-strip-meta">
                          {orderedLeads.length > 1 ? `Batch #${batch.batchNumber} · ` : ""}
                          {batch.quotes.length} quote
                          {batch.quotes.length === 1 ? "" : "s"} · {batch.bookings.length} booking
                          {batch.bookings.length === 1 ? "" : "s"}
                          {batch.acceptedQuote ? ` · Final: ${batch.acceptedQuote.id}` : ""}
                        </span>
                      )}
                      {isAnchoredLead && orderedLeads.length > 1 && (
                        <span className="journey-lead-current-pill">Current</span>
                      )}
                      {batch && (
                        <span className="journey-batch-status" data-status={batch.status}>
                          {batch.status}
                        </span>
                      )}
                    </div>
                  )}
                  <LeadDetailCard
                    lead={lead}
                    linkedPackage={linkedPkg}
                    renderStatusPill={renderStatusPill}
                    actions={
                      <>
                        {lead.status !== "Won" && lead.status !== "Lost" && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onOpenFollowUp(lead)}
                            >
                              <CalendarClock size={14} /> Log Follow-up
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onOpenLeadInTripBuilder(lead)}
                            >
                              <Sparkles size={14} /> Trip Builder
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onBookLead(lead)}
                            >
                              <Plane size={14} /> Book now
                            </Button>
                          </>
                        )}
                        <Button
                          type="button"
                          className="button-hero"
                          size="sm"
                          onClick={() => onEditLead(lead)}
                        >
                          <Pencil size={14} /> Edit Lead
                        </Button>
                      </>
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (step === "vendor") {
    const preferredLeadId =
      journey.anchor.kind === "lead" ? journey.anchor.id : undefined;
    return (
      <VendorCommissionPanel
        leads={journey.leads}
        preferredLeadId={preferredLeadId}
        vendors={vendors}
        customerName={journey.customerName}
        onSaveVendorSelection={(leadId, selection, pax) =>
          onSaveLeadVendorSelection?.(leadId, selection, pax)
        }
        {...(onProceedVendorToQuote ? { onProceedToQuote: onProceedVendorToQuote } : {})}
        {...(onNotify ? { onNotify } : {})}
      />
    );
  }

  if (step === "quote") {
    const totalMargin = journey.quotes.reduce(
      (sum, q) => sum + ((q.sellingPrice || 0) - (q.costTotal || 0)),
      0,
    );
    const selectableQuoteStatuses: QuoteStatus[] = ["Draft", "Sent", "Interested", "Declined"];
    const quoteBatches = journey.batches.filter((batch) => batch.quotes.length > 0);
    const activeBatchFilter = quoteBatches.some((batch) => batch.id === selectedBatchFilter)
      ? selectedBatchFilter
      : "all";
    const visibleBatches =
      activeBatchFilter === "all"
        ? quoteBatches
        : quoteBatches.filter((batch) => batch.id === activeBatchFilter);
    const allBatchesExpanded =
      quoteBatches.length > 1 &&
      quoteBatches.every((batch) => isBatchExpanded(batch, quoteBatches.length));
    const hasOpenLead = journey.leads.some(
      (item) => item.status !== "Won" && item.status !== "Lost",
    );

    const handleToggleAllBatches = () => {
      const nextExpanded = !allBatchesExpanded;
      setBatchExpandOverrides((current) => {
        const next = { ...current };
        for (const batch of quoteBatches) {
          next[batch.id] = nextExpanded;
        }
        return next;
      });
    };

    const renderQuoteCard = (
      quote: Quote,
      index: number,
      batchQuotesLength: number,
      batch: TripBatch,
    ) => {
      const margin = quote.sellingPrice - quote.costTotal;
      const marginPct =
        quote.sellingPrice > 0 ? Math.round((margin / quote.sellingPrice) * 100) : 0;
      const cardKey = `quote-${quote.id}`;
      const isFlipped = Boolean(flippedCardIds[cardKey]);
      const isFrontPinned = Boolean(frontPinnedCardIds[cardKey]);
      const isUnchosenAfterBooking = Boolean(
        batch.acceptedQuote &&
        quote.id !== batch.acceptedQuote.id &&
        quote.status !== "Accepted" &&
        quote.status !== "Declined",
      );
      const canConvert =
        quote.status !== "Accepted" && quote.status !== "Declined" && !batch.isEnded;
      const quoteType = getQuoteTypeMeta(quote, packages, groupTrips);

      return (
        <article
          className={`quote-flip-card${isFlipped ? " is-flipped" : ""}${isFrontPinned ? " is-front-pinned" : ""}${isUnchosenAfterBooking ? " is-batch-alt" : ""}`}
          key={quote.id}
          aria-label={`Quote ${quote.id}`}
          onMouseLeave={() => clearCardFrontPin(cardKey)}
        >
          <div className="quote-flip-inner">
            <div className="quote-flip-face quote-flip-front">
              <div className="quote-card-top">
                <div className="quote-card-badges">
                  <span className="quote-card-index">
                    #{index + 1} of {batchQuotesLength}
                  </span>
                  <span className="booking-code">{quote.id}</span>
                  <span className="quote-kind-pill" data-kind={quoteType.kind}>
                    {quoteType.label}
                    {quoteType.referenceId ? ` · ${quoteType.referenceId}` : ""}
                  </span>
                  {renderStatusPill(quote.status)}
                  {isUnchosenAfterBooking && (
                    <span className="quote-alt-pill">
                      {batch.isEnded ? "Not selected" : "Alt option"}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="quote-flip-toggle"
                  aria-label={`Flip quote ${quote.id}`}
                  title="Flip card for breakdown"
                  onClick={() => flipCardToBack(cardKey)}
                >
                  <RotateCw size={13} />
                  <span>Flip</span>
                </button>
              </div>

              <div className="quote-card-hero">
                <h3 className="quote-card-title">{quote.tripTitle}</h3>
                <div className="quote-card-meta-chips">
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

              <div className="quote-card-price-panel">
                <div>
                  <span className="price-caption">Selling Price</span>
                  <strong className="quote-card-price">{formatCurrency(quote.sellingPrice)}</strong>
                </div>
                <div className="quote-card-margin-box">
                  <span className="price-caption">Cost / Margin</span>
                  <strong>
                    {formatCurrency(quote.costTotal)} ·{" "}
                    <span className={margin < 0 ? "is-negative" : "is-positive"}>
                      {formatCurrency(margin)} ({marginPct}%)
                    </span>
                  </strong>
                </div>
              </div>

              <div className="quote-card-footer">
                <div className="quote-card-actions">
                  {canConvert ? (
                    <Button
                      type="button"
                      size="sm"
                      className="convert-trip-btn"
                      onClick={() => onAcceptQuote(quote)}
                    >
                      <span>Convert to Trip</span>
                      <span className="convert-trip-arrows" aria-hidden="true">
                        <span>&gt;</span>
                        <span>&gt;</span>
                        <span>&gt;</span>
                      </span>
                    </Button>
                  ) : quote.status === "Accepted" ? (
                    <span className="quote-converted-pill">
                      <Check size={13} />{" "}
                      {quote.bookingId ? `Trip ${quote.bookingId}` : "Converted"}
                    </span>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onEditQuote(quote)}
                  >
                    <Pencil size={13} /> Edit Quote
                  </Button>
                  {onPrintQuote && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Print quote ${quote.id}`}
                      title={`Print quote ${quote.id}`}
                      onClick={() => onPrintQuote(quote)}
                    >
                      <Printer size={13} /> Print
                    </Button>
                  )}
                  {onShareQuoteWhatsApp && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="icon-action-whatsapp"
                      aria-label={`Share quote ${quote.id} on WhatsApp`}
                      title={`Share ${quote.id} on WhatsApp`}
                      onClick={() => onShareQuoteWhatsApp(quote)}
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="icon-action-btn icon-action-delete"
                    aria-label={`Delete quote ${quote.id}`}
                    title={`Delete quote ${quote.id}`}
                    onClick={() => onDeleteQuote(quote)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                <span className="quote-flip-hint">Hover to flip details</span>
              </div>
            </div>

            <div className="quote-flip-face quote-flip-back">
              <div className="quote-card-top">
                <div className="quote-card-badges">
                  <span className="eyebrow">Proposal Breakdown · {quote.id}</span>
                  <span className="quote-kind-pill" data-kind={quoteType.kind}>
                    {quoteType.label}
                  </span>
                  {renderStatusPill(quote.status)}
                </div>
                <button
                  type="button"
                  className="quote-flip-toggle"
                  aria-label={`Show front of quote ${quote.id}`}
                  title="Flip to front"
                  onClick={() => flipCardToFront(cardKey)}
                >
                  <RotateCw size={13} />
                  <span>Front</span>
                </button>
              </div>

              <div className="quote-back-details">
                <div className="quote-back-item">
                  <span className="price-caption">Client</span>
                  <strong>
                    {quote.customerName} · {quote.phone || quote.email || "—"}
                  </strong>
                </div>
                <div className="quote-back-item">
                  <span className="price-caption">Created / Lead</span>
                  <strong>
                    {quote.createdAt} · {quote.leadId || "—"}
                  </strong>
                </div>
                {quote.vendorPricing && (
                  <div className="quote-back-item">
                    <span className="price-caption">Vendor &amp; Company Commission</span>
                    <strong>
                      {quote.vendorPricing.vendorCompany || quote.vendorPricing.vendorName} · Cost{" "}
                      {formatVendorCurrency(
                        quote.vendorPricing.totalVendorCostLocal,
                        quote.vendorPricing.currency,
                      )}{" "}
                      ({formatCurrency(quote.vendorPricing.totalVendorCostInr, "INR")}) · Comm{" "}
                      {formatCurrency(quote.vendorPricing.commissionInr, "INR")}
                    </strong>
                  </div>
                )}
                <div className="quote-back-item quote-back-notes">
                  <span className="price-caption">Notes</span>
                  <p className="muted-copy">{quote.notes || "No proposal remarks added."}</p>
                </div>
              </div>

              {quote.status !== "Accepted" && (
                <div
                  className="quote-back-status-row"
                  role="group"
                  aria-label={`Status for ${quote.id}`}
                >
                  <span className="price-caption">Quote Status</span>
                  <div className="quote-back-status-pills">
                    {selectableQuoteStatuses.map((statusOption) => (
                      <button
                        key={statusOption}
                        type="button"
                        className="quote-status-chip-btn"
                        data-status={statusOption}
                        data-active={quote.status === statusOption}
                        onClick={() => onChangeQuoteStatus(quote, statusOption)}
                      >
                        {statusOption}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="quote-card-footer">
                <div className="quote-card-actions">
                  {canConvert && (
                    <Button
                      type="button"
                      size="sm"
                      className="convert-trip-btn"
                      onClick={() => onAcceptQuote(quote)}
                    >
                      <span>Convert to Trip</span>
                      <span className="convert-trip-arrows" aria-hidden="true">
                        <span>&gt;</span>
                        <span>&gt;</span>
                        <span>&gt;</span>
                      </span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onEditQuote(quote)}
                  >
                    <Pencil size={13} /> Edit
                  </Button>
                  {onPrintQuote && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Print quote ${quote.id} from details`}
                      title={`Print quote ${quote.id}`}
                      onClick={() => onPrintQuote(quote)}
                    >
                      <Printer size={13} /> Print
                    </Button>
                  )}
                  {onShareQuoteWhatsApp && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="icon-action-whatsapp"
                      aria-label={`Share quote ${quote.id} on WhatsApp`}
                      title={`Share ${quote.id} on WhatsApp`}
                      onClick={() => onShareQuoteWhatsApp(quote)}
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="icon-action-btn icon-action-delete"
                    aria-label={`Delete quote ${quote.id} from details`}
                    title={`Delete quote ${quote.id}`}
                    onClick={() => onDeleteQuote(quote)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </article>
      );
    };

    return (
      <div className="journey-panel" aria-label={`Quotes for ${journey.customerName}`}>
        <div className="journey-panel-head">
          <div>
            <span className="eyebrow">Step 2 · Quotes &amp; Proposals</span>
            <h2>
              Quotes for {journey.customerName} ({journey.quotes.length})
            </h2>
          </div>
          <Button
            type="button"
            className="button-hero"
            onClick={() => onNewQuoteForCustomer(journey)}
          >
            <Plus size={14} />{" "}
            {hasOpenLead || journey.leads.length === 0 ? "New Quote" : "New Trip Quote"}
          </Button>
        </div>

        {journey.quotes.length > 0 && (
          <div className="metric-strip metric-strip-quiet">
            <div className="metric-item">
              <span className="metric-label">Trip Batches</span>
              <strong className="metric-value">
                {String(quoteBatches.length).padStart(2, "0")}
              </strong>
            </div>
            <div className="metric-item">
              <span className="metric-label">Total Quotes</span>
              <strong className="metric-value">
                {String(journey.quotes.length).padStart(2, "0")}
              </strong>
            </div>
            <div className="metric-item">
              <span className="metric-label">Total Quoted</span>
              <strong className="metric-value">{formatCurrency(journey.totalQuotedValue)}</strong>
            </div>
            <div className="metric-item">
              <span className="metric-label">Estimated Margin</span>
              <strong className="metric-value">{formatCurrency(totalMargin)}</strong>
            </div>
          </div>
        )}

        {quoteBatches.length > 1 && (
          <div className="journey-batch-switcher" role="group" aria-label="Filter trip batches">
            <div className="journey-batch-switcher-head">
              <span className="journey-batch-switcher-title">
                <Layers size={14} /> {quoteBatches.length} Trip Batches
              </span>
              {activeBatchFilter === "all" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="journey-batch-toggle-all"
                  onClick={handleToggleAllBatches}
                >
                  {allBatchesExpanded ? (
                    <>
                      Collapse All <ChevronUp size={13} />
                    </>
                  ) : (
                    <>
                      Expand All <ChevronDown size={13} />
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="journey-batch-switcher-grid">
              <button
                type="button"
                className="journey-batch-switch-card"
                data-all="true"
                data-active={activeBatchFilter === "all"}
                onClick={() => setSelectedBatchFilter("all")}
              >
                <div className="journey-batch-switch-top">
                  <span className="journey-batch-switch-num">All Batches</span>
                  <span className="journey-batch-switch-count">{quoteBatches.length}</span>
                </div>
                <strong className="journey-batch-switch-dest">
                  All {quoteBatches.length} trips
                </strong>
                <span className="journey-batch-switch-meta">
                  {journey.quotes.length} total quotes
                </span>
              </button>

              {quoteBatches.map((batch) => (
                <button
                  key={batch.id}
                  type="button"
                  className="journey-batch-switch-card"
                  data-active={activeBatchFilter === batch.id}
                  data-status={batch.status}
                  data-ended={batch.isEnded}
                  onClick={() => setSelectedBatchFilter(batch.id)}
                >
                  <div className="journey-batch-switch-top">
                    <span className="journey-batch-switch-num">Batch #{batch.batchNumber}</span>
                    <span className="journey-batch-status" data-status={batch.status}>
                      {batch.status}
                    </span>
                  </div>
                  <strong className="journey-batch-switch-dest">{batch.destination}</strong>
                  <span className="journey-batch-switch-meta">
                    {batch.quotes.length} quote{batch.quotes.length === 1 ? "" : "s"}
                    {batch.travelDate !== "TBD" ? ` · ${batch.travelDate}` : ""}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {journey.quotes.length === 0 ? (
          <div className="journey-empty-card">
            <p className="muted-copy">
              No quotes have been created for {journey.customerName} yet.
            </p>
            <Button
              type="button"
              className="button-hero"
              onClick={() => onNewQuoteForCustomer(journey)}
            >
              <Plus size={14} /> Create Quote for {journey.customerName}
            </Button>
          </div>
        ) : (
          <div className="journey-batches-stack">
            {visibleBatches.map((batch) => {
              const expanded = isBatchExpanded(batch, quoteBatches.length);
              const finalizedBooking = batch.bookings[0];

              return (
                <section
                  key={batch.id}
                  className="journey-batch-card"
                  data-status={batch.status}
                  data-ended={batch.isEnded}
                  data-expanded={expanded}
                  aria-label={`Trip Batch #${batch.batchNumber} · ${batch.destination}`}
                >
                  <header className="journey-batch-head">
                    <div className="journey-batch-head-main">
                      <span
                        className="journey-batch-num-box"
                        data-status={batch.status}
                        aria-hidden="true"
                      >
                        #{batch.batchNumber}
                      </span>
                      <div className="journey-batch-title-wrap">
                        <div className="journey-batch-badges">
                          <span className="journey-batch-pill">
                            <Layers size={12} /> Batch #{batch.batchNumber}
                            {quoteBatches.length > 1 ? ` of ${quoteBatches.length}` : ""}
                          </span>
                          {batch.lead && <span className="booking-code">{batch.lead.id}</span>}
                          <span className="journey-batch-status" data-status={batch.status}>
                            {batch.status}
                          </span>
                        </div>
                        <div className="journey-batch-heading">
                          <strong>{batch.title}</strong>
                          <span className="journey-batch-count-chip">
                            {batch.quotes.length} quote{batch.quotes.length === 1 ? "" : "s"}
                          </span>
                          <span className="muted-copy">
                            {batch.acceptedQuote
                              ? `Final: ${batch.acceptedQuote.id}${
                                  finalizedBooking ? ` → ${finalizedBooking.id}` : ""
                                }`
                              : "Pending selection"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="journey-batch-actions">
                      {batch.lead &&
                        batch.lead.status !== "Won" &&
                        batch.lead.status !== "Lost" &&
                        onAddQuoteToBatch && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onAddQuoteToBatch(batch.lead!)}
                          >
                            <Plus size={12} /> Add Quote
                          </Button>
                        )}
                      {quoteBatches.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="journey-batch-toggle-btn"
                          aria-expanded={expanded}
                          onClick={() => toggleBatchExpand(batch, quoteBatches.length)}
                        >
                          {expanded ? (
                            <>
                              Hide <ChevronUp size={14} />
                            </>
                          ) : (
                            <>
                              Show {batch.quotes.length} <ChevronDown size={14} />
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </header>

                  {expanded && (
                    <div className="journey-batch-body">
                      <div className="journey-quote-cards-grid">
                        {batch.quotes.map((quote, index) =>
                          renderQuoteCard(quote, index, batch.quotes.length, batch),
                        )}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (step === "client") {
    const customer = journey.customer;
    const stats = customer ? countCustomerDocuments(customer) : { memberCount: 0, docCount: 0 };
    const fallbackInitials =
      journey.customerName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("") || "CL";
    const requiredDocs = customer?.requiredDocs ?? [];
    const members = customer?.members ?? [];
    const uploadedDocLabels = new Set(
      members.flatMap((member) => [
        ...member.documents.map((doc) => (doc.label || doc.type).trim().toLowerCase()),
        ...(member.passportNumber ? ["passport"] : []),
        ...(member.aadharNumber ? ["aadhar"] : []),
        ...(member.panNumber ? ["pan", "pan card"] : []),
      ]),
    );

    return (
      <div className="journey-panel" aria-label={`Client details for ${journey.customerName}`}>
        <div className="journey-panel-head">
          <div>
            <span className="eyebrow">Step 3 · Client Profile &amp; Traveller Vault</span>
            <h2>
              Client Details · {journey.customerName}
              {customer ? ` (${customer.id})` : ""}
            </h2>
          </div>
          <div className="journey-record-actions">
            <Button type="button" variant="outline" onClick={() => onBookForCustomer(journey)}>
              <Plus size={14} /> Book a Trip
            </Button>
            {customer ? (
              <Button
                type="button"
                className="button-hero"
                onClick={() => onEditCustomerVault(customer)}
              >
                <Pencil size={14} /> Edit Profile &amp; Docs
              </Button>
            ) : (
              <Button
                type="button"
                className="button-hero"
                onClick={() => onCreateCustomerVault(journey)}
              >
                <UserPlus size={14} /> Create Client Profile &amp; Docs
              </Button>
            )}
          </div>
        </div>

        {!customer ? (
          <div className="client-hero-card client-hero-unlinked">
            <div className="client-hero-top">
              <div className="client-hero-identity">
                <div className="client-hero-avatar" aria-hidden="true">
                  {fallbackInitials}
                </div>
                <div className="client-hero-copy">
                  <div className="client-hero-title-row">
                    <h3>{journey.customerName}</h3>
                    <span className="client-status-pill is-pending">Vault Pending</span>
                  </div>
                  <div className="client-hero-pills">
                    {journey.phone && (
                      <span className="client-info-chip">
                        <Phone size={12} /> {journey.phone}
                      </span>
                    )}
                    {journey.email && (
                      <span className="client-info-chip">
                        <Mail size={12} /> {journey.email}
                      </span>
                    )}
                    {journey.city && (
                      <span className="client-info-chip">
                        <MapPin size={12} /> {journey.city}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <Button
                type="button"
                className="button-hero"
                onClick={() => onCreateCustomerVault(journey)}
              >
                <UserPlus size={14} /> Create Client Profile
              </Button>
            </div>
            <p className="muted-copy client-unlinked-note">
              Contact details are synced from the enquiry. Save the profile to store family members,
              passport/ID documents, and reuse across bookings.
            </p>
          </div>
        ) : (
          <div className="client-vault-layout">
            <article className="client-hero-card">
              <div className="client-hero-top">
                <div className="client-hero-identity">
                  <div className="client-hero-avatar" aria-hidden="true">
                    {customer.initials || fallbackInitials}
                  </div>
                  <div className="client-hero-copy">
                    <div className="client-hero-title-row">
                      <h3>{customer.name}</h3>
                      <span className="booking-code">{customer.id}</span>
                      {customer.nationality && (
                        <span className="client-status-pill">
                          <Globe2 size={11} /> {customer.nationality}
                        </span>
                      )}
                    </div>
                    <div className="client-hero-pills">
                      <span className="client-info-chip">
                        <Phone size={12} /> {customer.phone || "No phone"}
                      </span>
                      {customer.email && (
                        <span className="client-info-chip">
                          <Mail size={12} /> {customer.email}
                        </span>
                      )}
                      {customer.city && (
                        <span className="client-info-chip">
                          <MapPin size={12} /> {customer.city}
                        </span>
                      )}
                      {customer.dob && (
                        <span className="client-info-chip">
                          <CalendarDays size={12} /> DOB: {customer.dob}
                        </span>
                      )}
                      {customer.emergencyContact && (
                        <span className="client-info-chip">
                          <ShieldCheck size={12} /> Emergency: {customer.emergencyContact}
                        </span>
                      )}
                      {customer.address && (
                        <span className="client-info-chip">
                          <MapPin size={12} /> {customer.address}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="client-hero-kpis">
                <div className="client-kpi-tile">
                  <span className="client-kpi-icon" data-tone="indigo" aria-hidden="true">
                    <Plane size={15} />
                  </span>
                  <div>
                    <span className="price-caption">Trips Completed</span>
                    <strong>{customer.trips} trips</strong>
                  </div>
                </div>
                <div className="client-kpi-tile">
                  <span className="client-kpi-icon" data-tone="emerald" aria-hidden="true">
                    <Wallet size={15} />
                  </span>
                  <div>
                    <span className="price-caption">Lifetime Value</span>
                    <strong>{formatCurrency(customer.spent)}</strong>
                  </div>
                </div>
                <div className="client-kpi-tile">
                  <span className="client-kpi-icon" data-tone="amber" aria-hidden="true">
                    <CalendarClock size={15} />
                  </span>
                  <div>
                    <span className="price-caption">Next Departure</span>
                    <strong>{customer.nextTrip || "—"}</strong>
                  </div>
                </div>
                <div className="client-kpi-tile">
                  <span className="client-kpi-icon" data-tone="sky" aria-hidden="true">
                    <BadgeCheck size={15} />
                  </span>
                  <div>
                    <span className="price-caption">Vault Ready</span>
                    <strong>
                      {stats.memberCount} members · {stats.docCount} docs
                    </strong>
                  </div>
                </div>
              </div>
            </article>

            <div className="client-bento-grid">
              <section className="client-section-card" aria-label="Required documents">
                <div className="client-section-head">
                  <div className="client-section-title">
                    <span className="client-section-icon" aria-hidden="true">
                      <FileCheck2 size={15} />
                    </span>
                    <div>
                      <h4>Required Documents</h4>
                      <p className="muted-copy">Checklist for visa &amp; booking readiness</p>
                    </div>
                  </div>
                  <span className="leads-kanban-col-count">{requiredDocs.length}</span>
                </div>

                {requiredDocs.length === 0 ? (
                  <p className="muted-copy">No required documents configured yet.</p>
                ) : (
                  <div className="client-req-docs-list">
                    {requiredDocs.map((docName) => {
                      const isReady = uploadedDocLabels.has(docName.trim().toLowerCase());
                      return (
                        <div key={docName} className="client-req-doc-chip" data-ready={isReady}>
                          <span className="client-req-doc-check" aria-hidden="true">
                            <Check size={12} />
                          </span>
                          <span>{docName}</span>
                          <span className="client-req-doc-state">
                            {isReady ? "On file" : "Required"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="client-section-card" aria-label="Traveller members">
                <div className="client-section-head">
                  <div className="client-section-title">
                    <span className="client-section-icon" aria-hidden="true">
                      <Users size={15} />
                    </span>
                    <div>
                      <h4>Traveller Members</h4>
                      <p className="muted-copy">Passengers &amp; uploaded identity cards</p>
                    </div>
                  </div>
                  <span className="leads-kanban-col-count">{members.length}</span>
                </div>

                {members.length === 0 ? (
                  <p className="muted-copy">No traveller members added yet.</p>
                ) : (
                  <div className="client-members-grid">
                    {members.map((member) => {
                      const memberInitials =
                        member.name
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0]?.toUpperCase() ?? "")
                          .join("") || "TM";
                      return (
                        <div className="client-member-card" key={member.id}>
                          <div className="client-member-top">
                            <div className="client-member-ident">
                              <span className="client-member-avatar" aria-hidden="true">
                                {memberInitials}
                              </span>
                              <div>
                                <strong>{member.name}</strong>
                                <span className="client-member-relation">{member.relation}</span>
                              </div>
                            </div>
                            <span className="client-member-doc-badge">
                              {member.documents.length} docs
                            </span>
                          </div>

                          {(member.passportNumber || member.aadharNumber || member.panNumber) && (
                            <div className="client-member-id-pills">
                              {member.passportNumber && (
                                <span className="client-id-pill">
                                  Passport: {member.passportNumber}
                                </span>
                              )}
                              {member.aadharNumber && (
                                <span className="client-id-pill">
                                  Aadhar: {member.aadharNumber}
                                </span>
                              )}
                              {member.panNumber && (
                                <span className="client-id-pill">PAN: {member.panNumber}</span>
                              )}
                            </div>
                          )}

                          {member.documents.length > 0 && (
                            <div className="journey-doc-chips">
                              {member.documents.map((doc) => (
                                <button
                                  key={doc.id}
                                  type="button"
                                  className="doc-count-chip"
                                  onClick={() => onPreviewDocument(doc, member.name)}
                                >
                                  <Eye size={12} /> {doc.label || doc.type}
                                  {doc.number ? ` · ${doc.number}` : ""}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    );
  }

  // step === "booking"
  return (
    <div className="journey-panel" aria-label={`Bookings for ${journey.customerName}`}>
      <div className="journey-panel-head">
        <div>
          <span className="eyebrow">Step 4 · Reservations &amp; Payments</span>
          <h2>
            Bookings for {journey.customerName} ({journey.bookings.length})
          </h2>
        </div>
        <Button type="button" className="button-hero" onClick={() => onBookForCustomer(journey)}>
          <Plus size={14} /> Book a Trip
        </Button>
      </div>

      {journey.bookings.length > 0 && (
        <div className="metric-strip metric-strip-quiet">
          <div className="metric-item">
            <span className="metric-label">Total Bookings</span>
            <strong className="metric-value">
              {String(journey.bookings.length).padStart(2, "0")}
            </strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">Contract Value</span>
            <strong className="metric-value">{formatCurrency(journey.totalBookedValue)}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">Paid</span>
            <strong className="metric-value">{formatCurrency(journey.totalPaid)}</strong>
          </div>
          <div className="metric-item">
            <span className="metric-label">Balance Due</span>
            <strong className="metric-value">{formatCurrency(journey.totalBalance)}</strong>
          </div>
        </div>
      )}

      {journey.bookings.length === 0 ? (
        <div className="journey-empty-card">
          <p className="muted-copy">No bookings confirmed for {journey.customerName} yet.</p>
          <Button type="button" className="button-hero" onClick={() => onBookForCustomer(journey)}>
            <Plus size={14} /> Book a Trip for {journey.customerName}
          </Button>
        </div>
      ) : (
        <div className="journey-quote-cards-grid">
          {journey.bookings.map((booking, index) => {
            const cardKey = `booking-${booking.id}`;
            const remaining = Math.max(booking.amount - booking.paid, 0);
            const bookingPayments = paymentsForBooking(journey.payments, booking.id);
            const docsProgress = getBookingDocsProgress(booking, journey.customer ?? undefined);
            const linkedQuote = booking.quoteId
              ? journey.quotes.find((q) => q.id === booking.quoteId)
              : undefined;
            const isFlipped = Boolean(flippedCardIds[cardKey]);
            const isFrontPinned = Boolean(frontPinnedCardIds[cardKey]);
            const canRecordPay = booking.status !== "Closed" && remaining > 0;

            return (
              <article
                className={`quote-flip-card booking-flip-card${isFlipped ? " is-flipped" : ""}${isFrontPinned ? " is-front-pinned" : ""}`}
                key={booking.id}
                aria-label={`Booking ${booking.id}`}
                onMouseLeave={() => clearCardFrontPin(cardKey)}
              >
                <div className="quote-flip-inner">
                  <div className="quote-flip-face quote-flip-front">
                    <div className="quote-card-top">
                      <div className="quote-card-badges">
                        <span className="quote-card-index">
                          #{index + 1} of {journey.bookings.length}
                        </span>
                        <span className="booking-code">{booking.id}</span>
                        {renderStatusPill(booking.status)}
                        {(() => {
                          const bookingBatch = batchByBookingId.get(booking.id);
                          if (!bookingBatch || journey.batches.length <= 1) return null;
                          return (
                            <span className="journey-batch-pill">
                              Batch #{bookingBatch.batchNumber}
                            </span>
                          );
                        })()}
                      </div>
                      <button
                        type="button"
                        className="quote-flip-toggle"
                        aria-label={`Flip booking ${booking.id}`}
                        title="Flip card for breakdown"
                        onClick={() => flipCardToBack(cardKey)}
                      >
                        <RotateCw size={13} />
                        <span>Flip</span>
                      </button>
                    </div>

                    <div className="quote-card-hero">
                      <h3 className="quote-card-title">
                        {linkedQuote?.tripTitle || booking.destination}
                      </h3>
                      <div className="quote-card-meta-chips">
                        <span>
                          <MapPin size={12} /> {booking.destination}
                        </span>
                        <span>
                          <CalendarDays size={12} /> {booking.travelDate}
                        </span>
                        <span>
                          <Users size={12} /> {booking.travellers} pax
                        </span>
                        <span>
                          <FileText size={12} /> Docs {docsProgress.readyMembers}/
                          {docsProgress.expectedTravellers}
                        </span>
                      </div>
                    </div>

                    <div className="quote-card-price-panel">
                      <div>
                        <span className="price-caption">Contract Value</span>
                        <strong className="quote-card-price">
                          {formatCurrency(booking.amount)}
                        </strong>
                      </div>
                      <div className="quote-card-margin-box">
                        <span className="price-caption">Paid / Balance</span>
                        <strong>
                          {formatCurrency(booking.paid)} ·{" "}
                          <span className={remaining > 0 ? "is-negative" : "is-positive"}>
                            {remaining > 0 ? `${formatCurrency(remaining)} due` : "Settled"}
                          </span>
                        </strong>
                      </div>
                    </div>

                    <div className="quote-card-footer">
                      <div className="quote-card-actions">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenBookingVault(booking)}
                        >
                          <FileText size={13} /> Docs &amp; Pax
                        </Button>
                        {onPrintBooking && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Print booking ${booking.id}`}
                            onClick={() => onPrintBooking(booking)}
                          >
                            <Printer size={13} /> Print
                          </Button>
                        )}
                        {canRecordPay && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenPayment(booking)}
                          >
                            <HandCoins size={13} /> Record Pay
                          </Button>
                        )}
                        <Button
                          type="button"
                          className="button-hero"
                          size="sm"
                          onClick={() => onEditBooking(booking)}
                        >
                          <Pencil size={13} /> Edit Booking
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="icon-action-btn icon-action-delete"
                          aria-label={`Delete booking ${booking.id}`}
                          title={`Delete booking ${booking.id}`}
                          onClick={() => onDeleteBooking(booking)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                      <span className="quote-flip-hint">Hover to flip details</span>
                    </div>
                  </div>

                  <div className="quote-flip-face quote-flip-back">
                    <div className="quote-card-top">
                      <div className="quote-card-badges">
                        <span className="eyebrow">Booking Details · {booking.id}</span>
                        {renderStatusPill(booking.status)}
                      </div>
                      <button
                        type="button"
                        className="quote-flip-toggle"
                        aria-label={`Show front of booking ${booking.id}`}
                        title="Flip to front"
                        onClick={() => flipCardToFront(cardKey)}
                      >
                        <RotateCw size={13} />
                        <span>Front</span>
                      </button>
                    </div>

                    <div className="quote-back-details">
                      <div className="quote-back-item">
                        <span className="price-caption">Customer</span>
                        <strong>{booking.customer}</strong>
                      </div>
                      <div className="quote-back-item">
                        <span className="price-caption">Linked Records</span>
                        <strong>
                          {[booking.leadId, booking.quoteId].filter(Boolean).join(" · ") ||
                            "Direct booking"}
                        </strong>
                      </div>
                      {booking.vendorPricing && (
                        <div className="quote-back-item">
                          <span className="price-caption">Vendor &amp; Company Commission</span>
                          <strong>
                            {booking.vendorPricing.vendorCompany || booking.vendorPricing.vendorName}{" "}
                            · Cost{" "}
                            {formatVendorCurrency(
                              booking.vendorPricing.totalVendorCostLocal,
                              booking.vendorPricing.currency,
                            )}{" "}
                            ({formatCurrency(booking.vendorPricing.totalVendorCostInr, "INR")}) · Comm{" "}
                            {formatCurrency(booking.vendorPricing.commissionInr, "INR")}
                          </strong>
                        </div>
                      )}
                    </div>

                    <div className="booking-back-payments">
                      <span className="price-caption">
                        Recorded Payments ({bookingPayments.length})
                      </span>
                      {bookingPayments.length === 0 ? (
                        <p className="muted-copy booking-back-empty">No payments recorded yet.</p>
                      ) : (
                        <div className="booking-back-payments-list">
                          {bookingPayments.map((payment) => (
                            <div className="booking-back-payment-row" key={payment.id}>
                              <span className="booking-back-payment-meta">
                                <strong>{payment.id}</strong> · {payment.paidAt} · {payment.method}{" "}
                                ·{" "}
                                {payment.accountId
                                  ? (accountNameById[payment.accountId] ?? "Account")
                                  : "Unlinked"}
                                {payment.note ? ` · ${payment.note}` : ""}
                              </span>
                              <span className="journey-payment-right">
                                <strong>{formatCurrency(payment.amount)}</strong>
                                {booking.status !== "Closed" && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="row-action"
                                    onClick={() => onOpenPayment(booking, payment)}
                                  >
                                    <Pencil size={12} /> Edit
                                  </Button>
                                )}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="quote-card-footer">
                      <div className="quote-card-actions">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenBookingVault(booking)}
                        >
                          <FileText size={13} /> Docs &amp; Pax
                        </Button>
                        {onPrintBooking && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Print booking ${booking.id}`}
                            onClick={() => onPrintBooking(booking)}
                          >
                            <Printer size={13} /> Print
                          </Button>
                        )}
                        {canRecordPay && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenPayment(booking)}
                          >
                            <HandCoins size={13} /> Record Pay
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onEditBooking(booking)}
                        >
                          <Pencil size={13} /> Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="icon-action-btn icon-action-delete"
                          aria-label={`Delete booking ${booking.id} from details`}
                          title={`Delete booking ${booking.id}`}
                          onClick={() => onDeleteBooking(booking)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
