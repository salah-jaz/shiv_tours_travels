import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskSnapshot } from "@/lib/desk-api";
import {
  calculateVendorPricingBreakdown,
  convertCurrencyToInr,
  getDefaultCurrencyForCountry,
  getVendorAdultChildRates,
} from "@/lib/vendor-pricing";

const makeSnapshot = (): DeskSnapshot => ({
  packages: [
    {
      id: "PK-204",
      country: "Dubai",
      title: "Dubai Marina & Desert Luxe",
      nights: 4,
      days: 5,
      price: 75000,
      bookings: 5,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Hotels", "Desert Safari"],
      expenses: {
        flights: 25000,
        hotels: 15000,
      },
    },
  ],
  vendors: [
    {
      id: "VD-101",
      name: "Tariq Al Mansoor",
      company: "Desert Horizon DMC",
      city: "Dubai",
      country: "Dubai",
      email: "tariq@deserthorizon.test",
      phone: "+971 50 400 1122",
      services: ["Hotels", "Desert Safari", "Transfers"],
      currency: "AED",
      rate: 400,
      adultRate: 400,
      childRate: 250,
      sameChildRate: false,
      terms: "Net 14 days",
      pending: 0,
      rating: "4.9",
    },
    {
      id: "VD-102",
      name: "Nadia Karim",
      company: "Skyline Arabia Tours",
      city: "Dubai",
      country: "Dubai",
      email: "nadia@skylinearabia.test",
      phone: "+971 50 777 8899",
      services: ["Hotels", "Transfers"],
      currency: "AED",
      rate: 500,
      adultRate: 500,
      childRate: 500,
      sameChildRate: true,
      rateCard: {
        flights: 100,
        hotels: 250,
        food: 50,
        transport: 50,
        activities: 50,
      },
      terms: "Net 7 days",
      pending: 0,
      rating: "4.8",
    },
    {
      id: "VD-103",
      name: "Somchai Charoen",
      company: "Andaman Reef DMC",
      city: "Phuket",
      country: "Thailand",
      email: "somchai@andamanreef.test",
      phone: "+66 81 900 3344",
      services: ["Hotels", "Activities"],
      currency: "THB",
      rate: 4500,
      adultRate: 4500,
      childRate: 3000,
      sameChildRate: false,
      terms: "Net 14 days",
      pending: 0,
      rating: "4.8",
    },
    {
      id: "VD-104",
      name: "Arjun Nair",
      company: "Kerala Backwater DMC",
      city: "Kochi",
      country: "India",
      email: "arjun@keraladmc.test",
      phone: "+91 98470 11223",
      services: ["Hotels", "Transfers", "Desert Safari"],
      currency: "INR",
      rate: 5500,
      adultRate: 5500,
      childRate: 4000,
      sameChildRate: false,
      rateCard: {
        hotels: 3500,
        transport: 1500,
      },
      customRateCard: [
        { id: "VEXP-1", label: "Houseboat Stay", amount: 500, enabled: true },
      ],
      terms: "Net 7 days",
      pending: 0,
      rating: "4.9",
    },
  ],
  customers: [
    {
      id: "CU-101",
      name: "Aarav Mehta",
      initials: "AM",
      email: "aarav@example.com",
      phone: "+91 98765 12040",
      city: "Mumbai",
      nationality: "Indian",
      trips: 0,
      spent: 0,
      nextTrip: "—",
      leadId: "LD-201",
      members: [
        {
          id: "MEM-101",
          name: "Aarav Mehta",
          relation: "Self",
          phone: "+91 98765 12040",
          email: "aarav@example.com",
          documents: [],
        },
      ],
    },
  ],
  leads: [
    {
      id: "LD-201",
      name: "Aarav Mehta",
      email: "aarav@example.com",
      phone: "+91 98765 12040",
      city: "Mumbai",
      destination: "Dubai",
      nights: 4,
      budget: 180000,
      travellers: 3,
      adults: 2,
      children: 1,
      source: "Instagram",
      priority: "Hot",
      assignedTo: "Irfan",
      status: "Contacted",
      notes: "2 adults and 1 child Dubai inquiry",
      createdAt: "06 Dec 2026",
      followUp: "08 Dec 2026",
      customerId: "CU-101",
    },
  ],
  quotes: [],
  bookings: [],
  payments: [],
  accounts: [
    {
      id: "AC-101",
      name: "Cash Drawer",
      type: "Cash",
      balance: 0,
      createdAt: "06 Dec 2026",
    },
  ],
  accountTransactions: [],
});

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

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

beforeEach(() => {
  mockFetchDeskSnapshot.mockReset();
  mockSaveDeskSnapshot.mockReset();
  mockFetchDeskSnapshot.mockResolvedValue(makeSnapshot());
  mockSaveDeskSnapshot.mockImplementation(async (snapshot: DeskSnapshot) => snapshot);
});

