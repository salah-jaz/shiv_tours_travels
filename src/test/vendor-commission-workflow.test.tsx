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

    fireEvent.change(within(addPage).getByLabelText("City"), {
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
});
