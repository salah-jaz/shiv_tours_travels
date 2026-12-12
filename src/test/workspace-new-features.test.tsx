import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ChargesTaxesSection } from "@/components/ChargesTaxesSection";
import { DayByDayItinerarySection } from "@/components/DayByDayItinerarySection";
import { PrintablePackageSheet } from "@/components/PrintablePackageSheet";
import { PrintableQuoteSheet } from "@/components/PrintableQuoteSheet";
import { SettingsModule } from "@/components/SettingsModule";
import {
  clearTestAgencySettings,
  createDefaultAgencySettings,
  loadAgencySettings,
} from "@/lib/agency-settings";
import { clearTestAuthState, seedTestAuthState } from "@/lib/auth-users";
import type { DeskSnapshot } from "@/lib/desk-api";
import { resolveItineraryDayImage } from "@/lib/itinerary-gallery";
import type { Quote, TravelPackage } from "@/lib/travel-data";
import { emptyChargeInputs } from "@/lib/travel-finance";
import { createItineraryDay, type ItineraryDay } from "@/lib/travel-itinerary";
import { useState } from "react";

const mockFetchDeskSnapshot = vi.fn();
const mockSaveDeskSnapshot = vi.fn();

vi.mock("@/lib/desk-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/desk-api")>("@/lib/desk-api");
  return {
    ...actual,
    fetchDeskSnapshot: (...args: unknown[]) => mockFetchDeskSnapshot(...args),
    saveDeskSnapshot: (...args: unknown[]) => mockSaveDeskSnapshot(...args),
  };
});

import { App } from "@/routes/index";
import { routeTree } from "@/routeTree.gen";

const makeBaseSnapshot = (): DeskSnapshot => ({
  packages: [
    {
      id: "PK-101",
      country: "Dubai",
      title: "Dubai Desert Luxe",
      nights: 4,
      days: 5,
      price: 78500,
      bookings: 3,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Return Flights", "4-Star Hotel", "Desert Safari"],
      exclusions: ["Personal shopping", "Travel insurance"],
      pricingBasis: "Per Person",
    },
    {
      id: "PK-102",
      country: "India",
      title: "Kerala Backwater Retreat",
      nights: 3,
      days: 4,
      price: 32000,
      bookings: 5,
      status: "Published",
      image: "/kerala.webp",
      inclusions: ["Houseboat", "Breakfast"],
      pricingBasis: "Per Couple",
    },
  ],
  vendors: [
    {
      id: "VD-101",
      name: "Tariq Al Mansoor",
      company: "Desert Horizon DMC",
      city: "Dubai",
      country: "Dubai",
      services: ["Hotels", "Desert Safari"],
      currency: "AED",
      rate: 400,
      adultRate: 400,
      childRate: 250,
      sameChildRate: false,
      terms: "Net 14 days",
      pending: 0,
      rating: "4.9",
    },
  ],
  customers: [],
  leads: [],
  quotes: [
    {
      id: "QT-301",
      leadId: "LD-301",
      customerName: "Aarav Mehta",
      email: "aarav@example.com",
      phone: "+91 98765 00001",
      destination: "Dubai",
      travellers: 2,
      travelDate: "15 Jan 2027",
      tripTitle: "Dubai Desert Luxe",
      sellingPrice: 120000,
      costTotal: 95000,
      status: "Sent",
      notes: "",
      createdAt: "10 Dec 2026",
      packageId: "PK-101",
    },
  ],
  bookings: [],
  payments: [],
  accounts: [
    {
      id: "AC-CASH",
      name: "Cash",
      type: "Cash",
      balance: 0,
      createdAt: "01 Dec 2026",
    },
  ],
  accountTransactions: [],
  groupTrips: [],
});

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (typeof window.scrollTo !== "function") {
    window.scrollTo = () => {};
  }
});

beforeEach(() => {
  seedTestAuthState();
  clearTestAgencySettings();
  if (typeof window.localStorage !== "undefined") {
    window.localStorage.clear();
  }
  const snapshot = makeBaseSnapshot();
  mockFetchDeskSnapshot.mockResolvedValue(snapshot);
  mockSaveDeskSnapshot.mockImplementation(async (next: DeskSnapshot) => next);
});

afterEach(() => {
  clearTestAuthState();
  clearTestAgencySettings();
  vi.clearAllMocks();
});

