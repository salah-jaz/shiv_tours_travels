import {
  Check,
  ChevronDown,
  ChevronUp,
  Globe2,
  Send,
  Sparkles,
  User,
  WalletCards,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import type { Customer, Lead, QuoteStatus, TravelPackage } from "@/lib/travel-data";
import { formatCurrency, packagePriceMultiplier, packageUnitCost } from "@/lib/travel-finance";

export type NewPackageQuotePayload = {
  packageId?: string;
  leadId?: string;
  customerName: string;
  email: string;
  phone: string;
  destination: string;
  tripTitle: string;
  travelDate: string;
  travellers: number;
  sellingPrice: number;
  costTotal: number;
  notes: string;
  status: QuoteStatus;
};

export type TripBuilderPrefill = {
  leadId?: string;
  packageId?: string;
  customerName?: string;
  email?: string;
  phone?: string;
  destination?: string;
  tripTitle?: string;
  travelDate?: string;
  travellers?: number;
  sellingPrice?: number;
};

type NewQuoteFormProps = {
  packages: TravelPackage[];
  customers: Customer[];
  leads: Lead[];
  destinationSuggestions: string[];
  defaultTravelDate: string;
  initialPackageId?: string | undefined;
  initialLeadId?: string | undefined;
  initialTravelDate?: string | undefined;
  onSaveQuote: (payload: NewPackageQuotePayload) => void;
  onOpenTripBuilder: (prefill?: TripBuilderPrefill) => void;
  onNotify: (message: string) => void;
  onCancel: () => void;
};

/** Dual-path quote creator: quote an existing package directly or jump to Custom Trip Builder. */
export function NewQuoteForm({
  packages,
  customers,
  leads,
  destinationSuggestions,
  defaultTravelDate,
  initialPackageId,
  initialLeadId,
  initialTravelDate,
  onSaveQuote,
  onOpenTripBuilder,
  onNotify,
  onCancel,
}: NewQuoteFormProps) {
  const orderedPackages = [
    ...packages.filter((item) => item.status === "Published"),
    ...packages.filter((item) => item.status !== "Published"),
  ];

  const initialLead = initialLeadId ? leads.find((item) => item.id === initialLeadId) : undefined;

  const resolvedInitialPackageId = initialPackageId || initialLead?.packageId || "";
  const initialPackage = resolvedInitialPackageId
    ? packages.find((item) => item.id === resolvedInitialPackageId)
    : undefined;
  const initialPax = initialLead ? Math.max(1, initialLead.travellers || 1) : 1;
  const initialPkgMultiplier = initialPackage
    ? packagePriceMultiplier(initialPackage.pricingBasis, initialPax)
    : 1;

  const [packageId, setPackageId] = useState(initialPackage?.id ?? "");
  const [leadId, setLeadId] = useState(initialLead?.id ?? "");
  const [customerName, setCustomerName] = useState(initialLead?.name ?? "");
  const [email, setEmail] = useState(initialLead?.email ?? "");
  const [phone, setPhone] = useState(initialLead?.phone ?? "");
  const [destination, setDestination] = useState(
    initialPackage?.country ?? initialLead?.destination ?? "",
  );
  const [tripTitle, setTripTitle] = useState(
    initialPackage?.title ?? (initialLead?.destination ? `Trip to ${initialLead.destination}` : ""),
  );
  const [travelDate, setTravelDate] = useState(initialTravelDate || defaultTravelDate);
  const [travellers, setTravellers] = useState(String(initialPax));
  const [sellingPrice, setSellingPrice] = useState(
    initialPackage
      ? String(initialPackage.price * initialPkgMultiplier)
      : initialLead && initialLead.budget > 0
        ? String(initialLead.budget)
        : "",
  );
  const [costTotal, setCostTotal] = useState(
    initialPackage ? String(packageUnitCost(initialPackage) * initialPkgMultiplier) : "0",
  );
  const [notes, setNotes] = useState(initialLead?.notes ?? "");
  const [showContactFields, setShowContactFields] = useState(() =>
    Boolean(initialLead && (initialLead.email?.trim() || initialLead.phone?.trim())),
  );

  const activePackage = packageId ? packages.find((item) => item.id === packageId) : undefined;
  const paxCount = Math.max(1, Number(travellers) || 1);
  const numericSell = Math.max(0, Number(sellingPrice) || 0);
  const numericCost = Math.max(0, Number(costTotal) || 0);
  const estimatedMargin = numericSell - numericCost;
  const marginPct = numericSell > 0 ? Math.round((estimatedMargin / numericSell) * 100) : 0;
  const costSharePct =
    numericSell > 0 ? Math.max(0, Math.min(100, Math.round((numericCost / numericSell) * 100))) : 0;

  const openLeads = leads.filter(
    (lead) => lead.status !== "Won" && lead.status !== "Lost" && !lead.quoteId,
  );

  const selectPackage = (pkg: TravelPackage) => {
    const multiplier = packagePriceMultiplier(pkg.pricingBasis, paxCount);
    const unitCost = packageUnitCost(pkg);
    setPackageId(pkg.id);
    setDestination(pkg.country);
    setTripTitle(pkg.title);
    setSellingPrice(String(pkg.price * multiplier));
    setCostTotal(String(unitCost * multiplier));
  };

  const handleTravellersChange = (nextRaw: string) => {
    setTravellers(nextRaw);
    if (!activePackage) return;
    const nextPax = Math.max(1, Number(nextRaw) || 1);
    const multiplier = packagePriceMultiplier(activePackage.pricingBasis, nextPax);
    const unitCost = packageUnitCost(activePackage);
    setSellingPrice(String(activePackage.price * multiplier));
    setCostTotal(String(unitCost * multiplier));
  };

  const selectCustomer = (customer: Customer) => {
    setCustomerName(customer.name);
    setEmail(customer.email);
    setPhone(customer.phone);
    setLeadId("");
  };

  const selectOpenLead = (lead: Lead) => {
    setLeadId(lead.id);
    setCustomerName(lead.name);
    setEmail(lead.email);
    setPhone(lead.phone);
    setTravellers(String(Math.max(1, lead.travellers || 1)));
    if (lead.packageId) {
      const linkedPkg = packages.find((item) => item.id === lead.packageId);
      if (linkedPkg) {
        const multiplier = packagePriceMultiplier(
          linkedPkg.pricingBasis,
          Math.max(1, lead.travellers || 1),
        );
        setPackageId(linkedPkg.id);
        setDestination(linkedPkg.country);
        setTripTitle(linkedPkg.title);
        setSellingPrice(String(linkedPkg.price * multiplier));
        setCostTotal(String(packageUnitCost(linkedPkg) * multiplier));
        return;
      }
    }
    if (!packageId && lead.destination) {
      setDestination(lead.destination);
      if (!tripTitle) setTripTitle(`Trip to ${lead.destination}`);
    }
    if (!sellingPrice && lead.budget > 0) {
      setSellingPrice(String(lead.budget));
    }
  };

  const submitQuote = (status: QuoteStatus) => {
    const cleanName = customerName.trim();
    const cleanDestination = destination.trim();
    if (!cleanName || !cleanDestination) {
      onNotify("Client name and destination are required");
      return;
    }
    onSaveQuote({
      ...(packageId ? { packageId } : {}),
      ...(leadId ? { leadId } : {}),
      customerName: cleanName,
      email: email.trim(),
      phone: phone.trim(),
      destination: cleanDestination,
      tripTitle: tripTitle.trim() || `Trip to ${cleanDestination}`,
      travelDate,
      travellers: paxCount,
      sellingPrice: numericSell,
      costTotal: numericCost,
      notes: notes.trim(),
      status,
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuote("Sent");
  };

  const buildTripBuilderPrefill = (): TripBuilderPrefill => ({
    ...(leadId ? { leadId } : {}),
    ...(packageId ? { packageId } : {}),
    ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
    ...(email.trim() ? { email: email.trim() } : {}),
    ...(phone.trim() ? { phone: phone.trim() } : {}),
    ...(destination.trim() ? { destination: destination.trim() } : {}),
    ...(tripTitle.trim() ? { tripTitle: tripTitle.trim() } : {}),
    ...(travelDate ? { travelDate } : {}),
    travellers: paxCount,
    ...(sellingPrice ? { sellingPrice: numericSell } : {}),
  });

  return (
    <form className="modal-form-grid lead-adv-form quote-adv-form" onSubmit={handleSubmit}>
      <div className="lead-form-summary" aria-label="Quote proposal preview">
        <div className="lead-form-summary-main">
          <span className="lead-summary-kicker">
            {initialLead
              ? `Quotation for ${initialLead.id} · ${initialLead.name}`
              : activePackage
                ? `Package Quote · ${activePackage.id}`
                : "New Proposal Brief"}
          </span>
          <strong className="lead-summary-title">
            {tripTitle.trim() ||
              (destination.trim() ? `Trip to ${destination.trim()}` : "Select package or route")}
          </strong>
          <span className="lead-summary-meta">
            {customerName.trim() || "Client TBD"} · {destination.trim() || "Destination TBD"} ·{" "}
            {paxCount} traveller{paxCount === 1 ? "" : "s"}
            {travelDate ? ` · ${travelDate}` : ""}
          </span>
        </div>
        <div className="lead-form-summary-badges">
          {numericSell > 0 && (
            <span className="quotes-margin-pct">
              {marginPct}% margin ({formatCurrency(estimatedMargin)})
            </span>
          )}
          <div className="lead-summary-budget">
            <span>Selling Price</span>
            <strong>{numericSell > 0 ? formatCurrency(numericSell) : "₹0"}</strong>
          </div>
        </div>
      </div>

      {initialLead && (
        <div className="pipeline-context quote-lead-notice" role="status">
          <span>
            Quotation for{" "}
            <strong>
              {initialLead.id} · {initialLead.name}
            </strong>
          </span>
          <span>Lead moves to In progress after quote creation</span>
        </div>
      )}

      <div className="wizard-steps quote-mode-switch" role="group" aria-label="Quote creation mode">
        <button type="button" className="wizard-step" data-active="true">
          <span className="wizard-step-num">
            <Globe2 size={13} />
          </span>
          <span>From Package</span>
        </button>
        <button
          type="button"
          className="wizard-step"
          data-active="false"
          onClick={() => onOpenTripBuilder(initialLead ? buildTripBuilderPrefill() : undefined)}
        >
          <span className="wizard-step-num">
            <Sparkles size={13} />
          </span>
          <span>Custom Trip Builder</span>
        </button>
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
                    <Globe2 size={13} /> Existing Package
                  </span>
                  <p className="lead-section-sub">Pick a pre-priced tour or customize below</p>
                </div>
              </div>
              {activePackage && (
                <span className="lead-pax-pill">{activePackage.nights}N selected</span>
              )}
            </div>

            {orderedPackages.length > 0 ? (
              <div className="wizard-package-grid quote-package-grid">
                {orderedPackages.map((pkg) => {
                  const basisLabel =
                    pkg.pricingBasis === "Per Group"
                      ? "group"
                      : pkg.pricingBasis === "Per Couple"
                        ? "couple"
                        : "person";
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      className="wizard-package"
                      data-active={packageId === pkg.id}
                      onClick={() => selectPackage(pkg)}
                    >
                      <img src={pkg.image} alt="" />
                      <span>
                        <strong>{pkg.title}</strong>
                        <span className="person-subline">
                          {pkg.country} · {pkg.nights}N · {pkg.status}
                        </span>
                        <span className="wizard-package-price">
                          {formatCurrency(pkg.price)} / {basisLabel}
                        </span>
                      </span>
                      {packageId === pkg.id && (
                        <span className="wizard-package-check" aria-hidden="true">
                          <Check size={12} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                No packages in catalogue yet. Switch to Custom Trip Builder or enter details below.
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
                    <User size={13} /> Client &amp; Trip Details
                  </span>
                  <p className="lead-section-sub">Quick pick client or fill trip details</p>
                </div>
              </div>
              <button
                type="button"
                className="lead-drawer-toggle"
                aria-expanded={showContactFields}
                onClick={() => setShowContactFields((prev) => !prev)}
              >
                <span>{showContactFields ? "Hide contact" : "+ Email & Phone"}</span>
                {showContactFields ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {(customers.length > 0 || openLeads.length > 0) && (
              <div className="lead-subpanel">
                <span className="lead-subpanel-label">Quick Pick Client or Open Lead</span>
                <div className="quick-clients">
                  {customers.slice(0, 5).map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      className="quick-client-chip"
                      data-active={customerName === customer.name && !leadId}
                      onClick={() => selectCustomer(customer)}
                    >
                      {customer.name}
                    </button>
                  ))}
                  {openLeads.slice(0, 4).map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      className="quick-client-chip"
                      data-active={leadId === lead.id}
                      onClick={() => selectOpenLead(lead)}
                    >
                      {lead.id} · {lead.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="lead-grid-2">
              <label className="field-label">
                Client Name
                <input
                  className="field-control"
                  required
                  value={customerName}
                  onChange={(event) => {
                    setCustomerName(event.target.value);
                    if (leadId && !initialLeadId) setLeadId("");
                  }}
                  placeholder="e.g. Mohamed"
                />
              </label>
              <label className="field-label">
                Destination
                <input
                  className="field-control"
                  list="package-destination-options"
                  required
                  value={destination}
                  onChange={(event) => {
                    setDestination(event.target.value);
                    if (packageId) setPackageId("");
                  }}
                  placeholder="Select or enter destination"
                />
                <datalist id="package-destination-options">
                  {destinationSuggestions.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </label>
              <label className="field-label">
                Trip Title
                <input
                  className="field-control"
                  value={tripTitle}
                  onChange={(event) => setTripTitle(event.target.value)}
                  placeholder="e.g. Bali Heritage Escape"
                />
              </label>
              <div className="lead-grid-2">
                <label className="field-label">
                  Travel Date
                  <input
                    className="field-control"
                    type="date"
                    value={travelDate}
                    onChange={(event) => setTravelDate(event.target.value)}
                  />
                </label>
                <label className="field-label">
                  Travellers
                  <input
                    className="field-control"
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={travellers}
                    onChange={(event) => handleTravellersChange(event.target.value)}
                  />
                </label>
              </div>
            </div>

            {showContactFields && (
              <div className="lead-subpanel lead-grid-2">
                <label className="field-label">
                  Client Email
                  <input
                    className="field-control"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="client@email.com"
                  />
                </label>
                <label className="field-label">
                  Client Phone
                  <input
                    className="field-control"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 ..."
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
                    <WalletCards size={13} /> Pricing &amp; Margin
                  </span>
                  <p className="lead-section-sub">Commercial breakdown &amp; notes</p>
                </div>
              </div>
            </div>

            <div className="lead-grid-2">
              <label className="field-label">
                Selling Price (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  value={sellingPrice}
                  onChange={(event) => setSellingPrice(event.target.value)}
                  placeholder="0"
                />
              </label>
              <label className="field-label">
                Cost Total (₹)
                <input
                  className="field-control"
                  type="number"
                  min={0}
                  required
                  value={costTotal}
                  onChange={(event) => setCostTotal(event.target.value)}
                />
              </label>
            </div>

            <div className="quote-margin-card" aria-label="Quote margin summary">
              <div className="quote-margin-row">
                <span>Selling</span>
                <strong>{formatCurrency(numericSell)}</strong>
              </div>
              <div className="quote-margin-row">
                <span>Cost</span>
                <strong>{formatCurrency(numericCost)}</strong>
              </div>
              <div className="quote-margin-row is-total">
                <span>Margin</span>
                <strong>
                  {formatCurrency(estimatedMargin)} ({marginPct}%)
                </strong>
              </div>
              <div className="quotes-cost-track" aria-hidden="true">
                <span style={{ width: `${costSharePct}%` }} />
              </div>
            </div>

            <label className="field-label">
              Notes
              <textarea
                className="field-control lead-notes-field"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional inclusions or quote notes"
              />
            </label>
          </section>
        </div>
      </div>

      <div className="modal-footer lead-form-footer">
        <Button
          variant="outline"
          type="button"
          onClick={() => onOpenTripBuilder(buildTripBuilderPrefill())}
        >
          <Sparkles size={14} /> Customize in Trip Builder
        </Button>
        <div className="lead-footer-actions">
          <Button variant="outline" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="secondary" type="button" onClick={() => submitQuote("Draft")}>
            Save Draft
          </Button>
          <Button className="button-hero" type="submit">
            <Send size={14} /> Send Quote
          </Button>
        </div>
      </div>
    </form>
  );
}
