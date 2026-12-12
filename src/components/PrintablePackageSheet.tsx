import {
  Ban,
  BedDouble,
  CalendarDays,
  Check,
  Clock,
  Coffee,
  Compass,
  Globe2,
  MapPin,
  Tag,
} from "lucide-react";

import {
  hasRichHtmlContent,
  loadAgencySettings,
  sanitizeRichHtml,
  type AgencySettings,
} from "@/lib/agency-settings";
import { normalizePackagePoints } from "@/lib/lead-utils";
import { resolveItineraryDayImage } from "@/lib/itinerary-gallery";
import type { TravelPackage } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { formatItineraryTime, sortSlotsChronologically } from "@/lib/travel-itinerary";

type PrintablePackageSheetProps = {
  travelPackage: TravelPackage;
  agencySettings?: AgencySettings | undefined;
};

/**
 * Multi-section printable package sheet rendered inside `.quote-print-sheet`
 * so each package can be printed or saved as a clean brochure PDF.
 */
export function PrintablePackageSheet({
  travelPackage,
  agencySettings,
}: PrintablePackageSheetProps) {
  const settings = agencySettings ?? loadAgencySettings();
  const inclusions = normalizePackagePoints(travelPackage.inclusions, {
    stripLeadingNumbers: true,
  });
  const exclusions = normalizePackagePoints(travelPackage.exclusions, {
    stripLeadingNumbers: true,
  });
  const itinerary = travelPackage.itinerary ?? [];
  const hasInclusions = inclusions.length > 0;
  const hasExclusions = exclusions.length > 0;
  const hasTerms = hasRichHtmlContent(settings.termsAndConditionsHtml);
  const termsHtml = sanitizeRichHtml(settings.termsAndConditionsHtml);

  const pricingBasisLabel =
    (travelPackage.pricingBasis as string | undefined) === "Per Group"
      ? "Family"
      : (travelPackage.pricingBasis ?? "Per Person");

  const brandName = settings.companyName.trim() || "Shiv Travels and Holidays";
  const brandTagline = settings.tagline.trim() || "TRAVEL • EXPLORE • DISCOVER";
  const contactLine = [settings.phone, settings.email, settings.website]
    .map((item) => item.trim())
    .filter(Boolean)
    .join("  ·  ");

  return (
    <section
      className="quote-print-sheet sh-folio"
      aria-label={`Printable package ${travelPackage.id}`}
    >
      {/* PAGE 1: PACKAGE OVERVIEW & PRICING */}
      <article className="sh-folio-page sh-tpl-overview" aria-label="Package Overview">
        <header className="sh-tpl-overview-header">
          <div className="sh-tpl-overview-brand">
            <div className="sh-tpl-overview-logo sh-pkg-brand-row">
              {settings.logoDataUrl ? (
                <img
                  src={settings.logoDataUrl}
                  alt={brandName}
                  className="sh-folio-custom-logo"
                />
              ) : (
                <>
                  <strong>{settings.brandShortName.trim() || "Shiv"}</strong>
                  <span>{brandName}</span>
                </>
              )}
            </div>
            <div className="sh-tpl-overview-tagline">{brandTagline}</div>
          </div>
          <div className="sh-tpl-overview-banner-row">
            <span className="sh-tpl-overview-rule" aria-hidden="true" />
            <h1>PACKAGE BROCHURE</h1>
            <span className="sh-tpl-overview-rule" aria-hidden="true" />
          </div>
        </header>

        <div className="sh-tpl-overview-body">
          <section className="sh-tpl-card">
            <div className="sh-tpl-section-pill">
              <Compass size={12} aria-hidden="true" />
              <span>1. Package Overview</span>
            </div>
            <div className="sh-tpl-trip-grid">
              <div className="sh-tpl-trip-photo-wrap">
                <img
                  src={travelPackage.image}
                  alt={travelPackage.title}
                  className="sh-tpl-trip-photo"
                />
              </div>
              <div className="sh-tpl-trip-details">
                <div className="sh-tpl-dest-head">
                  <span>
                    {travelPackage.country} · {travelPackage.category || "Curated Program"}
                  </span>
                  <h2>{travelPackage.title}</h2>
                  <p>
                    Package Code: {travelPackage.id} · {travelPackage.status}
                  </p>
                </div>
                <dl className="sh-tpl-kv-list">
                  <div>
                    <dt>
                      <Globe2 size={11} aria-hidden="true" /> Destination
                    </dt>
                    <dd>{travelPackage.country}</dd>
                  </div>
                  {travelPackage.departureCity && (
                    <div>
                      <dt>
                        <MapPin size={11} aria-hidden="true" /> Departure From
                      </dt>
                      <dd>{travelPackage.departureCity}</dd>
                    </div>
                  )}
                  <div>
                    <dt>
                      <Clock size={11} aria-hidden="true" /> Duration
                    </dt>
                    <dd>
                      {travelPackage.days} Days / {travelPackage.nights} Nights
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <Tag size={11} aria-hidden="true" /> Pricing Basis
                    </dt>
                    <dd>{pricingBasisLabel}</dd>
                  </div>
                  {travelPackage.hotelCategory && (
                    <div>
                      <dt>
                        <BedDouble size={11} aria-hidden="true" /> Hotel Category
                      </dt>
                      <dd>{travelPackage.hotelCategory}</dd>
                    </div>
                  )}
                  {travelPackage.mealPlan && (
                    <div>
                      <dt>
                        <Coffee size={11} aria-hidden="true" /> Meal Plan
                      </dt>
                      <dd>{travelPackage.mealPlan}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </section>

          <section className="sh-tpl-card sh-tpl-price-card">
            <div className="sh-tpl-section-pill">
              <span>₹ 2. Package Rate</span>
            </div>
            <table className="sh-tpl-price-table" aria-label="Package Rate">
              <thead>
                <tr>
                  <th>Program</th>
                  <th>Pricing Basis</th>
                  <th>Package Price</th>
                </tr>
              </thead>
              <tbody>
                <tr className="is-grand-total">
                  <td>
                    {travelPackage.title} ({travelPackage.nights} Nights / {travelPackage.days} Days)
                  </td>
                  <td>{pricingBasisLabel}</td>
                  <td>{formatCurrency(travelPackage.price)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {(hasInclusions || hasExclusions) && (
            <section className="sh-tpl-card">
              <div className="sh-tpl-section-pill">
                <CalendarDays size={12} aria-hidden="true" />
                <span>3. Inclusions &amp; Exclusions</span>
              </div>
              <div className="sh-pkg-inc-grid">
                {hasInclusions && (
                  <div>
                    <h3 className="sh-pkg-subhead">Inclusions</h3>
                    <ul className="sh-pkg-bullet-list">
                      {inclusions.map((item, idx) => (
                        <li key={`inc-${idx}`}>
                          <Check size={12} aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {hasExclusions && (
                  <div>
                    <h3 className="sh-pkg-subhead">Exclusions</h3>
                    <ul className="sh-pkg-bullet-list is-excl">
                      {exclusions.map((item, idx) => (
                        <li key={`exc-${idx}`}>
                          <Ban size={12} aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          {travelPackage.notes?.trim() && (
            <section className="sh-tpl-card">
              <div className="sh-tpl-section-pill">
                <span>Package Notes</span>
              </div>
              <p className="sh-pkg-notes-copy">{travelPackage.notes}</p>
            </section>
          )}
        </div>

        <footer className="sh-tpl-overview-footer">
          <strong>{brandName}</strong>
          <span>{contactLine || settings.footerNote || "Thank you for choosing us!"}</span>
        </footer>
      </article>

      {/* PAGE 2: ITINERARY (if defined) */}
      {itinerary.length > 0 && (
        <article className="sh-folio-page sh-tpl-itinerary" aria-label="Package Itinerary">
          <header className="sh-tpl-itin-header">
            <div className="sh-tpl-itin-title-wrap">
              <span className="sh-tpl-itin-kicker">DAY BY DAY</span>
              <h2 className="sh-tpl-itin-script">Itinerary</h2>
            </div>
            <div className="sh-tpl-itin-meta">
              <strong>{travelPackage.country.toUpperCase()}</strong>
              <span>
                {travelPackage.nights} NIGHTS / {travelPackage.days} DAYS
              </span>
              <small>{travelPackage.title}</small>
            </div>
          </header>

          <div className="sh-tpl-itin-list">
            {itinerary.map((day, index) => {
              const filledSlots = sortSlotsChronologically(
                day.slots.filter(
                  (slot) =>
                    (slot.title ?? "").trim().length > 0 || slot.activity.trim().length > 0,
                ),
              );
              const dayLabel = day.day?.trim() || `DAY ${String(index + 1).padStart(2, "0")}`;
              return (
                <section className="sh-tpl-itin-day" key={day.id}>
                  <div className="sh-tpl-itin-thumb-wrap">
                    <img
                      src={resolveItineraryDayImage(day.image, travelPackage.image)}
                      alt={`${travelPackage.country} ${dayLabel}`}
                      className="sh-tpl-itin-thumb"
                    />
                  </div>
                  <div className="sh-tpl-itin-content">
                    <div className="sh-tpl-itin-day-head">
                      <span>{dayLabel.toUpperCase()}</span>
                      <h3>{(day.title || "Bespoke Day Experience").toUpperCase()}</h3>
                    </div>
                    {day.detail && <p className="sh-tpl-itin-detail">{day.detail}</p>}
                    {filledSlots.length > 0 && (
                      <div className="sh-tpl-itin-slots">
                        {filledSlots.map((slot) => {
                          const slotTitle = (slot.title ?? "").trim();
                          const slotDesc = slot.activity.trim();
                          return (
                            <div className="sh-tpl-itin-slot" key={slot.id}>
                              <strong>{formatItineraryTime(slot.time)}:</strong>
                              <p>
                                {slotTitle}
                                {slotTitle && slotDesc ? " — " : ""}
                                {slotDesc}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </article>
      )}

      {/* PAGE 3: TERMS & CONDITIONS (if present in Settings) */}
      {hasTerms && (
        <article className="sh-folio-page sh-folio-ivory-page sh-folio-terms-page">
          <div className="sh-folio-reg-tl" aria-hidden="true" />
          <div className="sh-folio-reg-br" aria-hidden="true" />

          <header className="sh-folio-page-header">
            <div className="sh-folio-header-brand">
              <Compass size={13} aria-hidden="true" />
              <span>{brandName.toUpperCase()} · TERMS &amp; CONDITIONS</span>
            </div>
            <span className="is-mono">PKG {travelPackage.id}</span>
          </header>

          <h2 className="sh-folio-heading sh-folio-terms-heading">Terms and Conditions</h2>

          <div
            className="sh-folio-terms-list sh-folio-terms-list-full sh-folio-terms-richtext"
            dangerouslySetInnerHTML={{ __html: termsHtml }}
          />
        </article>
      )}
    </section>
  );
}
