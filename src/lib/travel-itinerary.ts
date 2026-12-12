export type ItineraryTimeSlot = {
  id: string;
  time: string;
  title?: string;
  activity: string;
};

export type ItineraryDay = {
  id: string;
  day: string;
  title: string;
  detail: string;
  image?: string;
  slots: ItineraryTimeSlot[];
};

let idCounter = 0;

function createUniqueId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}-${Date.now().toString(36)}`;
}

export function formatDayLabel(dayNumber: number): string {
  return `Day ${String(Math.max(1, dayNumber)).padStart(2, "0")}`;
}

/**
 * Parses a 24-hour "HH:MM" string into minutes since midnight.
 * Returns Number.MAX_SAFE_INTEGER for empty or non-standard values so unscheduled items sort last.
 */
export function parseTimeMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return Number.MAX_SAFE_INTEGER;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return Number.MAX_SAFE_INTEGER;
  }
  return hours * 60 + minutes;
}

function formatMinutesAs24h(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Formats a 24-hour "HH:MM" time value into a compact 12-hour label (e.g. "10:00 AM", "12:00 PM").
 */
export function formatItineraryTime(time: string): string {
  const trimmed = time.trim();
  if (!trimmed) return "Flexible";
  const totalMinutes = parseTimeMinutes(trimmed);
  if (totalMinutes === Number.MAX_SAFE_INTEGER) return trimmed;
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function suggestNextSlotTime(slots: readonly ItineraryTimeSlot[]): string {
  const validMinutes = slots
    .map((slot) => parseTimeMinutes(slot.time))
    .filter((minutes) => minutes !== Number.MAX_SAFE_INTEGER);

  if (validMinutes.length === 0) return "10:00";

  const latest = Math.max(...validMinutes);
  if (latest < 22 * 60) {
    return formatMinutesAs24h(Math.min(22 * 60, latest + 120));
  }
  return formatMinutesAs24h(Math.min(23 * 60 + 30, latest + 30));
}

export function createTimeSlot(time = "10:00", activity = "", title = ""): ItineraryTimeSlot {
  return {
    id: createUniqueId("slot"),
    time,
    title,
    activity,
  };
}

export function createItineraryDay(dayNumber: number): ItineraryDay {
  return {
    id: createUniqueId("day"),
    day: formatDayLabel(dayNumber),
    title: "",
    detail: "",
    slots: [],
  };
}

export function renumberItineraryDays(days: readonly ItineraryDay[]): ItineraryDay[] {
  return days.map((day, index) => ({
    ...day,
    day: formatDayLabel(index + 1),
  }));
}

export function sortSlotsChronologically(slots: readonly ItineraryTimeSlot[]): ItineraryTimeSlot[] {
  return [...slots].sort((a, b) => parseTimeMinutes(a.time) - parseTimeMinutes(b.time));
}

export function areSlotsSorted(slots: readonly ItineraryTimeSlot[]): boolean {
  for (let index = 1; index < slots.length; index += 1) {
    if (parseTimeMinutes(slots[index - 1]!.time) > parseTimeMinutes(slots[index]!.time)) {
      return false;
    }
  }
  return true;
}

export function addTimeSlotToDay(days: readonly ItineraryDay[], dayId: string): ItineraryDay[] {
  return days.map((day) => {
    if (day.id !== dayId) return day;
    const nextTime = suggestNextSlotTime(day.slots);
    return {
      ...day,
      slots: [...day.slots, createTimeSlot(nextTime, "")],
    };
  });
}

export function updateTimeSlotInDay(
  days: readonly ItineraryDay[],
  dayId: string,
  slotId: string,
  patch: Partial<Pick<ItineraryTimeSlot, "time" | "title" | "activity">>,
): ItineraryDay[] {
  return days.map((day) => {
    if (day.id !== dayId) return day;
    return {
      ...day,
      slots: day.slots.map((slot) => (slot.id === slotId ? { ...slot, ...patch } : slot)),
    };
  });
}

export function removeTimeSlotFromDay(
  days: readonly ItineraryDay[],
  dayId: string,
  slotId: string,
): ItineraryDay[] {
  return days.map((day) => {
    if (day.id !== dayId) return day;
    return {
      ...day,
      slots: day.slots.filter((slot) => slot.id !== slotId),
    };
  });
}

export function sortDaySlotsByTime(days: readonly ItineraryDay[], dayId: string): ItineraryDay[] {
  return days.map((day) =>
    day.id === dayId ? { ...day, slots: sortSlotsChronologically(day.slots) } : day,
  );
}

export function removeItineraryDay(days: readonly ItineraryDay[], dayId: string): ItineraryDay[] {
  return renumberItineraryDays(days.filter((day) => day.id !== dayId));
}

export function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return "";
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]) + Math.trunc(daysToAdd),
    12,
    0,
    0,
    0,
  );
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function diffDaysBetweenIsoDates(startIso: string, endIso: string): number | null {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startIso.trim());
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endIso.trim());
  if (!s || !e) return null;
  const startDate = new Date(Number(s[1]), Number(s[2]) - 1, Number(s[3]), 12, 0, 0, 0);
  const endDate = new Date(Number(e[1]), Number(e[2]) - 1, Number(e[3]), 12, 0, 0, 0);
  return Math.round((endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000));
}

/**
 * Resolves the effective itinerary for a quote, preferring the linked package's live
 * itinerary (and per-day images) for non-custom quotes so package updates flow through immediately.
 */
export function resolveQuoteItinerary(
  quote: {
    quoteKind?: string;
    itinerary?: ItineraryDay[];
  },
  matchedPackage?: { itinerary?: ItineraryDay[] },
): ItineraryDay[] {
  const pkgItinerary = matchedPackage?.itinerary ?? [];
  const quoteItinerary = quote.itinerary ?? [];

  if (quote.quoteKind !== "custom" && pkgItinerary.length > 0) {
    return pkgItinerary;
  }

  if (quoteItinerary.length > 0) {
    if (pkgItinerary.length === 0) return quoteItinerary;
    return quoteItinerary.map((day, index) => {
      if (day.image?.trim()) return day;
      const fallbackPkgDay = pkgItinerary[index];
      return fallbackPkgDay?.image?.trim()
        ? { ...day, image: fallbackPkgDay.image.trim() }
        : day;
    });
  }

  return pkgItinerary;
}
