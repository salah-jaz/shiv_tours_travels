import type {
  Lead,
  LeadFollowUpChannel,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PackageCharges,
  Quote,
  TravelPackage,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
import { resolveQuoteItinerary } from "@/lib/travel-itinerary";
import { nextScopedId } from "@/lib/travel-pipeline";

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const ABBREVIATION_BEFORE_DOT = new Set([
  "eg",
  "e.g",
  "ie",
  "i.e",
  "etc",
  "approx",
  "incl",
  "excl",
  "hrs",
  "hr",
  "nos",
  "no",
  "rs",
  "mr",
  "mrs",
  "ms",
  "dr",
  "st",
  "vs",
]);

const BULLET_CHAR_SPLIT_RE = /\n|[•●◦▪▫‣✓✔✕✖✗✘]+/;
const LEADING_BULLET_RE = /^[•●◦▪▫‣✓✔✕✖✗✘\-*]+\s*/;
const LEADING_NUMBER_RE = /^\d{1,2}[.)]\s+/;

function splitSentenceParagraph(text: string): string[] {
  const parts: string[] = [];
  let start = 0;
  const pattern = /([.!?])\s+(?=[A-Z0-9])/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const endIdx = match.index + (match[1]?.length ?? 1);
    const before = text.slice(start, match.index);
    const lastToken = before.split(/\s+/).pop() ?? "";
    const normalizedToken = lastToken.replace(/[^a-zA-Z0-9.]/g, "").toLowerCase();

    const isAbbreviation =
      ABBREVIATION_BEFORE_DOT.has(normalizedToken) ||
      /^\d+$/.test(normalizedToken) ||
      /^(?:[a-z]\.){1,}[a-z]?$/i.test(normalizedToken) ||
      /^[a-z]$/i.test(normalizedToken);

    if (isAbbreviation) {
      continue;
    }

    const slice = text.slice(start, endIdx).trim();
    if (slice) parts.push(slice);
    start = match.index + match[0].length;
  }

  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts.length > 0 ? parts : [text];
}

/**
 * Splits a raw inclusions/exclusions string (newlines, bullets, numbered items,
 * semicolons, sentence paragraphs, or comma-separated tags) into clean points.
 */
export function parsePackagePoints(
  raw: string,
  options?: { stripLeadingNumbers?: boolean; allowCommaSplit?: boolean },
): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const normalized = trimmed.replace(/\r\n?/g, "\n");
  const hasExplicitMultiline = normalized.includes("\n");
  const allowCommaSplit = options?.allowCommaSplit ?? true;
  const primaryChunks = normalized
    .split(BULLET_CHAR_SPLIT_RE)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const results: string[] = [];

  for (const chunk of primaryChunks) {
    const semiParts = chunk
      .split(/;/)
      .map((part) => part.trim())
      .filter(Boolean);

    for (const semiPart of semiParts) {
      const numberedMatches = semiPart.match(/(?:^|\s)\d{1,2}[.)]\s+/g);
      const numberedParts =
        (numberedMatches?.length ?? 0) >= 2
          ? semiPart
              .split(/(?:^|\s+)(?=\d{1,2}[.)]\s+)/)
              .map((part) => part.trim())
              .filter(Boolean)
          : [semiPart];

      for (const part of numberedParts) {
        const sentenceParts = splitSentenceParagraph(part);
        const canSplitCommas =
          allowCommaSplit && !hasExplicitMultiline && sentenceParts.length === 1;
        const commaParts = canSplitCommas
          ? sentenceParts.flatMap((sentence) =>
              sentence
                .split(/(?<!\d),|,(?!\d)/)
                .map((item) => item.trim())
                .filter(Boolean),
            )
          : sentenceParts;

        for (const item of commaParts) {
          let cleaned = item
            .replace(LEADING_BULLET_RE, "")
            .replace(/[,;]+$/, "")
            .trim();
          if (options?.stripLeadingNumbers) {
            cleaned = cleaned.replace(LEADING_NUMBER_RE, "").trim();
          }
          if (cleaned) {
            results.push(cleaned);
          }
        }
      }
    }
  }

  return results;
}

/**
 * Normalizes a package's inclusions or exclusions list into clean bullet points,
 * splitting any legacy multi-line, bulleted, or paragraph entries.
 */
