import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskSnapshot } from "@/lib/desk-api";

const sampleSnapshot = (): DeskSnapshot => ({
  packages: [
    {
      id: "PK-101",
      country: "Bali",
      title: "Bali Heritage Escape",
      nights: 5,
      days: 6,
      price: 65000,
      bookings: 2,
      status: "Published",
      image: "/bali.webp",
      inclusions: ["Flights", "Villa"],
    },
    {
      id: "PK-102",
      country: "Dubai",
      title: "Dubai Desert Luxe",
      nights: 4,
      days: 5,
      price: 55000,
      bookings: 0,
      status: "Draft",
      image: "/dubai.webp",
      inclusions: ["Desert Safari"],
    },
  ],
  vendors: [
    {
      id: "VD-101",
      name: "Made Wijaya",
      company: "Island Trails DMC",
      city: "Ubud",
      country: "Bali",
      email: "made@islandtrails.test",
      phone: "+62 812 0000 1111",
      services: ["Stays", "Transfers"],
      currency: "USD",
      rate: 120,
      terms: "Net 14 days",
      pending: 450,
      rating: "4.8",
    },
  ],
  customers: [
    {
      id: "CU-101",
      name: "Asiq Rahman",
      initials: "AR",
      email: "asiq@example.com",
      phone: "+91 98765 43210",
      city: "Chennai",
      nationality: "Indian",
      trips: 1,
      spent: 65000,
      nextTrip: "Bali · 12 Dec",
      members: [
        {
          id: "MEM-101",
          name: "Asiq Rahman",
          relation: "Self",
          phone: "+91 98765 43210",
          email: "asiq@example.com",
          documents: [],
        },
      ],
    },
  ],
  leads: [
    {
      id: "LD-101",
      name: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 90000 11111",
      destination: "Bali",
      budget: 130000,
      travellers: 2,
      source: "Website",
      status: "New",
      notes: "Honeymoon",
      createdAt: "01 Dec 2026",
      followUp: "05 Dec 2026",
    },
  ],
  quotes: [
    {
      id: "QT-101",
      leadId: "LD-101",
      customerName: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 90000 11111",
      destination: "Bali",
      travellers: 2,
      travelDate: "12 Dec 2026",
      tripTitle: "Bali Honeymoon",
      sellingPrice: 130000,
      costTotal: 100000,
      status: "Draft",
      notes: "Pool villa",
      createdAt: "01 Dec 2026",
    },
  ],
  bookings: [
    {
      id: "SH-1001",
      customer: "Asiq Rahman",
      initials: "AR",
      destination: "Bali",
      travelDate: "12 Dec 2026",
      travellers: 1,
      amount: 65000,
      paid: 20000,
      status: "Partially paid",
      customerId: "CU-101",
      memberIds: ["MEM-101"],
    },
  ],
  payments: [
    {
      id: "PY-1001",
      bookingId: "SH-1001",
      amount: 20000,
      method: "UPI",
      paidAt: "01 Dec 2026",
      note: "Advance",
      accountId: "AC-101",
      transactionId: "TX-PY-1001",
    },
  ],
  accounts: [
    {
      id: "AC-101",
      name: "Cash Drawer",
      type: "Cash",
      balance: 20000,
      createdAt: "01 Dec 2026",
    },
    {
      id: "AC-102",
      name: "HDFC Current",
      type: "Bank",
      bankName: "HDFC",
      accountNumber: "4412",
      balance: 50000,
      createdAt: "01 Dec 2026",
    },
  ],
  accountTransactions: [
    {
      id: "TX-PY-1001",
      accountId: "AC-101",
      direction: "in",
      amount: 20000,
      note: "SH-1001 · Asiq Rahman · Advance",
      kind: "entry",
      createdAt: "01 Dec 2026",
      paymentId: "PY-1001",
    },
    {
      id: "TX-102",
      accountId: "AC-102",
      direction: "in",
      amount: 50000,
      note: "Opening balance",
      kind: "opening",
      createdAt: "01 Dec 2026",
    },
  ],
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
  mockFetchDeskSnapshot.mockResolvedValue(sampleSnapshot());
  mockSaveDeskSnapshot.mockImplementation(async (snapshot: DeskSnapshot) => snapshot);
});

