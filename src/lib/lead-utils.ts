import type { Lead, LeadStatus } from "@/lib/travel-data";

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

export type FollowUpUrgency = "overdue" | "today" | "upcoming" | "none";

export function getFollowUpUrgency(
  followUp?: string,
  status?: LeadStatus,
  referenceDate: Date = new Date(),
): FollowUpUrgency {
  if (status === "Won" || status === "Lost") return "none";
  const parsed = parseDeskDate(followUp);
  if (!parsed) return "none";

  const targetDay = startOfDay(parsed);
  const todayDay = startOfDay(referenceDate);

  if (targetDay < todayDay) return "overdue";
  if (targetDay === todayDay) return "today";
  return "upcoming";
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

export function buildWhatsAppFollowUpUrl(lead: Pick<Lead, "name" | "phone" | "whatsapp" | "destination">): string {
  const digits = normalizeDialDigits(lead.whatsapp || lead.phone);
  if (!digits) return "";
  const firstName = lead.name.trim().split(/\s+/)[0] || "there";
  const dest = lead.destination.trim() || "your upcoming trip";
  const message = `Hi ${firstName}, following up on your ${dest} trip inquiry from Shiv Tours & Travels. Let me know a good time to discuss options!`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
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
