import { ArrowUpDown, CalendarDays, Clock, Plus, X } from "lucide-react";

import { PackageFormSection } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import { formatShortDeskDate } from "@/lib/travel-finance";
import {
  addDaysToIsoDate,
  addTimeSlotToDay,
  areSlotsSorted,
  createItineraryDay,
  formatItineraryTime,
  removeItineraryDay,
  removeTimeSlotFromDay,
  sortDaySlotsByTime,
  updateTimeSlotInDay,
  type ItineraryDay,
} from "@/lib/travel-itinerary";

type DayByDayItinerarySectionProps = {
  step?: number | string;
  startDate?: string;
  itinerary: ItineraryDay[];
  onUpdate: (updater: (current: ItineraryDay[]) => ItineraryDay[]) => void;
};

/** Editable day-by-day itinerary builder with per-day titles, experiences, and timed activity slots. */
export function DayByDayItinerarySection({
  step = 3,
  startDate,
  itinerary,
  onUpdate,
}: DayByDayItinerarySectionProps) {
  const addItineraryDay = () => {
    onUpdate((current) => [...current, createItineraryDay(current.length + 1)]);
  };

  return (
    <PackageFormSection
      step={step}
      icon={<CalendarDays size={13} />}
      title="Day-by-Day Itinerary"
      subtitle={`${itinerary.length} scheduled ${itinerary.length === 1 ? "day" : "days"}`}
      rightSlot={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="add-day-button"
          onClick={addItineraryDay}
        >
          <Plus /> Add day
        </Button>
      }
    >
      <div className="itinerary-list">
        {itinerary.map((item, dayIndex) => {
          const slotsSorted = areSlotsSorted(item.slots);
          const dayIsoDate = startDate ? addDaysToIsoDate(startDate, dayIndex) : "";
          return (
            <div className="itinerary-item" key={item.id}>
              <div className="itinerary-day-header">
                <div className="itinerary-day-badge">
                  <span className="itinerary-day">{item.day}</span>
                  {dayIsoDate && (
                    <span className="itinerary-day-date">
                      {formatShortDeskDate(dayIsoDate, false)}
                    </span>
                  )}
                </div>
                <div className="itinerary-edit">
                  <input
                    aria-label={`${item.day} title`}
                    placeholder="Day title"
                    value={item.title}
                    onChange={(event) =>
                      onUpdate((current) =>
                        current.map((day) =>
                          day.id === item.id ? { ...day, title: event.target.value } : day,
                        ),
                      )
                    }
                  />
                  <input
                    aria-label={`${item.day} details`}
                    placeholder="Add a local experience"
                    value={item.detail}
                    onChange={(event) =>
                      onUpdate((current) =>
                        current.map((day) =>
                          day.id === item.id ? { ...day, detail: event.target.value } : day,
                        ),
                      )
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${item.day}`}
                  title={`Remove ${item.day}`}
                  onClick={() => onUpdate((current) => removeItineraryDay(current, item.id))}
                >
                  <X />
                </Button>
              </div>
              <div className="itinerary-slots">
                {item.slots.map((slot) => (
                  <div className="itinerary-slot" key={slot.id}>
                    <label className="itinerary-slot-time-wrap">
                      <Clock size={12} aria-hidden="true" />
                      <span className="sr-only">{item.day} time</span>
                      <input
                        type="time"
                        className="itinerary-slot-time"
                        value={slot.time}
                        onChange={(event) =>
                          onUpdate((current) =>
                            updateTimeSlotInDay(current, item.id, slot.id, {
                              time: event.target.value,
                            }),
                          )
                        }
                      />
                    </label>
                    <div className="itinerary-slot-edit">
                      <input
                        type="text"
                        className="itinerary-slot-title"
                        aria-label={`${item.day} ${formatItineraryTime(slot.time)} heading`}
                        placeholder="Heading (e.g. Airport pickup, City tour)"
                        value={slot.title ?? ""}
                        onChange={(event) =>
                          onUpdate((current) =>
                            updateTimeSlotInDay(current, item.id, slot.id, {
                              title: event.target.value,
                            }),
                          )
                        }
                      />
                      <input
                        type="text"
                        className="itinerary-slot-activity"
                        aria-label={`${item.day} ${formatItineraryTime(slot.time)} activity`}
                        placeholder="Description (e.g. Where to go / activity details)"
                        value={slot.activity}
                        onChange={(event) =>
                          onUpdate((current) =>
                            updateTimeSlotInDay(current, item.id, slot.id, {
                              activity: event.target.value,
                            }),
                          )
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="itinerary-slot-remove"
                      aria-label={`Remove ${formatItineraryTime(slot.time)} slot`}
                      title="Remove time slot"
                      onClick={() =>
                        onUpdate((current) => removeTimeSlotFromDay(current, item.id, slot.id))
                      }
                    >
                      <X size={14} />
                    </Button>
                  </div>
                ))}
                <div className="itinerary-slot-actions">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="add-slot-button"
                    onClick={() => onUpdate((current) => addTimeSlotToDay(current, item.id))}
                  >
                    <Plus size={13} /> Add time
                  </Button>
                  {!slotsSorted && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="sort-slots-button"
                      onClick={() => onUpdate((current) => sortDaySlotsByTime(current, item.id))}
                    >
                      <ArrowUpDown size={13} /> Sort by time
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </PackageFormSection>
  );
}
