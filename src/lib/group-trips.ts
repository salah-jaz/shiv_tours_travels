import type {
  GroupMemberStatus,
  GroupTrip,
  GroupTripMember,
  GroupTripStatus,
  Lead,
  RoomPreference,
} from "@/lib/travel-data";
import { normalizeDialDigits } from "@/lib/lead-utils";
import { formatCurrency } from "@/lib/travel-finance";

export const GROUP_TRIP_STATUSES: GroupTripStatus[] = [
  "Announced",
  "Filling Fast",
  "Confirmed",
  "Full",
  "Departed",
  "Completed",
  "Cancelled",
];

export const GROUP_MEMBER_STATUSES: GroupMemberStatus[] = [
  "Joined",
  "Advance Paid",
  "Confirmed",
  "Waitlist",
  "Cancelled",
];

export const ROOM_PREFERENCES: RoomPreference[] = [
  "Twin Sharing",
  "Triple Sharing",
  "Single Supplement",
  "Any",
];

export const SEAT_PRESETS = [20, 30, 50] as const;

export type GroupTripStats = {
  totalSeats: number;
  filledSeats: number;
  availableSeats: number;
  waitlistSeats: number;
  cancelledSeats: number;
  fillPercent: number;
  quorumReached: boolean;
  seatsToQuorum: number;
  activeJoinCount: number;
  soloJoinCount: number;
  groupJoinCount: number;
  totalExpectedRevenue: number;
  totalCollected: number;
  totalPending: number;
  roomCounts: Record<RoomPreference, number>;
  genderCounts: {
    Male: number;
    Female: number;
    Other: number;
    Unspecified: number;
  };
};

export function isActiveGroupMember(member: Pick<GroupTripMember, "status">): boolean {
  return member.status !== "Waitlist" && member.status !== "Cancelled";
}

export function computeGroupTripStats(trip: GroupTrip): GroupTripStats {
  const totalSeats = Math.max(1, trip.totalSeats || 1);
  let filledSeats = 0;
  let waitlistSeats = 0;
  let cancelledSeats = 0;
  let activeJoinCount = 0;
  let soloJoinCount = 0;
  let groupJoinCount = 0;
  let totalExpectedRevenue = 0;
  let totalCollected = 0;

  const roomCounts: Record<RoomPreference, number> = {
    "Twin Sharing": 0,
    "Triple Sharing": 0,
    "Single Supplement": 0,
    Any: 0,
  };

  const genderCounts = {
    Male: 0,
    Female: 0,
    Other: 0,
    Unspecified: 0,
  };

  for (const member of trip.members) {
    const seats = Math.max(1, member.seats || 1);
    if (member.status === "Waitlist") {
      waitlistSeats += seats;
      totalCollected += Math.max(0, member.paidAmount || 0);
      continue;
    }
    if (member.status === "Cancelled") {
      cancelledSeats += seats;
      continue;
    }

    filledSeats += seats;
    activeJoinCount += 1;
    if (seats === 1) {
      soloJoinCount += 1;
    } else {
      groupJoinCount += 1;
    }

    totalExpectedRevenue += Math.max(0, member.totalAmount || 0);
    totalCollected += Math.max(0, member.paidAmount || 0);

    const pref = member.roomPreference && member.roomPreference in roomCounts
      ? member.roomPreference
      : "Any";
    roomCounts[pref] += seats;

    if (member.gender === "Male") {
      genderCounts.Male += seats;
    } else if (member.gender === "Female") {
      genderCounts.Female += seats;
    } else if (member.gender === "Other") {
      genderCounts.Other += seats;
    } else {
      genderCounts.Unspecified += seats;
    }
  }

  const availableSeats = Math.max(0, totalSeats - filledSeats);
  const fillPercent = Math.min(100, Math.round((filledSeats / totalSeats) * 100));
  const minSeats = trip.minSeats && trip.minSeats > 0 ? trip.minSeats : 0;
  const quorumReached = minSeats > 0 ? filledSeats >= minSeats : filledSeats > 0;
  const seatsToQuorum = minSeats > 0 ? Math.max(0, minSeats - filledSeats) : 0;
  const totalPending = Math.max(0, totalExpectedRevenue - totalCollected);

  return {
    totalSeats,
    filledSeats,
    availableSeats,
    waitlistSeats,
    cancelledSeats,
    fillPercent,
    quorumReached,
    seatsToQuorum,
    activeJoinCount,
    soloJoinCount,
    groupJoinCount,
    totalExpectedRevenue,
    totalCollected,
    totalPending,
    roomCounts,
    genderCounts,
  };
}

