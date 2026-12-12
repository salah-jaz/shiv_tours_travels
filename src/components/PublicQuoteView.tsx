import { CalendarDays, Check, Compass, MapPin, Minus, Printer, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PrintableQuoteSheet } from "@/components/PrintableQuoteSheet";
import { loadAgencySettings } from "@/lib/agency-settings";
import { preloadQuoteBrochureImages, schedulePrintAfterImages } from "@/lib/quote-print";
import { Button } from "@/components/ui/button";
import { fetchDeskSnapshot } from "@/lib/desk-api";
import {
  buildSharedQuoteData,
  decodeQuoteSharePayload,
  normalizePackagePoints,
  readSharedQuoteCache,
  type SharedQuoteData,
} from "@/lib/lead-utils";
import type { Quote, TravelPackage } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { formatItineraryTime, sortSlotsChronologically } from "@/lib/travel-itinerary";

type PublicQuoteViewProps = {
  quoteId: string;
  encodedPayload?: string | null;
};

export function PublicQuoteView({ quoteId, encodedPayload }: PublicQuoteViewProps) {
  const initialShared = decodeQuoteSharePayload(encodedPayload) ?? readSharedQuoteCache(quoteId);
  const [sharedData, setSharedData] = useState<SharedQuoteData | null>(initialShared);
  const [loading, setLoading] = useState(!initialShared);
  const [notFound, setNotFound] = useState(false);
  const cancelPrintRef = useRef<(() => void) | null>(null);
  const agencySettings = loadAgencySettings();
  const brandName = agencySettings.companyName.trim() || "Shiv Travels and Holidays";
  const brandLogo = agencySettings.logoDataUrl.trim();

  useEffect(() => {
    preloadQuoteBrochureImages();
    return () => {
      cancelPrintRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (encodedPayload && initialShared) return;
    const controller = new AbortController();
    if (!initialShared) setLoading(true);
    fetchDeskSnapshot(controller.signal, "quotes")
      .then((snapshot) => {
        const foundQuote = snapshot.quotes.find(
          (item) => item.id.toLowerCase() === quoteId.toLowerCase(),
        );
        if (!foundQuote) {
          if (!initialShared) setNotFound(true);
          return;
        }
        const matchedPkg =
          (foundQuote.packageId
            ? snapshot.packages.find((pkg) => pkg.id === foundQuote.packageId)
            : undefined) ??
          (foundQuote.tripTitle.trim()
            ? snapshot.packages.find(
                (pkg) =>
                  pkg.title.trim().toLowerCase() === foundQuote.tripTitle.trim().toLowerCase(),
              )
            : undefined) ??
          snapshot.packages.find(
            (pkg) =>
              pkg.country.trim().toLowerCase() === foundQuote.destination.trim().toLowerCase(),
          );
        setSharedData(buildSharedQuoteData(foundQuote, matchedPkg));
      })
      .catch(() => {
        if (!controller.signal.aborted && !initialShared) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [encodedPayload, initialShared, quoteId]);

  if (loading) {
    return (
      <div className="public-quote-shell">
        <div className="public-quote-state">
          <Compass size={26} />
          <h2>Loading your quotation...</h2>
          <p>Preparing trip details for {quoteId}.</p>
        </div>
      </div>
    );
  }

  if (notFound || !sharedData) {
    return (
      <div className="public-quote-shell">
        <div className="public-quote-state">
          <Compass size={26} />
          <h2>Quotation Not Found</h2>
          <p>
            We could not find quotation {quoteId}. Please request a fresh link from SHIV Travels.
          </p>
          <a className="button-hero public-quote-back-link" href="/quotes">
            Open Travel Desk
          </a>
        </div>
      </div>
    );
  }

  const durationLabel =
    sharedData.days && sharedData.days > 0
      ? `${sharedData.days}D / ${sharedData.nights ?? Math.max(sharedData.days - 1, 1)}N`
      : null;
  const inclusions = normalizePackagePoints(sharedData.inclusions, {
    stripLeadingNumbers: true,
  });
  const exclusions = normalizePackagePoints(sharedData.exclusions, {
    stripLeadingNumbers: true,
  });
  const itinerary = sharedData.itinerary ?? [];

  const printQuoteModel: Quote = {
    id: sharedData.id,
    leadId: "",
    customerName: sharedData.customerName,
    email: "",
    phone: "",
    destination: sharedData.destination,
    travellers: sharedData.travellers,
    travelDate: sharedData.travelDate,
    ...(sharedData.returnDate ? { returnDate: sharedData.returnDate } : {}),
    ...(sharedData.days ? { days: sharedData.days } : {}),
    ...(sharedData.nights !== undefined ? { nights: sharedData.nights } : {}),
    ...(sharedData.adults !== undefined ? { adults: sharedData.adults } : {}),
    ...(sharedData.children !== undefined ? { children: sharedData.children } : {}),
    ...(sharedData.serviceCharge !== undefined ? { serviceCharge: sharedData.serviceCharge } : {}),
    ...(sharedData.charges ? { charges: sharedData.charges } : {}),
    tripTitle: sharedData.tripTitle,
    sellingPrice: sharedData.sellingPrice,
    costTotal: 0,
    status: sharedData.status,
    notes: sharedData.notes,
    createdAt: sharedData.createdAt,
    ...(sharedData.pricePerPerson ? { pricePerPerson: sharedData.pricePerPerson } : {}),
    ...(sharedData.tokenAmount ? { tokenAmount: sharedData.tokenAmount } : {}),
    ...(sharedData.roomPreference ? { roomPreference: sharedData.roomPreference } : {}),
    ...(sharedData.groupTripId ? { groupTripId: sharedData.groupTripId } : {}),
    ...(itinerary.length > 0 ? { itinerary } : {}),
  };

  const printPackageModel: TravelPackage | undefined =
    inclusions.length > 0 ||
    exclusions.length > 0 ||
    itinerary.length > 0 ||
    durationLabel ||
    sharedData.hotelCategory ||
    sharedData.departureCity
      ? {
          id: "SHARED-PKG",
          country: sharedData.destination,
          title: sharedData.tripTitle,
          days: sharedData.days ?? 0,
          nights: sharedData.nights ?? 0,
          price: sharedData.sellingPrice,
          bookings: 0,
          status: "Published",
          image: "",
          inclusions,
          ...(exclusions.length > 0 ? { exclusions } : {}),
          ...(itinerary.length > 0 ? { itinerary } : {}),
          ...(sharedData.departureCity ? { departureCity: sharedData.departureCity } : {}),
          ...(sharedData.hotelCategory ? { hotelCategory: sharedData.hotelCategory } : {}),
          ...(sharedData.mealPlan ? { mealPlan: sharedData.mealPlan } : {}),
        }
      : undefined;

  return (
    <div className="shiv-app public-quote-page">
      <div
        className="public-quote-shell"
        role="region"
        aria-label={`Shared quotation ${sharedData.id}`}
      >
        <div className="public-quote-topbar">
          <div className="public-quote-topbar-brand">
            <span
              className="public-quote-topbar-mark"
              data-has-logo={Boolean(brandLogo)}
              aria-hidden={!brandLogo}
            >
              {brandLogo ? (
                <img src={brandLogo} alt={brandName} className="public-quote-logo-img" />
              ) : (
                <Compass size={16} />
              )}
            </span>
            <div>
              <strong>{brandName}</strong>
              <span>Client Quotation · {sharedData.id}</span>
            </div>
          </div>
          <div className="public-quote-topbar-actions">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                cancelPrintRef.current?.();
                cancelPrintRef.current = schedulePrintAfterImages();
              }}
            >
              <Printer size={14} /> Print / Save PDF
            </Button>
          </div>
        </div>

        <article className="public-quote-card">
          <div className="public-quote-accent" aria-hidden="true" />

          <header className="public-quote-head">
            <div>
              <span className="public-quote-kicker">Curated Travel Quotation</span>
              <h1>{sharedData.tripTitle || `Trip to ${sharedData.destination}`}</h1>
              <div className="public-quote-pills">
                <span>
                  <MapPin size={12} /> {sharedData.destination}
                </span>
                <span>
                  <CalendarDays size={12} /> {sharedData.travelDate}
                </span>
                <span>
                  <Users size={12} /> {sharedData.travellers}{" "}
                  {sharedData.travellers === 1 ? "traveller" : "travellers"}
                </span>
                {durationLabel && <span>{durationLabel}</span>}
              </div>
            </div>

            <div className="public-quote-price-box">
              <span className="public-quote-status" data-status={sharedData.status}>
                {sharedData.status}
              </span>
              <span className="public-quote-price-label">Quoted Total</span>
              <strong>{formatCurrency(sharedData.sellingPrice)}</strong>
              {sharedData.pricePerPerson && sharedData.pricePerPerson > 0 && (
                <small>{formatCurrency(sharedData.pricePerPerson)} / seat</small>
              )}
              {sharedData.tokenAmount && sharedData.tokenAmount > 0 && (
                <small>Token to confirm: {formatCurrency(sharedData.tokenAmount)}</small>
              )}
            </div>
          </header>

          <div className="public-quote-grid">
            <section className="public-quote-panel">
              <h2>Prepared For</h2>
              <dl>
                <div>
                  <dt>Client Name</dt>
                  <dd>{sharedData.customerName}</dd>
                </div>
                <div>
                  <dt>Quote Ref</dt>
                  <dd>{sharedData.id}</dd>
                </div>
                <div>
                  <dt>Issue Date</dt>
                  <dd>{sharedData.createdAt}</dd>
                </div>
              </dl>
            </section>

            <section className="public-quote-panel">
              <h2>Trip Summary</h2>
              <dl>
                <div>
                  <dt>Destination</dt>
                  <dd>{sharedData.destination}</dd>
                </div>
                <div>
                  <dt>Travel Date</dt>
                  <dd>{sharedData.travelDate}</dd>
                </div>
                {durationLabel && (
                  <div>
                    <dt>Duration</dt>
                    <dd>{durationLabel}</dd>
                  </div>
                )}
                {sharedData.hotelCategory && (
                  <div>
                    <dt>Hotel Category</dt>
                    <dd>{sharedData.hotelCategory}</dd>
                  </div>
                )}
                {sharedData.mealPlan && (
                  <div>
                    <dt>Meal Plan</dt>
                    <dd>{sharedData.mealPlan}</dd>
                  </div>
                )}
                {sharedData.roomPreference && (
                  <div>
                    <dt>Room Sharing</dt>
                    <dd>{sharedData.roomPreference}</dd>
                  </div>
                )}
              </dl>
            </section>
          </div>

          {(inclusions.length > 0 || exclusions.length > 0) && (
            <div
              className={`public-quote-grid ${inclusions.length > 0 && exclusions.length > 0 ? "" : "public-quote-grid-single"}`}
            >
              {inclusions.length > 0 && (
                <section className="public-quote-panel">
                  <h2>What&apos;s Included</h2>
                  <ul className="public-quote-list is-inclusions">
                    {inclusions.map((item, idx) => (
                      <li key={`${idx}-${item}`}>
                        <Check size={13} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {exclusions.length > 0 && (
                <section className="public-quote-panel">
                  <h2>What&apos;s Excluded</h2>
                  <ul className="public-quote-list is-exclusions">
                    {exclusions.map((item, idx) => (
                      <li key={`${idx}-${item}`}>
                        <Minus size={13} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {itinerary.length > 0 && (
            <section className="public-quote-panel public-quote-itinerary-wrap">
              <h2>Day-by-Day Itinerary</h2>
              <div className="public-quote-itinerary">
                {itinerary.map((day) => {
                  const filledSlots = sortSlotsChronologically(
                    day.slots.filter(
                      (slot) => (slot.title ?? "").trim().length > 0 || slot.activity.trim().length > 0,
                    ),
                  );
                  return (
                    <div className="public-quote-day" key={day.id}>
                      <div className="public-quote-day-head">
                        <span className="public-quote-day-badge">{day.day}</span>
                        <strong>{day.title || "Day schedule"}</strong>
                      </div>
                      {day.detail && <p className="public-quote-day-detail">{day.detail}</p>}
                      {filledSlots.length > 0 && (
                        <ul className="public-quote-slots">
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
            </section>
          )}

          {sharedData.notes?.trim() && (
            <section className="public-quote-panel">
              <h2>Proposal Notes &amp; Booking Terms</h2>
              <p className="public-quote-notes">{sharedData.notes}</p>
            </section>
          )}

          <footer className="public-quote-total-bar">
            <div>
              <span>Total Quotation Amount</span>
              <small>
                For {sharedData.travellers}{" "}
                {sharedData.travellers === 1 ? "traveller" : "travellers"} ·{" "}
                {sharedData.destination}
              </small>
            </div>
            <strong>{formatCurrency(sharedData.sellingPrice)}</strong>
          </footer>
        </article>
      </div>

      <PrintableQuoteSheet quote={printQuoteModel} matchedPackage={printPackageModel} />
    </div>
  );
}
