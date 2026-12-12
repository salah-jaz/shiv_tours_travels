import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { packageToFormState } from "@/components/PackageForm";
import { PrintableQuoteSheet } from "@/components/PrintableQuoteSheet";
import { normalizePackagePoints, parsePackagePoints } from "@/lib/lead-utils";
import {
  QUOTE_BROCHURE_PAGES,
  QUOTE_INCLUSION_BACKDROP,
  QUOTE_ITINERARY_BACKDROP,
  QUOTE_LAKE_SUMMARY_BACKDROP,
} from "@/lib/quote-print";
import type { Quote, TravelPackage } from "@/lib/travel-data";

describe("package inclusion & exclusion point parsing", () => {
  it("splits multiline, bulleted, numbered, semicolon, and comma-separated inputs into points", () => {
    expect(
      parsePackagePoints("Return Airfare\n4-Star Hotel Stay\nDaily Breakfast\nAirport Transfers"),
    ).toEqual(["Return Airfare", "4-Star Hotel Stay", "Daily Breakfast", "Airport Transfers"]);

    expect(parsePackagePoints("• Return Flights • 4-Star Stay • Desert Safari")).toEqual([
      "Return Flights",
      "4-Star Stay",
      "Desert Safari",
    ]);

    expect(parsePackagePoints("- Return Flights\n- 4-Star Stay\n* Daily Breakfast")).toEqual([
      "Return Flights",
      "4-Star Stay",
      "Daily Breakfast",
    ]);

    expect(parsePackagePoints("1. Return Flights 2. 4-Star Stay 3. Airport Transfers")).toEqual([
      "1. Return Flights",
      "2. 4-Star Stay",
      "3. Airport Transfers",
    ]);

    expect(
      parsePackagePoints("1. Return Flights 2. 4-Star Stay 3. Airport Transfers", {
        stripLeadingNumbers: true,
      }),
    ).toEqual(["Return Flights", "4-Star Stay", "Airport Transfers"]);

    expect(parsePackagePoints("Flights; 4-Star Stay; Breakfast; Transfers")).toEqual([
      "Flights",
      "4-Star Stay",
      "Breakfast",
      "Transfers",
    ]);

    expect(parsePackagePoints("Flights, 4-Star Stay, Breakfast, Transfers")).toEqual([
      "Flights",
      "4-Star Stay",
      "Breakfast",
      "Transfers",
    ]);
  });

  it("splits prose paragraphs into points while preserving abbreviations, currency commas, and line-level commas", () => {
    expect(
      parsePackagePoints(
        "All airport transfers on private basis. 4 nights stay in 4-star hotel. Daily buffet breakfast at hotel. Half day Dubai city tour.",
      ),
    ).toEqual([
      "All airport transfers on private basis.",
      "4 nights stay in 4-star hotel.",
      "Daily buffet breakfast at hotel.",
      "Half day Dubai city tour.",
    ]);

    expect(
      parsePackagePoints("Transfers approx. 2 hrs from airport. Hotel stay in U.A.E. included."),
    ).toEqual([
      "Transfers approx. 2 hrs from airport.",
      "Hotel stay in U.A.E. included.",
    ]);

    expect(
      parsePackagePoints("Travel insurance up to ₹1,50,000, Airport pickup"),
    ).toEqual(["Travel insurance up to ₹1,50,000", "Airport pickup"]);

    expect(
      parsePackagePoints("4-Star Hotel Stay in Dubai, UAE\nDaily Breakfast & Dinner"),
    ).toEqual(["4-Star Hotel Stay in Dubai, UAE", "Daily Breakfast & Dinner"]);
  });

  it("normalizes already-saved package arrays without splitting internal commas of multi-item arrays", () => {
    expect(
      normalizePackagePoints(["Hotel stay in Dubai, UAE", "Daily Breakfast"], {
        stripLeadingNumbers: true,
      }),
    ).toEqual(["Hotel stay in Dubai, UAE", "Daily Breakfast"]);

    expect(
      normalizePackagePoints(
        ["1. Return flights\n2. 4-star hotel stay\n3. Daily breakfast"],
        { stripLeadingNumbers: true },
      ),
    ).toEqual(["Return flights", "4-star hotel stay", "Daily breakfast"]);
  });
});

