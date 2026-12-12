import {
  CalendarDays,
  Clock,
  Compass,
  FileText,
  Info,
  MapPin,
  Users,
} from "lucide-react";

import {
  DEFAULT_TERMS_AND_CONDITIONS_HTML,
  hasRichHtmlContent,
  loadAgencySettings,
  sanitizeRichHtml,
  type AgencySettings,
} from "@/lib/agency-settings";
import { packageImageFromKey } from "@/lib/desk-api";
import { resolveItineraryDayImage } from "@/lib/itinerary-gallery";
import { normalizePackagePoints } from "@/lib/lead-utils";
import {
  QUOTE_BROCHURE_PAGES,
  QUOTE_INCLUSION_BACKDROP,
  QUOTE_ITINERARY_BACKDROP,
  QUOTE_LAKE_SUMMARY_BACKDROP,
} from "@/lib/quote-print";
import type { Account, Lead, Quote, TravelPackage } from "@/lib/travel-data";
import {
  calculateChargeSummary,
  extractBaseAmountFromTotal,
  formatCurrency,
} from "@/lib/travel-finance";
import {
  formatItineraryTime,
  resolveQuoteItinerary,
  sortSlotsChronologically,
  type ItineraryDay,
} from "@/lib/travel-itinerary";

type PrintableQuoteSheetProps = {
  quote: Quote;
  matchedPackage?: TravelPackage | undefined;
  matchedLead?: Lead | undefined;
  preparedByName?: string | undefined;
  preparedByPhone?: string | undefined;
  preparedByEmail?: string | undefined;
  bankAccounts?: Account[] | undefined;
  agencySettings?: AgencySettings | undefined;
};

function BrochurePage({ src, alt }: { src: string; alt: string }) {
  return (
    <article className="sh-folio-page sh-folio-brochure-page">
      <img
        src={src}
        alt={alt}
        className="sh-folio-brochure-image"
        loading="eager"
        decoding="sync"
      />
    </article>
  );
}

type WashiTapeVariant = "grid" | "chevron" | "plus";

