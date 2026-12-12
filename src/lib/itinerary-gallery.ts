import dubaiImage from "@/assets/dubai-travel.webp";
import adventureSafariImage from "@/assets/itinerary/adventure-safari.webp";
import adventureTrekImage from "@/assets/itinerary/adventure-trek.webp";
import adventureWatersportsImage from "@/assets/itinerary/adventure-watersports.webp";
import beachSunsetImage from "@/assets/itinerary/beach-sunset.webp";
import cityResortImage from "@/assets/itinerary/city-resort.webp";
import cultureHeritageImage from "@/assets/itinerary/culture-heritage.webp";
import natureLakeImage from "@/assets/itinerary/nature-lake.webp";
import natureWaterfallImage from "@/assets/itinerary/nature-waterfall.webp";
import kyotoImage from "@/assets/kyoto-travel.webp";
import malaysiaImage from "@/assets/malaysia-travel.webp";
import maldivesImage from "@/assets/maldives-travel.webp";
import singaporeImage from "@/assets/singapore-travel.webp";
import swissImage from "@/assets/swiss-travel.webp";
import thailandImage from "@/assets/thailand-travel.webp";

export type ItineraryGalleryCategory =
  | "Nature"
  | "Adventure"
  | "Beach & Island"
  | "City & Luxury"
  | "Culture & Heritage";

export type ItineraryGalleryItem = {
  id: string;
  key: string;
  category: ItineraryGalleryCategory;
  label: string;
  src: string;
};

export const ITINERARY_GALLERY_CATEGORIES: readonly ItineraryGalleryCategory[] = [
  "Nature",
  "Adventure",
  "Beach & Island",
  "City & Luxury",
  "Culture & Heritage",
];

export const ITINERARY_GALLERY_ITEMS: readonly ItineraryGalleryItem[] = [
  {
    id: "nature-mountains",
    key: "preset:nature-mountains",
    category: "Nature",
    label: "Alpine Mountains",
    src: swissImage,
  },
  {
    id: "nature-waterfall",
    key: "preset:nature-waterfall",
    category: "Nature",
    label: "Tropical Waterfall",
    src: natureWaterfallImage,
  },
  {
    id: "nature-lake",
    key: "preset:nature-lake",
    category: "Nature",
    label: "Mountain Lake",
    src: natureLakeImage,
  },
  {
    id: "adventure-safari",
    key: "preset:adventure-safari",
    category: "Adventure",
    label: "Desert Safari",
    src: adventureSafariImage,
  },
  {
    id: "adventure-trek",
    key: "preset:adventure-trek",
    category: "Adventure",
    label: "Ridge Trekking",
    src: adventureTrekImage,
  },
  {
    id: "adventure-watersports",
    key: "preset:adventure-watersports",
    category: "Adventure",
    label: "Lagoon Kayaking",
    src: adventureWatersportsImage,
  },
  {
    id: "beach-lagoon",
    key: "preset:beach-lagoon",
    category: "Beach & Island",
    label: "Overwater Lagoon",
    src: maldivesImage,
  },
  {
    id: "beach-cliffs",
    key: "preset:beach-cliffs",
    category: "Beach & Island",
    label: "Limestone Bay",
    src: thailandImage,
  },
  {
    id: "beach-sunset",
    key: "preset:beach-sunset",
    category: "Beach & Island",
    label: "Sunset Palm Beach",
    src: beachSunsetImage,
  },
  {
    id: "city-skyline",
    key: "preset:city-skyline",
    category: "City & Luxury",
    label: "City Skyline",
    src: dubaiImage,
  },
  {
    id: "city-waterfront",
    key: "preset:city-waterfront",
    category: "City & Luxury",
    label: "Waterfront Lights",
    src: singaporeImage,
  },
  {
    id: "city-resort",
    key: "preset:city-resort",
    category: "City & Luxury",
    label: "Luxury Resort Pool",
    src: cityResortImage,
  },
  {
    id: "culture-temple",
    key: "preset:culture-temple",
    category: "Culture & Heritage",
    label: "Pagoda & Temple",
    src: kyotoImage,
  },
  {
    id: "culture-landmarks",
    key: "preset:culture-landmarks",
    category: "Culture & Heritage",
    label: "Heritage Landmarks",
    src: malaysiaImage,
  },
  {
    id: "culture-palace",
    key: "preset:culture-palace",
    category: "Culture & Heritage",
    label: "Heritage Palace",
    src: cultureHeritageImage,
  },
];

const GALLERY_BY_KEY = new Map<string, ItineraryGalleryItem>();
for (const item of ITINERARY_GALLERY_ITEMS) {
  GALLERY_BY_KEY.set(item.key, item);
  GALLERY_BY_KEY.set(item.id, item);
  GALLERY_BY_KEY.set(item.src, item);
}

export function findItineraryGalleryItem(value?: string | null): ItineraryGalleryItem | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return GALLERY_BY_KEY.get(trimmed);
}

/**
 * Resolves a day's stored image (preset key, data URL, or URL) to a renderable `src`.
 * Falls back to the package/destination image when no day-specific image is chosen.
 */
export function resolveItineraryDayImage(
  dayImage?: string | null,
  fallbackImage = "",
): string {
  const trimmed = dayImage?.trim();
  if (!trimmed) return fallbackImage;
  const preset = GALLERY_BY_KEY.get(trimmed);
  if (preset) return preset.src;
  return trimmed;
}

/** Reads an uploaded image file as a compact Data URL for per-day itinerary storage and printing. */
export async function readItineraryImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image file"));
    reader.readAsDataURL(file);
  });

  if (
    dataUrl.length <= 220_000 ||
    typeof document === "undefined" ||
    typeof Image === "undefined"
  ) {
    return dataUrl;
  }

  return new Promise<string>((resolve) => {
    let settled = false;
    const finish = (result: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(dataUrl), 1500);
    const img = new Image();
    img.onload = () => {
      const maxDim = 900;
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height || (width <= maxDim && height <= maxDim && dataUrl.length <= 220_000)) {
        finish(dataUrl);
        return;
      }

      const scale = Math.min(1, maxDim / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        finish(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const webp = canvas.toDataURL("image/webp", 0.82);
      if (webp.startsWith("data:image/webp")) {
        finish(webp.length < dataUrl.length ? webp : dataUrl);
        return;
      }
      const jpeg = canvas.toDataURL("image/jpeg", 0.84);
      finish(jpeg.length < dataUrl.length ? jpeg : dataUrl);
    };
    img.onerror = () => finish(dataUrl);
    img.src = dataUrl;
  });
}