export function deriveGroupTripStatus(trip: GroupTrip): GroupTripStatus {
  if (
    trip.status === "Departed" ||
    trip.status === "Completed" ||
    trip.status === "Cancelled"
  ) {
    return trip.status;
  }

  const stats = computeGroupTripStats(trip);
  if (stats.availableSeats === 0) return "Full";
  if (trip.minSeats && trip.minSeats > 0 && stats.filledSeats >= trip.minSeats) {
    return "Confirmed";
  }
  if (stats.filledSeats > 0 && stats.fillPercent >= 60) {
    return "Filling Fast";
  }
  return trip.status === "Confirmed" ? "Confirmed" : "Announced";
}

export function deriveGroupMemberStatus(
  totalAmount: number,
  paidAmount: number,
  currentStatus: GroupMemberStatus,
): GroupMemberStatus {
  if (currentStatus === "Cancelled" || currentStatus === "Waitlist") {
    return currentStatus;
  }
  if (totalAmount > 0 && paidAmount >= totalAmount) {
    return "Confirmed";
  }
  if (paidAmount > 0) {
    return "Advance Paid";
  }
  return "Joined";
}

export function formatGroupDateShort(value?: string): string {
  if (!value || !value.trim()) return "TBD";
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const date = new Date(`${trimmed}T12:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
    }
  }
  return trimmed;
}

export function buildGroupTripAnnouncement(trip: GroupTrip): string {
  const stats = computeGroupTripStats(trip);
  const startLabel = formatGroupDateShort(trip.departureDate);
  const endLabel = trip.returnDate ? formatGroupDateShort(trip.returnDate) : "";
  const dateLine = endLabel
    ? `${startLabel} – ${endLabel} (${trip.nights}N / ${trip.days}D)`
    : `${startLabel} (${trip.nights}N / ${trip.days}D)`;

  const lines = [
    `*${trip.title}*`,
    trip.departureCity
      ? `Open Strangers Group Departure · ${trip.destination} (Ex-${trip.departureCity})`
      : `Open Strangers Group Departure · ${trip.destination}`,
    `Dates: ${dateLine}`,
    `Price: ${formatCurrency(trip.pricePerPerson)} per person${
      trip.tokenAmount && trip.tokenAmount > 0
        ? ` · Lock seat with ${formatCurrency(trip.tokenAmount)} token`
        : ""
    }`,
    `Seats: ${stats.availableSeats} of ${stats.totalSeats} seats left (${stats.filledSeats} joined)`,
  ];

  if (trip.highlights && trip.highlights.length > 0) {
    lines.push(`Highlights: ${trip.highlights.join(" · ")}`);
  }

  if (trip.announcementText && trip.announcementText.trim()) {
    lines.push(trip.announcementText.trim());
  } else {
    lines.push(
      "Solo travellers & small friend groups welcome! Reply or DM to join this batch.",
    );
  }

  return lines.join("\n");
}

export function buildGroupTripWhatsAppUrl(trip: GroupTrip, customMessage?: string): string {
  const text = customMessage?.trim() ? customMessage.trim() : buildGroupTripAnnouncement(trip);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function escapeCsvCell(value: string | number | undefined): string {
  const text = value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function exportGroupTripManifestCsv(trip: GroupTrip): string {
  const headers = [
    "Member ID",
    "Name",
    "Phone",
    "Email",
    "City",
    "Gender",
    "Age",
    "Seats",
    "Room Preference",
    "Total Amount",
    "Paid Amount",
    "Balance Due",
    "Status",
    "Booking ID",
    "Joined At",
    "Notes",
  ];

  const rows = trip.members.map((member) => {
    const due = Math.max(0, (member.totalAmount || 0) - (member.paidAmount || 0));
    return [
      member.id,
      member.name,
      member.phone,
      member.email ?? "",
      member.city ?? "",
      member.gender ?? "",
      member.age ?? "",
      member.seats,
      member.roomPreference ?? "Any",
      member.totalAmount,
      member.paidAmount,
      due,
      member.status,
      member.bookingId ?? "",
      member.joinedAt,
      member.notes ?? "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}

export type MatchedGroupLead = {
  lead: Lead;
  matchKind: "batch" | "destination";
};

export function isOpenGroupTripBatch(trip: Pick<GroupTrip, "status">): boolean {
  return (
    trip.status !== "Departed" &&
    trip.status !== "Completed" &&
    trip.status !== "Cancelled"
  );
}

export function findMatchingGroupLeads(
  trip: GroupTrip,
  leads: Lead[],
): MatchedGroupLead[] {
  const joinedLeadIds = new Set(
    trip.members
      .filter((member) => member.status !== "Cancelled" && member.leadId)
      .map((member) => member.leadId!),
  );
  const normalizedDest = trip.destination.trim().toLowerCase();
  const batchMatches: MatchedGroupLead[] = [];
  const destinationMatches: MatchedGroupLead[] = [];

  for (const lead of leads) {
    if (lead.status === "Won" || lead.status === "Lost") continue;
    if (joinedLeadIds.has(lead.id)) continue;

    if (lead.groupTripId && lead.groupTripId === trip.id) {
      batchMatches.push({ lead, matchKind: "batch" });
      continue;
    }

    if (
      !lead.groupTripId &&
      lead.tripType === "Group Tour" &&
      normalizedDest &&
      lead.destination.trim().toLowerCase() === normalizedDest
    ) {
      destinationMatches.push({ lead, matchKind: "destination" });
    }
  }

  return [...batchMatches, ...destinationMatches];
}

const GROUP_MONTH_TO_NUM: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

/** Normalize a desk display date (e.g. "27 Dec 2026") or ISO date to YYYY-MM-DD. */
export function toIsoDateInput(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "—" || trimmed === "TBD") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(trimmed);
  if (match) {
    const day = match[1]!.padStart(2, "0");
    const month = GROUP_MONTH_TO_NUM[match[2]!.toLowerCase()];
    if (month) return `${match[3]}-${month}-${day}`;
  }
  return "";
}

export function buildGroupLeadSeatAlertUrl(
  lead: Pick<Lead, "name" | "phone" | "whatsapp" | "travellers">,
  trip: GroupTrip,
): string {
  const digits = normalizeDialDigits(lead.whatsapp || lead.phone);
  if (!digits) return "";
  const stats = computeGroupTripStats(trip);
  const firstName = lead.name.trim().split(/\s+/)[0] || "there";
  const dateLabel = formatGroupDateShort(trip.departureDate);
  const seatWord = stats.availableSeats === 1 ? "seat" : "seats";
  const tokenLine =
    trip.tokenAmount && trip.tokenAmount > 0
      ? ` You can lock your ${Math.max(1, lead.travellers || 1) === 1 ? "seat" : "seats"} with ${formatCurrency(trip.tokenAmount)}/person token.`
      : "";
  const message = `Hi ${firstName}, quick update on our ${trip.title} (${dateLabel}) group departure from Shiv Tours & Travels: ${stats.availableSeats} of ${stats.totalSeats} ${seatWord} left at ${formatCurrency(trip.pricePerPerson)}/person.${tokenLine} Let us know if you'd like us to reserve yours!`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