export function normalizePackagePoints(
  items?: string[] | string | null,
  options?: { stripLeadingNumbers?: boolean },
): string[] {
  if (!items) return [];
  const rawList = Array.isArray(items) ? items : [items];
  const allowCommaSplit = !Array.isArray(items) || rawList.length <= 1;
  return rawList.flatMap((entry) =>
    typeof entry === "string"
      ? parsePackagePoints(entry, { ...options, allowCommaSplit })
      : [],
  );
}

export type PipelineColumnKey = "New" | "Contacted" | "Proposal sent" | "Won" | "Lost";

export type CallbackRangeKey = "overdue" | "today" | "this_week" | "next_30_days" | "all_open";

export function isGroupTripLead(lead: Pick<Lead, "groupTripId" | "tripType">): boolean {
  return Boolean(lead.groupTripId?.trim()) || lead.tripType === "Group Tour";
}

export function isPackageLead(lead: Pick<Lead, "groupTripId" | "tripType" | "packageId">): boolean {
  return !isGroupTripLead(lead) && Boolean(lead.packageId?.trim());
}

export function getPipelineColumn(status: LeadStatus): PipelineColumnKey {
  if (status === "New") return "New";
  if (status === "Contacted") return "Contacted";
  if (status === "Won") return "Won";
  if (status === "Lost") return "Lost";
  return "Proposal sent";
}

export type LeadFormDetailFields = {
  name: string;
  phone: string;
  email: string;
  whatsapp: string;
  city: string;
  company: string;
  destination: string;
  departureCity: string;
  tripType: string;
  packageId: string;
  groupTripId: string;
  roomPreference: string;
  travelDate: string;
  returnDate: string;
  nights: string;
  budget: string;
  budgetType: string;
  adults: string;
  children: string;
  infants: string;
  hotelCategory: string;
  mealPlan: string;
  visaRequired: string;
  flightRequired: string;
  source: string;
  priority: string;
  assignedTo: string;
  followUp: string;
  followUpTime: string;
  followUpType: string;
  notes: string;
};

const LEAD_EXTRA_STRING_FIELDS: readonly Exclude<
  keyof LeadFormDetailFields,
  "name" | "phone" | "budget"
>[] = [
  "email",
  "whatsapp",
  "city",
  "company",
  "destination",
  "departureCity",
  "tripType",
  "packageId",
  "groupTripId",
  "roomPreference",
  "travelDate",
  "returnDate",
  "nights",
  "budgetType",
  "adults",
  "children",
  "infants",
  "hotelCategory",
  "mealPlan",
  "visaRequired",
  "flightRequired",
  "source",
  "priority",
  "assignedTo",
  "followUp",
  "followUpTime",
  "followUpType",
  "notes",
];

const LEAD_OPTIONAL_TEXT_FIELDS: readonly Exclude<
  keyof LeadFormDetailFields,
  "name" | "phone" | "budget" | "assignedTo"
>[] = [
  "email",
  "whatsapp",
  "city",
  "company",
  "destination",
  "departureCity",
  "packageId",
  "groupTripId",
  "travelDate",
  "returnDate",
  "notes",
];

/**
 * Returns true when any field other than `name` and `phone` differs from `baseline`.
 */
export function hasLeadDetailsChangedBeyondNameAndPhone(
  current: LeadFormDetailFields,
  baseline: LeadFormDetailFields,
): boolean {
  if ((Number(current.budget) || 0) !== (Number(baseline.budget) || 0)) {
    return true;
  }
  return LEAD_EXTRA_STRING_FIELDS.some(
    (field) => current[field].trim() !== baseline[field].trim(),
  );
}

/**
 * Returns true when a newly created lead has any detail entered beyond `name` and `phone`.
 */
export function hasNewLeadExtraDetails(
  current: LeadFormDetailFields,
  baseline: LeadFormDetailFields,
  isAdmin = true,
): boolean {
  if ((Number(current.budget) || 0) > 0) return true;
  if (isAdmin && current.assignedTo.trim().length > 0) return true;
  if (LEAD_OPTIONAL_TEXT_FIELDS.some((field) => current[field].trim().length > 0)) {
    return true;
  }
  return hasLeadDetailsChangedBeyondNameAndPhone(current, baseline);
}

