export type ItineraryTimeSlot = {
  id: string;
  time: string;
  activity: string;
};

export type ItineraryDay = {
  id: string;
  day: string;
  title: string;
  detail: string;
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

export function createTimeSlot(time = "10:00", activity = ""): ItineraryTimeSlot {
  return {
    id: createUniqueId("slot"),
    time,
    activity,
  };
}

export function createItineraryDay(dayNumber: number): ItineraryDay {
  return {
    id: createUniqueId("day"),
    day: formatDayLabel(dayNumber),
    title: "A day to remember",
    detail: "Add a local experience",
    slots: [createTimeSlot("10:00", ""), createTimeSlot("12:00", "")],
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
  patch: Partial<Pick<ItineraryTimeSlot, "time" | "activity">>,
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
