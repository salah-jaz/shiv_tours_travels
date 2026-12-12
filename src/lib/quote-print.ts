import shivTimeToTravelImage from "@/assets/shiv 11.png";
import shivNatureExploreImage from "@/assets/shiv 12.png";
import shivLakeBackdropImage from "@/assets/shiv 13.png";
import shivTravelItineraryPlateImage from "@/assets/shiv 14.png";
import shivGetInTouchImage from "@/assets/shiv 18.png";
import shivThankYouImage from "@/assets/shiv 20.png";
import shivItineraryBackdropImage from "@/assets/shiv-14-backdrop.png";
import shivInclusionBackdropImage from "@/assets/shiv-8-backdrop.png";

export const QUOTE_LAKE_SUMMARY_BACKDROP = shivLakeBackdropImage;
export const QUOTE_ITINERARY_BACKDROP = shivItineraryBackdropImage;
export const QUOTE_INCLUSION_BACKDROP = shivInclusionBackdropImage;

export const QUOTE_BROCHURE_PAGES = {
  timeToTravel: {
    src: shivTimeToTravelImage,
    alt: "SHIV Holidays — It's Time to Travel",
  },
  natureExploreSummit: {
    src: shivNatureExploreImage,
    alt: "SHIV Travels and Holidays — Nature, Explore, Summit",
  },
  travelItineraryPlate: {
    src: shivTravelItineraryPlateImage,
    alt: "SHIV Travels and Holidays — Travel Itinerary Highlights",
  },
  getInTouch: {
    src: shivGetInTouchImage,
    alt: "SHIV Travels — Get In Touch With Us",
  },
  thankYou: {
    src: shivThankYouImage,
    alt: "SHIV Travels and Holidays — Thank You!",
  },
} as const;

export const QUOTE_BROCHURE_IMAGES: readonly string[] = Object.values(QUOTE_BROCHURE_PAGES).map(
  (page) => page.src,
);

let brochurePreloaded = false;

/** Preloads the static quote brochure pages so print preview renders them without delay. */
export function preloadQuoteBrochureImages() {
  if (brochurePreloaded || typeof Image === "undefined") return;
  brochurePreloaded = true;
  for (const src of [
    ...QUOTE_BROCHURE_IMAGES,
    QUOTE_LAKE_SUMMARY_BACKDROP,
    QUOTE_ITINERARY_BACKDROP,
    QUOTE_INCLUSION_BACKDROP,
  ]) {
    const img = new Image();
    img.src = src;
  }
}

/** Waits for printable sheet images to decode in real browsers before opening window.print(). */
export function schedulePrintAfterImages(selector = ".quote-print-sheet"): () => void {
  if (typeof window === "undefined") return () => {};
  let cancelled = false;
  const triggerPrint = () => {
    if (!cancelled && typeof window.print === "function") {
      window.print();
    }
  };

  if (
    typeof HTMLImageElement === "undefined" ||
    typeof HTMLImageElement.prototype.decode !== "function"
  ) {
    const frameId = window.requestAnimationFrame(triggerPrint);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }

  let timeoutId: number | undefined;
  const frameId = window.requestAnimationFrame(() => {
    if (cancelled) return;
    const images = Array.from(document.querySelectorAll<HTMLImageElement>(`${selector} img`));
    if (images.length === 0) {
      triggerPrint();
      return;
    }

    const waitForImage = (img: HTMLImageElement) =>
      new Promise<void>((resolve) => {
        const settle = () => {
          img.decode().then(resolve, resolve);
        };
        if (img.complete) {
          settle();
          return;
        }
        img.addEventListener("load", settle, { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });

    const timeoutPromise = new Promise<void>((resolve) => {
      timeoutId = window.setTimeout(resolve, 3500);
    });

    Promise.race([Promise.all(images.map(waitForImage)), timeoutPromise]).then(() => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      triggerPrint();
    });
  });

  return () => {
    cancelled = true;
    window.cancelAnimationFrame(frameId);
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  };
}