describe("vendor-pricing unit calculations", () => {
  it("supports distinct vs same adult/child rates and country currencies", () => {
    expect(getDefaultCurrencyForCountry("Dubai")).toBe("AED");
    expect(getDefaultCurrencyForCountry("Thailand")).toBe("THB");
    expect(getDefaultCurrencyForCountry("Kashmir")).toBe("INR");
    expect(getDefaultCurrencyForCountry("Malaysia")).toBe("MYR");

    const sameRates = getVendorAdultChildRates({
      rate: 500,
      adultRate: 500,
      childRate: 200,
      sameChildRate: true,
    });
    expect(sameRates).toEqual({ adultRate: 500, childRate: 500, sameChildRate: true });

    const splitRates = getVendorAdultChildRates({
      rate: 400,
      adultRate: 400,
      childRate: 250,
      sameChildRate: false,
    });
    expect(splitRates).toEqual({ adultRate: 400, childRate: 250, sameChildRate: false });
  });

  it("calculates percentage and flat company commissions separately from vendor cost with INR conversion", () => {
    const pct = calculateVendorPricingBreakdown({
      vendorId: "VD-101",
      vendorName: "Tariq",
      vendorCompany: "Desert Horizon DMC",
      country: "Dubai",
      currency: "AED",
      exchangeRate: 23,
      adults: 2,
      children: 1,
      adultRate: 400,
      childRate: 250,
      commissionType: "percentage",
      commissionValue: 10,
    });
    expect(pct.adultCostLocal).toBe(800);
    expect(pct.childCostLocal).toBe(250);
    expect(pct.totalVendorCostLocal).toBe(1050);
    expect(pct.totalVendorCostInr).toBe(24150);
    expect(pct.commissionLocal).toBe(105);
    expect(pct.commissionInr).toBe(2415);
    expect(pct.totalWithCommissionLocal).toBe(1155);
    expect(pct.totalWithCommissionInr).toBe(26565);

    const flat = calculateVendorPricingBreakdown({
      vendorId: "VD-101",
      vendorName: "Tariq",
      country: "Dubai",
      currency: "AED",
      exchangeRate: 23,
      adults: 2,
      children: 1,
      adultRate: 400,
      childRate: 250,
      commissionType: "flat",
      commissionValue: 150,
    });
    expect(flat.totalVendorCostLocal).toBe(1050);
    expect(flat.totalVendorCostInr).toBe(24150);
    expect(flat.commissionLocal).toBe(150);
    expect(flat.commissionInr).toBe(3450);
    expect(flat.totalWithCommissionLocal).toBe(1200);
    expect(flat.totalWithCommissionInr).toBe(convertCurrencyToInr(1200, "AED", 23));
  });
});