describe("Book-a-Trip in Bookings & universal CRUD icons", () => {
  it("removes standalone Book nav tab and opens 3-step wizard from Bookings > Add Booking", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).queryByRole("button", { name: /^Book$/i })).not.toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: /Add Booking/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const formPage = screen.getByRole("region", { name: "Book a Trip" });
    expect(within(formPage).getByRole("heading", { name: "Book a Trip" })).toBeInTheDocument();
    expect(within(formPage).getByRole("button", { name: /1\s*Customer/i })).toBeInTheDocument();
    expect(within(formPage).getByRole("button", { name: /2\s*Trip & price/i })).toBeInTheDocument();
    expect(within(formPage).getByRole("button", { name: /3\s*Confirm/i })).toBeInTheDocument();

    // Select saved client in Step 1 -> Next -> Select package -> Next -> Confirm Booking
    fireEvent.click(within(formPage).getByRole("button", { name: /Asiq Rahman/i }));
    fireEvent.click(within(formPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(formPage).getByRole("button", { name: /Bali Heritage Escape/i }));
    fireEvent.click(within(formPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(formPage).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Book a Trip" })).not.toBeInTheDocument();
    });
    expect(screen.getByText("Ubud")).toBeInTheDocument();
    expect(screen.getAllByText("Asiq Rahman").length).toBeGreaterThanOrEqual(2);
  }, 15000);

  it("supports View, Edit, and Delete icon actions on Bookings, Leads, and Customers", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Bookings: View -> Edit -> Delete
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: "View booking SH-1001" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("SH-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Bookings" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit booking SH-1001" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const bookingPage = screen.getByRole("region", { name: /Edit Booking/i });
    fireEvent.change(within(bookingPage).getByLabelText("Destination"), {
      target: { value: "Goa" },
    });
    fireEvent.click(within(bookingPage).getByRole("button", { name: /Save Booking/i }));
    expect(screen.getByText("Goa")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete booking SH-1001" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("SH-1001")).not.toBeInTheDocument();

    // 2. Leads: View -> Edit -> Delete
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Priya Nair" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("LD-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Leads" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit lead Priya Nair" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const leadPage = screen.getByRole("region", { name: /Edit Lead/i });
    fireEvent.change(within(leadPage).getByLabelText("Full name"), {
      target: { value: "Priya Menon" },
    });
    fireEvent.click(within(leadPage).getByRole("button", { name: /Update Lead/i }));
    expect(screen.getByText("Priya Menon")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete lead Priya Menon" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Priya Menon")).not.toBeInTheDocument();

    // 3. Customers: View -> Edit -> Delete
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: "View customer Asiq Rahman" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getAllByText("CU-101").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: "Back to Clients" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit customer Asiq Rahman" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Profile & Docs/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Clients" }));

    fireEvent.click(screen.getByRole("button", { name: "Delete customer Asiq Rahman" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Asiq Rahman")).not.toBeInTheDocument();
  }, 30000);

  it("supports View, Edit, and Delete icon actions on Quotes, Packages, Vendors, Destinations, and Finance", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    const openTool = (label: string) => {
      fireEvent.click(within(nav).getByRole("button", { name: label }));
    };

    // Delete booking first so Bali destination can also be deleted later
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete booking SH-1001" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));

    // 4. Quotes: View -> Edit -> Delete
    openTool("Quotes");
    fireEvent.click(screen.getByRole("button", { name: "View quote QT-101" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("Bali Honeymoon")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Quotes" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit quote QT-101" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const quotePage = screen.getByRole("region", { name: /Edit Quote/i });
    fireEvent.change(within(quotePage).getByLabelText("Destination"), {
      target: { value: "Singapore" },
    });
    fireEvent.click(within(quotePage).getByRole("button", { name: /Save Quote/i }));
    expect(screen.getByText("Singapore")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete quote QT-101" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("QT-101")).not.toBeInTheDocument();

    // 5. Packages: View -> Edit -> Delete
    openTool("Packages");
    fireEvent.click(screen.getByRole("button", { name: "View package Bali Heritage Escape" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("PK-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Packages" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit package Bali Heritage Escape" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const pkgPage = screen.getByRole("region", { name: "Edit Program Details" });
    fireEvent.change(within(pkgPage).getByLabelText("Title"), {
      target: { value: "Bali Royal Retreat" },
    });
    fireEvent.click(within(pkgPage).getByRole("button", { name: /Save Changes/i }));
    expect(screen.getByText("Bali Royal Retreat")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete package Dubai Desert Luxe" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Dubai Desert Luxe")).not.toBeInTheDocument();

    // 6. Vendors: View -> Edit -> Delete
    openTool("Vendors");
    fireEvent.click(screen.getByRole("button", { name: "View vendor Made Wijaya" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("VD-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Vendors" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit vendor Made Wijaya" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const vendorPage = screen.getByRole("region", { name: /Edit Partner/i });
    fireEvent.change(within(vendorPage).getByLabelText("Lead Coordinator"), {
      target: { value: "Made Putra" },
    });
    fireEvent.click(within(vendorPage).getByRole("button", { name: /Save Partner Changes/i }));
    expect(screen.getByText("Made Putra")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete vendor Made Putra" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Made Putra")).not.toBeInTheDocument();

    // 7. Destinations (Places): View -> Edit -> Delete
    openTool("Places");
    fireEvent.click(screen.getByRole("button", { name: "View destination Bali" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("Bali, Bali")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Places" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit destination Bali" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const destPage = screen.getByRole("region", { name: /Edit Destination/i });
    fireEvent.change(within(destPage).getByLabelText("Country / Destination"), {
      target: { value: "Indonesia" },
    });
    fireEvent.click(within(destPage).getByRole("button", { name: /Save Destination/i }));
    expect(screen.getAllByText("Indonesia").length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "Delete destination Indonesia" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByRole("button", { name: "View destination Indonesia" })).not.toBeInTheDocument();

    // 8. Finance (Accounts & Transactions): View -> Edit -> Delete
    openTool("Accounts");
    fireEvent.click(screen.getByRole("button", { name: "View account HDFC Current" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("AC-102")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Accounts" }));

    fireEvent.click(screen.getByRole("button", { name: "View transaction TX-102" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Record Details" })).getByText("TX-102")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Accounts" }));

    fireEvent.click(screen.getByRole("button", { name: "Delete transaction TX-102" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByRole("button", { name: "View transaction TX-102" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete account HDFC Current" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("HDFC Current")).not.toBeInTheDocument();
  }, 60000);

  it("auto-creates default Cash account with full CRUD/ledger functionality and prevents deleting it", async () => {
    const snapshotWithoutCash = sampleSnapshot();
    snapshotWithoutCash.accounts = snapshotWithoutCash.accounts.filter((a) => a.type !== "Cash");
    snapshotWithoutCash.accountTransactions = snapshotWithoutCash.accountTransactions.filter(
      (t) => t.accountId === "AC-102",
    );
    mockFetchDeskSnapshot.mockResolvedValueOnce(snapshotWithoutCash);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Accounts" }));

    expect(screen.getByText("Default cash")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View account Cash" })).toBeInTheDocument();

    // Edit default Cash account opening balance
    fireEvent.click(screen.getByRole("button", { name: "Edit account Cash" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const editPage = screen.getByRole("region", { name: "Edit cash account" });
    expect(within(editPage).getByRole("heading", { name: "Edit cash account" })).toBeInTheDocument();
    fireEvent.change(within(editPage).getByLabelText("Opening balance"), {
      target: { value: "5000" },
    });
    fireEvent.click(within(editPage).getByRole("button", { name: /Save account/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Edit cash account" })).not.toBeInTheDocument();
    });
    expect(screen.getByText("₹5,000")).toBeInTheDocument();

    // Attempting to delete the default Cash account is blocked
    fireEvent.click(screen.getByRole("button", { name: "Delete account Cash" }));
    expect(screen.getByText("Default cash account cannot be deleted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View account Cash" })).toBeInTheDocument();
  }, 15000);

  it("creates a detailed package with itemized expenses, custom expenses, charges, and taxes", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));

    fireEvent.click(screen.getByRole("button", { name: /Create Package/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const pkgFormPage = screen.getByRole("region", { name: "Create Turnkey Program" });

    fireEvent.change(within(pkgFormPage).getByLabelText("Title"), {
      target: { value: "Thailand Grand Circuit" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Destination"), {
      target: { value: "Thailand" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Departure City"), {
      target: { value: "Chennai" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Days"), {
      target: { value: "6" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Nights"), {
      target: { value: "5" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Flights / Airfare"), {
      target: { value: "24000" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Hotels / Stay"), {
      target: { value: "18000" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Visa & Embassy Fees"), {
      target: { value: "3500" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Travel Insurance"), {
      target: { value: "500" },
    });
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Add Expense Item/i }));
    fireEvent.change(within(pkgFormPage).getByLabelText("Custom expense name"), {
      target: { value: "Coral Island Speedboat" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Custom expense amount"), {
      target: { value: "2000" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Service / Agency Fee"), {
      target: { value: "4000" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("GST"), {
      target: { value: "2600" },
    });

    // Auto-calc Base Rate should be 24000 + 18000 + 3500 + 500 + 2000 + 4000 + 2600 = 54600
    expect(within(pkgFormPage).getByLabelText("Base Rate (₹)")).toHaveValue(54600);

    fireEvent.change(within(pkgFormPage).getByLabelText("Inclusions (comma-separated)"), {
      target: { value: "Flights, 4-Star Stay, Breakfast" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Exclusions (comma-separated)"), {
      target: { value: "Personal shopping" },
    });

    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Save as Active Program/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Create Turnkey Program" })).not.toBeInTheDocument();
    });

    expect(screen.getByText("Thailand Grand Circuit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View package Thailand Grand Circuit" }));
    const viewPage = screen.getByRole("region", { name: "Record Details" });
    expect(within(viewPage).getByText("Flights / Airfare")).toBeInTheDocument();
    expect(within(viewPage).getByText("Coral Island Speedboat")).toBeInTheDocument();
    expect(within(viewPage).getByText("Personal shopping")).toBeInTheDocument();
  }, 15000);

  it("supports advanced lead fields, follow-up logging, and adding required documents", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Create an advanced lead
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const leadFormPage = screen.getByRole("region", { name: "New lead" });

    fireEvent.change(within(leadFormPage).getByLabelText("Full name"), {
      target: { value: "Karthik Raja" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Phone"), {
      target: { value: "+91 98400 55566" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Client city"), {
      target: { value: "Coimbatore" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Destination interest"), {
      target: { value: "Dubai" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Departure city / airport"), {
      target: { value: "Chennai (MAA)" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Duration (Nights)"), {
      target: { value: "5" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Adults (12+ yrs)"), {
      target: { value: "2" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Children"), {
      target: { value: "1" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Budget (₹)"), {
      target: { value: "265000" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Assigned agent"), {
      target: { value: "Irfan" },
    });
    fireEvent.click(within(leadFormPage).getByRole("button", { name: "Hot" }));
    fireEvent.click(within(leadFormPage).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New lead" })).not.toBeInTheDocument();
    });
    expect(screen.getByText("Karthik Raja")).toBeInTheDocument();
    expect(screen.queryByText("Owner: Irfan")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand details for Karthik Raja" }));
    expect(screen.getByText("Owner: Irfan")).toBeInTheDocument();

    // 2. Log a follow-up for the lead
    fireEvent.click(screen.getByRole("button", { name: "Follow up lead Karthik Raja" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const followUpPage = screen.getByRole("region", { name: "Follow-up & Activity Log" });
    expect(within(followUpPage).getByText("Quick Reach Out")).toBeInTheDocument();

    fireEvent.click(within(followUpPage).getByRole("button", { name: "WhatsApp" }));
    fireEvent.change(within(followUpPage).getByLabelText("Outcome"), {
      target: { value: "Interested" },
    });
    fireEvent.change(within(followUpPage).getByLabelText("Discussion summary"), {
      target: { value: "Client confirmed 2 adults + 1 child for Dubai 5N." },
    });
    fireEvent.click(within(followUpPage).getByRole("button", { name: /Log Follow-up/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Follow-up & Activity Log" })).not.toBeInTheDocument();
    });
    expect(screen.getByText(/1 log · Last: WhatsApp \(Interested\)/i)).toBeInTheDocument();

    // 3. Add a required document inside Customer Vault ("Required Documents for ...")
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit customer Asiq Rahman" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const vaultPage = screen.getByRole("region", { name: /Profile & Docs/i });
    expect(
      within(vaultPage).getByText(/Required Documents for Asiq Rahman/i),
    ).toBeInTheDocument();

    fireEvent.click(within(vaultPage).getByRole("button", { name: /Add Document/i }));
    fireEvent.click(within(vaultPage).getByRole("button", { name: "Visa" }));
    fireEvent.change(
      within(vaultPage).getByPlaceholderText(/Other document name/i),
      { target: { value: "NOC Letter" } },
    );
    fireEvent.click(within(vaultPage).getByRole("button", { name: /^Add$/i }));

    expect(
      within(vaultPage).getByRole("button", { name: "Remove Visa from required documents" }),
    ).toBeInTheDocument();
    expect(
      within(vaultPage).getByRole("button", {
        name: "Remove NOC Letter from required documents",
      }),
    ).toBeInTheDocument();
  }, 20000);

  it("expands and collapses compact rows across Bookings, Leads, Quotes, and Clients", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // Bookings expandable row
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.queryByText("PY-1001")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand booking SH-1001" }));
    expect(screen.getByText("PY-1001")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Docs & Pax/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Collapse booking SH-1001" }));
    expect(screen.queryByText("PY-1001")).not.toBeInTheDocument();

    // Leads expandable row (switch to List view)
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.queryByText("Honeymoon")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand lead Priya Nair" }));
    expect(screen.getByText("Honeymoon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Advance$/i })).toBeInTheDocument();

    // Quotes expandable row
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.queryByText("Pool villa")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand quote QT-101" }));
    expect(screen.getByText("Pool villa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Decline/i })).toBeInTheDocument();

    // Clients expandable row
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    expect(screen.queryByText("asiq@example.com · +91 98765 43210")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand customer Asiq Rahman" }));
    expect(screen.getByText("asiq@example.com · +91 98765 43210")).toBeInTheDocument();
  }, 15000);

  it("lets staff create a quote from an existing package or via Custom Trip Builder without overwriting previous quotes", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Open Quotes -> "+ New Quote" should present From Package & Custom Trip Builder options
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: /New Quote/i }));

    const newQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(newQuotePage).getByRole("button", { name: /From Package/i })).toBeInTheDocument();
    expect(
      within(newQuotePage).getByRole("button", { name: /Custom Trip Builder/i }),
    ).toBeInTheDocument();

    // Create a quote directly from an existing package
    fireEvent.click(within(newQuotePage).getByRole("button", { name: /Bali Heritage Escape/i }));
    expect(within(newQuotePage).getByLabelText("Destination")).toHaveValue("Bali");
    expect(within(newQuotePage).getByLabelText("Trip Title")).toHaveValue("Bali Heritage Escape");
    expect(within(newQuotePage).getByLabelText("Selling Price (₹)")).toHaveValue(65000);

    fireEvent.change(within(newQuotePage).getByLabelText("Travellers"), { target: { value: "2" } });
    expect(within(newQuotePage).getByLabelText("Selling Price (₹)")).toHaveValue(130000);

    fireEvent.change(within(newQuotePage).getByLabelText("Client Name"), {
      target: { value: "Zayd Khan" },
    });
    fireEvent.click(within(newQuotePage).getByRole("button", { name: /Send Quote/i }));

    expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    expect(screen.getByText("2 of 2 quotes")).toBeInTheDocument();
    expect(screen.getByText("Zayd Khan")).toBeInTheDocument();

    // 2. Open an existing quote in Trip Builder via View -> Trip Builder
    fireEvent.click(screen.getByRole("button", { name: "View quote QT-101" }));
    const recordDetails = screen.getByRole("region", { name: "Record Details" });
    fireEvent.click(within(recordDetails).getByRole("button", { name: /Trip Builder/i }));

    expect(screen.getByLabelText("Linked pipeline records")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Priya Nair");

    // Go back to Quotes -> "+ New Quote" -> "Custom Trip Builder"
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: /New Quote/i }));
    const quoteChooserPage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.click(within(quoteChooserPage).getByRole("button", { name: /Custom Trip Builder/i }));

    // Previous quote context and fields must be cleared
    expect(screen.queryByLabelText("Linked pipeline records")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Title")).toHaveValue("");

    // Create a brand new draft quote, then click "New quote" inside Trip Builder
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Hajj Group" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Mohamed" } });
    fireEvent.change(screen.getByLabelText("Destination"), { target: { value: "Hajj" } });
    fireEvent.change(screen.getByLabelText(/Sell price/i), { target: { value: "250000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));

    const draftBanner = screen.getByLabelText("Linked pipeline records");
    expect(draftBanner).not.toHaveTextContent("QT-101");
    expect(draftBanner).toHaveTextContent(/QT-\d+ · Draft/);

    // Start another new quote directly from Trip Builder and send it
    fireEvent.click(screen.getByRole("button", { name: /New quote/i }));
    expect(screen.queryByLabelText("Linked pipeline records")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("");

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Dubai Family" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Asiq" } });
    fireEvent.change(screen.getByLabelText("Destination"), { target: { value: "Dubai" } });
    fireEvent.change(screen.getByLabelText(/Sell price/i), { target: { value: "180000" } });
    const [sendButton] = screen.getAllByRole("button", { name: /^Send$/i });
    expect(sendButton).toBeDefined();
    if (sendButton) fireEvent.click(sendButton);

    // Original QT-101, package quote (Zayd Khan), and both custom quotes (Mohamed & Asiq) should exist
    expect(screen.getByText("4 of 4 quotes")).toBeInTheDocument();
    expect(screen.getByText("QT-101")).toBeInTheDocument();
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
    expect(screen.getByText("Zayd Khan")).toBeInTheDocument();
    expect(screen.getByText("Mohamed")).toBeInTheDocument();
    expect(screen.getByText("Asiq")).toBeInTheDocument();
  }, 15000);

  it("removes Quick Pick Client/Open Lead from New Quote and supports searchable client dropdown + quick add client in both Quote and Trip Builder", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Open Quotes -> New Quote
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: /New Quote/i }));

    const newQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(
      within(newQuotePage).queryByText(/Quick Pick Client or Open Lead/i),
    ).not.toBeInTheDocument();

    // Focus Client Name to open searchable dropdown showing existing clients
    const quoteClientInput = within(newQuotePage).getByLabelText("Client Name");
    fireEvent.focus(quoteClientInput);
    const quoteListbox = within(newQuotePage).getByRole("listbox", {
      name: "Existing clients",
    });
    expect(within(quoteListbox).getByRole("option", { name: /Asiq Rahman/i })).toBeInTheDocument();

    // Search filters client list and selecting fills email & phone
    fireEvent.change(quoteClientInput, { target: { value: "Asiq" } });
    fireEvent.click(within(quoteListbox).getByRole("option", { name: /Asiq Rahman/i }));
    expect(quoteClientInput).toHaveValue("Asiq Rahman");
    expect(within(newQuotePage).getByLabelText("Client Email")).toHaveValue("asiq@example.com");
    expect(within(newQuotePage).getByLabelText("Client Phone")).toHaveValue("+91 98765 43210");

    // Click "+" to open Quick Add Client popup and create a new client
    fireEvent.click(within(newQuotePage).getByRole("button", { name: "Quick add client" }));
    const quickAddModal = screen.getByRole("dialog", { name: "Quick Add Client" });
    fireEvent.change(within(quickAddModal).getByLabelText("Client Name"), {
      target: { value: "Nadia Kapoor" },
    });
    fireEvent.change(within(quickAddModal).getByLabelText("Client Phone"), {
      target: { value: "+91 91111 22222" },
    });
    fireEvent.change(within(quickAddModal).getByLabelText("Client Email"), {
      target: { value: "nadia@example.com" },
    });
    fireEvent.click(within(quickAddModal).getByRole("button", { name: /^Add Client$/i }));

    expect(screen.queryByRole("dialog", { name: "Quick Add Client" })).not.toBeInTheDocument();
    expect(quoteClientInput).toHaveValue("Nadia Kapoor");
    expect(within(newQuotePage).getByLabelText("Client Email")).toHaveValue("nadia@example.com");
    expect(within(newQuotePage).getByLabelText("Client Phone")).toHaveValue("+91 91111 22222");

    // 2. Switch to Custom Trip Builder and verify the Name field works identically
    fireEvent.click(within(newQuotePage).getByRole("button", { name: /Custom Trip Builder/i }));

    const builderNameInput = screen.getByLabelText("Name");
    fireEvent.focus(builderNameInput);
    const builderListbox = screen.getByRole("listbox", { name: "Existing clients" });
    expect(within(builderListbox).getByRole("option", { name: /Asiq Rahman/i })).toBeInTheDocument();
    expect(within(builderListbox).getByRole("option", { name: /Nadia Kapoor/i })).toBeInTheDocument();

    // Search and select Nadia Kapoor
    fireEvent.change(builderNameInput, { target: { value: "Nadia" } });
    expect(
      within(builderListbox).queryByRole("option", { name: /Asiq Rahman/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(builderListbox).getByRole("option", { name: /Nadia Kapoor/i }));
    expect(builderNameInput).toHaveValue("Nadia Kapoor");
    expect(screen.getByLabelText("Client Email")).toHaveValue("nadia@example.com");
    expect(screen.getByLabelText("Client Phone")).toHaveValue("+91 91111 22222");

    // Quick add another client directly inside Trip Builder
    fireEvent.click(screen.getByRole("button", { name: "Quick add client" }));
    const builderQuickAdd = screen.getByRole("dialog", { name: "Quick Add Client" });
    fireEvent.change(within(builderQuickAdd).getByLabelText("Client Name"), {
      target: { value: "Vikram Rao" },
    });
    fireEvent.change(within(builderQuickAdd).getByLabelText("Client Phone"), {
      target: { value: "+91 93333 44444" },
    });
    fireEvent.change(within(builderQuickAdd).getByLabelText("Client Email"), {
      target: { value: "vikram@example.com" },
    });
    fireEvent.click(within(builderQuickAdd).getByRole("button", { name: /^Add Client$/i }));

    expect(builderNameInput).toHaveValue("Vikram Rao");
    expect(screen.getByLabelText("Client Email")).toHaveValue("vikram@example.com");
    expect(screen.getByLabelText("Client Phone")).toHaveValue("+91 93333 44444");

    // Both quick-added clients appear in Clients module
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    expect(screen.getByText("Nadia Kapoor")).toBeInTheDocument();
    expect(screen.getByText("Vikram Rao")).toBeInTheDocument();
  }, 15000);

  it("supports Day-by-Day Itinerary when adding, viewing, editing, and quoting a package", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Packages" }));

    // 1. Add a new package with Day-by-Day Itinerary
    fireEvent.click(screen.getByRole("button", { name: /Create Package/i }));
    const pkgFormPage = screen.getByRole("region", { name: "Create Turnkey Program" });

    fireEvent.change(within(pkgFormPage).getByLabelText("Title"), {
      target: { value: "Goa Coastal Escape" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Destination"), {
      target: { value: "Goa" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Days"), {
      target: { value: "3" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Nights"), {
      target: { value: "2" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Base Rate (₹)"), {
      target: { value: "28000" },
    });

    expect(within(pkgFormPage).getByText("Day-by-Day Itinerary")).toBeInTheDocument();
    expect(within(pkgFormPage).getByText("0 scheduled days")).toBeInTheDocument();

    // Add 2 days
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Add day/i }));
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Add day/i }));
    expect(within(pkgFormPage).getByText("2 scheduled days")).toBeInTheDocument();
    expect(within(pkgFormPage).getByText("Day 01")).toBeInTheDocument();
    expect(within(pkgFormPage).getByText("Day 02")).toBeInTheDocument();

    // Edit Day 01 title, local experience, and slots (add + sort + remove)
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 01 title"), {
      target: { value: "Arrival & Beach" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 01 details"), {
      target: { value: "Airport pickup and sunset shack dinner" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 01 10:00 AM activity"), {
      target: { value: "Airport pickup" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 01 12:00 PM activity"), {
      target: { value: "Resort check-in" },
    });

    const addTimeButtons = within(pkgFormPage).getAllByRole("button", { name: /Add time/i });
    fireEvent.click(addTimeButtons[0]!);
    const day01Times = within(pkgFormPage).getAllByLabelText("Day 01 time");
    expect(day01Times).toHaveLength(3);
    fireEvent.change(day01Times[2]!, { target: { value: "08:30" } });
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 01 8:30 AM activity"), {
      target: { value: "Early flight arrival" },
    });

    // Unsorted slots trigger Sort by time
    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Sort by time/i }));
    expect(
      within(pkgFormPage).getAllByLabelText("Day 01 time").map((el) => (el as HTMLInputElement).value),
    ).toEqual(["08:30", "10:00", "12:00"]);

    // Edit Day 02 title & remove one slot
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 02 title"), {
      target: { value: "Old Goa Heritage" },
    });
    fireEvent.change(within(pkgFormPage).getByLabelText("Day 02 10:00 AM activity"), {
      target: { value: "Fort Aguada & Basilica tour" },
    });

    fireEvent.click(within(pkgFormPage).getByRole("button", { name: /Save as Active Program/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Create Turnkey Program" })).not.toBeInTheDocument();
    });

    // 2. View package -> Day-by-Day Itinerary is rendered
    fireEvent.click(screen.getByRole("button", { name: "View package Goa Coastal Escape" }));
    const viewPage = screen.getByRole("region", { name: "Record Details" });
    expect(within(viewPage).getByText("Day-by-Day Itinerary")).toBeInTheDocument();
    expect(within(viewPage).getByText("2 scheduled days")).toBeInTheDocument();
    expect(within(viewPage).getByText(/Arrival & Beach — Airport pickup and sunset shack dinner/)).toBeInTheDocument();
    expect(within(viewPage).getByText("Early flight arrival")).toBeInTheDocument();
    expect(within(viewPage).getByText("Fort Aguada & Basilica tour")).toBeInTheDocument();

    // 3. Edit package from Packages -> Day-by-Day Itinerary loads and edits persist
    fireEvent.click(within(viewPage).getByRole("button", { name: "Back to Packages" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit package Goa Coastal Escape" }));
    const editPage = screen.getByRole("region", { name: "Edit Program Details" });
    expect(within(editPage).getByText("2 scheduled days")).toBeInTheDocument();
    expect(within(editPage).getByLabelText("Day 01 title")).toHaveValue("Arrival & Beach");

    // Remove Day 01 -> Day 02 renumbers to Day 01
    fireEvent.click(within(editPage).getByRole("button", { name: "Remove Day 01" }));
    expect(within(editPage).getByText("1 scheduled day")).toBeInTheDocument();
    expect(within(editPage).getByLabelText("Day 01 title")).toHaveValue("Old Goa Heritage");

    fireEvent.click(within(editPage).getByRole("button", { name: /Save Changes/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Edit Program Details" })).not.toBeInTheDocument();
    });

    // Verify updated itinerary in View
    fireEvent.click(screen.getByRole("button", { name: "View package Goa Coastal Escape" }));
    const updatedViewPage = screen.getByRole("region", { name: "Record Details" });
    expect(within(updatedViewPage).getByText("1 scheduled day")).toBeInTheDocument();
    expect(within(updatedViewPage).getByText(/Old Goa Heritage/)).toBeInTheDocument();
    expect(within(updatedViewPage).queryByText("Early flight arrival")).not.toBeInTheDocument();
  }, 25000);

  it("prints a structured booking confirmation and payment statement from Bookings", async () => {
    const printSpy = vi.fn();
    Object.defineProperty(window, "print", {
      writable: true,
      value: printSpy,
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));

    fireEvent.click(screen.getByRole("button", { name: "Print booking SH-1001" }));

    await waitFor(() => {
      const sheet = screen.getByRole("region", { name: "Printable booking SH-1001" });
      expect(sheet).toBeInTheDocument();
      expect(within(sheet).getAllByText("Asiq Rahman").length).toBeGreaterThanOrEqual(1);
      expect(within(sheet).getByText("PY-1001")).toBeInTheDocument();
      expect(within(sheet).getByText(/Payment Receipts & Settlement/i)).toBeInTheDocument();
      expect(printSpy).toHaveBeenCalled();
    });
  }, 15000);

  it("supports Adult/Child selector in Add Customer & Documents and new fields in Custom Trip Builder", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Add Customer & Documents -> verify Traveller Type (Adult / Child)
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: /Add Customer/i }));
    const vaultPage = screen.getByRole("region", { name: "Add Customer & Documents" });
    expect(within(vaultPage).getByLabelText("Traveller Type")).toHaveValue("Adult");
    fireEvent.change(within(vaultPage).getByLabelText("Traveller Type"), {
      target: { value: "Child" },
    });
    expect(within(vaultPage).getByLabelText("Traveller Type")).toHaveValue("Child");
    expect(within(vaultPage).getByText(/Self · Child/)).toBeInTheDocument();
    fireEvent.click(within(vaultPage).getByRole("button", { name: "Cancel" }));

    // 2. Custom Trip Builder -> verify Passengers, Booked/Departure/Return Date, Days/Nights & slot heading+desc
    fireEvent.click(within(nav).getByRole("button", { name: "Trip Builder" }));
    fireEvent.click(screen.getByRole("button", { name: /Build Trip/i }));

    expect(screen.getByLabelText("Passengers")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Pax$/i)).not.toBeInTheDocument();

    const bookedInput = screen.getByLabelText("Booked Date") as HTMLInputElement;
    const depInput = screen.getByLabelText("Departure Date") as HTMLInputElement;
    const returnInput = screen.getByLabelText("Return Date") as HTMLInputElement;
    const daysInput = screen.getByLabelText("Days") as HTMLInputElement;
    const nightsInput = screen.getByLabelText("Nights") as HTMLInputElement;

    fireEvent.change(bookedInput, { target: { value: "2026-12-07" } });
    fireEvent.change(depInput, { target: { value: "2026-12-10" } });
    fireEvent.change(returnInput, { target: { value: "2026-12-14" } });

    expect(daysInput.value).toBe("5");
    expect(nightsInput.value).toBe("4");

    fireEvent.change(daysInput, { target: { value: "6" } });
    expect(nightsInput.value).toBe("5");
    expect(returnInput.value).toBe("2026-12-15");

    // Day-by-Day Itinerary slot has both Heading and Description
    fireEvent.click(screen.getByRole("button", { name: /Add day/i }));
    fireEvent.change(screen.getByLabelText("Day 01 10:00 AM heading"), {
      target: { value: "Airport Arrival" },
    });
    fireEvent.change(screen.getByLabelText("Day 01 10:00 AM activity"), {
      target: { value: "Meet & greet at Bali airport" },
    });
    expect(screen.getByLabelText("Day 01 10:00 AM heading")).toHaveValue("Airport Arrival");
    expect(screen.getByLabelText("Day 01 10:00 AM activity")).toHaveValue(
      "Meet & greet at Bali airport",
    );
  }, 20000);
});
