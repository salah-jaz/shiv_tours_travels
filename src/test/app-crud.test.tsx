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

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Book a Trip" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /1\s*Customer/i })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /2\s*Trip & price/i })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /3\s*Confirm/i })).toBeInTheDocument();

    // Select saved client in Step 1 -> Next -> Select package -> Next -> Confirm Booking
    fireEvent.click(within(dialog).getByRole("button", { name: /Asiq Rahman/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Bali Heritage Escape/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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
    expect(within(screen.getByRole("dialog")).getByText("SH-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit booking SH-1001" }));
    const bookingDialog = screen.getByRole("dialog");
    fireEvent.change(within(bookingDialog).getByLabelText("Destination"), {
      target: { value: "Goa" },
    });
    fireEvent.click(within(bookingDialog).getByRole("button", { name: /Save Booking/i }));
    expect(screen.getByText("Goa")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete booking SH-1001" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("SH-1001")).not.toBeInTheDocument();

    // 2. Leads: View -> Edit -> Delete
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Priya Nair" }));
    expect(within(screen.getByRole("dialog")).getByText("LD-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit lead Priya Nair" }));
    const leadDialog = screen.getByRole("dialog");
    fireEvent.change(within(leadDialog).getByLabelText("Full name"), {
      target: { value: "Priya Menon" },
    });
    fireEvent.click(within(leadDialog).getByRole("button", { name: /Update Lead/i }));
    expect(screen.getByText("Priya Menon")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete lead Priya Menon" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Priya Menon")).not.toBeInTheDocument();

    // 3. Customers: View -> Edit -> Delete
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: "View customer Asiq Rahman" }));
    expect(within(screen.getByRole("dialog")).getByText("CU-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit customer Asiq Rahman" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Delete customer Asiq Rahman" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Asiq Rahman")).not.toBeInTheDocument();
  }, 15000);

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
    expect(within(screen.getByRole("dialog")).getByText("Bali Honeymoon")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit quote QT-101" }));
    const quoteDialog = screen.getByRole("dialog");
    fireEvent.change(within(quoteDialog).getByLabelText("Destination"), {
      target: { value: "Singapore" },
    });
    fireEvent.click(within(quoteDialog).getByRole("button", { name: /Save Quote/i }));
    expect(screen.getByText("Singapore")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete quote QT-101" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("QT-101")).not.toBeInTheDocument();

    // 5. Packages: View -> Edit -> Delete
    openTool("Packages");
    fireEvent.click(screen.getByRole("button", { name: "View package Bali Heritage Escape" }));
    expect(within(screen.getByRole("dialog")).getByText("PK-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit package Bali Heritage Escape" }));
    const pkgDialog = screen.getByRole("dialog");
    fireEvent.change(within(pkgDialog).getByLabelText("Title"), {
      target: { value: "Bali Royal Retreat" },
    });
    fireEvent.click(within(pkgDialog).getByRole("button", { name: /Save Changes/i }));
    expect(screen.getByText("Bali Royal Retreat")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete package Dubai Desert Luxe" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Dubai Desert Luxe")).not.toBeInTheDocument();

    // 6. Vendors: View -> Edit -> Delete
    openTool("Vendors");
    fireEvent.click(screen.getByRole("button", { name: "View vendor Made Wijaya" }));
    expect(within(screen.getByRole("dialog")).getByText("VD-101")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit vendor Made Wijaya" }));
    const vendorDialog = screen.getByRole("dialog");
    fireEvent.change(within(vendorDialog).getByLabelText("Lead Coordinator"), {
      target: { value: "Made Putra" },
    });
    fireEvent.click(within(vendorDialog).getByRole("button", { name: /Save Partner Changes/i }));
    expect(screen.getByText("Made Putra")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete vendor Made Putra" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Made Putra")).not.toBeInTheDocument();

    // 7. Destinations (Places): View -> Edit -> Delete
    openTool("Places");
    fireEvent.click(screen.getByRole("button", { name: "View destination Bali" }));
    expect(within(screen.getByRole("dialog")).getByText("Bali, Bali")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit destination Bali" }));
    const destDialog = screen.getByRole("dialog");
    fireEvent.change(within(destDialog).getByLabelText("Country / Destination"), {
      target: { value: "Indonesia" },
    });
    fireEvent.click(within(destDialog).getByRole("button", { name: /Save Destination/i }));
    expect(screen.getAllByText("Indonesia").length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "Delete destination Indonesia" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByRole("button", { name: "View destination Indonesia" })).not.toBeInTheDocument();

    // 8. Finance (Accounts & Transactions): View -> Edit -> Delete
    openTool("Accounts");
    fireEvent.click(screen.getByRole("button", { name: "View account HDFC Current" }));
    expect(within(screen.getByRole("dialog")).getByText("AC-102")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "View transaction TX-102" }));
    expect(within(screen.getByRole("dialog")).getByText("TX-102")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));

    fireEvent.click(screen.getByRole("button", { name: "Delete transaction TX-102" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByRole("button", { name: "View transaction TX-102" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete account HDFC Current" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("HDFC Current")).not.toBeInTheDocument();
  }, 30000);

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
    const editDialog = screen.getByRole("dialog");
    expect(within(editDialog).getByRole("heading", { name: "Edit cash account" })).toBeInTheDocument();
    fireEvent.change(within(editDialog).getByLabelText("Opening balance"), {
      target: { value: "5000" },
    });
    fireEvent.click(within(editDialog).getByRole("button", { name: /Save account/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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
    const dialog = screen.getByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText("Title"), {
      target: { value: "Thailand Grand Circuit" },
    });
    fireEvent.change(within(dialog).getByLabelText("Destination"), {
      target: { value: "Thailand" },
    });
    fireEvent.change(within(dialog).getByLabelText("Departure City"), {
      target: { value: "Chennai" },
    });
    fireEvent.change(within(dialog).getByLabelText("Days"), {
      target: { value: "6" },
    });
    fireEvent.change(within(dialog).getByLabelText("Nights"), {
      target: { value: "5" },
    });
    fireEvent.change(within(dialog).getByLabelText("Flights / Airfare"), {
      target: { value: "24000" },
    });
    fireEvent.change(within(dialog).getByLabelText("Hotels / Stay"), {
      target: { value: "18000" },
    });
    fireEvent.change(within(dialog).getByLabelText("Visa & Embassy Fees"), {
      target: { value: "3500" },
    });
    fireEvent.change(within(dialog).getByLabelText("Travel Insurance"), {
      target: { value: "500" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Add Expense Item/i }));
    fireEvent.change(within(dialog).getByLabelText("Custom expense name"), {
      target: { value: "Coral Island Speedboat" },
    });
    fireEvent.change(within(dialog).getByLabelText("Custom expense amount"), {
      target: { value: "2000" },
    });
    fireEvent.change(within(dialog).getByLabelText("Service / Agency Fee"), {
      target: { value: "4000" },
    });
    fireEvent.change(within(dialog).getByLabelText("GST"), {
      target: { value: "2600" },
    });

    // Auto-calc Base Rate should be 24000 + 18000 + 3500 + 500 + 2000 + 4000 + 2600 = 54600
    expect(within(dialog).getByLabelText("Base Rate (₹)")).toHaveValue(54600);

    fireEvent.change(within(dialog).getByLabelText("Inclusions (comma-separated)"), {
      target: { value: "Flights, 4-Star Stay, Breakfast" },
    });
    fireEvent.change(within(dialog).getByLabelText("Exclusions (comma-separated)"), {
      target: { value: "Personal shopping" },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /Save as Active Program/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Thailand Grand Circuit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View package Thailand Grand Circuit" }));
    const viewDialog = screen.getByRole("dialog");
    expect(within(viewDialog).getByText("Flights / Airfare")).toBeInTheDocument();
    expect(within(viewDialog).getByText("Coral Island Speedboat")).toBeInTheDocument();
    expect(within(viewDialog).getByText("Personal shopping")).toBeInTheDocument();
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
    const leadDialog = screen.getByRole("dialog");

    fireEvent.change(within(leadDialog).getByLabelText("Full name"), {
      target: { value: "Karthik Raja" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Phone"), {
      target: { value: "+91 98400 55566" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Client city"), {
      target: { value: "Coimbatore" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Destination interest"), {
      target: { value: "Dubai" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Departure city / airport"), {
      target: { value: "Chennai (MAA)" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Duration (Nights)"), {
      target: { value: "5" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Adults (12+ yrs)"), {
      target: { value: "2" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Children"), {
      target: { value: "1" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Budget (₹)"), {
      target: { value: "265000" },
    });
    fireEvent.change(within(leadDialog).getByLabelText("Assigned agent"), {
      target: { value: "Irfan" },
    });
    fireEvent.click(within(leadDialog).getByRole("button", { name: "Hot" }));
    fireEvent.click(within(leadDialog).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Karthik Raja")).toBeInTheDocument();
    expect(screen.getByText("Owner: Irfan")).toBeInTheDocument();

    // 2. Log a follow-up for the lead
    fireEvent.click(screen.getByRole("button", { name: "Follow up lead Karthik Raja" }));
    const followUpDialog = screen.getByRole("dialog");
    expect(within(followUpDialog).getByText("Quick Reach Out")).toBeInTheDocument();

    fireEvent.click(within(followUpDialog).getByRole("button", { name: "WhatsApp" }));
    fireEvent.change(within(followUpDialog).getByLabelText("Outcome"), {
      target: { value: "Interested" },
    });
    fireEvent.change(within(followUpDialog).getByLabelText("Discussion summary"), {
      target: { value: "Client confirmed 2 adults + 1 child for Dubai 5N." },
    });
    fireEvent.click(within(followUpDialog).getByRole("button", { name: /Log Follow-up/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText(/1 log · Last: WhatsApp \(Interested\)/i)).toBeInTheDocument();

    // 3. Add a required document inside Customer Vault ("Required Documents for ...")
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit customer Asiq Rahman" }));
    const vaultDialog = screen.getByRole("dialog");
    expect(
      within(vaultDialog).getByText(/Required Documents for Asiq Rahman/i),
    ).toBeInTheDocument();

    fireEvent.click(within(vaultDialog).getByRole("button", { name: /Add Document/i }));
    fireEvent.click(within(vaultDialog).getByRole("button", { name: "Visa" }));
    fireEvent.change(
      within(vaultDialog).getByPlaceholderText(/Other document name/i),
      { target: { value: "NOC Letter" } },
    );
    fireEvent.click(within(vaultDialog).getByRole("button", { name: /^Add$/i }));

    expect(
      within(vaultDialog).getByRole("button", { name: "Remove Visa from required documents" }),
    ).toBeInTheDocument();
    expect(
      within(vaultDialog).getByRole("button", {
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

    // Leads expandable row
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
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
});
