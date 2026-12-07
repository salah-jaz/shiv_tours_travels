import type {
  Lead,
  LeadFollowUpChannel,
  LeadPriority,
  LeadSource,
  LeadStatus,
  Quote,
  TravelPackage,
} from "@/lib/travel-data";
import { formatCurrency } from "@/lib/travel-finance";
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
  travellers: number;
  tripTitle: string;
  sellingPrice: number;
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

const SHARED_QUOTES_STORAGE_KEY = "shiv_shared_quotes_v1";

export function buildSharedQuoteData(
  quote: Quote,
  matchedPackage?: TravelPackage,
): SharedQuoteData {
  return {
    id: quote.id,
    customerName: quote.customerName,
    destination: quote.destination,
    travelDate: quote.travelDate,
    travellers: quote.travellers,
    tripTitle: quote.tripTitle,
    sellingPrice: quote.sellingPrice,
    status: quote.status,
    notes: quote.notes,
    createdAt: quote.createdAt,
    ...(quote.pricePerPerson && quote.pricePerPerson > 0
      ? { pricePerPerson: quote.pricePerPerson }
      : {}),
    ...(quote.tokenAmount && quote.tokenAmount > 0 ? { tokenAmount: quote.tokenAmount } : {}),
    ...(quote.roomPreference ? { roomPreference: quote.roomPreference } : {}),
    ...(quote.groupTripId ? { groupTripId: quote.groupTripId } : {}),
    ...(matchedPackage?.days ? { days: matchedPackage.days, nights: matchedPackage.nights } : {}),
    ...(matchedPackage?.hotelCategory ? { hotelCategory: matchedPackage.hotelCategory } : {}),
    ...(matchedPackage?.mealPlan ? { mealPlan: matchedPackage.mealPlan } : {}),
    ...(matchedPackage?.inclusions?.length ? { inclusions: matchedPackage.inclusions } : {}),
    ...(matchedPackage?.exclusions?.length ? { exclusions: matchedPackage.exclusions } : {}),
    ...(quote.itinerary?.length
      ? { itinerary: quote.itinerary }
      : matchedPackage?.itinerary?.length
        ? { itinerary: matchedPackage.itinerary }
        : {}),
  };
}

export function saveSharedQuoteCache(quote: Quote, matchedPackage?: TravelPackage): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(SHARED_QUOTES_STORAGE_KEY);
    const map = (raw ? JSON.parse(raw) : {}) as Record<string, SharedQuoteData>;
    map[quote.id] = buildSharedQuoteData(quote, matchedPackage);
    window.localStorage.setItem(SHARED_QUOTES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export function readSharedQuoteCache(quoteId: string): SharedQuoteData | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SHARED_QUOTES_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, SharedQuoteData>;
    const direct = map[quoteId];
    if (direct) return direct;
    const lower = quoteId.toLowerCase();
    const matchedKey = Object.keys(map).find((key) => key.toLowerCase() === lower);
    return matchedKey ? (map[matchedKey] ?? null) : null;
  } catch {
    return null;
  }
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