describe("Vendor Module, Lead Vendor & Commission Tab, Quote Integration & Persistence", () => {
  it("creates a country-based vendor with same/different adult & child rates", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));

    // Filter by Thailand
    fireEvent.change(screen.getByLabelText("Filter vendors by country"), {
      target: { value: "Thailand" },
    });
    expect(screen.getByText("Andaman Reef DMC")).toBeInTheDocument();
    expect(screen.queryByText("Desert Horizon DMC")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Filter vendors by country"), {
      target: { value: "all" },
    });

    // Add a new Malaysia vendor with "Same rate for Children as Adults"
    fireEvent.click(screen.getByRole("button", { name: /Add Partner DMC/i }));
    const addPage = screen.getByRole("region", { name: /Add International DMC Partner/i });

    fireEvent.change(within(addPage).getByLabelText("Lead Coordinator"), {
      target: { value: "Aiman Razak" },
    });
    fireEvent.change(within(addPage).getByLabelText("Company Name"), {
      target: { value: "Petronas Horizon Tours" },
    });
    fireEvent.change(within(addPage).getByLabelText("Country"), {
      target: { value: "Malaysia" },
    });
    expect(within(addPage).getByLabelText("Operating Currency")).toHaveValue("MYR");

    fireEvent.change(within(addPage).getByLabelText("State"), {
      target: { value: "Kuala Lumpur" },
    });
    fireEvent.change(within(addPage).getByLabelText("Adult Rate (MYR)"), {
      target: { value: "380" },
    });
    fireEvent.click(within(addPage).getByLabelText("Same rate for Children as Adults"));
    expect(within(addPage).getByLabelText("Child Rate (MYR)")).toHaveValue(380);
    expect(within(addPage).getByLabelText("Child Rate (MYR)")).toBeDisabled();

    fireEvent.click(within(addPage).getByRole("button", { name: /Register Partner DMC/i }));
    expect(screen.getByText("Petronas Horizon Tours")).toBeInTheDocument();
  }, 15000);

  it("configures Vendor & Commission in Lead workflow, restricts Quote Vendor dropdown, updates quote cost dynamically, and persists to Booking", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Aarav Mehta" }));

    const recordPage = screen.getByRole("region", { name: "Record Details" });
    const workflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Aarav Mehta",
    });

    // Verify Vendor & Commission tab appears immediately after Leads tab
    const stepButtons = within(workflow).getAllByRole("button");
    expect(stepButtons[0]).toHaveTextContent(/Leads/i);
    expect(stepButtons[1]).toHaveTextContent(/Vendor & Commission/i);
    expect(stepButtons[2]).toHaveTextContent(/Quote/i);

    // Open Vendor & Commission tab
    fireEvent.click(stepButtons[1]!);

    // Automatically shows Dubai vendors (not Thailand)
    const vendorList = within(recordPage).getByRole("listbox", { name: "Vendors in Dubai" });
    expect(within(vendorList).getByText("Desert Horizon DMC")).toBeInTheDocument();
    expect(within(vendorList).getByText("Skyline Arabia Tours")).toBeInTheDocument();
    expect(within(vendorList).queryByText("Andaman Reef DMC")).not.toBeInTheDocument();

    // Select Desert Horizon DMC (Adult 400 AED, Child 250 AED)
    fireEvent.click(within(vendorList).getByRole("option", { name: /Desert Horizon DMC/i }));

    // Switch commission to Flat Amount (150 AED) and verify dual-currency + INR calculation
    fireEvent.click(within(recordPage).getByRole("button", { name: /Flat Amount/i }));
    fireEvent.change(within(recordPage).getByLabelText(/Company Commission Amount \(AED\)/i), {
      target: { value: "150" },
    });

    const summary = within(recordPage).getByLabelText("Vendor cost and INR conversion summary");
    // Vendor cost: 2 * 400 + 1 * 250 = AED 1,050 (₹24,150); Company Commission: AED 150 (₹3,450); Total: AED 1,200 (₹27,600)
    expect(within(summary).getByText(/AED\s*1,050/i)).toBeInTheDocument();
    expect(within(summary).getByText(/₹24,150/i)).toBeInTheDocument();
    expect(within(summary).getByText(/AED\s*1,200/i)).toBeInTheDocument();
    expect(within(summary).getByText(/₹27,600/i)).toBeInTheDocument();

    fireEvent.click(within(recordPage).getByRole("button", { name: /Save Vendor & Commission/i }));

    // Proceed to Quote Creation
    fireEvent.click(within(recordPage).getByRole("button", { name: /Create Quote/i }));

    // Vendor dropdown must ONLY show Desert Horizon DMC (the vendor selected in Vendor & Commission)
    const vendorSelect = within(recordPage).getByLabelText("Vendor") as HTMLSelectElement;
    expect(vendorSelect.options).toHaveLength(1);
    expect(vendorSelect.value).toBe("VD-101");
    expect(vendorSelect.options[0]!.text).toContain("Desert Horizon DMC");

    // Check dynamic calculation when passenger counts change: change Adults from 2 -> 3
    // Vendor Cost: 3 * 400 + 1 * 250 = AED 1,450 (₹33,350); Company Commission: AED 150 (₹3,450); Total: AED 1,600 (₹36,800)
    const breakdown = within(recordPage).getByLabelText("Vendor cost breakdown");
    expect(within(recordPage).getByLabelText("Cost Total (₹)")).toHaveValue(24150);
    expect(within(recordPage).getByLabelText("Commission (₹)")).toHaveValue(3450);

    fireEvent.change(within(recordPage).getByLabelText("Adults"), {
      target: { value: "3" },
    });
    expect(within(breakdown).getByText(/AED\s*1,450/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/AED\s*1,600/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/₹36,800/i)).toBeInTheDocument();
    expect(within(recordPage).getByLabelText("Cost Total (₹)")).toHaveValue(33350);

    // Enter selling price and send quote
    fireEvent.change(within(recordPage).getByLabelText("Selling Price (₹)"), {
      target: { value: "210000" },
    });
    fireEvent.click(within(recordPage).getByRole("button", { name: /Send Quote/i }));

    // Quote is saved with vendor breakdown and Convert to Trip carries it through to Booking
    expect(within(recordPage).getByText("Trip to Dubai")).toBeInTheDocument();
    expect(within(recordPage).getAllByText(/Desert Horizon DMC/i).length).toBeGreaterThanOrEqual(1);
    expect(within(recordPage).getAllByText(/₹33,350/).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(within(recordPage).getAllByRole("button", { name: /Convert to Trip/i })[0]!);

    const bookPage = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(bookPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(bookPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(bookPage).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      const lastSaveCall = mockSaveDeskSnapshot.mock.calls.at(-1)?.[0] as DeskSnapshot | undefined;
      expect(lastSaveCall).toBeDefined();
      const savedLead = lastSaveCall!.leads.find((item) => item.id === "LD-201");
      const savedQuote = lastSaveCall!.quotes[0];
      const savedBooking = lastSaveCall!.bookings[0];

      expect(savedLead?.vendorSelection?.vendorId).toBe("VD-101");
      expect(savedLead?.vendorSelection?.commissionType).toBe("flat");
      expect(savedLead?.vendorSelection?.commissionValue).toBe(150);

      expect(savedQuote?.vendorId).toBe("VD-101");
      expect(savedQuote?.serviceCharge).toBe(3450);
      expect(savedQuote?.vendorPricing?.totalVendorCostLocal).toBe(1450);
      expect(savedQuote?.vendorPricing?.totalVendorCostInr).toBe(33350);
      expect(savedQuote?.vendorPricing?.commissionInr).toBe(3450);

      expect(savedBooking?.vendorId).toBe("VD-101");
      expect(savedBooking?.vendorPricing?.totalVendorCostLocal).toBe(1450);
      expect(savedBooking?.vendorPricing?.totalVendorCostInr).toBe(33350);
      expect(savedBooking?.vendorPricing?.commissionInr).toBe(3450);
    });
  }, 20000);

  it("supports percentage commission, pulls vendor rateCard into Trip Builder fields, and shows Commission field", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Aarav Mehta" }));

    const recordPage = screen.getByRole("region", { name: "Record Details" });
    const workflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Aarav Mehta",
    });

    fireEvent.click(within(workflow).getByRole("button", { name: /Vendor & Commission/i }));
    const vendorList = within(recordPage).getByRole("listbox", { name: "Vendors in Dubai" });

    // Select Skyline Arabia Tours (500 AED for both Adults & Children, rateCard: flights 100, hotels 250, food 50, transport 50, activities 50)
    fireEvent.click(within(vendorList).getByRole("option", { name: /Skyline Arabia Tours/i }));

    // Percentage commission defaults to 10%: Vendor Cost = 1500 AED (₹34,500), Company Commission = 150 AED (₹3,450), Total = 1650 AED (₹37,950)
    const summary = within(recordPage).getByLabelText("Vendor cost and INR conversion summary");
    expect(within(summary).getByText(/AED\s*1,500/i)).toBeInTheDocument();
    expect(within(summary).getByText(/₹34,500/i)).toBeInTheDocument();
    expect(within(summary).getByText(/AED\s*1,650/i)).toBeInTheDocument();
    expect(within(summary).getByText(/₹37,950/i)).toBeInTheDocument();

    fireEvent.click(within(recordPage).getByRole("button", { name: /Create Quote/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /Custom Trip Builder/i }));

    const tripVendorSelect = within(recordPage).getByLabelText("Vendor") as HTMLSelectElement;
    expect(tripVendorSelect.options).toHaveLength(1);
    expect(tripVendorSelect.value).toBe("VD-102");

    // Vendor rateCard fields are automatically populated in INR (1 AED = 23 INR)
    expect(within(recordPage).getByLabelText("Flights")).toHaveValue(2300);
    expect(within(recordPage).getByLabelText("Hotels")).toHaveValue(5750);
    expect(within(recordPage).getByLabelText("Food & dining")).toHaveValue(1150);
    expect(within(recordPage).getByLabelText("Local transport")).toHaveValue(1150);
    expect(within(recordPage).getByLabelText("Activities")).toHaveValue(1150);

    // Fee field renamed to Commission and auto-populated with Company Commission (₹3,450)
    expect(within(recordPage).getByLabelText("Commission")).toHaveValue(3450);

    const tripBreakdown = within(recordPage).getByLabelText("Trip builder vendor breakdown");
    expect(within(tripBreakdown).getByText(/AED\s*1,500/i)).toBeInTheDocument();
    expect(within(tripBreakdown).getByText(/AED\s*1,650/i)).toBeInTheDocument();
    expect(within(tripBreakdown).getByText(/₹37,950/i)).toBeInTheDocument();
  }, 20000);

  it("does not inject package flight cost, shows both % and amount commission, sets sell price = cost + commission, and edits vendor rates per lead only", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Aarav Mehta" }));

    const recordPage = screen.getByRole("region", { name: "Record Details" });
    const workflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Aarav Mehta",
    });
    fireEvent.click(within(workflow).getByRole("button", { name: /Vendor & Commission/i }));

    const vendorList = within(recordPage).getByRole("listbox", { name: "Vendors in Dubai" });
    fireEvent.click(within(vendorList).getByRole("option", { name: /Desert Horizon DMC/i }));

    // Both Percentage (%) and Amount (AED) commission fields are shown together
    const pctInput = within(recordPage).getByLabelText("Company Commission (%)") as HTMLInputElement;
    const amtInput = within(recordPage).getByLabelText("Company Commission Amount (AED)") as HTMLInputElement;
    expect(pctInput.value).toBe("10");
    expect(amtInput.value).toBe("105"); // 10% of (2*400 + 1*250 = 1050 AED)

    // Edit vendor Adult Rate for THIS lead only (400 -> 500 AED)
    fireEvent.change(within(recordPage).getByLabelText("Lead Adult Rate (AED)"), {
      target: { value: "500" },
    });
    // Vendor cost becomes 2*500 + 1*250 = 1250 AED; 10% commission becomes 125 AED
    expect(amtInput.value).toBe("125");

    // Entering a flat commission amount updates percentage too
    fireEvent.change(amtInput, { target: { value: "250" } });
    expect(pctInput.value).toBe("20"); // 250 / 1250 = 20%

    fireEvent.click(within(recordPage).getByRole("button", { name: /Save Vendor & Commission/i }));

    // Open Custom Trip Builder
    fireEvent.click(within(recordPage).getByRole("button", { name: /Create Quote/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /Custom Trip Builder/i }));

    // Package flight charge (25000) MUST NOT auto-fill into Flights!
    expect(within(recordPage).getByLabelText("Flights")).toHaveValue(0);

    // Lead-edited Adult Rate (500 AED) carries into Trip Builder:
    // Vendor Cost = 1250 AED = ₹28,750; Commission = 250 AED = ₹5,750; Sell Price = Cost + Commission = ₹34,500 (NOT lead.budget ₹1,80,000!)
    expect(within(recordPage).getByLabelText("Trip Lead Adult Rate (AED)")).toHaveValue(500);
    expect(within(recordPage).getByLabelText("Commission")).toHaveValue(5750);
    expect(within(recordPage).getByLabelText("Sell price")).toHaveValue(34500);

    // Verify global master vendor Desert Horizon DMC was NOT mutated (remains AED 400)
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));
    expect(screen.getByText("Desert Horizon DMC")).toBeInTheDocument();
    expect(screen.getAllByText(/AED 400/i).length).toBeGreaterThanOrEqual(1);
  }, 20000);

  it("allows searching and selecting from all global countries or entering a custom country when adding a vendor", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));
    fireEvent.click(screen.getByRole("button", { name: /Add Partner DMC/i }));

    const addPage = screen.getByRole("region", { name: /Add International DMC Partner/i });
    const countryInput = within(addPage).getByLabelText("Country") as HTMLInputElement;
    const currencySelect = within(addPage).getByLabelText("Operating Currency") as HTMLSelectElement;

    // Focusing opens full global country listbox
    fireEvent.focus(countryInput);
    const listbox = within(addPage).getByRole("listbox", { name: /Country options/i });
    expect(listbox.querySelectorAll('[role="option"]').length).toBeGreaterThan(190);
    expect(within(listbox).getByText("Afghanistan")).toBeInTheDocument();
    expect(within(listbox).getByText("Brazil")).toBeInTheDocument();
    expect(within(listbox).getByText("Mauritius")).toBeInTheDocument();
    expect(within(listbox).getByText("Zimbabwe")).toBeInTheDocument();

    // Typing filters and selecting auto-maps operating currency
    fireEvent.change(countryInput, { target: { value: "Viet" } });
    fireEvent.click(within(addPage).getByRole("option", { name: "Vietnam" }));
    expect(countryInput.value).toBe("Vietnam");
    expect(currencySelect.value).toBe("VND");

    fireEvent.focus(countryInput);
    fireEvent.change(countryInput, { target: { value: "Tur" } });
    fireEvent.click(within(addPage).getByRole("option", { name: "Turkey" }));
    expect(countryInput.value).toBe("Turkey");
    expect(currencySelect.value).toBe("TRY");

    // Typing any unlisted custom country still works cleanly
    fireEvent.change(countryInput, { target: { value: "Zanzibar" } });
    expect(within(addPage).getByRole("button", { name: /Use custom country/i })).toBeInTheDocument();
    fireEvent.click(within(addPage).getByRole("button", { name: /Use custom country/i }));
    expect(countryInput.value).toBe("Zanzibar");
  }, 20000);

  it("hides Services & Local Rate Card and Contracted Daily Rate, and supports multiple Package Name quote options per vendor", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));
    fireEvent.click(screen.getByRole("button", { name: /Add Partner DMC/i }));

    const addPage = screen.getByRole("region", { name: /Add International DMC Partner/i });

    // Services & Local Rate Card section and Contracted Daily Rate field must NOT appear
    expect(within(addPage).queryByText(/Services & Local Rate Card/i)).not.toBeInTheDocument();
    expect(within(addPage).queryByLabelText(/Contracted Daily Rate/i)).not.toBeInTheDocument();

    fireEvent.change(within(addPage).getByLabelText("Lead Coordinator"), {
      target: { value: "Zayd Al Harthy" },
    });
    fireEvent.change(within(addPage).getByLabelText("Company Name"), {
      target: { value: "Arabian Luxe DMC" },
    });
    fireEvent.change(within(addPage).getByLabelText("Country"), { target: { value: "Dubai" } });
    fireEvent.change(within(addPage).getByLabelText("State"), { target: { value: "Dubai" } });

    // Option 1: Premium 1500 / 1300
    const option1 = within(addPage).getByRole("group", { name: "Package Option 1" });
    fireEvent.change(within(option1).getByLabelText("Package Name"), {
      target: { value: "Premium" },
    });
    fireEvent.change(within(option1).getByLabelText("Adult Rate (AED)"), {
      target: { value: "1500" },
    });
    fireEvent.change(within(option1).getByLabelText("Child Rate (AED)"), {
      target: { value: "1300" },
    });

    // Add Option 2: Standard 1000 / 800
    fireEvent.click(within(addPage).getByRole("button", { name: /Add Package Option/i }));
    const option2 = within(addPage).getByRole("group", { name: "Package Option 2" });
    fireEvent.change(within(option2).getByLabelText("Package Name"), {
      target: { value: "Standard" },
    });
    fireEvent.change(within(option2).getByLabelText("Adult Rate (AED)"), {
      target: { value: "1000" },
    });
    fireEvent.change(within(option2).getByLabelText("Child Rate (AED)"), {
      target: { value: "800" },
    });

    fireEvent.click(within(addPage).getByRole("button", { name: /Register Partner DMC/i }));
    expect(screen.getByText("Arabian Luxe DMC")).toBeInTheDocument();

    await waitFor(() => {
      const lastSaveCall = mockSaveDeskSnapshot.mock.calls.at(-1)?.[0] as DeskSnapshot | undefined;
      expect(lastSaveCall).toBeDefined();
      const savedVendor = lastSaveCall!.vendors.find((v) => v.company === "Arabian Luxe DMC");
      expect(savedVendor?.rateOptions).toHaveLength(2);
      expect(savedVendor?.rateOptions?.[0]).toMatchObject({
        packageName: "Premium",
        adultRate: 1500,
        childRate: 1300,
      });
      expect(savedVendor?.rateOptions?.[1]).toMatchObject({
        packageName: "Standard",
        adultRate: 1000,
        childRate: 800,
      });
    });
  }, 20000);

  it("defaults Package Vendor Details to With Vendor (DMC), shows Package Expenses only for Travels Direct, and supports selecting vendor package options", async () => {
    const snapshot = makeSnapshot();
    snapshot.vendors.unshift({
      id: "VD-105",
      name: "Zayd Al Harthy",
      company: "Arabian Luxe DMC",
      city: "Dubai",
      country: "Dubai",
      services: ["Hotels", "Transfers"],
      currency: "AED",
      rate: 1500,
      adultRate: 1500,
      childRate: 1300,
      sameChildRate: false,
      rateOptions: [
        { id: "OPT-PREM", packageName: "Premium", adultRate: 1500, childRate: 1300, sameChildRate: false },
        { id: "OPT-STD", packageName: "Standard", adultRate: 1000, childRate: 800, sameChildRate: false },
      ],
      terms: "Net 14 days",
      pending: 0,
      rating: "4.9",
    });
    mockFetchDeskSnapshot.mockResolvedValue(snapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));
    fireEvent.click(screen.getByRole("button", { name: /Create Package/i }));

    const pkgFormPage = screen.getByRole("region", { name: "Create Turnkey Program" });
    fireEvent.change(within(pkgFormPage).getByLabelText("Title"), {
      target: { value: "Dubai Explorer 5D" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Destination"), {
      target: { value: "Dubai" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Nights"), { target: { value: "4" } });
    fireEvent.change(within(pkgFormPage).getByLabelText("Days"), { target: { value: "5" } });

    // Default mode is With Vendor (DMC) first, and Package Expenses is hidden
    const modeGroup = within(pkgFormPage).getByRole("group", {
      name: "Package cost handling mode",
    });
    const modeButtons = within(modeGroup).getAllByRole("button");
    expect(modeButtons[0]).toHaveTextContent(/With Vendor \(DMC\)/i);
    expect(modeButtons[0]).toHaveAttribute("aria-pressed", "true");
    expect(modeButtons[1]).toHaveTextContent(/Travels Direct/i);
    expect(within(pkgFormPage).queryByText(/Package Expenses \(Per Person\)/i)).not.toBeInTheDocument();

    // Switching to Travels Direct reveals Package Expenses (Per Person)
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Travels Direct/i }));
    expect(within(pkgFormPage).getByText(/Package Expenses \(Per Person\)/i)).toBeInTheDocument();

    // Switch back to With Vendor (DMC) -> Package Expenses hides again
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /With Vendor \(DMC\)/i }));
    expect(within(pkgFormPage).queryByText(/Package Expenses \(Per Person\)/i)).not.toBeInTheDocument();

    // Vendor Details section automatically lists Dubai vendors
    const pkgVendorList = within(pkgFormPage).getByRole("listbox", {
      name: "Package vendors in Dubai",
    });

    // Select Arabian Luxe DMC (has Premium 1500/1300 and Standard 1000/800)
    fireEvent.click(within(pkgVendorList).getByRole("option", { name: /Arabian Luxe DMC/i }));

    // Commission details must NOT appear in Package module
    expect(within(pkgFormPage).queryByLabelText(/Company Commission/i)).not.toBeInTheDocument();
    expect(within(pkgFormPage).queryByText(/Company Commission Type/i)).not.toBeInTheDocument();

    // Default first option is Premium (1500 AED * 23 = 34500)
    expect(within(pkgFormPage).getByLabelText("Package Vendor Adult Rate (AED)")).toHaveValue(1500);
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(34500);

    // Pick Standard option (1000 AED * 23 = 23000)
    const optionsGroup = within(pkgFormPage).getByRole("radiogroup", {
      name: "Vendor Package Options",
    });
    fireEvent.click(within(optionsGroup).getByRole("radio", { name: /Standard/i }));
    expect(within(pkgFormPage).getByLabelText("Package Vendor Adult Rate (AED)")).toHaveValue(1000);
    expect(within(pkgFormPage).getByLabelText("Package Vendor Child Rate (AED)")).toHaveValue(800);
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(23000);

    // Set Conversion = 2% -> Conversion Amount = ₹460 -> Base Rate = 23460
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: "Conversion percentage mode" }));
    fireEvent.change(within(pkgFormPage).getByLabelText("Conversion"), {
      target: { value: "2" },
    });
    expect(within(pkgFormPage).getByText("2%")).toBeInTheDocument();
    expect(within(pkgFormPage).getAllByText("₹460").length).toBeGreaterThanOrEqual(1);
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(23460);

    // Switch to flat ₹ mode and enter ₹500, then switch back to 2% before saving
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: "Conversion flat amount mode" }));
    expect(within(pkgFormPage).getByLabelText("Conversion")).toHaveValue(460);
    fireEvent.change(within(pkgFormPage).getByLabelText("Conversion"), {
      target: { value: "500" },
    });
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(23500);
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: "Conversion percentage mode" }));
    fireEvent.change(within(pkgFormPage).getByLabelText("Conversion"), {
      target: { value: "2" },
    });
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(23460);

    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Save as Active Program/i }));

    await waitFor(() => {
      const lastSaveCall = mockSaveDeskSnapshot.mock.calls.at(-1)?.[0] as DeskSnapshot | undefined;
      expect(lastSaveCall).toBeDefined();
      const savedPkg = lastSaveCall!.packages.find((p) => p.title === "Dubai Explorer 5D");
      expect(savedPkg?.vendorSelection?.vendorId).toBe("VD-105");
      expect(savedPkg?.vendorSelection?.rateOptionId).toBe("OPT-STD");
      expect(savedPkg?.vendorSelection?.rateOptionName).toBe("Standard");
      expect(savedPkg?.vendorSelection?.conversionPercent).toBe(2);
      expect(savedPkg?.vendorSelection?.conversionAmount).toBe(460);
      expect(savedPkg?.costTotal).toBe(23460);
    });
  }, 20000);

  it("hides conversion fields for India vendors when creating a package", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));
    fireEvent.click(screen.getByRole("button", { name: /Create Package/i }));

    const pkgFormPage = screen.getByRole("region", { name: "Create Turnkey Program" });
    fireEvent.change(within(pkgFormPage).getByLabelText("Destination"), {
      target: { value: "India" },
    });

    const indiaVendorList = within(pkgFormPage).getByRole("listbox", {
      name: "Package vendors in India",
    });
    fireEvent.click(within(indiaVendorList).getByRole("option", { name: /Kerala Backwater DMC/i }));

    // India / INR vendor MUST NOT show FX Rate or Conversion
    expect(within(pkgFormPage).queryByLabelText("Package Vendor FX Rate")).not.toBeInTheDocument();
    expect(within(pkgFormPage).queryByLabelText("Conversion")).not.toBeInTheDocument();
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(5500);
  }, 20000);

  it("auto-selects package vendor in Quote, calculates 2 adults + 1 child accurately (distinct & same rates), and updates rates when changing vendor", async () => {
    const snapshot = makeSnapshot();
    // Package PK-301 with Desert Horizon DMC (Adult 400 AED = ₹9,200, Child 250 AED = ₹5,750, 1 adult baseline)
    snapshot.packages.unshift({
      id: "PK-301",
      country: "Dubai",
      title: "Dubai Desert Package With Vendor",
      nights: 4,
      days: 5,
      price: 9200,
      costTotal: 9200,
      bookings: 0,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Hotels", "Desert Safari"],
      pricingBasis: "Per Person",
      expenses: {
        dmcCharges: 9200,
      },
      vendorSelection: {
        country: "Dubai",
        vendorId: "VD-101",
        vendorName: "Tariq Al Mansoor",
        vendorCompany: "Desert Horizon DMC",
        currency: "AED",
        adultRate: 400,
        childRate: 250,
        sameChildRate: false,
        adults: 1,
        children: 0,
        commissionType: "percentage",
        commissionValue: 0,
        exchangeRate: 23,
      },
    });
    mockFetchDeskSnapshot.mockResolvedValue(snapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: /New Quote/i }));

    const quotePage = screen.getByRole("region", { name: "New Quote" });

    // Select PK-301 -> Vendor dropdown must automatically select VD-101 (Desert Horizon DMC)
    fireEvent.click(
      within(quotePage).getByRole("button", { name: /Dubai Desert Package With Vendor/i }),
    );
    const vendorSelect = within(quotePage).getByLabelText("Vendor") as HTMLSelectElement;
    expect(vendorSelect.value).toBe("VD-101");
    expect(vendorSelect).not.toBeDisabled();

    // Choose 2 Adults + 1 Child -> Travellers = 3, Cost & Selling Price = (2*400 + 1*250)*23 = ₹24,150 (NOT 3*9200 = ₹27,600)
    fireEvent.change(within(quotePage).getByLabelText("Adults"), { target: { value: "2" } });
    fireEvent.change(within(quotePage).getByLabelText("Children"), { target: { value: "1" } });

    expect(within(quotePage).getByLabelText("Travellers")).toHaveValue(3);
    const breakdown = within(quotePage).getByLabelText("Vendor cost breakdown");
    expect(within(breakdown).getByText(/Adult Cost \(2 ×/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/Child Cost \(1 ×/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/^AED\s*800$/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/^AED\s*250$/i)).toBeInTheDocument();
    expect(within(breakdown).getAllByText(/AED\s*1,050/i).length).toBeGreaterThanOrEqual(1);
    expect(within(quotePage).getByLabelText("Cost Total (₹)")).toHaveValue(24150);
    expect(within(quotePage).getByLabelText("Selling Price (₹)")).toHaveValue(24150);

    // Change Vendor in Quote to VD-102 (Skyline Arabia Tours: Adult 500 AED, Child 500 AED, same rate)
    fireEvent.change(vendorSelect, { target: { value: "VD-102" } });
    expect(vendorSelect.value).toBe("VD-102");
    expect(within(breakdown).getByText(/^AED\s*1,000$/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/^AED\s*500$/i)).toBeInTheDocument();
    expect(within(breakdown).getAllByText(/AED\s*1,500/i).length).toBeGreaterThanOrEqual(1);
    expect(within(quotePage).getByLabelText("Cost Total (₹)")).toHaveValue(34500);
    expect(within(quotePage).getByLabelText("Selling Price (₹)")).toHaveValue(34500);

    // Select client and send quote
    fireEvent.change(within(quotePage).getByPlaceholderText(/Search or select client/i), {
      target: { value: "Aarav Mehta" },
    });
    fireEvent.click(within(quotePage).getByRole("button", { name: /Send Quote/i }));

    await waitFor(() => {
      const lastSaveCall = mockSaveDeskSnapshot.mock.calls.at(-1)?.[0] as DeskSnapshot | undefined;
      expect(lastSaveCall).toBeDefined();
      const savedQuote = lastSaveCall!.quotes.find(
        (q) => q.tripTitle === "Dubai Desert Package With Vendor",
      );
      expect(savedQuote).toBeDefined();
      expect(savedQuote?.vendorId).toBe("VD-102");
      expect(savedQuote?.adults).toBe(2);
      expect(savedQuote?.children).toBe(1);
      expect(savedQuote?.travellers).toBe(3);
      expect(savedQuote?.costTotal).toBe(34500);
      expect(savedQuote?.sellingPrice).toBe(34500);
      expect(savedQuote?.vendorPricing?.adultRate).toBe(500);
      expect(savedQuote?.vendorPricing?.childRate).toBe(500);
      expect(savedQuote?.vendorPricing?.totalVendorCostLocal).toBe(1500);
      expect(savedQuote?.vendorPricing?.totalVendorCostInr).toBe(34500);
    });
  }, 20000);

  it("allows switching both vendor and vendor package options during Quote creation", async () => {
    const snapshot = makeSnapshot();
    snapshot.vendors.unshift({
      id: "VD-105",
      name: "Zayd Al Harthy",
      company: "Arabian Luxe DMC",
      city: "Dubai",
      country: "Dubai",
      services: ["Hotels"],
      currency: "AED",
      rate: 1500,
      adultRate: 1500,
      childRate: 1300,
      sameChildRate: false,
      rateOptions: [
        { id: "OPT-PREM", packageName: "Premium", adultRate: 1500, childRate: 1300, sameChildRate: false },
        { id: "OPT-STD", packageName: "Standard", adultRate: 1000, childRate: 800, sameChildRate: false },
      ],
      terms: "Net 14 days",
      pending: 0,
      rating: "4.9",
    });
    snapshot.packages.unshift({
      id: "PK-302",
      country: "Dubai",
      title: "Dubai Multi-Tier Luxe",
      nights: 4,
      days: 5,
      price: 34500,
      costTotal: 34500,
      bookings: 0,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Hotels"],
      pricingBasis: "Per Person",
      expenses: { dmcCharges: 34500 },
      vendorSelection: {
        country: "Dubai",
        vendorId: "VD-105",
        vendorName: "Zayd Al Harthy",
        vendorCompany: "Arabian Luxe DMC",
        rateOptionId: "OPT-PREM",
        rateOptionName: "Premium",
        currency: "AED",
        adultRate: 1500,
        childRate: 1300,
        sameChildRate: false,
        adults: 1,
        children: 0,
        commissionType: "percentage",
        commissionValue: 0,
        exchangeRate: 23,
      },
    });
    mockFetchDeskSnapshot.mockResolvedValue(snapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: /New Quote/i }));

    const quotePage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.click(
      within(quotePage).getByRole("button", { name: /Dubai Multi-Tier Luxe/i }),
    );

    // 2 Adults + 1 Child with Premium (1500 / 1300) = (3000 + 1300) * 23 = 98900
    fireEvent.change(within(quotePage).getByLabelText("Adults"), { target: { value: "2" } });
    fireEvent.change(within(quotePage).getByLabelText("Children"), { target: { value: "1" } });
    const optionSelect = within(quotePage).getByLabelText("Package Option") as HTMLSelectElement;
    expect(optionSelect.value).toBe("OPT-PREM");
    expect(within(quotePage).getByLabelText("Cost Total (₹)")).toHaveValue(98900);

    // Switch option inside same vendor to Standard (1000 / 800) = (2000 + 800) * 23 = 64400
    fireEvent.change(optionSelect, { target: { value: "OPT-STD" } });
    expect(optionSelect.value).toBe("OPT-STD");
    expect(within(quotePage).getByLabelText("Cost Total (₹)")).toHaveValue(64400);
    expect(within(quotePage).getByLabelText("Selling Price (₹)")).toHaveValue(64400);

    // Switch to another vendor VD-101 (Desert Horizon DMC: 400 / 250) = (800 + 250) * 23 = 24150
    const vendorSelect = within(quotePage).getByLabelText("Vendor") as HTMLSelectElement;
    fireEvent.change(vendorSelect, { target: { value: "VD-101" } });
    expect(vendorSelect.value).toBe("VD-101");
    expect(within(quotePage).getByLabelText("Cost Total (₹)")).toHaveValue(24150);
    expect(within(quotePage).getByLabelText("Selling Price (₹)")).toHaveValue(24150);
  }, 20000);

  it("never shows Same when adult and child rates differ, and preserves multiple options when editing Vendor, Package, and Quote", async () => {
    const snapshot = makeSnapshot();
    snapshot.vendors.unshift({
      id: "VD-774",
      name: "jainul",
      company: "geartaxwell",
      city: "srilanka",
      country: "Sri Lanka",
      services: ["Hotels", "Transfers"],
      currency: "LKR",
      rate: 250000,
      adultRate: 250000,
      childRate: 150000,
      sameChildRate: false,
      rateOptions: [
        { id: "OPT-STD", packageName: "Standard", adultRate: 250000, childRate: 150000, sameChildRate: false },
        { id: "OPT-PREM", packageName: "Premium", adultRate: 350000, childRate: 250000, sameChildRate: false },
      ],
      terms: "Net 14 days",
      pending: 0,
      rating: "New",
    });
    snapshot.packages.unshift({
      id: "PK-774",
      country: "Sri Lanka",
      title: "Sri Lanka Multi-Tier",
      nights: 4,
      days: 5,
      price: 70000,
      costTotal: 70000,
      bookings: 0,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Hotels"],
      pricingBasis: "Per Person",
      expenses: { dmcCharges: 70000 },
      vendorSelection: {
        country: "Sri Lanka",
        vendorId: "VD-774",
        vendorName: "jainul",
        vendorCompany: "geartaxwell",
        rateOptionId: "OPT-STD",
        rateOptionName: "Standard",
        currency: "LKR",
        adultRate: 250000,
        childRate: 150000,
        sameChildRate: false,
        adults: 1,
        children: 0,
        commissionType: "percentage",
        commissionValue: 0,
        exchangeRate: 0.28,
      },
    });
    snapshot.quotes.unshift({
      id: "QT-774",
      leadId: "LD-201",
      customerName: "Aarav Mehta",
      email: "aarav@example.com",
      phone: "+91 98765 12040",
      destination: "Sri Lanka",
      travellers: 2,
      adults: 1,
      children: 1,
      travelDate: "15 Dec 2026",
      tripTitle: "Sri Lanka Multi-Tier",
      packageId: "PK-774",
      quoteKind: "package",
      vendorId: "VD-774",
      sellingPrice: 112000,
      costTotal: 112000,
      status: "Sent",
      notes: "",
      createdAt: "09 Dec 2026",
      vendorPricing: {
        vendorId: "VD-774",
        vendorName: "jainul",
        vendorCompany: "geartaxwell",
        rateOptionId: "OPT-STD",
        rateOptionName: "Standard",
        country: "Sri Lanka",
        currency: "LKR",
        exchangeRate: 0.28,
        adults: 1,
        children: 1,
        adultRate: 250000,
        childRate: 150000,
        commissionType: "percentage",
        commissionValue: 0,
        adultCostLocal: 250000,
        childCostLocal: 150000,
        commissionLocal: 0,
        totalVendorCostLocal: 400000,
        adultCostInr: 70000,
        childCostInr: 42000,
        commissionInr: 0,
        totalVendorCostInr: 112000,
      },
    });
    mockFetchDeskSnapshot.mockResolvedValue(snapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Vendor card must NOT say (Same) when adult=250000 & child=150000; Edit Vendor shows both options
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));
    const geartaxwellCard = screen.getByText("geartaxwell").closest("article")!;
    expect(within(geartaxwellCard).queryByText(/Same for child/i)).not.toBeInTheDocument();
    expect(within(geartaxwellCard).getAllByText(/LKR\s*1,50,000/i).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("button", { name: "Edit vendor jainul" }));
    const editVendorPage = screen.getByRole("region", { name: /Edit Partner · geartaxwell/i });
    expect(within(editVendorPage).getByRole("group", { name: "Standard" })).toBeInTheDocument();
    expect(within(editVendorPage).getByRole("group", { name: "Premium" })).toBeInTheDocument();
    fireEvent.click(within(editVendorPage).getByRole("button", { name: "Cancel" }));

    // 2. Edit Package shows both options and updates Base Rate when switching Standard -> Premium
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit package Sri Lanka Multi-Tier" }));
    const editPkgPage = screen.getByRole("region", { name: "Edit Program Details" });
    const pkgOptionsGroup = within(editPkgPage).getByRole("radiogroup", {
      name: "Vendor Package Options",
    });
    expect(within(pkgOptionsGroup).getByRole("radio", { name: /Standard/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.click(within(pkgOptionsGroup).getByRole("radio", { name: /Premium/i }));
    // 350000 * 0.28 = 98000
    expect(within(editPkgPage).getByLabelText("Base Rate (₹)")).toHaveValue(98000);
    fireEvent.click(within(editPkgPage).getByRole("button", { name: "Cancel" }));

    // 3. Edit Quote preserves selected option (Standard) and recalculates when switched to Premium
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit quote QT-774" }));
    const editQuotePage = screen.getByRole("region", { name: /Edit Quote/i });
    const quoteOptionSelect = within(editQuotePage).getByLabelText(
      "Package Option",
    ) as HTMLSelectElement;
    expect(quoteOptionSelect.value).toBe("OPT-STD");
    fireEvent.change(quoteOptionSelect, { target: { value: "OPT-PREM" } });
    // (350000 + 250000) * 0.28 = 168000
    expect(within(editQuotePage).getByLabelText("Cost Total (₹)")).toHaveValue(168000);
    expect(within(editQuotePage).getByLabelText("Selling Price (₹)")).toHaveValue(168000);
  }, 20000);
});