describe("New workspace module enhancements", () => {
  it("Lead form shows Source inside Client & Contact and optional Follow-up time directly in Follow-up & Notes", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));

    const leadPage = screen.getByRole("region", { name: "New lead" });

    // Source is inside Client & Contact section (section 1), not Budget & Qualification
    const clientSection = within(leadPage).getByText("Client & Contact").closest("section")!;
    expect(within(clientSection).getByLabelText("Source")).toBeInTheDocument();

    const budgetSection = within(leadPage)
      .getByText("Budget & Qualification")
      .closest("section")!;
    expect(within(budgetSection).queryByLabelText("Source")).not.toBeInTheDocument();

    // Follow-up time is directly visible and optional inside Follow-up & Notes
    const followUpSection = within(leadPage).getByText("Follow-up & Notes").closest("section")!;
    const timeInput = within(followUpSection).getByLabelText(/Follow-up time/i);
    expect(timeInput).toBeInTheDocument();
    expect(timeInput).not.toBeRequired();
  }, 15000);

  it("Vendors module changes City to State with country-filtered searchable dropdown", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));
    fireEvent.click(screen.getByRole("button", { name: /Add Partner DMC/i }));

    const addPage = screen.getByRole("region", { name: /Add International DMC Partner/i });
    expect(within(addPage).queryByLabelText("City")).not.toBeInTheDocument();

    const countryInput = within(addPage).getByLabelText("Country");
    const stateInput = within(addPage).getByLabelText("State");

    fireEvent.change(countryInput, { target: { value: "India" } });
    fireEvent.focus(stateInput);

    const stateListbox = within(addPage).getByRole("listbox", { name: "State options" });
    expect(within(stateListbox).getByRole("option", { name: "Tamil Nadu" })).toBeInTheDocument();
    expect(within(stateListbox).getByRole("option", { name: "Kerala" })).toBeInTheDocument();

    fireEvent.change(stateInput, { target: { value: "Tamil" } });
    expect(within(stateListbox).getByRole("option", { name: "Tamil Nadu" })).toBeInTheDocument();
    expect(within(stateListbox).queryByRole("option", { name: "Kerala" })).not.toBeInTheDocument();
    fireEvent.click(within(stateListbox).getByRole("option", { name: "Tamil Nadu" }));
    expect(stateInput).toHaveValue("Tamil Nadu");

    // Switching country updates available states and clears incompatible state
    fireEvent.change(countryInput, { target: { value: "Dubai" } });
    expect(stateInput).toHaveValue("");
    fireEvent.focus(stateInput);
    const dubaiStates = within(addPage).getByRole("listbox", { name: "State options" });
    expect(within(dubaiStates).getByRole("option", { name: "Abu Dhabi" })).toBeInTheDocument();
  }, 15000);

  it("Package form hides Hotel/Meal in Vendor mode, replaces Group with Family, auto-sets Vendor Rates adults/children, and Package cards support 4-col compact expand & print", async () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));

    // 4-column class & compact card with whole-card expand + separate Print button
    const grid = document.querySelector(".packages-grid-4");
    expect(grid).not.toBeNull();
    expect(screen.queryByText("Personal shopping")).not.toBeInTheDocument();
    expect(screen.queryByText("Return Flights")).not.toBeInTheDocument();

    const dubaiCard = screen.getByText("Dubai Desert Luxe").closest("article")!;
    expect(dubaiCard).toHaveAttribute("data-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "Expand package Dubai Desert Luxe" }));
    expect(dubaiCard).toHaveAttribute("data-expanded", "true");
    expect(within(dubaiCard).getByText("Program & Stay")).toBeInTheDocument();
    expect(within(dubaiCard).getByText("Cost & Profit")).toBeInTheDocument();
    expect(within(dubaiCard).queryByText("Return Flights")).not.toBeInTheDocument();
    expect(within(dubaiCard).queryByText(/Personal shopping/)).not.toBeInTheDocument();

    // Clicking the card collapses it back
    fireEvent.click(within(dubaiCard).getByText("Dubai Desert Luxe"));
    expect(dubaiCard).toHaveAttribute("data-expanded", "false");
    expect(screen.queryByText("Return Flights")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Print package Dubai Desert Luxe" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Printable package PK-101")).toBeInTheDocument();
      expect(printSpy).toHaveBeenCalled();
    });

    // Open Create Package form
    fireEvent.click(screen.getByRole("button", { name: /Create Package/i }));
    const pkgPage = screen.getByRole("region", { name: "Create Turnkey Program" });

    // Default handling mode is With Vendor (DMC) -> Hotel Category & Meal Plan are hidden
    expect(within(pkgPage).queryByLabelText("Hotel Category")).not.toBeInTheDocument();
    expect(within(pkgPage).queryByLabelText("Meal Plan")).not.toBeInTheDocument();

    // Pricing Basis has Per Person, Per Couple, Family (not Per Group)
    const pricingSelect = within(pkgPage).getByLabelText("Pricing Basis");
    const optionTexts = within(pricingSelect)
      .getAllByRole("option")
      .map((opt) => opt.textContent);
    expect(optionTexts).toEqual(["Per Person", "Per Couple", "Family"]);

    // Select Dubai vendor
    fireEvent.change(within(pkgPage).getByLabelText("Vendor Country"), {
      target: { value: "Dubai" },
    });
    fireEvent.click(within(pkgPage).getByRole("option", { name: /Desert Horizon DMC/i }));

    // Per Person -> Adults 1, Children 0
    expect(within(pkgPage).getByLabelText("Vendor Adults")).toHaveValue(1);
    expect(within(pkgPage).getByLabelText("Vendor Children")).toHaveValue(0);

    // Per Couple -> Adults 2, Children 0
    fireEvent.change(pricingSelect, { target: { value: "Per Couple" } });
    expect(within(pkgPage).getByLabelText("Vendor Adults")).toHaveValue(2);
    expect(within(pkgPage).getByLabelText("Vendor Children")).toHaveValue(0);

    // Family -> Adults 2, Children 1
    fireEvent.change(pricingSelect, { target: { value: "Family" } });
    expect(within(pkgPage).getByLabelText("Vendor Adults")).toHaveValue(2);
    expect(within(pkgPage).getByLabelText("Vendor Children")).toHaveValue(1);

    // Switch to Travels Direct -> Hotel Category & Meal Plan appear
    fireEvent.click(within(pkgPage).getByRole("button", { name: /Travels Direct/i }));
    expect(within(pkgPage).getByLabelText("Hotel Category")).toBeInTheDocument();
    expect(within(pkgPage).getByLabelText("Meal Plan")).toBeInTheDocument();
  }, 20000);

  it("ChargesTaxesSection supports % and ₹ symbols inside GST, TCS, and Discount fields and displays both % and amount", () => {
    function Harness() {
      const [charges, setCharges] = useState(emptyChargeInputs());
      return (
        <div>
          <ChargesTaxesSection
            idPrefix="test-quote"
            baseAmount={50000}
            charges={charges}
            onChange={setCharges}
          />
          <output data-testid="gst-saved">{charges.gst}</output>
          <output data-testid="tcs-saved">{charges.tcs}</output>
          <output data-testid="discount-saved">{charges.discount}</output>
        </div>
      );
    }

    render(<Harness />);

    // GST in % mode: enter 18% of 50,000 = 9,000
    fireEvent.click(screen.getByRole("button", { name: "GST percentage mode" }));
    fireEvent.change(screen.getByLabelText("GST"), { target: { value: "18" } });
    expect(screen.getByTestId("gst-saved")).toHaveTextContent("9000");
    expect(screen.getByText("18%")).toBeInTheDocument();
    expect(screen.getByText("₹9,000")).toBeInTheDocument();

    // TCS in % mode: enter 5% of 50,000 = 2,500
    fireEvent.click(screen.getByRole("button", { name: "TCS percentage mode" }));
    fireEvent.change(screen.getByLabelText("TCS"), { target: { value: "5" } });
    expect(screen.getByTestId("tcs-saved")).toHaveTextContent("2500");
    expect(screen.getByText("₹2,500")).toBeInTheDocument();

    // Discount in % mode: enter 10% of 50,000 = 5,000
    fireEvent.click(screen.getByRole("button", { name: "Discount percentage mode" }));
    fireEvent.change(screen.getByLabelText("Discount"), { target: { value: "10" } });
    expect(screen.getByTestId("discount-saved")).toHaveTextContent("5000");
    expect(screen.getByText("₹5,000")).toBeInTheDocument();
  });

  it("Settings module preserves pasted font & styling in Terms & Conditions and prints them on Quote Terms page", async () => {
    const onSave = vi.fn();
    render(
      <SettingsModule
        settings={createDefaultAgencySettings()}
        onSaveSettings={onSave}
      />,
    );

    const termsEditor = screen.getByRole("textbox", { name: "Terms and Conditions" });
    const styledPasteHtml =
      '<p style="font-family: Georgia, serif; font-size: 16px; color: rgb(180, 83, 9);"><strong>50% deposit required at booking.</strong></p>';

    fireEvent.paste(termsEditor, {
      clipboardData: {
        getData: (type: string) => (type === "text/html" ? styledPasteHtml : ""),
      },
    });

    fireEvent.change(screen.getByLabelText("Company Name"), {
      target: { value: "Royal Horizon Holidays" },
    });
    const saveButtons = screen.getAllByRole("button", { name: /Save Settings/i });
    fireEvent.click(saveButtons[saveButtons.length - 1]!);

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedSettings = onSave.mock.calls[0]![0];
    expect(savedSettings.companyName).toBe("Royal Horizon Holidays");
    expect(savedSettings.termsAndConditionsHtml).toContain("font-family: Georgia, serif");
    expect(savedSettings.termsAndConditionsHtml).toContain("color: rgb(180, 83, 9)");
    expect(savedSettings.termsAndConditionsHtml).toContain("50% deposit required at booking.");

    const sampleQuote: Quote = {
      id: "QT-888",
      leadId: "LD-888",
      customerName: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 90000 00001",
      destination: "Dubai",
      travellers: 2,
      travelDate: "20 Jan 2027",
      tripTitle: "Dubai Luxe",
      sellingPrice: 95000,
      costTotal: 75000,
      status: "Sent",
      notes: "",
      createdAt: "10 Dec 2026",
    };

    const { container } = render(
      <PrintableQuoteSheet quote={sampleQuote} agencySettings={savedSettings} />,
    );
    const termsPage = container.querySelector(".sh-folio-terms-richtext");
    expect(termsPage).not.toBeNull();
    expect(termsPage!.innerHTML).toContain("font-family: Georgia, serif");
    expect(termsPage!.textContent).toContain("50% deposit required at booking.");

    // Also verify /settings route loads cleanly in the router
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/settings"] }),
    });
    await router.load();
    render(<RouterProvider router={router} />);
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
    });
    expect(loadAgencySettings().companyName).toBeTruthy();
  }, 15000);

  it("Sidebar and Topbar dynamically display the company name and logo configured in Settings", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Settings" }));

    fireEvent.change(screen.getByLabelText("Company Name"), {
      target: { value: "Horizon Voyages Pvt Ltd" },
    });
    fireEvent.change(screen.getByLabelText("Logo Image URL or Upload"), {
      target: { value: "https://example.com/horizon-logo.png" },
    });

    const saveButtons = screen.getAllByRole("button", { name: /Save Settings/i });
    fireEvent.click(saveButtons[0]!);

    await waitFor(() => {
      const sidebar = document.querySelector(".app-sidebar")!;
      expect(within(sidebar as HTMLElement).getByText("Horizon Voyages Pvt Ltd")).toBeInTheDocument();
      const logoImg = within(sidebar as HTMLElement).getByRole("img", {
        name: "Horizon Voyages Pvt Ltd",
      });
      expect(logoImg).toHaveAttribute("src", "https://example.com/horizon-logo.png");
    });

    const topbar = document.querySelector(".workspace-topbar")!;
    expect(within(topbar as HTMLElement).getByText("Horizon Voyages Pvt Ltd")).toBeInTheDocument();
  }, 15000);

  it("hides Inclusions and Exclusions on Packages listing cards even when expanded", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));

    const expandCardBtn = screen.getByRole("button", {
      name: /Expand package Dubai Desert Luxe/i,
    });
    const card = expandCardBtn.closest("article")!;
    expect(within(card).queryByText(/Inclusions/i)).not.toBeInTheDocument();
    expect(within(card).queryByText(/Excludes:/i)).not.toBeInTheDocument();

    fireEvent.click(expandCardBtn);
    expect(within(card).getByText("Program & Stay")).toBeInTheDocument();
    expect(within(card).getByText("Cost & Profit")).toBeInTheDocument();
    expect(within(card).queryByText(/Inclusions/i)).not.toBeInTheDocument();
    expect(within(card).queryByText("Return Flights")).not.toBeInTheDocument();
    expect(within(card).queryByText(/Excludes:/i)).not.toBeInTheDocument();
    expect(within(card).queryByText(/Personal shopping/i)).not.toBeInTheDocument();
  }, 15000);

  it("ChargesTaxesSection gives Service / Agency Fee the exact % / ₹ switcher and dual readout as GST", () => {
    function Harness() {
      const [base, setBase] = useState(50000);
      const [charges, setCharges] = useState(emptyChargeInputs());
      return (
        <div>
          <button type="button" onClick={() => setBase(60000)}>
            Bump Base
          </button>
          <ChargesTaxesSection
            idPrefix="test-service"
            baseAmount={base}
            charges={charges}
            onChange={setCharges}
          />
          <output data-testid="service-saved">{charges.serviceCharge}</output>
          <output data-testid="gst-saved">{charges.gst}</output>
        </div>
      );
    }

    render(<Harness />);

    // Service / Agency Fee in % mode: 10% of 50,000 = 5,000
    fireEvent.click(
      screen.getByRole("button", { name: "Service / Agency Fee percentage mode" }),
    );
    fireEvent.change(screen.getByLabelText("Service / Agency Fee"), { target: { value: "10" } });
    expect(screen.getByTestId("service-saved")).toHaveTextContent("5000");
    expect(screen.getByText("10%")).toBeInTheDocument();
    expect(screen.getByText("₹5,000")).toBeInTheDocument();

    // GST in % mode: 5% of (50,000 + 5,000) = 2,750
    fireEvent.click(screen.getByRole("button", { name: "GST percentage mode" }));
    fireEvent.change(screen.getByLabelText("GST"), { target: { value: "5" } });
    expect(screen.getByTestId("gst-saved")).toHaveTextContent("2750");

    // Changing base amount to 60,000 auto-updates Service Fee (6,000) and GST (5% of 66,000 = 3,300)
    fireEvent.click(screen.getByRole("button", { name: "Bump Base" }));
    expect(screen.getByTestId("service-saved")).toHaveTextContent("6000");
    expect(screen.getByTestId("gst-saved")).toHaveTextContent("3300");

    // Switching back to flat ₹ mode preserves and updates raw rupee values
    fireEvent.click(
      screen.getByRole("button", { name: "Service / Agency Fee flat amount mode" }),
    );
    const serviceInput = screen.getByLabelText("Service / Agency Fee");
    fireEvent.change(serviceInput, { target: { value: "3000" } });
    expect(screen.getByTestId("service-saved")).toHaveTextContent("3000");
    const serviceBlock = serviceInput.closest<HTMLElement>(".field-block")!;
    expect(within(serviceBlock).getByText("5%")).toBeInTheDocument();
    expect(within(serviceBlock).getByText("₹3,000")).toBeInTheDocument();
  });

  it("supports category-wise gallery selection and separate per-day image uploads in Day-by-Day Itinerary and prints distinct day photos", async () => {
    let latestDays: ItineraryDay[] = [];

    function ItineraryHarness() {
      const [days, setDays] = useState<ItineraryDay[]>(() => [
        { ...createItineraryDay(1), title: "Waterfall Trek" },
        { ...createItineraryDay(2), title: "Dune Safari" },
        { ...createItineraryDay(3), title: "City Farewell" },
        { ...createItineraryDay(4), title: "Airport Departure" },
      ]);
      latestDays = days;
      return (
        <DayByDayItinerarySection
          defaultImage="/fallback-cover.webp"
          itinerary={days}
          onUpdate={setDays}
        />
      );
    }

    render(<ItineraryHarness />);

    // Day 01: pick from Nature category -> Tropical Waterfall
    fireEvent.click(screen.getByRole("button", { name: "Choose image for Day 01" }));
    const day1Gallery = screen.getByRole("region", { name: "Day 01 photo gallery" });
    expect(within(day1Gallery).getByRole("tab", { name: "Nature" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(day1Gallery).getByRole("tab", { name: "Adventure" })).toBeInTheDocument();
    expect(within(day1Gallery).getByRole("tab", { name: "Beach & Island" })).toBeInTheDocument();
    expect(within(day1Gallery).getByRole("tab", { name: "City & Luxury" })).toBeInTheDocument();
    expect(within(day1Gallery).getByRole("tab", { name: "Culture & Heritage" })).toBeInTheDocument();
    fireEvent.click(
      within(day1Gallery).getByRole("button", { name: "Select Tropical Waterfall for Day 01" }),
    );

    // Day 02: switch to Adventure category -> Desert Safari
    fireEvent.click(screen.getByRole("button", { name: "Choose image for Day 02" }));
    const day2Gallery = screen.getByRole("region", { name: "Day 02 photo gallery" });
    fireEvent.click(within(day2Gallery).getByRole("tab", { name: "Adventure" }));
    fireEvent.click(
      within(day2Gallery).getByRole("button", { name: "Select Desert Safari for Day 02" }),
    );

    // Day 03: upload a custom image file
    const fileInput = screen.getByLabelText("Upload photo file for Day 03");
    const customFile = new File(["fake-image-bytes"], "day3-custom.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [customFile] } });

    await waitFor(() => {
      expect(latestDays[2]?.image).toMatch(/^data:image\/png;base64,/);
    });

    expect(latestDays[0]?.image).toBe("preset:nature-waterfall");
    expect(latestDays[1]?.image).toBe("preset:adventure-safari");
    expect(latestDays[3]?.image).toBeUndefined();

    // PrintablePackageSheet prints each day's own distinct image (and Day 04 falls back to package cover)
    const pkg: TravelPackage = {
      id: "PK-777",
      country: "Dubai",
      title: "Multi-Scene Tour",
      days: 4,
      nights: 3,
      price: 65000,
      bookings: 1,
      status: "Published",
      image: "/pkg-cover.webp",
      inclusions: ["Hotels"],
      itinerary: latestDays,
    };

    const { unmount } = render(<PrintablePackageSheet travelPackage={pkg} />);
    expect(screen.getByAltText("Dubai Day 01")).toHaveAttribute(
      "src",
      resolveItineraryDayImage("preset:nature-waterfall"),
    );
    expect(screen.getByAltText("Dubai Day 02")).toHaveAttribute(
      "src",
      resolveItineraryDayImage("preset:adventure-safari"),
    );
    expect(screen.getByAltText("Dubai Day 03")).toHaveAttribute("src", latestDays[2]!.image!);
    expect(screen.getByAltText("Dubai Day 04")).toHaveAttribute("src", "/pkg-cover.webp");
    unmount();

    // PrintableQuoteSheet omits Page 3 Trip Overview and renders dynamic Travel Itinerary pages with each day's distinct photo
    const quote: Quote = {
      id: "QT-777",
      leadId: "LD-777",
      customerName: "Ananya",
      email: "ananya@example.com",
      phone: "+91 98765 00000",
      destination: "Dubai",
      travellers: 2,
      travelDate: "15 Jan 2027",
      tripTitle: "Multi-Scene Tour",
      sellingPrice: 130000,
      costTotal: 100000,
      status: "Sent",
      notes: "",
      createdAt: "12 Dec 2026",
      itinerary: latestDays,
    };

    render(<PrintableQuoteSheet quote={quote} matchedPackage={pkg} />);
    expect(screen.queryByRole("article", { name: "Trip Overview" })).not.toBeInTheDocument();
    const itinPage1 = screen.getByRole("article", { name: "Travel Itinerary" });
    const itinPage2 = screen.getByRole("article", { name: "Travel Itinerary (Page 2)" });
    expect(within(itinPage1).getByAltText("Dubai Day 1")).toHaveAttribute(
      "src",
      resolveItineraryDayImage("preset:nature-waterfall"),
    );
    expect(within(itinPage1).getByAltText("Dubai Day 2")).toHaveAttribute(
      "src",
      resolveItineraryDayImage("preset:adventure-safari"),
    );
    expect(within(itinPage1).getByAltText("Dubai Day 3")).toHaveAttribute(
      "src",
      latestDays[2]!.image!,
    );
    expect(within(itinPage2).getByAltText("Dubai Day 4")).toHaveAttribute(
      "src",
      "/pkg-cover.webp",
    );
  });
});
