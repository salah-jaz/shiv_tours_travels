import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { resolveCustomerJourney } from "@/lib/customer-journey";
import type { DeskSnapshot } from "@/lib/desk-api";

const makeJourneySnapshot = (): DeskSnapshot => ({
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
  ],
  vendors: [],
  customers: [
    {
      id: "CU-101",
      name: "Priya Nair",
      initials: "PN",
      email: "priya@example.com",
      phone: "+91 90000 11111",
      city: "Chennai",
      nationality: "Indian",
      trips: 2,
      spent: 250000,
      nextTrip: "Bali · 12 Dec",
      leadId: "LD-101",
      members: [
        {
          id: "MEM-101",
          name: "Priya Nair",
          relation: "Self",
          phone: "+91 90000 11111",
          email: "priya@example.com",
          passportNumber: "Z9988771",
          documents: [],
        },
      ],
    },
    {
      id: "CU-202",
      name: "Other Guest",
      initials: "OG",
      email: "other@example.com",
      phone: "+91 95555 00000",
      trips: 1,
      spent: 50000,
      nextTrip: "Goa · 20 Dec",
      members: [],
    },
  ],
  leads: [
    {
      id: "LD-101",
      name: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 90000 11111",
      city: "Chennai",
      destination: "Bali",
      budget: 130000,
      travellers: 2,
      source: "Website",
      status: "Proposal sent",
      notes: "Honeymoon villa",
      createdAt: "01 Dec 2026",
      followUp: "05 Dec 2026",
      quoteId: "QT-101",
      customerId: "CU-101",
    },
    {
      id: "LD-102",
      name: "Other Guest",
      email: "other@example.com",
      phone: "+91 95555 00000",
      destination: "Goa",
      budget: 50000,
      travellers: 2,
      source: "Referral",
      status: "New",
      notes: "Unrelated lead",
      createdAt: "01 Dec 2026",
      followUp: "06 Dec 2026",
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
      tripTitle: "Bali Honeymoon Villa",
      sellingPrice: 130000,
      costTotal: 100000,
      status: "Sent",
      notes: "Pool villa option",
      createdAt: "01 Dec 2026",
    },
    {
      id: "QT-102",
      leadId: "LD-101",
      customerName: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 90000 11111",
      destination: "Switzerland",
      travellers: 2,
      travelDate: "18 Jan 2027",
      tripTitle: "Swiss Alps Rail Pass",
      sellingPrice: 220000,
      costTotal: 185000,
      status: "Draft",
      notes: "Scenic rail quote",
      createdAt: "02 Dec 2026",
    },
    {
      id: "QT-999",
      leadId: "LD-102",
      customerName: "Other Guest",
      email: "other@example.com",
      phone: "+91 95555 00000",
      destination: "Goa",
      travellers: 2,
      travelDate: "20 Dec 2026",
      tripTitle: "Goa Weekend",
      sellingPrice: 50000,
      costTotal: 42000,
      status: "Draft",
      notes: "Unrelated quote",
      createdAt: "02 Dec 2026",
    },
  ],
  bookings: [
    {
      id: "SH-1001",
      customer: "Priya Nair",
      initials: "PN",
      destination: "Bali",
      travelDate: "12 Dec 2026",
      travellers: 2,
      amount: 130000,
      paid: 40000,
      status: "Partially paid",
      customerId: "CU-101",
      leadId: "LD-101",
      quoteId: "QT-101",
      memberIds: ["MEM-101"],
    },
    {
      id: "SH-1002",
      customer: "Priya Nair",
      initials: "PN",
      destination: "Dubai",
      travelDate: "05 Feb 2027",
      travellers: 2,
      amount: 120000,
      paid: 120000,
      status: "Confirmed",
      customerId: "CU-101",
      memberIds: ["MEM-101"],
    },
    {
      id: "SH-9001",
      customer: "Other Guest",
      initials: "OG",
      destination: "Goa",
      travelDate: "20 Dec 2026",
      travellers: 2,
      amount: 50000,
      paid: 0,
      status: "Awaiting payment",
      customerId: "CU-202",
    },
  ],
  payments: [
    {
      id: "PY-1001",
      bookingId: "SH-1001",
      amount: 40000,
      method: "UPI",
      paidAt: "01 Dec 2026",
      note: "Advance",
      accountId: "AC-101",
      transactionId: "TX-1001",
    },
  ],
  accounts: [
    {
      id: "AC-101",
      name: "Cash Drawer",
      type: "Cash",
      balance: 40000,
      createdAt: "01 Dec 2026",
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
  mockFetchDeskSnapshot.mockResolvedValue(makeJourneySnapshot());
  mockSaveDeskSnapshot.mockImplementation(async (snapshot: DeskSnapshot) => snapshot);
});

describe("resolveCustomerJourney helper", () => {
  it("resolves all customer quotes, client details, leads, bookings, and payments from any anchor", () => {
    const snap = makeJourneySnapshot();
    const collections = {
      leads: snap.leads,
      quotes: snap.quotes,
      customers: snap.customers,
      bookings: snap.bookings,
      payments: snap.payments,
    };

    const fromLead = resolveCustomerJourney({ kind: "lead", id: "LD-101" }, collections);
    expect(fromLead).not.toBeNull();
    expect(fromLead!.customerName).toBe("Priya Nair");
    expect(fromLead!.customer?.id).toBe("CU-101");
    expect(fromLead!.leads.map((l) => l.id)).toEqual(["LD-101"]);
    expect(fromLead!.quotes.map((q) => q.id)).toEqual(["QT-101", "QT-102"]);
    expect(fromLead!.bookings.map((b) => b.id)).toEqual(["SH-1001", "SH-1002"]);
    expect(fromLead!.payments.map((p) => p.id)).toEqual(["PY-1001"]);
    expect(fromLead!.totalBookedValue).toBe(250000);
    expect(fromLead!.totalPaid).toBe(160000);
    expect(fromLead!.totalBalance).toBe(90000);

    const fromBooking = resolveCustomerJourney({ kind: "booking", id: "SH-1002" }, collections);
    expect(fromBooking!.quotes.map((q) => q.id)).toEqual(["QT-101", "QT-102"]);
    expect(fromBooking!.leads.map((l) => l.id)).toEqual(["LD-101"]);
  });
});

describe("Customer Journey Workflow Bar on View pages only", () => {
  it("does not show workflow bar on listing pages and lets user inspect all customer quotes, client details & bookings inline on View pages", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Listing pages (Leads, Bookings, Quotes, Clients) do NOT show the top workflow bar
    for (const label of ["Leads", "Bookings", "Quotes", "Clients"]) {
      fireEvent.click(within(nav).getByRole("button", { name: label }));
      expect(
        screen.queryByRole("region", { name: "Sales to booking workflow" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("navigation", { name: "Customer journey steps" }),
      ).not.toBeInTheDocument();
    }

    // 2. Open Lead LD-101 (Priya Nair) View page -> shows customer workflow bar at top
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Priya Nair" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const recordPage = screen.getByRole("region", { name: "Record Details" });
    expect(within(recordPage).getByText("LD-101")).toBeInTheDocument();

    const customerWorkflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });

    // 3. Click Quote in top workflow bar -> shows ALL quotes for Priya Nair (and NOT Other Guest)
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Quote/i }));
    expect(within(recordPage).getByText("Bali Honeymoon Villa")).toBeInTheDocument();
    expect(within(recordPage).getByText("Swiss Alps Rail Pass")).toBeInTheDocument();
    expect(within(recordPage).queryByText("Goa Weekend")).not.toBeInTheDocument();

    // 4. Click Client Details in top workflow bar -> shows Priya Nair's full profile & passport
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Client Details/i }));
    expect(within(recordPage).getAllByText("CU-101").length).toBeGreaterThanOrEqual(1);
    expect(within(recordPage).getByText(/Passport: Z9988771/i)).toBeInTheDocument();

    // 5. Click Booking in top workflow bar -> shows ALL bookings & payments for Priya Nair
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Booking/i }));
    expect(within(recordPage).getByText("SH-1001")).toBeInTheDocument();
    expect(within(recordPage).getByText("SH-1002")).toBeInTheDocument();
    expect(within(recordPage).getByText("PY-1001")).toBeInTheDocument();
    expect(within(recordPage).queryByText("SH-9001")).not.toBeInTheDocument();

    // 6. Click Quote tab, click Edit Quote on QT-101 -> Save -> returns right back to Quote tab
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Quote/i }));
    const editQuoteBtns = within(recordPage).getAllByRole("button", { name: /Edit Quote/i });
    fireEvent.click(editQuoteBtns[0]!);
    const editQuotePage = screen.getByRole("region", { name: /Edit Quote · QT-101/i });
    fireEvent.change(within(editQuotePage).getByLabelText("Trip Title"), {
      target: { value: "Bali Honeymoon Luxury" },
    });
    fireEvent.click(within(editQuotePage).getByRole("button", { name: /Save Quote/i }));

    // Returns to Priya Nair's Quote workflow tab with updated quote title
    expect(screen.getByText("Bali Honeymoon Luxury")).toBeInTheDocument();
    expect(screen.getByText("Swiss Alps Rail Pass")).toBeInTheDocument();
  }, 20000);
});