describe("PrintableQuoteSheet Page 5 inclusion & exclusion points", () => {
  const baseQuote: Quote = {
    id: "QT-905",
    leadId: "LD-905",
    customerName: "Priya Nair",
    email: "priya@example.com",
    phone: "+91 98765 00001",
    destination: "Dubai",
    travellers: 2,
    adults: 2,
    children: 0,
    travelDate: "15 Jan 2027",
    returnDate: "20 Jan 2027",
    days: 6,
    nights: 5,
    tripTitle: "Dubai Luxury Escape",
    sellingPrice: 125000,
    costTotal: 98000,
    status: "Sent",
    notes: "",
    createdAt: "10 Dec 2026",
  };

  it("renders paragraph-style package inclusions and exclusions as separate bullet points on Page 5", () => {
    const pkgWithParagraphs: TravelPackage = {
      id: "PK-905",
      country: "Dubai",
      title: "Dubai Luxury Escape",
      days: 6,
      nights: 5,
      price: 62500,
      bookings: 2,
      status: "Published",
      image: "/dubai.webp",
      inclusions: [
        "Return Economy Airfare\n4-Star Hotel Accommodation\nDaily Buffet Breakfast\nPrivate Airport Transfers",
      ],
      exclusions: [
        "Personal expenses and shopping. Optional adventure rides. Tips and porterage.",
      ],
    };

    render(<PrintableQuoteSheet quote={baseQuote} matchedPackage={pkgWithParagraphs} />);

    const incExcPage = screen.getByRole("article", { name: "Inclusion and Exclusion" });
    const lists = within(incExcPage).getAllByRole("list");
    expect(lists).toHaveLength(2);

    const inclusionItems = within(lists[0]!).getAllByRole("listitem");
    expect(inclusionItems.map((el) => el.textContent?.trim())).toEqual([
      "Return Economy Airfare",
      "4-Star Hotel Accommodation",
      "Daily Buffet Breakfast",
      "Private Airport Transfers",
    ]);

    const exclusionItems = within(lists[1]!).getAllByRole("listitem");
    expect(exclusionItems.map((el) => el.textContent?.trim())).toEqual([
      "Personal expenses and shopping.",
      "Optional adventure rides.",
      "Tips and porterage.",
    ]);

    const pages = document.querySelectorAll(".quote-print-sheet .sh-folio-page");
    expect(pages).toHaveLength(7);
    expect(
      pages[0]?.querySelector<HTMLImageElement>("img.sh-folio-brochure-image")?.getAttribute("src"),
    ).toBe(QUOTE_BROCHURE_PAGES.timeToTravel.src);
    expect(
      pages[1]?.querySelector<HTMLImageElement>("img.sh-folio-brochure-image")?.getAttribute("src"),
    ).toBe(QUOTE_BROCHURE_PAGES.natureExploreSummit.src);
    expect(pages[2]?.classList.contains("sh-tpl-lake-summary")).toBe(true);
    expect(
      pages[2]?.querySelector<HTMLImageElement>("img.sh-tpl-lake-bg")?.getAttribute("src"),
    ).toBe(QUOTE_LAKE_SUMMARY_BACKDROP);
    const lakeSummaryPage = screen.getByRole("article", { name: "Trip Summary" });
    expect(within(lakeSummaryPage).getByRole("region", { name: "Trip Information" })).toHaveTextContent("QT-905");
    expect(within(lakeSummaryPage).getByRole("region", { name: "Traveller Information" })).toHaveTextContent("2");
    expect(within(lakeSummaryPage).getByRole("region", { name: "Price Breakdown" })).toHaveTextContent("₹1,25,000");
    expect(pages[3]?.classList.contains("sh-tpl-inclusions")).toBe(true);
    expect(
      pages[3]?.querySelector<HTMLImageElement>("img.sh-tpl-inc-plate-bg")?.getAttribute("src"),
    ).toBe(QUOTE_INCLUSION_BACKDROP);
    expect(pages[4]?.classList.contains("sh-folio-terms-page")).toBe(true);
    expect(
      pages[5]?.querySelector<HTMLImageElement>("img.sh-folio-brochure-image")?.getAttribute("src"),
    ).toBe(QUOTE_BROCHURE_PAGES.getInTouch.src);
    expect(
      pages[6]?.querySelector<HTMLImageElement>("img.sh-folio-brochure-image")?.getAttribute("src"),
    ).toBe(QUOTE_BROCHURE_PAGES.thankYou.src);
    expect(screen.queryByRole("article", { name: "Trip Overview" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Travel Itinerary" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Terms and Conditions" })).toBeInTheDocument();
  });

  it("renders dynamic Travel Itinerary pages matching the shiv 14 Polaroid template with custom details and day photos", () => {
    const pkgWithItinerary: TravelPackage = {
      id: "PK-910",
      country: "Dubai",
      title: "Dubai Luxury Escape",
      days: 4,
      nights: 3,
      price: 62500,
      bookings: 2,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Return Airfare"],
      itinerary: [
        {
          id: "day-1",
          day: "Day 01",
          title: "City Whispers",
          detail: "Arrival and evening Marina dhow cruise.",
          image: "preset:city-skyline",
          slots: [{ id: "s1", time: "19:00", title: "Marina Cruise", activity: "Dinner aboard dhow" }],
        },
        {
          id: "day-2",
          day: "Day 02",
          title: "Lost in Nature",
          detail: "Desert safari with sunset dunes.",
          image: "preset:adventure-safari",
          slots: [],
        },
        {
          id: "day-3",
          day: "Day 03",
          title: "Time to Reflect",
          detail: "Relaxed spa morning and farewell dinner.",
          slots: [],
        },
        {
          id: "day-4",
          day: "Day 04",
          title: "Departure",
          detail: "Airport transfer for return flight.",
          image: "data:image/png;base64,iVBORw0KGgo=",
          slots: [],
        },
      ],
    };

    render(<PrintableQuoteSheet quote={baseQuote} matchedPackage={pkgWithItinerary} />);

    const itinPage1 = screen.getByRole("article", { name: "Travel Itinerary" });
    const itinPage2 = screen.getByRole("article", { name: "Travel Itinerary (Page 2)" });
    expect(itinPage1.querySelector("img.sh-tpl-itin-plate-bg")?.getAttribute("src")).toBe(
      QUOTE_ITINERARY_BACKDROP,
    );
    expect(itinPage2.querySelector("img.sh-tpl-itin-plate-bg")?.getAttribute("src")).toBe(
      QUOTE_ITINERARY_BACKDROP,
    );

    expect(within(itinPage1).getByText("Day 1")).toBeInTheDocument();
    expect(within(itinPage1).getByText("CITY WHISPERS")).toBeInTheDocument();
    expect(within(itinPage1).getByText("Arrival and evening Marina dhow cruise.")).toBeInTheDocument();
    expect(within(itinPage1).getByText(/Marina Cruise — Dinner aboard dhow/)).toBeInTheDocument();
    expect(within(itinPage1).getByAltText("Dubai Day 1")).toHaveAttribute("src");
    expect(within(itinPage1).getByAltText("Dubai Day 2")).toHaveAttribute("src");
    expect(within(itinPage1).getByAltText("Dubai Day 3")).toHaveAttribute("src", "/dubai.webp");
    expect(within(itinPage2).getByText("Day 4")).toBeInTheDocument();
    expect(within(itinPage2).getByAltText("Dubai Day 4")).toHaveAttribute(
      "src",
      "data:image/png;base64,iVBORw0KGgo=",
    );
  });

  it("uses live 3-day package itinerary and 3 distinct images even when a package quote holds an older 2-day snapshot", () => {
    const munnarPackage: TravelPackage = {
      id: "PK-MUN",
      country: "Munnar",
      title: "Munnar Tea Escape",
      days: 3,
      nights: 2,
      price: 24000,
      bookings: 0,
      status: "Published",
      image: "/munnar-cover.webp",
      inclusions: ["Resort Stay"],
      itinerary: [
        {
          id: "m1",
          day: "Day 01",
          title: "Arrival in Munnar",
          detail: "Pickup from Cochin Airport and Cheeyappara Waterfalls.",
          image: "preset:nature-waterfall",
          slots: [],
        },
        {
          id: "m2",
          day: "Day 02",
          title: "Munnar Sightseeing",
          detail: "Mattupetty Dam, Echo Point, and Tea Museum.",
          image: "preset:nature-lake",
          slots: [],
        },
        {
          id: "m3",
          day: "Day 03",
          title: "Departure",
          detail: "Morning plantation walk and drop to Cochin.",
          image: "preset:nature-mountains",
          slots: [],
        },
      ],
    };

    const stalePackageQuote: Quote = {
      ...baseQuote,
      id: "QT-MUN",
      destination: "Munnar",
      tripTitle: "Munnar Tea Escape",
      packageId: "PK-MUN",
      quoteKind: "package",
      itinerary: [
        {
          id: "old-1",
          day: "Day 01",
          title: "Arrival in Munnar",
          detail: "Old 2-day text",
          slots: [],
        },
        {
          id: "old-2",
          day: "Day 02",
          title: "Munnar Sightseeing",
          detail: "Old day 2 text",
          slots: [],
        },
      ],
    };

    render(<PrintableQuoteSheet quote={stalePackageQuote} matchedPackage={munnarPackage} />);

    const itinPage = screen.getByRole("article", { name: "Travel Itinerary" });
    expect(within(itinPage).getByText("Day 1")).toBeInTheDocument();
    expect(within(itinPage).getByText("Day 2")).toBeInTheDocument();
    expect(within(itinPage).getByText("Day 3")).toBeInTheDocument();
    expect(within(itinPage).getByText("DEPARTURE")).toBeInTheDocument();

    const day1Src = within(itinPage).getByAltText("Munnar Day 1").getAttribute("src");
    const day2Src = within(itinPage).getByAltText("Munnar Day 2").getAttribute("src");
    const day3Src = within(itinPage).getByAltText("Munnar Day 3").getAttribute("src");
    expect(day1Src).toBeTruthy();
    expect(day2Src).toBeTruthy();
    expect(day3Src).toBeTruthy();
    expect(new Set([day1Src, day2Src, day3Src]).size).toBe(3);
  });

  it("renders shiv 8 Package Includes and Package Excludes page with empty boxes when inclusions and exclusions are omitted", () => {
    const emptyPkg: TravelPackage = {
      id: "PK-EMPTY",
      country: "Kerala",
      title: "Kerala Plain",
      days: 2,
      nights: 1,
      price: 15000,
      bookings: 0,
      status: "Published",
      image: "/kerala.webp",
      inclusions: [],
      exclusions: [],
    };

    render(<PrintableQuoteSheet quote={baseQuote} matchedPackage={emptyPkg} />);

    const incExcPage = screen.getByRole("article", { name: "Inclusion and Exclusion" });
    expect(incExcPage.querySelector("img.sh-tpl-inc-plate-bg")?.getAttribute("src")).toBe(
      QUOTE_INCLUSION_BACKDROP,
    );
    const includesBox = within(incExcPage).getByRole("region", { name: "Package Includes" });
    const excludesBox = within(incExcPage).getByRole("region", { name: "Package Excludes" });
    expect(within(includesBox).queryAllByRole("listitem")).toHaveLength(0);
    expect(within(excludesBox).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("loads package inclusions and exclusions one per line when editing in PackageForm", () => {
    const pkg: TravelPackage = {
      id: "PK-906",
      country: "Singapore",
      title: "Singapore Explorer",
      days: 5,
      nights: 4,
      price: 72000,
      bookings: 0,
      status: "Draft",
      image: "/singapore.webp",
      inclusions: ["Return flights\n4-star hotel\nCity tour"],
      exclusions: ["Personal shopping; Visa fees"],
    };

    const formState = packageToFormState(pkg);
    expect(formState.inclusions).toBe("Return flights\n4-star hotel\nCity tour");
    expect(formState.exclusions).toBe("Personal shopping\nVisa fees");
  });
});
