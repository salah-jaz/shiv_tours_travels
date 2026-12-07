import {
  Award,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Globe2,
  Mail,
  MapPin,
  Minus,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";

import { packageImageFromKey } from "@/lib/desk-api";
import type { Account, Quote, TravelPackage } from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { formatItineraryTime, sortSlotsChronologically } from "@/lib/travel-itinerary";

type PrintableQuoteSheetProps = {
  quote: Quote;
  matchedPackage?: TravelPackage | undefined;
  preparedByName?: string | undefined;
  preparedByPhone?: string | undefined;
  preparedByEmail?: string | undefined;
  bankAccounts?: Account[] | undefined;
};

const DEFAULT_INCLUSIONS = [
  "Private airport & station pick-up and drop-off transfers",
  "Handpicked hotel accommodation as per selected room tier",
  "All sightseeing & excursions strictly as per planned itinerary",
  "Chauffeur allowance, highway tolls, parking & local permits",
  "24×7 SHIV Travels dedicated concierge & ground assistance",
];

const DEFAULT_EXCLUSIONS = [
  "Domestic or international airfare / rail tickets unless listed",
  "Monument entry tickets, camera charges & optional excursions",
  "Personal expenses such as laundry, minibar, tips & room service",
  "Early check-in or late check-out subject to hotel availability",
];

const GUEST_STORIES = [
  {
    initials: "AK",
    guest: "Arvind & Kavya Krishnan",
    route: "BALI · PRIVATE VILLA ESCAPE",
    quote:
      "Every transfer, private pool villa check-in, and driver briefing ran on clockwork precision. Transparent costing with zero surprises.",
  },
  {
    initials: "SN",
    guest: "Siddharth & Nisha Nair",
    route: "MALDIVES · OVERWATER RETREAT",
    quote:
      "Seamless seaplane coordination and genuinely responsive concierge follow-up right from enquiry until we landed back home.",
  },
  {
    initials: "RG",
    guest: "Rohan Gupta & Family",
    route: "DUBAI · SIGNATURE FAMILY TOUR",
    quote:
      "Balanced pacing for both elders and kids — clean vehicles, central hotel locations, and instant WhatsApp support throughout.",
  },
  {
    initials: "PM",
    guest: "Pranav & Meera Iyer",
    route: "SWITZERLAND · ALPINE RAIL",
    quote:
      "Rail passes, scenic mountain excursions, and local hotel guidance were curated down to every platform detail.",
  },
];

const DESTINATION_SPECIALTIES = [
  { title: "DUBAI", sub: "Luxury & Desert Experiences" },
  { title: "MALDIVES", sub: "Overwater & Private Islands" },
  { title: "SWITZERLAND", sub: "Alpine Rail & Scenic Passes" },
  { title: "BALI", sub: "Private Villas & Culture" },
  { title: "SINGAPORE", sub: "City Icons & Cruises" },
  { title: "THAILAND", sub: "Island Hopping & Resorts" },
  { title: "JAPAN", sub: "Kyoto & Tokyo Trails" },
  { title: "KASHMIR", sub: "Himalayan Boutique Stays" },
  { title: "KERALA", sub: "Backwaters & Tea Estates" },
  { title: "EUROPE", sub: "Multi-Country Circuits" },
  { title: "VIETNAM", sub: "Halong Bay & Heritage" },
  { title: "MAURITIUS", sub: "Coastal & Lagoon Retreats" },
];

/**
 * Multi-page Royal Emerald & Champagne Gold Concierge Folio rendered inside
 * `.quote-print-sheet` for Print / Save-as-PDF across Quotes and public share links.
 */
export function PrintableQuoteSheet({
  quote,
  matchedPackage,
  preparedByName,
  preparedByPhone,
  preparedByEmail,
  bankAccounts = [],
}: PrintableQuoteSheetProps) {
  const inclusions =
    matchedPackage?.inclusions && matchedPackage.inclusions.length > 0
      ? matchedPackage.inclusions
      : DEFAULT_INCLUSIONS;
  const exclusions =
    matchedPackage?.exclusions && matchedPackage.exclusions.length > 0
      ? matchedPackage.exclusions
      : DEFAULT_EXCLUSIONS;
  const itinerary = quote.itinerary ?? matchedPackage?.itinerary ?? [];
  const resolvedDays = quote.days ?? matchedPackage?.days ?? 0;
  const resolvedNights = quote.nights ?? matchedPackage?.nights ?? 0;
  const durationLabel =
    resolvedDays > 0 ? `${resolvedDays} Days / ${resolvedNights} Nights` : null;
  const itineraryHeading =
    resolvedDays > 0
      ? `${String(resolvedDays).padStart(2, "0")} DAYS · ${String(resolvedNights).padStart(2, "0")} NIGHTS`
      : quote.destination.toUpperCase();

  const passengerCount = Math.max(1, quote.travellers || 1);
  const perPersonCost =
    quote.pricePerPerson && quote.pricePerPerson > 0
      ? quote.pricePerPerson
      : Math.round(quote.sellingPrice / passengerCount);
  const paxBreakdown =
    quote.adults !== undefined
      ? `${quote.adults} Adult${quote.adults === 1 ? "" : "s"}${
          quote.children && quote.children > 0
            ? ` + ${quote.children} Child${quote.children === 1 ? "" : "ren"}`
            : ""
        }`
      : `${passengerCount} ${passengerCount === 1 ? "Passenger" : "Passengers"}`;

  const coverImage = matchedPackage?.image || packageImageFromKey(undefined, quote.destination);
  const primaryBank = bankAccounts.find((account) => account.type === "Bank") ?? bankAccounts[0];
  const advisorName = preparedByName?.trim() || "SHIV Concierge Desk";
  const advisorPhone = preparedByPhone?.trim() || "+91 98400 00001";
  const advisorEmail = preparedByEmail?.trim() || "concierge@shivtravels.com";
  const issueDate = quote.bookedDate || quote.createdAt;

  return (
    <section
      className="quote-print-sheet sh-folio"
      aria-label={`Printable quotation ${quote.id}`}
    >
      {/* PAGE 1: ASYMMETRICAL PALACE EMERALD & FULL-BLEED PHOTO COVER */}
      <article className="sh-folio-page sh-folio-cover">
        <aside className="sh-folio-cover-spine">
          <div className="sh-folio-crest-block">
            <svg
              className="sh-folio-crest-svg"
              viewBox="0 0 64 64"
              aria-hidden="true"
            >
              <polygon
                points="32,3 53,12 61,32 53,52 32,61 11,52 3,32 11,12"
                fill="none"
                stroke="#d4af37"
                strokeWidth="1.6"
              />
              <polygon
                points="32,8 49,15 56,32 49,49 32,56 15,49 8,32 15,15"
                fill="none"
                stroke="#d4af37"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <text
                x="32"
                y="40"
                textAnchor="middle"
                fill="#f5e6b3"
                fontFamily="Fraunces, Georgia, serif"
                fontSize="24"
                fontWeight="700"
              >
                S
              </text>
            </svg>
            <div className="sh-folio-crest-text">
              <strong>SHIV</strong>
              <span>TRAVELS &amp; HOLIDAYS</span>
              <small>Private Concierge Folio</small>
            </div>
          </div>

          <div className="sh-folio-spine-meta">
            <div className="sh-folio-spine-field">
              <span>PROPOSAL REF</span>
              <strong className="is-mono">{quote.id}</strong>
            </div>

            <div className="sh-folio-spine-divider" aria-hidden="true" />

            <div className="sh-folio-spine-field">
              <span>PREPARED EXCLUSIVELY FOR</span>
              <strong className="is-serif-guest">{quote.customerName}</strong>
              {quote.phone && <small>{quote.phone}</small>}
            </div>

            <div className="sh-folio-spine-field">
              <span>ISSUE DATE</span>
              <strong>{issueDate}</strong>
            </div>

            <div className="sh-folio-spine-field">
              <span>TRAVEL CURATOR</span>
              <strong>{advisorName}</strong>
              <small>{advisorPhone}</small>
              <small>{advisorEmail}</small>
            </div>
          </div>

          <div className="sh-folio-spine-quote-box">
            <span>TOTAL INVESTMENT</span>
            <strong>{formatCurrency(quote.sellingPrice)}</strong>
            <small>{formatCurrency(perPersonCost)} per guest · {paxBreakdown}</small>
          </div>
        </aside>

        <div className="sh-folio-cover-stage">
          <figure className="sh-folio-cover-photo-wrap">
            <img
              src={coverImage}
              alt={`${quote.destination} destination showcase`}
              className="sh-folio-cover-photo"
            />
            <figcaption className="sh-folio-cover-photo-plate">
              <span>{quote.destination.toUpperCase()} EDITION</span>
              <span>CURATED BESPOKE DEPARTURE</span>
            </figcaption>
          </figure>

          <div className="sh-folio-cover-editorial">
            <span className="sh-folio-cover-kicker">
              PRIVATE HOLIDAY PROPOSAL{durationLabel ? ` · ${durationLabel.toUpperCase()}` : ""}
            </span>
            <h1>{quote.tripTitle || `Curated ${quote.destination} Journey`}</h1>
            <div className="sh-folio-gold-rule" aria-hidden="true" />

            <dl className="sh-folio-cover-specs">
              <div>
                <dt>
                  <MapPin size={11} aria-hidden="true" /> Destination
                </dt>
                <dd>{quote.destination}</dd>
              </div>
              <div>
                <dt>
                  <Clock size={11} aria-hidden="true" /> Duration
                </dt>
                <dd>{durationLabel || "Custom Schedule"}</dd>
              </div>
              <div>
                <dt>
                  <CalendarDays size={11} aria-hidden="true" /> Travel Dates
                </dt>
                <dd>
                  {quote.travelDate}
                  {quote.returnDate ? ` → ${quote.returnDate}` : ""}
                </dd>
              </div>
              <div>
                <dt>
                  <Users size={11} aria-hidden="true" /> Party Size
                </dt>
                <dd>{paxBreakdown}</dd>
              </div>
            </dl>
          </div>
        </div>
      </article>

      {/* PAGE 2: CONCIERGE SUMMARY LEDGER & DAY-BY-DAY TIMELINE */}
      <article className="sh-folio-page sh-folio-ivory-page">
        <div className="sh-folio-reg-tl" aria-hidden="true" />
        <div className="sh-folio-reg-br" aria-hidden="true" />

        <header className="sh-folio-page-header">
          <div className="sh-folio-header-brand">
            <Compass size={13} aria-hidden="true" />
            <span>SHIV TRAVELS &amp; HOLIDAYS · JOURNEY DOSSIER</span>
          </div>
          <span className="is-mono">
            {quote.id} · {quote.customerName}
          </span>
        </header>

        <h2 className="sh-folio-heading">Summary Sheet</h2>

        <dl className="sh-folio-ledger-grid">
          <div>
            <dt>Destination</dt>
            <dd>{quote.destination}</dd>
          </div>
          <div>
            <dt>Proposal Title</dt>
            <dd>{quote.tripTitle || `Curated ${quote.destination} Holiday`}</dd>
          </div>
          <div>
            <dt>Lead Guest</dt>
            <dd>
              {quote.customerName}
              {quote.phone ? ` · ${quote.phone}` : ""}
              {quote.email ? ` · ${quote.email}` : ""}
            </dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{durationLabel || "Custom Schedule"}</dd>
          </div>
          <div>
            <dt>Travellers</dt>
            <dd>{paxBreakdown}</dd>
          </div>
          <div>
            <dt>Issue Date</dt>
            <dd>{issueDate}</dd>
          </div>
          <div>
            <dt>Departure &amp; Return</dt>
            <dd>
              {quote.travelDate}
              {quote.returnDate ? `  →  ${quote.returnDate}` : ""}
            </dd>
          </div>
          {(matchedPackage?.hotelCategory || matchedPackage?.mealPlan || quote.roomPreference) && (
            <div>
              <dt>Stay &amp; Dining</dt>
              <dd>
                {[
                  matchedPackage?.hotelCategory,
                  matchedPackage?.mealPlan,
                  quote.roomPreference,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </dd>
            </div>
          )}
          <div className="is-span">
            <dt>Concierge Note</dt>
            <dd>
              {quote.notes?.trim() ||
                "Contracted room blocks and private transfer windows are held upon booking confirmation."}
            </dd>
          </div>
        </dl>

        <div className="sh-folio-keycard-strip">
          <div>
            <span>CHECK-IN</span>
            <strong>{quote.travelDate}</strong>
          </div>
          <div>
            <span>CHECK-OUT</span>
            <strong>{quote.returnDate || "As per schedule"}</strong>
          </div>
          <div>
            <span>ACCOMMODATION</span>
            <strong>{matchedPackage?.hotelCategory || "Handpicked Luxury"}</strong>
          </div>
          <div>
            <span>DINING PLAN</span>
            <strong>{matchedPackage?.mealPlan || "As per inclusions"}</strong>
          </div>
        </div>

        <section className="sh-folio-itinerary">
          <div className="sh-folio-itinerary-header">
            <h3>Day-by-Day Itinerary</h3>
            <span>{itineraryHeading}</span>
          </div>

          {itinerary.length === 0 ? (
            <p className="sh-folio-empty-state">
              Your bespoke day-by-day touring schedule will be calibrated alongside your dedicated
              SHIV concierge upon booking confirmation.
            </p>
          ) : (
            <div className="sh-folio-timeline">
              {itinerary.map((day, index) => {
                const filledSlots = sortSlotsChronologically(
                  day.slots.filter(
                    (slot) =>
                      (slot.title ?? "").trim().length > 0 || slot.activity.trim().length > 0,
                  ),
                );
                return (
                  <div className="sh-folio-day-entry" key={day.id}>
                    <div className="sh-folio-day-marker" aria-hidden="true">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="sh-folio-day-content">
                      <div className="sh-folio-day-head">
                        <span>{day.day}</span>
                        <strong>{day.title || "Bespoke Day Experience"}</strong>
                      </div>
                      {day.detail && <p className="sh-folio-day-detail">{day.detail}</p>}
                      {filledSlots.length > 0 && (
                        <ul className="sh-folio-slot-rows">
                          {filledSlots.map((slot) => {
                            const slotTitle = (slot.title ?? "").trim();
                            const slotDesc = slot.activity.trim();
                            return (
                              <li key={slot.id}>
                                <time>{formatItineraryTime(slot.time)}</time>
                                <div>
                                  {slotTitle && <strong>{slotTitle}</strong>}
                                  {slotTitle && slotDesc ? " — " : ""}
                                  {slotDesc && <span>{slotDesc}</span>}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </article>

      {/* PAGE 3: INVESTMENT PLAQUE, INCLUSIONS & RESERVATION POLICY */}
      <article className="sh-folio-page sh-folio-ivory-page">
        <div className="sh-folio-reg-tl" aria-hidden="true" />
        <div className="sh-folio-reg-br" aria-hidden="true" />

        <header className="sh-folio-page-header">
          <div className="sh-folio-header-brand">
            <Compass size={13} aria-hidden="true" />
            <span>SHIV TRAVELS &amp; HOLIDAYS · INVESTMENT &amp; SCOPE</span>
          </div>
          <span className="is-mono">REF {quote.id}</span>
        </header>

        <h2 className="sh-folio-heading">Package Investment</h2>

        <div className="sh-folio-investment-plaque">
          <div className="sh-folio-invest-primary">
            <span>TOTAL QUOTATION INVESTMENT · {paxBreakdown.toUpperCase()}</span>
            <strong>{formatCurrency(quote.sellingPrice)}</strong>
          </div>
          <div className="sh-folio-invest-metrics">
            <div>
              <span>PER TRAVELLER</span>
              <strong>{formatCurrency(perPersonCost)}</strong>
            </div>
            {quote.tokenAmount && quote.tokenAmount > 0 && (
              <div>
                <span>CONFIRMATION TOKEN</span>
                <strong>{formatCurrency(quote.tokenAmount)}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="sh-folio-scope-columns">
          <div className="sh-folio-scope-col is-include">
            <h3>Included in Your Journey</h3>
            <ul>
              {inclusions.map((item) => (
                <li key={item}>
                  <Check size={12} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="sh-folio-scope-col is-exclude">
            <h3>Personal Account / Excluded</h3>
            <ul>
              {exclusions.map((item) => (
                <li key={item}>
                  <Minus size={12} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="sh-folio-advisory-band">
          <div className="sh-folio-advisory-col">
            <h3>Reservation &amp; Payment Schedule</h3>
            <ol>
              <li>
                Booking confirmation requires 60% advance settlement; the remaining 40% balance is
                payable 15 days prior to scheduled departure.
              </li>
              <li>
                Hotel rooms and airfare blocks are subject to live availability at booking; if a
                property sells out, a comparable or upgraded category will be proposed.
              </li>
            </ol>
          </div>

          <div className="sh-folio-advisory-col">
            <h3>Essential Travel Notes</h3>
            <ul>
              <li>No reservations are blocked yet; this is a formal tailored proposal.</li>
              <li>Daily sightseeing order may adjust locally based on weather or venue hours.</li>
              <li>Please complete airline web check-in 48 hours prior to departure.</li>
              <li>Flight schedule revisions or cancellations remain governed by carrier rules.</li>
            </ul>
          </div>
        </div>
      </article>

      {/* PAGE 4: TERMS, PRIVATE BANK SETTLEMENT & CONCIERGE PASS */}
      <article className="sh-folio-page sh-folio-ivory-page">
        <div className="sh-folio-reg-tl" aria-hidden="true" />
        <div className="sh-folio-reg-br" aria-hidden="true" />

        <header className="sh-folio-page-header">
          <div className="sh-folio-header-brand">
            <Compass size={13} aria-hidden="true" />
            <span>SHIV TRAVELS &amp; HOLIDAYS · TERMS &amp; SETTLEMENT</span>
          </div>
          <span className="is-mono">REF {quote.id}</span>
        </header>

        <h2 className="sh-folio-heading">Terms and Conditions</h2>

        <div className="sh-folio-terms-list">
          <ol>
            <li>
              Once confirmed, cancellations requested within 30 days of arrival incur actual
              airline, hotel, and ground supplier retention slabs.
            </li>
            <li>
              Bookings made within 30 days of departure require immediate reconfirmation and advance
              settlement to secure hotel rooms and flight inventory.
            </li>
            <li>
              Valid original government photo ID / passport (with minimum 6 months validity for
              international travel) is mandatory at check-in for every traveller.
            </li>
            <li>
              Standard hotel check-in is 15:00 hrs and check-out is 11:00–12:00 hrs. Early
              check-in or late check-out remains subject to property discretion.
            </li>
            <li>
              Children above 12 years qualify as adults for hotel room occupancy (typically maximum 3
              adults or 2 adults + 2 children per standard room).
            </li>
            <li>
              Airport or intercity transfers between 23:00 hrs and 07:00 hrs may carry local
              night-service surcharges as per destination transport tariffs.
            </li>
            <li>
              The final confirmed operational service voucher supersedes preliminary proposal timing
              estimates.
            </li>
          </ol>
        </div>

        <div className="sh-folio-settlement-row">
          <div className="sh-folio-bank-ledger">
            <h3>Account Details</h3>
            <dl>
              <div>
                <dt>Beneficiary Name</dt>
                <dd>
                  {primaryBank?.name
                    ? `SHIV Travels (${primaryBank.name})`
                    : "SHIV TRAVELS & HOLIDAYS"}
                </dd>
              </div>
              <div>
                <dt>Bank Name</dt>
                <dd>{primaryBank?.bankName || "Primary Business Current Account"}</dd>
              </div>
              <div>
                <dt>Account Number</dt>
                <dd className="is-mono">
                  {primaryBank?.accountNumber || "Shared upon booking confirmation"}
                </dd>
              </div>
              <div>
                <dt>Account Type</dt>
                <dd>{primaryBank?.type || "Current / Business"}</dd>
              </div>
              <div>
                <dt>Wire Reference</dt>
                <dd>
                  {quote.id} · {quote.customerName}
                </dd>
              </div>
            </dl>
          </div>

          <div className="sh-folio-confirm-plaque">
            <span className="sh-folio-confirm-kicker">CONCIERGE CONFIRMATION</span>
            <svg
              className="sh-folio-qr-svg"
              viewBox="0 0 160 160"
              role="img"
              aria-label="SHIV Travels booking confirmation QR code"
            >
              <rect width="160" height="160" rx="8" fill="#faf8f3" />
              <rect x="12" y="12" width="38" height="38" rx="3" fill="#022c22" />
              <rect x="18" y="18" width="26" height="26" rx="2" fill="#faf8f3" />
              <rect x="24" y="24" width="14" height="14" fill="#b45309" />

              <rect x="110" y="12" width="38" height="38" rx="3" fill="#022c22" />
              <rect x="116" y="18" width="26" height="26" rx="2" fill="#faf8f3" />
              <rect x="122" y="24" width="14" height="14" fill="#b45309" />

              <rect x="12" y="110" width="38" height="38" rx="3" fill="#022c22" />
              <rect x="18" y="116" width="26" height="26" rx="2" fill="#faf8f3" />
              <rect x="24" y="122" width="14" height="14" fill="#b45309" />

              <g fill="#022c22">
                <rect x="60" y="14" width="9" height="9" />
                <rect x="76" y="14" width="9" height="9" />
                <rect x="92" y="14" width="9" height="9" />
                <rect x="60" y="30" width="9" height="9" />
                <rect x="84" y="30" width="16" height="9" />
                <rect x="14" y="60" width="9" height="9" />
                <rect x="30" y="60" width="16" height="9" />
                <rect x="60" y="60" width="40" height="40" rx="5" fill="#064e3b" />
                <rect x="67" y="67" width="26" height="26" rx="3" fill="#faf8f3" />
                <rect x="73" y="73" width="14" height="14" rx="2" fill="#b45309" />
                <rect x="110" y="60" width="9" height="16" />
                <rect x="126" y="60" width="22" height="9" />
                <rect x="14" y="78" width="16" height="9" />
                <rect x="38" y="78" width="12" height="16" />
                <rect x="118" y="84" width="14" height="9" />
                <rect x="138" y="78" width="10" height="22" />
                <rect x="60" y="110" width="16" height="9" />
                <rect x="84" y="110" width="16" height="9" />
                <rect x="110" y="110" width="9" height="16" />
                <rect x="126" y="110" width="22" height="9" />
                <rect x="60" y="126" width="9" height="22" />
                <rect x="78" y="128" width="22" height="9" />
                <rect x="110" y="134" width="16" height="14" />
                <rect x="132" y="126" width="16" height="22" />
              </g>
            </svg>
            <strong>Scan &amp; Confirm Booking</strong>
            <small>
              {quote.id} · {formatCurrency(quote.sellingPrice)}
            </small>
          </div>
        </div>

        <div className="sh-folio-curator-signoff">
          <div>
            <strong>Tailored Adjustments Welcome</strong>
            <p>
              Reach your curator directly to modify hotel tiers, room configurations, flight
              connections, or private excursion timings prior to lock-in.
            </p>
          </div>
          <div className="sh-folio-curator-badge">
            <strong>{advisorName}</strong>
            <span>
              <Phone size={11} aria-hidden="true" /> {advisorPhone}
            </span>
            <span>
              <Mail size={11} aria-hidden="true" /> {advisorEmail}
            </span>
          </div>
        </div>
      </article>

      {/* PAGE 5: THE SHIV STANDARD, GUEST ENDORSEMENTS & DESTINATION DESK */}
      <article className="sh-folio-page sh-folio-ivory-page sh-folio-back-folio">
        <div className="sh-folio-reg-tl" aria-hidden="true" />
        <div className="sh-folio-reg-br" aria-hidden="true" />

        <div className="sh-folio-emerald-banner">
          <div>
            <span className="sh-folio-banner-kicker">SHIV TRAVELS &amp; HOLIDAYS · PEDIGREE</span>
            <h2>THE SHIV STANDARD</h2>
            <p>
              Private-concierge travel design powered by vetted luxury properties, contracted
              ground teams, and continuous guest stewardship.
            </p>
          </div>
          <div className="sh-folio-seal-metrics">
            <div className="sh-folio-seal-item">
              <div className="sh-folio-stars" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={10} fill="#f3e5ab" color="#f3e5ab" />
                ))}
              </div>
              <strong>4.9 / 5.0</strong>
              <span>Guest Rating</span>
            </div>
            <div className="sh-folio-seal-item">
              <strong>95.4%</strong>
              <span>Repeat Guests</span>
            </div>
          </div>
        </div>

        <div className="sh-folio-pillars-grid">
          <div className="sh-folio-pillar">
            <Users size={16} aria-hidden="true" />
            <div>
              <h3>Destination Architects</h3>
              <p>Senior specialists coordinating flights, visas, rooms, and daily logistics.</p>
            </div>
          </div>
          <div className="sh-folio-pillar">
            <Award size={16} aria-hidden="true" />
            <div>
              <h3>Contracted DMC Rates</h3>
              <p>Direct local partnerships delivering transparent value with zero markups.</p>
            </div>
          </div>
          <div className="sh-folio-pillar">
            <ShieldCheck size={16} aria-hidden="true" />
            <div>
              <h3>Audited Stays &amp; Fleet</h3>
              <p>Personally vetted hotels, private villas, and uniformed chauffeur fleets.</p>
            </div>
          </div>
          <div className="sh-folio-pillar">
            <Clock size={16} aria-hidden="true" />
            <div>
              <h3>24×7 Live Concierge</h3>
              <p>Round-the-clock human assistance from airport departure through return home.</p>
            </div>
          </div>
        </div>

        <section className="sh-folio-quotes-block">
          <div className="sh-folio-sublabel">
            <Sparkles size={13} aria-hidden="true" />
            <span>GUEST STORIES</span>
          </div>
          <div className="sh-folio-quotes-grid">
            {GUEST_STORIES.map((story) => (
              <blockquote className="sh-folio-pullquote" key={story.guest}>
                <p>&ldquo;{story.quote}&rdquo;</p>
                <footer>
                  <span className="sh-folio-monogram-chip" aria-hidden="true">
                    {story.initials}
                  </span>
                  <div>
                    <strong>{story.guest}</strong>
                    <small>{story.route}</small>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        <section className="sh-folio-destinations-block">
          <div className="sh-folio-sublabel">
            <Globe2 size={13} aria-hidden="true" />
            <span>SIGNATURE DESTINATION DESKS</span>
          </div>
          <div className="sh-folio-dest-grid">
            {DESTINATION_SPECIALTIES.map((item) => (
              <div className="sh-folio-dest-cell" key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.sub}</span>
              </div>
            ))}
          </div>
        </section>

        <footer className="sh-folio-closing-bar">
          <div>
            <strong>SHIV TRAVELS &amp; HOLIDAYS</strong>
            <span>Curated Journeys · Tailored Concierge</span>
          </div>
          <div className="sh-folio-closing-right">
            <span>{advisorPhone}</span>
            <span>{advisorEmail}</span>
          </div>
        </footer>
      </article>
    </section>
  );
}
