import { describe, expect, it } from "vitest";

import {
  addDaysToIsoDate,
  addTimeSlotToDay,
  areSlotsSorted,
  createItineraryDay,
  diffDaysBetweenIsoDates,
  formatItineraryTime,
  removeItineraryDay,
  removeTimeSlotFromDay,
  sortDaySlotsByTime,
  sortSlotsChronologically,
  suggestNextSlotTime,
  updateTimeSlotInDay,
} from "@/lib/travel-itinerary";

describe("travel itinerary time slots", () => {
  it("creates a day with empty title/detail placeholders and no automatic time slots", () => {
    const day1 = createItineraryDay(1);
    expect(day1.day).toBe("Day 01");
    expect(day1.title).toBe("");
    expect(day1.detail).toBe("");
    expect(day1.slots).toEqual([]);
  });

  it("formats 24-hour times into readable 12-hour labels", () => {
    expect(formatItineraryTime("10:00")).toBe("10:00 AM");
    expect(formatItineraryTime("12:00")).toBe("12:00 PM");
    expect(formatItineraryTime("14:30")).toBe("2:30 PM");
    expect(formatItineraryTime("00:05")).toBe("12:05 AM");
    expect(formatItineraryTime("")).toBe("Flexible");
  });

  it("adds, updates, and removes time slots inside the target day", () => {
    const day1 = createItineraryDay(1);
    const day2 = createItineraryDay(2);
    let days = [day1, day2];

    days = addTimeSlotToDay(days, day1.id);
    days = addTimeSlotToDay(days, day1.id);
    days = addTimeSlotToDay(days, day1.id);
    expect(days[0]!.slots.map((slot) => slot.time)).toEqual(["10:00", "12:00", "14:00"]);
    expect(days[1]!.slots).toHaveLength(0);

    const firstSlotId = days[0]!.slots[0]!.id;
    days = updateTimeSlotInDay(days, day1.id, firstSlotId, {
      time: "09:30",
      title: "Arrival Transfer",
      activity: "Airport pickup",
    });
    expect(days[0]!.slots[0]).toMatchObject({
      time: "09:30",
      title: "Arrival Transfer",
      activity: "Airport pickup",
    });

    days = removeTimeSlotFromDay(days, day1.id, firstSlotId);
    expect(days[0]!.slots.map((slot) => slot.time)).toEqual(["12:00", "14:00"]);
  });

  it("suggests reasonable next times up to late evening", () => {
    expect(suggestNextSlotTime([])).toBe("10:00");
    expect(
      suggestNextSlotTime([
        { id: "s1", time: "10:00", activity: "" },
        { id: "s2", time: "21:30", activity: "" },
      ]),
    ).toBe("22:00");
    expect(suggestNextSlotTime([{ id: "s1", time: "22:30", activity: "" }])).toBe("23:00");
  });

  it("detects unsorted slots and sorts them chronologically with empty times last", () => {
    const day1 = createItineraryDay(1);
    let daysWithExtra = addTimeSlotToDay([day1], day1.id);
    daysWithExtra = addTimeSlotToDay(daysWithExtra, day1.id);
    daysWithExtra = addTimeSlotToDay(daysWithExtra, day1.id);
    const thirdSlotId = daysWithExtra[0]!.slots[2]!.id;

    const outOfOrder = updateTimeSlotInDay(daysWithExtra, day1.id, thirdSlotId, {
      time: "08:30",
      activity: "Breakfast",
    });
    expect(areSlotsSorted(outOfOrder[0]!.slots)).toBe(false);

    const sortedDays = sortDaySlotsByTime(outOfOrder, day1.id);
    expect(areSlotsSorted(sortedDays[0]!.slots)).toBe(true);
    expect(sortedDays[0]!.slots.map((slot) => slot.time)).toEqual(["08:30", "10:00", "12:00"]);

    const withEmpty = sortSlotsChronologically([
      { id: "a", time: "", activity: "Flexible evening" },
      { id: "b", time: "15:00", activity: "Boat ride" },
      { id: "c", time: "09:00", activity: "Museum" },
    ]);
    expect(withEmpty.map((slot) => slot.id)).toEqual(["c", "b", "a"]);
  });

  it("renumbers remaining days after removing a day", () => {
    const day1 = createItineraryDay(1);
    const day2 = createItineraryDay(2);
    const day3 = createItineraryDay(3);
    const remaining = removeItineraryDay([day1, day2, day3], day2.id);
    expect(remaining.map((day) => day.day)).toEqual(["Day 01", "Day 02"]);
  });

  it("shifts and diffs ISO dates for trip duration sync", () => {
    expect(addDaysToIsoDate("2026-12-10", 4)).toBe("2026-12-14");
    expect(diffDaysBetweenIsoDates("2026-12-10", "2026-12-14")).toBe(4);
  });
});