function WashiTape({ variant }: { variant: WashiTapeVariant }) {
  if (variant === "grid") {
    return (
      <svg
        className="sh-tpl-itin-tape is-grid"
        viewBox="0 0 120 36"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="2" y="2" width="116" height="32" fill="#ebe3d5" fillOpacity="0.92" />
        <g stroke="#222629" strokeWidth="1.2" strokeOpacity="0.88">
          <line x1="2" y1="10" x2="118" y2="10" />
          <line x1="2" y1="18" x2="118" y2="18" />
          <line x1="2" y1="26" x2="118" y2="26" />
          <line x1="16" y1="2" x2="16" y2="34" />
          <line x1="30" y1="2" x2="30" y2="34" />
          <line x1="44" y1="2" x2="44" y2="34" />
          <line x1="58" y1="2" x2="58" y2="34" />
          <line x1="72" y1="2" x2="72" y2="34" />
          <line x1="86" y1="2" x2="86" y2="34" />
          <line x1="100" y1="2" x2="100" y2="34" />
        </g>
      </svg>
    );
  }

  if (variant === "chevron") {
    return (
      <svg
        className="sh-tpl-itin-tape is-chevron"
        viewBox="0 0 120 36"
        aria-hidden="true"
        focusable="false"
      >
        <polygon points="4,4 118,2 114,34 2,32" fill="#ebe3d5" fillOpacity="0.92" />
        <g
          fill="none"
          stroke="#222629"
          strokeWidth="2.6"
          strokeLinecap="square"
          strokeLinejoin="miter"
        >
          <polyline points="10,7 22,18 10,29" />
          <polyline points="27,7 39,18 27,29" />
          <polyline points="44,7 56,18 44,29" />
          <polyline points="61,7 73,18 61,29" />
          <polyline points="78,7 90,18 78,29" />
          <polyline points="95,7 107,18 95,29" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="sh-tpl-itin-tape is-plus"
      viewBox="0 0 120 36"
      aria-hidden="true"
      focusable="false"
    >
      <polygon points="2,3 116,2 118,33 4,34" fill="#ebe3d5" fillOpacity="0.92" />
      <g stroke="#222629" strokeWidth="1.5" strokeLinecap="round">
        {[18, 34, 50, 66, 82, 98].map((cx) => (
          <g key={`r1-${cx}`}>
            <line x1={cx - 3.5} y1="9" x2={cx + 3.5} y2="9" />
            <line x1={cx} y1="5.5" x2={cx} y2="12.5" />
          </g>
        ))}
        {[10, 26, 42, 58, 74, 90, 106].map((cx) => (
          <g key={`r2-${cx}`}>
            <line x1={cx - 3.5} y1="18" x2={cx + 3.5} y2="18" />
            <line x1={cx} y1="14.5" x2={cx} y2="21.5" />
          </g>
        ))}
        {[18, 34, 50, 66, 82, 98].map((cx) => (
          <g key={`r3-${cx}`}>
            <line x1={cx - 3.5} y1="27" x2={cx + 3.5} y2="27" />
            <line x1={cx} y1="23.5" x2={cx} y2="30.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function formatItineraryPlateDayLabel(rawDay: string | undefined, fallbackIndex: number): string {
  const trimmed = rawDay?.trim() || "";
  const match = /^day\s+0*(\d+)$/i.exec(trimmed);
  if (match) return `Day ${Number(match[1])}`;
  return trimmed || `Day ${fallbackIndex + 1}`;
}

function chunkItineraryDays(days: readonly ItineraryDay[], perPage = 3): ItineraryDay[][] {
  const pages: ItineraryDay[][] = [];
  for (let i = 0; i < days.length; i += perPage) {
    pages.push(days.slice(i, i + perPage));
  }
  return pages;
}

/**
 * Multi-page SHIV Travels quotation printout rendered inside `.quote-print-sheet`
 * for Print / Save-as-PDF across Quotes and public share links.
 */
export function PrintableQuoteSheet({
  quote,
  matchedPackage,
  matchedLead,
  agencySettings,
}: PrintableQuoteSheetProps) {
  const settings = agencySettings ?? loadAgencySettings();
  const brandName = settings.companyName.trim() || "Shiv Travels and Holidays";
  const brandShort = settings.brandShortName.trim() || "Shiv";
  const brandTagline = settings.tagline.trim() || "TRAVEL • EXPLORE • DISCOVER";
  const footerNote = settings.footerNote.trim() || "Thank you for choosing us!";
  const termsHtml = sanitizeRichHtml(
    hasRichHtmlContent(settings.termsAndConditionsHtml)
      ? settings.termsAndConditionsHtml
      : DEFAULT_TERMS_AND_CONDITIONS_HTML,
  );
  const itinerary = resolveQuoteItinerary(quote, matchedPackage);
  const itineraryPages = chunkItineraryDays(itinerary, 3);
  const inclusions = normalizePackagePoints(matchedPackage?.inclusions, {
    stripLeadingNumbers: true,
  });
  const exclusions = normalizePackagePoints(matchedPackage?.exclusions, {
    stripLeadingNumbers: true,
  });
  const hasInclusions = inclusions.length > 0;
  const hasExclusions = exclusions.length > 0;

  const totalTravellers = Math.max(1, quote.travellers || 1);
  const resolvedChildren = Math.max(
    0,
    quote.children ?? matchedLead?.children ?? 0,
  );
  const resolvedAdults = Math.max(
    1,
    quote.adults ?? matchedLead?.adults ?? Math.max(1, totalTravellers - resolvedChildren),
  );
  const roomsLabel =
    quote.roomPreference ||
    matchedLead?.roomPreference ||
    String(Math.max(1, Math.ceil(resolvedAdults / 2)));

  const resolvedDays =
    quote.days ?? matchedPackage?.days ?? (itinerary.length > 0 ? itinerary.length : 0);
  const resolvedNights =
    quote.nights ??
    matchedPackage?.nights ??
    matchedLead?.nights ??
    (resolvedDays > 0 ? Math.max(resolvedDays - 1, 0) : 0);
  const durationLabel =
    resolvedDays > 0
      ? `${resolvedDays} Days / ${resolvedNights} Nights`
      : resolvedNights > 0
        ? `${resolvedNights + 1} Days / ${resolvedNights} Nights`
        : "Custom Schedule";

  const departureFrom =
    matchedPackage?.departureCity?.trim() ||
    matchedLead?.departureCity?.trim() ||
    matchedLead?.city?.trim() ||
    "Tirunelveli";

  const travelDatesLabel = quote.returnDate
    ? `${quote.travelDate} – ${quote.returnDate}`
    : quote.travelDate;

  const destinationImage = matchedPackage?.image || packageImageFromKey(undefined, quote.destination);

  const effectiveCharges = {
    ...(quote.charges ?? {}),
    ...(quote.charges?.serviceCharge === undefined && quote.serviceCharge !== undefined
      ? { serviceCharge: quote.serviceCharge }
      : {}),
  };
  const chargeBreakdown = calculateChargeSummary(0, effectiveCharges);
  const basePackageAmount = extractBaseAmountFromTotal(quote.sellingPrice, effectiveCharges);
  const perPersonRate =
    quote.pricePerPerson && quote.pricePerPerson > 0
      ? quote.pricePerPerson
      : Math.round(quote.sellingPrice / totalTravellers);

  const taxableBase = basePackageAmount + chargeBreakdown.serviceCharge;
  const pctLabel = (amt: number, denom: number) =>
    denom > 0 ? `${Math.round((amt / denom) * 10000) / 100}%` : "—";

  const priceLineItems = [
    ...(chargeBreakdown.serviceCharge > 0
      ? [{ label: "Service / Agency Fee", qty: "1", amount: formatCurrency(chargeBreakdown.serviceCharge) }]
      : []),
    ...(chargeBreakdown.gatewayFee > 0
      ? [{ label: "Payment Gateway Fee", qty: "1", amount: formatCurrency(chargeBreakdown.gatewayFee) }]
      : []),
    ...(chargeBreakdown.gst > 0
      ? [{ label: "GST", qty: pctLabel(chargeBreakdown.gst, taxableBase), amount: formatCurrency(chargeBreakdown.gst) }]
      : []),
    ...(chargeBreakdown.tcs > 0
      ? [{ label: "TCS", qty: pctLabel(chargeBreakdown.tcs, taxableBase), amount: formatCurrency(chargeBreakdown.tcs) }]
      : []),
    ...(chargeBreakdown.discount > 0
      ? [{ label: "Discount", qty: pctLabel(chargeBreakdown.discount, basePackageAmount), amount: `- ${formatCurrency(chargeBreakdown.discount)}` }]
      : []),
  ];

  const tripInfoRows = [
    { icon: MapPin, label: "Departure From", value: departureFrom, mono: false },
    { icon: CalendarDays, label: "Travel Dates", value: travelDatesLabel, mono: false },
    { icon: Clock, label: "Duration", value: durationLabel, mono: false },
    { icon: FileText, label: "Quotation Number", value: quote.id, mono: true },
  ];

  const travellerStats = [
    { label: "Total Travellers", value: String(totalTravellers), isLabel: false },
    { label: "Adults", value: String(resolvedAdults), isLabel: false },
    { label: "Children", value: String(resolvedChildren), isLabel: false },
    { label: "Rooms / Sharing", value: roomsLabel, isLabel: roomsLabel.length > 3 },
  ];

  const renderPriceBreakdownTable = (tableClassName: string) => (
    <table className={tableClassName} aria-label="Price Breakdown">
      <thead>
        <tr>
          <th>Description</th>
          <th>Quantity</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            {quote.tripTitle || `${quote.destination} Package`} (
            {resolvedAdults} Adult{resolvedAdults === 1 ? "" : "s"}
            {resolvedChildren > 0
              ? `, ${resolvedChildren} Child${resolvedChildren === 1 ? "" : "ren"}`
              : ""}
            {perPersonRate > 0 ? ` · ${formatCurrency(perPersonRate)} / guest` : ""})
          </td>
          <td>{totalTravellers}</td>
          <td>{formatCurrency(basePackageAmount)}</td>
        </tr>
        <tr className="is-subtotal">
          <td colSpan={2}>Subtotal</td>
          <td>{formatCurrency(basePackageAmount)}</td>
        </tr>
        {priceLineItems.map((item) => (
          <tr key={item.label}>
            <td>{item.label}</td>
            <td>{item.qty}</td>
            <td>{item.amount}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="is-grand-total">
          <td colSpan={2}>Grand Total</td>
          <td>{formatCurrency(quote.sellingPrice)}</td>
        </tr>
        {quote.tokenAmount && quote.tokenAmount > 0 && (
          <tr className="is-token-row">
            <td colSpan={2}>Confirmation Token Amount</td>
            <td>{formatCurrency(quote.tokenAmount)}</td>
          </tr>
        )}
      </tfoot>
    </table>
  );

  return (
    <section
      className="quote-print-sheet sh-folio"
      aria-label={`Printable quotation ${quote.id}`}
    >
      {/* PAGE 1: IT'S TIME TO TRAVEL (shiv 11) */}
      <BrochurePage {...QUOTE_BROCHURE_PAGES.timeToTravel} />

      {/* PAGE 2: NATURE · EXPLORE · SUMMIT (shiv 12) */}
      <BrochurePage {...QUOTE_BROCHURE_PAGES.natureExploreSummit} />

      {/* PAGE 3: SCENIC LAKE SUMMARY (shiv 13 backdrop with Trip Info, Traveller Info & Price Breakdown) */}
      <article className="sh-folio-page sh-tpl-lake-summary" aria-label="Trip Summary">
        <img
          src={QUOTE_LAKE_SUMMARY_BACKDROP}
          alt=""
          aria-hidden="true"
          className="sh-tpl-lake-bg"
          loading="eager"
          decoding="sync"
        />
        <div className="sh-tpl-lake-scrim" aria-hidden="true" />

        <div className="sh-tpl-lake-content">
          <header className="sh-tpl-lake-header">
            <div className="sh-tpl-lake-brand-row">
              <div className="sh-tpl-lake-logo">
                {settings.logoDataUrl ? (
                  <img
                    src={settings.logoDataUrl}
                    alt={brandName}
                    className="sh-folio-custom-logo"
                  />
                ) : (
                  <>
                    <strong>{brandShort}</strong>
                    <span>{brandName}</span>
                  </>
                )}
              </div>
              <div className="sh-tpl-lake-tagline">{brandTagline}</div>
            </div>

            <div className="sh-tpl-lake-banner">
              <span className="sh-tpl-lake-rule" aria-hidden="true" />
              <div className="sh-tpl-lake-title-box">
                <small>CURATED QUOTATION · {quote.id}</small>
                <h2>{quote.destination}</h2>
                {quote.tripTitle && <p>{quote.tripTitle}</p>}
              </div>
              <span className="sh-tpl-lake-rule" aria-hidden="true" />
            </div>
          </header>

          <div className="sh-tpl-lake-stack">
            {/* 1. Trip Information */}
            <section className="sh-tpl-lake-card" aria-label="Trip Information">
              <div className="sh-tpl-lake-pill">
                <Info size={12} aria-hidden="true" />
                <span>Trip Information</span>
              </div>
              <div className="sh-tpl-lake-trip-head">
                <div>
                  <span className="sh-tpl-lake-kicker">Prepared for</span>
                  <strong>{quote.customerName}</strong>
                </div>
                <span className="sh-tpl-lake-dest-badge">{quote.destination}</span>
              </div>
              <dl className="sh-tpl-lake-kv-grid">
                {tripInfoRows.map((row) => {
                  const RowIcon = row.icon;
                  return (
                    <div className="sh-tpl-lake-kv-item" key={row.label}>
                      <dt>
                        <RowIcon size={12} aria-hidden="true" /> {row.label}
                      </dt>
                      <dd className={row.mono ? "is-mono" : undefined}>{row.value}</dd>
                    </div>
                  );
                })}
              </dl>
            </section>

            {/* 2. Traveller Information */}
            <section className="sh-tpl-lake-card" aria-label="Traveller Information">
              <div className="sh-tpl-lake-pill">
                <Users size={12} aria-hidden="true" />
                <span>Traveller Information</span>
              </div>
              <div className="sh-tpl-lake-traveller-grid">
                {travellerStats.map((stat) => (
                  <div className="sh-tpl-lake-stat" key={stat.label}>
                    <span>{stat.label}</span>
                    <strong className={stat.isLabel ? "is-label" : undefined}>{stat.value}</strong>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Price Breakdown */}
            <section className="sh-tpl-lake-card" aria-label="Price Breakdown">
              <div className="sh-tpl-lake-pill">
                <span>₹ Price Breakdown</span>
              </div>
              {renderPriceBreakdownTable("sh-tpl-lake-price-table")}
            </section>
          </div>

          <footer className="sh-tpl-lake-footer">
            <strong>{brandName}</strong>
            <span>{footerNote}</span>
          </footer>
        </div>
      </article>

      {/* DYNAMIC TRAVEL ITINERARY (exact shiv 14 paper + header backdrop with dynamic Polaroids & day details) */}
      {itineraryPages.map((pageDays, pageIndex) => {
        const tapeOrder: readonly WashiTapeVariant[] = ["grid", "chevron", "plus"];
        return (
          <article
            key={`itinerary-page-${pageIndex}`}
            className="sh-folio-page sh-tpl-itin-plate"
            aria-label={
              pageIndex === 0 ? "Travel Itinerary" : `Travel Itinerary (Page ${pageIndex + 1})`
            }
          >
            <img
              src={QUOTE_ITINERARY_BACKDROP}
              alt=""
              aria-hidden="true"
              className="sh-tpl-itin-plate-bg"
              loading="eager"
              decoding="sync"
            />
            <div className="sh-tpl-itin-plate-rows">
              {pageDays.map((day, rowIndex) => {
                const globalIndex = pageIndex * 3 + rowIndex;
                const isReversed = rowIndex % 2 === 1;
                const tapeVariant = tapeOrder[rowIndex % tapeOrder.length] ?? "grid";
                const dayDisplayLabel = formatItineraryPlateDayLabel(day.day, globalIndex);
                const dayTitle = (day.title.trim() || "Day Experience").toUpperCase();
                const dayDetail = day.detail.trim();
                const dayImageSrc = resolveItineraryDayImage(day.image, destinationImage);
                const filledSlots = sortSlotsChronologically(
                  day.slots.filter(
                    (slot) =>
                      (slot.title ?? "").trim().length > 0 || slot.activity.trim().length > 0,
                  ),
                );

                return (
                  <section
                    key={day.id || `day-${globalIndex}`}
                    className={`sh-tpl-itin-plate-row ${isReversed ? "is-reversed" : ""}`}
                    aria-label={dayDisplayLabel}
                  >
                    <div className="sh-tpl-itin-polaroid-col">
                      <figure className={`sh-tpl-itin-polaroid is-tilt-${rowIndex}`}>
                        <WashiTape variant={tapeVariant} />
                        <div className="sh-tpl-itin-photo-frame">
                          {dayImageSrc ? (
                            <img
                              src={dayImageSrc}
                              alt={`${quote.destination} ${dayDisplayLabel}`}
                              className="sh-tpl-itin-photo"
                              loading="eager"
                              decoding="sync"
                            />
                          ) : (
                            <div className="sh-tpl-itin-photo-fallback" aria-hidden="true" />
                          )}
                        </div>
                      </figure>
                    </div>

                    <div className="sh-tpl-itin-plate-copy">
                      <h3 className="sh-tpl-itin-plate-day">{dayDisplayLabel}</h3>
                      <h4 className="sh-tpl-itin-plate-title">{dayTitle}</h4>
                      {dayDetail && <p className="sh-tpl-itin-plate-desc">{dayDetail}</p>}
                      {filledSlots.length > 0 && (
                        <ul className="sh-tpl-itin-plate-slots">
                          {filledSlots.map((slot) => {
                            const slotTitle = (slot.title ?? "").trim();
                            const slotDesc = slot.activity.trim();
                            return (
                              <li key={slot.id}>
                                <strong>{formatItineraryTime(slot.time)}:</strong>{" "}
                                <span>
                                  {slotTitle}
                                  {slotTitle && slotDesc ? " — " : ""}
                                  {slotDesc}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </article>
        );
      })}

      {/* PACKAGE INCLUDES & EXCLUDES (exact shiv 8 image with dynamic box lists; empty if omitted) */}
      <article
        className="sh-folio-page sh-tpl-inclusions sh-tpl-inc-plate"
        aria-label="Inclusion and Exclusion"
      >
        <div className="sh-tpl-inc-stage">
          <img
            src={QUOTE_INCLUSION_BACKDROP}
            alt=""
            aria-hidden="true"
            className="sh-tpl-inc-plate-bg"
            loading="eager"
            decoding="sync"
          />

          <div
            className="sh-tpl-inc-box is-includes"
            role="region"
            aria-label="Package Includes"
          >
            {hasInclusions && (
              <ul
                className={`sh-tpl-inc-box-list ${inclusions.length > 8 ? "is-dense" : ""}`}
              >
                {inclusions.map((item, idx) => (
                  <li key={`${idx}-${item}`}>{item}</li>
                ))}
              </ul>
            )}
          </div>

          <div
            className="sh-tpl-inc-box is-excludes"
            role="region"
            aria-label="Package Excludes"
          >
            {hasExclusions && (
              <ul
                className={`sh-tpl-inc-box-list ${exclusions.length > 8 ? "is-dense" : ""}`}
              >
                {exclusions.map((item, idx) => (
                  <li key={`${idx}-${item}`}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </article>

      {/* FULL-PAGE TERMS & CONDITIONS */}
      <article className="sh-folio-page sh-folio-ivory-page sh-folio-terms-page">
        <div className="sh-folio-reg-tl" aria-hidden="true" />
        <div className="sh-folio-reg-br" aria-hidden="true" />

        <header className="sh-folio-page-header">
          <div className="sh-folio-header-brand">
            <Compass size={13} aria-hidden="true" />
            <span>{brandName.toUpperCase()} · TERMS &amp; CONDITIONS</span>
          </div>
          <span className="is-mono">REF {quote.id}</span>
        </header>

        <h2 className="sh-folio-heading sh-folio-terms-heading">Terms and Conditions</h2>

        <div
          className="sh-folio-terms-list sh-folio-terms-list-full sh-folio-terms-richtext"
          dangerouslySetInnerHTML={{ __html: termsHtml }}
        />
      </article>

      {/* GET IN TOUCH WITH US (shiv 18) */}
      <BrochurePage {...QUOTE_BROCHURE_PAGES.getInTouch} />

      {/* THANK YOU (shiv 20) */}
      <BrochurePage {...QUOTE_BROCHURE_PAGES.thankYou} />
    </section>
  );
}