export function getLeadInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]!.charAt(0)}${parts[1]!.charAt(0)}`.toUpperCase();
}

export function parseDeskDate(value?: string): Date | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed || trimmed === "—" || trimmed === "TBD") return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(trimmed);
  if (match) {
    const day = Number(match[1]);
    const month = MONTHS[match[2]!.toLowerCase()];
    const year = Number(match[3]);
    if (month !== undefined) {
      const parsed = new Date(year, month, day, 12, 0, 0, 0);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
  }

  return null;
}

export function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function diffDaysFromToday(targetDate: Date, referenceDate: Date = new Date()): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(targetDate) - startOfDay(referenceDate)) / msPerDay);
}

export type FollowUpUrgency = "overdue" | "today" | "upcoming" | "none";

export function getFollowUpUrgency(
  followUp?: string,
  status?: LeadStatus,
  referenceDate: Date = new Date(),
): FollowUpUrgency {
  if (status === "Won" || status === "Lost") return "none";
  const parsed = parseDeskDate(followUp);
  if (!parsed) return "none";

  const delta = diffDaysFromToday(parsed, referenceDate);
  if (delta < 0) return "overdue";
  if (delta === 0) return "today";
  return "upcoming";
}

export type LeadCallbackInfo = {
  urgency: FollowUpUrgency;
  daysDiff: number | null;
  isOpen: boolean;
  isOverdue: boolean;
  isToday: boolean;
  isThisWeek: boolean;
  isNext30Days: boolean;
  isUnscheduled: boolean;
  reminderLabel: string;
};

export function getLeadCallbackInfo(
  lead: Pick<Lead, "followUp" | "followUpTime" | "status">,
  referenceDate: Date = new Date(),
): LeadCallbackInfo {
  const isOpen = lead.status !== "Won" && lead.status !== "Lost";
  if (!isOpen) {
    return {
      urgency: "none",
      daysDiff: null,
      isOpen: false,
      isOverdue: false,
      isToday: false,
      isThisWeek: false,
      isNext30Days: false,
      isUnscheduled: false,
      reminderLabel: lead.status,
    };
  }

  const parsed = parseDeskDate(lead.followUp);
  if (!parsed) {
    return {
      urgency: "none",
      daysDiff: null,
      isOpen: true,
      isOverdue: false,
      isToday: false,
      isThisWeek: false,
      isNext30Days: false,
      isUnscheduled: true,
      reminderLabel: "No follow-up set",
    };
  }

  const daysDiff = diffDaysFromToday(parsed, referenceDate);
  const timeSuffix = lead.followUpTime ? ` · ${lead.followUpTime}` : "";
  if (daysDiff < 0) {
    const overdueDays = Math.abs(daysDiff);
    return {
      urgency: "overdue",
      daysDiff,
      isOpen: true,
      isOverdue: true,
      isToday: false,
      isThisWeek: false,
      isNext30Days: false,
      isUnscheduled: false,
      reminderLabel: `Overdue · ${overdueDays}d late`,
    };
  }
  if (daysDiff === 0) {
    return {
      urgency: "today",
      daysDiff: 0,
      isOpen: true,
      isOverdue: false,
      isToday: true,
      isThisWeek: true,
      isNext30Days: true,
      isUnscheduled: false,
      reminderLabel: `Due today${timeSuffix}`,
    };
  }

  const reminderLabel =
    daysDiff === 1
      ? `Tomorrow${timeSuffix}`
      : daysDiff <= 7
        ? `In ${daysDiff}d${timeSuffix}`
        : `${lead.followUp}${timeSuffix}`;

  return {
    urgency: "upcoming",
    daysDiff,
    isOpen: true,
    isOverdue: false,
    isToday: false,
    isThisWeek: daysDiff <= 7,
    isNext30Days: daysDiff <= 30,
    isUnscheduled: false,
    reminderLabel,
  };
}

export function matchesCallbackRange(
  lead: Pick<Lead, "followUp" | "followUpTime" | "status">,
  range: CallbackRangeKey,
  referenceDate: Date = new Date(),
): boolean {
  const info = getLeadCallbackInfo(lead, referenceDate);
  if (!info.isOpen) return false;

  switch (range) {
    case "overdue":
      return info.isOverdue;
    case "today":
      return info.isToday;
    case "this_week":
      return info.isThisWeek;
    case "next_30_days":
      return info.isNext30Days;
    case "all_open":
      return true;
  }
}

export function sortLeadsForCallbacks(leads: Lead[], referenceDate: Date = new Date()): Lead[] {
  return [...leads].sort((a, b) => {
    const infoA = getLeadCallbackInfo(a, referenceDate);
    const infoB = getLeadCallbackInfo(b, referenceDate);

    // Scheduled items before unscheduled
    if (infoA.daysDiff === null && infoB.daysDiff !== null) return 1;
    if (infoA.daysDiff !== null && infoB.daysDiff === null) return -1;
    if (infoA.daysDiff !== null && infoB.daysDiff !== null) {
      if (infoA.daysDiff !== infoB.daysDiff) {
        return infoA.daysDiff - infoB.daysDiff;
      }
      return (a.followUpTime ?? "23:59").localeCompare(b.followUpTime ?? "23:59");
    }

    const priorityRank: Record<LeadPriority, number> = { Hot: 0, Warm: 1, Cold: 2 };
    const rankA = a.priority ? priorityRank[a.priority] : 3;
    const rankB = b.priority ? priorityRank[b.priority] : 3;
    return rankA - rankB;
  });
}

export function formatRelativeLeadAge(
  createdAt?: string,
  referenceDate: Date = new Date(),
): string {
  const parsed = parseDeskDate(createdAt);
  if (!parsed) return createdAt?.trim() || "Recently";
  const days = -diffDaysFromToday(parsed, referenceDate);
  if (days <= 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  return createdAt ?? "";
}

export function addDaysToIsoDate(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return baseIso;
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function normalizeDialDigits(phone?: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppFollowUpUrl(
  lead: Pick<Lead, "name" | "phone" | "whatsapp" | "destination">,
): string {
  const digits = normalizeDialDigits(lead.whatsapp || lead.phone);
  if (!digits) return "";
  const firstName = lead.name.trim().split(/\s+/)[0] || "there";
  const dest = lead.destination.trim() || "your upcoming trip";
  const message = `Hi ${firstName}, following up on your ${dest} trip inquiry from Shiv Tours & Travels. Let me know a good time to discuss options!`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export type SharedQuoteData = {
  id: string;
  customerName: string;
  destination: string;
  travelDate: string;
  returnDate?: string;
  departureCity?: string;
  travellers: number;
  adults?: number;
  children?: number;
  tripTitle: string;
  sellingPrice: number;
  serviceCharge?: number;
  charges?: Partial<PackageCharges>;
  status: Quote["status"];
  notes: string;
  createdAt: string;
  pricePerPerson?: number;
  tokenAmount?: number;
  roomPreference?: Quote["roomPreference"];
  groupTripId?: string;
  days?: number;
  nights?: number;
  hotelCategory?: string;
  mealPlan?: string;
  inclusions?: string[];
  exclusions?: string[];
  itinerary?: Quote["itinerary"];
};

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(encoded: string): string {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildSharedQuoteData(
  quote: Quote,
  matchedPackage?: TravelPackage,
): SharedQuoteData {
  const normalizedInclusions = normalizePackagePoints(matchedPackage?.inclusions, {
    stripLeadingNumbers: true,
  });
  const normalizedExclusions = normalizePackagePoints(matchedPackage?.exclusions, {
    stripLeadingNumbers: true,
  });
  const resolvedItinerary = resolveQuoteItinerary(quote, matchedPackage);

  return {
    id: quote.id,
    customerName: quote.customerName,
    destination: quote.destination,
    travelDate: quote.travelDate,
    ...(quote.returnDate ? { returnDate: quote.returnDate } : {}),
    ...(matchedPackage?.departureCity ? { departureCity: matchedPackage.departureCity } : {}),
    travellers: quote.travellers,
    ...(quote.adults !== undefined ? { adults: quote.adults } : {}),
    ...(quote.children !== undefined ? { children: quote.children } : {}),
    tripTitle: quote.tripTitle,
    sellingPrice: quote.sellingPrice,
    ...(quote.serviceCharge !== undefined ? { serviceCharge: quote.serviceCharge } : {}),
    ...(quote.charges ? { charges: quote.charges } : {}),
    status: quote.status,
    notes: quote.notes,
    createdAt: quote.createdAt,
    ...(quote.pricePerPerson && quote.pricePerPerson > 0
      ? { pricePerPerson: quote.pricePerPerson }
      : {}),
    ...(quote.tokenAmount && quote.tokenAmount > 0 ? { tokenAmount: quote.tokenAmount } : {}),
    ...(quote.roomPreference ? { roomPreference: quote.roomPreference } : {}),
    ...(quote.groupTripId ? { groupTripId: quote.groupTripId } : {}),
    ...(quote.days ?? matchedPackage?.days
      ? {
          days: quote.days ?? matchedPackage?.days ?? 0,
          nights:
            quote.nights ??
            matchedPackage?.nights ??
            Math.max((quote.days ?? matchedPackage?.days ?? 1) - 1, 0),
        }
      : {}),
    ...(matchedPackage?.hotelCategory ? { hotelCategory: matchedPackage.hotelCategory } : {}),
    ...(matchedPackage?.mealPlan ? { mealPlan: matchedPackage.mealPlan } : {}),
    ...(normalizedInclusions.length ? { inclusions: normalizedInclusions } : {}),
    ...(normalizedExclusions.length ? { exclusions: normalizedExclusions } : {}),
    ...(resolvedItinerary.length ? { itinerary: resolvedItinerary } : {}),
  };
}

export function saveSharedQuoteCache(_quote: Quote, _matchedPackage?: TravelPackage): void {
  // Quotes are stored in the database; browser storage is not used.
}

export function readSharedQuoteCache(_quoteId: string): SharedQuoteData | null {
  return null;
}

export function encodeQuoteSharePayload(quote: Quote, matchedPackage?: TravelPackage): string {
  return toBase64Url(JSON.stringify(buildSharedQuoteData(quote, matchedPackage)));
}

export function decodeQuoteSharePayload(encoded?: string | null): SharedQuoteData | null {
  if (!encoded?.trim()) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(encoded.trim())) as SharedQuoteData;
    if (!parsed || typeof parsed !== "object" || !parsed.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildQuoteShareUrl(
  quote: Pick<Quote, "id">,
  _matchedPackage?: TravelPackage,
  origin?: string,
): string {
  const resolvedOrigin =
    origin ??
    (typeof window !== "undefined" && window.location?.origin ? window.location.origin : "");
  return `${resolvedOrigin}/q/${encodeURIComponent(quote.id)}`;
}

export function buildQuoteWhatsAppUrl(
  quote: Quote,
  matchedPackage?: TravelPackage,
  fallbackPhone?: string,
  origin?: string,
): string {
  const digits = normalizeDialDigits(quote.phone || fallbackPhone);
  const firstName = quote.customerName.trim().split(/\s+/)[0] || "there";
  const tripName = quote.tripTitle?.trim() || `Trip to ${quote.destination}`;
  const shareUrl = buildQuoteShareUrl(quote, matchedPackage, origin);

  const lines: string[] = [
    `Hello ${firstName},`,
    `Here is your travel quotation from *SHIV Travels*:`,
    "",
    `*Quote ID:* ${quote.id}`,
    `*Trip:* ${tripName}`,
    `*Destination:* ${quote.destination}`,
    `*Travel Date:* ${quote.travelDate}`,
    `*Travellers:* ${quote.travellers} pax`,
    `*Total Quote:* ${formatCurrency(quote.sellingPrice)}`,
    "",
    `View full quotation, inclusions & day-by-day itinerary:`,
    shareUrl,
    "",
    "— SHIV Travels Desk",
  ];

  const encoded = encodeURIComponent(lines.join("\n"));
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildTelUrl(phone?: string): string {
  const clean = (phone ?? "").trim().replace(/[^\d+]/g, "");
  return clean ? `tel:${clean}` : "";
}

export function buildMailtoUrl(lead: Pick<Lead, "name" | "email" | "destination">): string {
  const email = (lead.email ?? "").trim();
  if (!email) return "";
  const firstName = lead.name.trim().split(/\s+/)[0] || "there";
  const dest = lead.destination.trim() || "your trip";
  const subject = `Your ${dest} trip inquiry · Shiv Tours & Travels`;
  const body = `Hi ${firstName},\n\nFollowing up regarding your ${dest} travel plans. Please let us know if you would like us to refine the itinerary or share updated options.\n\nWarm regards,\nShiv Tours & Travels`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const VALID_SOURCES: LeadSource[] = [
  "Website",
  "Referral",
  "Walk-in",
  "Instagram",
  "WhatsApp",
  "Phone Call",
  "Google Ads",
  "Corporate",
];

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseImportedLeadsCsv(params: {
  rawText: string;
  existingIds: string[];
  createdAtLabel: string;
  defaultFollowUpLabel: string;
}): { leads: Lead[]; skipped: number } {
  const lines = params.rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return { leads: [], skipped: 0 };

  const delimiter = lines[0]!.includes("\t") ? "\t" : ",";
  const firstCells = splitCsvLine(lines[0]!, delimiter).map((cell) => cell.toLowerCase());
  const hasHeader =
    firstCells.some((cell) => cell.includes("name") || cell.includes("client")) &&
    firstCells.some((cell) => cell.includes("phone") || cell.includes("destination"));

  const headerMap = new Map<string, number>();
  if (hasHeader) {
    firstCells.forEach((cell, idx) => {
      if (cell.includes("name") || cell.includes("client")) headerMap.set("name", idx);
      else if (cell.includes("phone") || cell.includes("mobile")) headerMap.set("phone", idx);
      else if (cell.includes("email")) headerMap.set("email", idx);
      else if (cell.includes("dest")) headerMap.set("destination", idx);
      else if (cell.includes("budget") || cell.includes("amount")) headerMap.set("budget", idx);
      else if (cell.includes("pax") || cell.includes("traveller")) headerMap.set("travellers", idx);
      else if (cell.includes("source")) headerMap.set("source", idx);
      else if (cell.includes("owner") || cell.includes("agent")) headerMap.set("assignedTo", idx);
      else if (cell.includes("city")) headerMap.set("city", idx);
      else if (cell.includes("follow")) headerMap.set("followUp", idx);
      else if (cell.includes("note")) headerMap.set("notes", idx);
    });
  }

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const takenIds = [...params.existingIds];
  const imported: Lead[] = [];
  let skipped = 0;

  for (const line of dataLines) {
    const cells = splitCsvLine(line, delimiter);
    const get = (key: string, fallbackIdx: number) => {
      const idx = headerMap.get(key);
      return (idx !== undefined ? cells[idx] : cells[fallbackIdx])?.trim() ?? "";
    };

    const name = get("name", 0);
    const phone = get("phone", 1);
    const destination = get("destination", 2) || "Custom Trip";
    if (!name || (!phone && !destination)) {
      skipped += 1;
      continue;
    }

    const budgetNum = Number((get("budget", 3) || "0").replace(/[^\d.]/g, "")) || 0;
    const travellersNum = Math.max(1, Number(get("travellers", 4).replace(/[^\d]/g, "")) || 2);
    const rawSource = get("source", 5);
    const matchedSource =
      VALID_SOURCES.find((src) => src.toLowerCase() === rawSource.toLowerCase()) ?? "Website";
    const assignedTo = get("assignedTo", 6);
    const followUpRaw = get("followUp", 7);
    const notes = get("notes", 8);
    const email = get("email", 9);
    const city = get("city", 10);

    const id = nextScopedId("LD", takenIds, 3);
    takenIds.push(id);

    imported.push({
      id,
      name,
      email,
      phone,
      ...(city ? { city } : {}),
      destination,
      budget: budgetNum,
      budgetType: "Total Trip",
      travellers: travellersNum,
      adults: travellersNum,
      children: 0,
      infants: 0,
      source: matchedSource,
      priority: "Warm",
      ...(assignedTo ? { assignedTo } : {}),
      status: "New",
      notes,
      createdAt: params.createdAtLabel,
      followUp: followUpRaw || params.defaultFollowUpLabel,
      followUpTime: "11:00",
      followUpType: "Call" as LeadFollowUpChannel,
    });
  }

  return { leads: imported, skipped };
}

export function exportLeadsCsv(leads: Lead[]): string {
  const escape = (val: string | number | undefined) => {
    const text = String(val ?? "");
    return text.includes(",") || text.includes('"') || text.includes("\n")
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  };
  const header = [
    "ID",
    "Name",
    "Phone",
    "Email",
    "City",
    "Destination",
    "Travellers",
    "Budget",
    "Stage",
    "Priority",
    "Source",
    "Owner",
    "FollowUp",
    "FollowUpTime",
    "Notes",
  ].join(",");

  const rows = leads.map((lead) =>
    [
      lead.id,
      lead.name,
      lead.phone,
      lead.email,
      lead.city ?? "",
      lead.destination,
      lead.travellers,
      lead.budget,
      lead.status,
      lead.priority ?? "",
      lead.source,
      lead.assignedTo ?? "",
      lead.followUp,
      lead.followUpTime ?? "",
      lead.notes,
    ]
      .map(escape)
      .join(","),
  );

  return [header, ...rows].join("\n");
}
