import {
  ArrowUpDown,
  CalendarDays,
  Check,
  Clock,
  Image as ImageIcon,
  Images,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { PackageFormSection } from "@/components/PackageThemePrimitives";
import { Button } from "@/components/ui/button";
import {
  findItineraryGalleryItem,
  ITINERARY_GALLERY_CATEGORIES,
  ITINERARY_GALLERY_ITEMS,
  readItineraryImageFile,
  resolveItineraryDayImage,
  type ItineraryGalleryCategory,
} from "@/lib/itinerary-gallery";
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
  defaultImage?: string | undefined;
  itinerary: ItineraryDay[];
  onUpdate: (updater: (current: ItineraryDay[]) => ItineraryDay[]) => void;
};

/** Editable day-by-day itinerary builder with per-day photos, category gallery, and timed activity slots. */
export function DayByDayItinerarySection({
  step = 3,
  startDate,
  defaultImage,
  itinerary,
  onUpdate,
}: DayByDayItinerarySectionProps) {
  const [openGalleryDayId, setOpenGalleryDayId] = useState<string | null>(null);
  const [activeCategoryByDay, setActiveCategoryByDay] = useState<
    Record<string, ItineraryGalleryCategory>
  >({});
  const fileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});

  const addItineraryDay = () => {
    onUpdate((current) => [...current, createItineraryDay(current.length + 1)]);
  };

  const setDayImage = (dayId: string, nextImage?: string) => {
    onUpdate((current) =>
      current.map((day) => {
        if (day.id !== dayId) return day;
        if (!nextImage) {
          const { image: _removed, ...rest } = day;
          return rest;
        }
        return { ...day, image: nextImage };
      }),
    );
  };

  const toggleDayGallery = (item: ItineraryDay) => {
    setOpenGalleryDayId((current) => {
      if (current === item.id) return null;
      const matched = findItineraryGalleryItem(item.image);
      if (matched) {
        setActiveCategoryByDay((prev) => ({ ...prev, [item.id]: matched.category }));
      }
      return item.id;
    });
  };

  const handleDayImageUpload = async (dayId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) return;
    try {
      const dataUrl = await readItineraryImageFile(file);
      setDayImage(dayId, dataUrl);
      setOpenGalleryDayId((current) => (current === dayId ? null : current));
    } catch {
      // Ignore unreadable files
    }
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
          const presetMatch = findItineraryGalleryItem(item.image);
          const resolvedPreview = resolveItineraryDayImage(item.image, defaultImage ?? "");
          const hasCustomImage = Boolean(item.image?.trim());
          const isGalleryOpen = openGalleryDayId === item.id;
          const activeCategory =
            activeCategoryByDay[item.id] ??
            presetMatch?.category ??
            ITINERARY_GALLERY_CATEGORIES[0]!;
          const categoryImages = ITINERARY_GALLERY_ITEMS.filter(
            (img) => img.category === activeCategory,
          );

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
                  <textarea
                    className="field-control field-textarea itinerary-field-compact"
                    rows={1}
                    aria-label={`${item.day} title`}
                    placeholder="A day to remember"
                    value={item.title}
                    onChange={(event) =>
                      onUpdate((current) =>
                        current.map((day) =>
                          day.id === item.id ? { ...day, title: event.target.value } : day,
                        ),
                      )
                    }
                  />
                  <textarea
                    className="field-control field-textarea"
                    rows={2}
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

              <div className="itinerary-media-wrap">
                <div className="itinerary-media-bar">
                  <div className="itinerary-media-preview">
                    {resolvedPreview ? (
                      <img src={resolvedPreview} alt={`${item.day} preview`} />
                    ) : (
                      <ImageIcon size={16} aria-hidden="true" />
                    )}
                  </div>
                  <div className="itinerary-media-meta">
                    <span className="itinerary-media-title">
                      {presetMatch
                        ? `${presetMatch.category} · ${presetMatch.label}`
                        : hasCustomImage
                          ? "Uploaded day photo"
                          : "Day print photo"}
                    </span>
                    <span className="itinerary-media-sub">
                      {hasCustomImage
                        ? "Shown for this day when printing"
                        : "Using default package photo — pick from gallery or upload"}
                    </span>
                  </div>
                  <div className="itinerary-media-actions">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="itinerary-media-btn"
                      aria-label={`Choose image for ${item.day}`}
                      aria-expanded={isGalleryOpen}
                      onClick={() => toggleDayGallery(item)}
                    >
                      <Images size={13} /> {isGalleryOpen ? "Hide Gallery" : "Gallery"}
                    </Button>
                    <input
                      ref={(el) => {
                        fileInputsRef.current[item.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      aria-label={`Upload photo file for ${item.day}`}
                      onChange={(event) => void handleDayImageUpload(item.id, event)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="itinerary-media-btn"
                      aria-label={`Upload image for ${item.day}`}
                      onClick={() => fileInputsRef.current[item.id]?.click()}
                    >
                      <Upload size={13} /> Upload
                    </Button>
                    {hasCustomImage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="itinerary-slot-remove"
                        aria-label={`Remove image for ${item.day}`}
                        title={`Reset ${item.day} image`}
                        onClick={() => setDayImage(item.id, undefined)}
                      >
                        <Trash2 size={13} />
                      </Button>
                    )}
                  </div>
                </div>

                {isGalleryOpen && (
                  <div
                    className="itinerary-gallery-drawer"
                    role="region"
                    aria-label={`${item.day} photo gallery`}
                  >
                    <div
                      className="itinerary-gallery-tabs"
                      role="tablist"
                      aria-label={`${item.day} image categories`}
                    >
                      {ITINERARY_GALLERY_CATEGORIES.map((category) => (
                        <button
                          key={category}
                          type="button"
                          role="tab"
                          aria-selected={activeCategory === category}
                          data-active={activeCategory === category}
                          className="itinerary-gallery-tab"
                          onClick={() =>
                            setActiveCategoryByDay((prev) => ({ ...prev, [item.id]: category }))
                          }
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                    <div className="itinerary-gallery-grid">
                      {categoryImages.map((img) => {
                        const isSelected =
                          item.image === img.key || item.image === img.id || item.image === img.src;
                        return (
                          <button
                            key={img.id}
                            type="button"
                            className="itinerary-gallery-option"
                            data-selected={isSelected}
                            aria-label={`Select ${img.label} for ${item.day}`}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setDayImage(item.id, img.key);
                              setOpenGalleryDayId(null);
                            }}
                          >
                            <span className="itinerary-gallery-thumb">
                              <img src={img.src} alt={img.label} />
                              {isSelected && (
                                <span className="itinerary-gallery-check" aria-hidden="true">
                                  <Check size={11} />
                                </span>
                              )}
                            </span>
                            <span className="itinerary-gallery-label">{img.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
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
                      <textarea
                        rows={1}
                        className="field-control field-textarea itinerary-slot-title itinerary-field-compact"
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
                      <textarea
                        rows={2}
                        className="field-control field-textarea itinerary-slot-activity"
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
