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

  it("opens New Quote in Trip Builder and Book a Trip inline inside Record Details without navigating away", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Priya Nair" }));

    const recordPage = screen.getByRole("region", { name: "Record Details" });
    const customerWorkflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });

    // 1. Go to Quote tab -> click "New Quote" -> opens NewQuoteForm inline -> switch to "Custom Trip Builder"
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Quote/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /New Quote/i }));
    expect(within(recordPage).getByRole("button", { name: /From Package/i })).toBeInTheDocument();
    fireEvent.click(within(recordPage).getByRole("button", { name: /Custom Trip Builder/i }));

    expect(screen.getByRole("region", { name: "Record Details" })).toBeInTheDocument();
    expect(
      within(recordPage).getByRole("region", { name: "Customer workflow for Priya Nair" }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Leads" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(recordPage).getByLabelText("Name")).toHaveValue("Priya Nair");

    // Preview opens inline inside Record Details and Close returns to inline Trip Builder
    fireEvent.click(within(recordPage).getByRole("button", { name: /Preview/i }));
    expect(within(recordPage).getByText(/Proposal Total/i)).toBeInTheDocument();
    fireEvent.click(within(recordPage).getByRole("button", { name: /^Close$/i }));
    expect(within(recordPage).getByLabelText("Name")).toHaveValue("Priya Nair");

    // Save & Send new quote -> stays in Record Details and returns to Quote tab showing the new quote
    fireEvent.change(within(recordPage).getByLabelText("Destination"), {
      target: { value: "Dubai" },
    });
    fireEvent.change(within(recordPage).getByLabelText("Title"), {
      target: { value: "Dubai Luxury Family" },
    });
    fireEvent.change(within(recordPage).getByLabelText(/Sell price/i), {
      target: { value: "145000" },
    });
    const [sendButton] = within(recordPage).getAllByRole("button", { name: /^Send$/i });
    expect(sendButton).toBeDefined();
    fireEvent.click(sendButton!);

    expect(screen.getByRole("region", { name: "Record Details" })).toBeInTheDocument();
    expect(within(recordPage).getByText("Dubai Luxury Family")).toBeInTheDocument();

    // 2. Lead view "Book now" opens Book a Trip inline inside Record Details; Cancel returns to Lead view
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Leads/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /Book now/i }));
    expect(within(recordPage).getByRole("heading", { name: "Book a Trip" })).toBeInTheDocument();
    fireEvent.click(within(recordPage).getByRole("button", { name: "Cancel" }));
    expect(within(recordPage).getByText("LD-101")).toBeInTheDocument();

    // 3. Client Details "Book a Trip" also opens inline inside Record Details; Back returns to Client Details
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Client Details/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /Book a Trip/i }));
    expect(within(recordPage).getByRole("heading", { name: "Book a Trip" })).toBeInTheDocument();
    fireEvent.click(within(recordPage).getByRole("button", { name: "Back to Record Details" }));
    expect(within(recordPage).getByText(/Passport: Z9988771/i)).toBeInTheDocument();

    // 4. Go to Booking tab -> click "Book a Trip" -> opens inline wizard inside Record Details
    fireEvent.click(within(customerWorkflow).getByRole("button", { name: /Booking/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /Book a Trip/i }));

    expect(screen.getByRole("region", { name: "Record Details" })).toBeInTheDocument();
    expect(
      within(recordPage).getByRole("region", { name: "Customer workflow for Priya Nair" }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Leads" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(recordPage).getByRole("heading", { name: "Book a Trip" })).toBeInTheDocument();

    // Complete inline 3-step booking -> stays in Record Details on Booking tab with the new booking
    fireEvent.click(within(recordPage).getByRole("button", { name: /Next/i }));
    fireEvent.change(within(recordPage).getByLabelText("Destination"), {
      target: { value: "Singapore" },
    });
    fireEvent.change(within(recordPage).getByLabelText(/Total trip price/i), {
      target: { value: "95000" },
    });
    fireEvent.click(within(recordPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /Confirm Booking/i }));

    expect(screen.getByRole("region", { name: "Record Details" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Leads" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(recordPage).getByText("Singapore")).toBeInTheDocument();
  }, 20000);
});

describe("Customer Journey Workflow Bar on Edit pages", () => {
  it("shows the workflow bar with tab & inline functionality when editing Leads and Quotes", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Edit Lead LD-101 -> shows workflow bar, switches to Quote, runs inline Trip Builder, and returns to Edit Lead form
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Priya Nair" }));
    const editLeadPage = screen.getByRole("region", { name: /Edit Lead · Priya Nair/i });
    const leadWorkflow = within(editLeadPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });

    expect(within(editLeadPage).getByLabelText("Full name")).toHaveValue("Priya Nair");
    fireEvent.click(within(leadWorkflow).getByRole("button", { name: /Quote/i }));
    expect(within(editLeadPage).getByText("Bali Honeymoon Villa")).toBeInTheDocument();
    expect(within(editLeadPage).getByText("Swiss Alps Rail Pass")).toBeInTheDocument();

    // Open New Quote inline inside Edit Lead page -> switch to Custom Trip Builder & Send
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /^New Quote$/i }));
    expect(within(editLeadPage).getByRole("button", { name: /From Package/i })).toBeInTheDocument();
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /Custom Trip Builder/i }));
    fireEvent.change(within(editLeadPage).getByLabelText("Destination"), {
      target: { value: "Thailand" },
    });
    fireEvent.change(within(editLeadPage).getByLabelText("Title"), {
      target: { value: "Phuket Island Break" },
    });
    fireEvent.change(within(editLeadPage).getByLabelText(/Sell price/i), {
      target: { value: "88000" },
    });
    const [inlineSend] = within(editLeadPage).getAllByRole("button", { name: /^Send$/i });
    fireEvent.click(inlineSend!);
    expect(within(editLeadPage).getByText("Phuket Island Break")).toBeInTheDocument();

    // Return to Leads step -> Edit Lead form is shown again
    fireEvent.click(within(leadWorkflow).getByRole("button", { name: /Leads/i }));
    expect(within(editLeadPage).getByLabelText("Full name")).toHaveValue("Priya Nair");
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /Back to Leads/i }));

    // 2. Edit Quote QT-101 -> shows workflow bar, navigates to Leads -> Edit Lead -> Cancel returns to Edit Quote on Leads tab
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit quote QT-101" }));
    const editQuotePage = screen.getByRole("region", { name: /Edit Quote · QT-101/i });
    const quoteWorkflow = within(editQuotePage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });
    expect(within(editQuotePage).getByLabelText("Trip Title")).toHaveValue("Bali Honeymoon Villa");

    fireEvent.click(within(quoteWorkflow).getByRole("button", { name: /Leads/i }));
    expect(within(editQuotePage).getByText("LD-101")).toBeInTheDocument();
    fireEvent.click(within(editQuotePage).getByRole("button", { name: /Edit Lead/i }));
    const nestedLeadPage = screen.getByRole("region", { name: /Edit Lead · Priya Nair/i });
    fireEvent.click(within(nestedLeadPage).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("region", { name: /Edit Quote · QT-101/i })).toBeInTheDocument();
    expect(screen.getByText("LD-101")).toBeInTheDocument();
  }, 30000);

  it("shows the workflow bar with tab functionality when editing Clients, Bookings, and Trip Builder trips", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Edit Client CU-101 -> shows workflow bar, switches tabs while preserving unsaved Client form edits
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit customer Priya Nair" }));
    const editClientPage = screen.getByRole("region", { name: /Priya Nair · Profile & Docs/i });
    const clientWorkflow = within(editClientPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });
    const cityInput = within(editClientPage).getByLabelText("City");
    fireEvent.change(cityInput, { target: { value: "Bengaluru" } });

    fireEvent.click(within(clientWorkflow).getByRole("button", { name: /Booking/i }));
    expect(within(editClientPage).getByText("SH-1001")).toBeInTheDocument();
    fireEvent.click(within(clientWorkflow).getByRole("button", { name: /Client Details/i }));
    expect(within(editClientPage).getByLabelText("City")).toHaveValue("Bengaluru");
    fireEvent.click(within(editClientPage).getByRole("button", { name: /Back to Clients/i }));

    // 2. Edit Booking SH-1001 -> shows workflow bar, inspects Client Details, returns to Edit Booking form
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit booking SH-1001" }));
    const editBookingPage = screen.getByRole("region", { name: /Edit Booking · SH-1001/i });
    const bookingWorkflow = within(editBookingPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });
    expect(within(editBookingPage).getByLabelText("Destination")).toHaveValue("Bali");
    fireEvent.click(within(bookingWorkflow).getByRole("button", { name: /Client Details/i }));
    expect(within(editBookingPage).getByText(/Passport: Z9988771/i)).toBeInTheDocument();
    fireEvent.click(within(bookingWorkflow).getByRole("button", { name: /Booking/i }));
    expect(within(editBookingPage).getByLabelText("Destination")).toHaveValue("Bali");
    fireEvent.click(within(editBookingPage).getByRole("button", { name: /Back to Bookings/i }));

    // 3. Quotes -> Edit hides Open in Trip Builder; Trip Builder Edit (via Leads -> List -> Advanced) shows workflow bar for the trip's customer
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit quote QT-101" }));
    expect(screen.queryByRole("button", { name: /Open in Trip Builder/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Custom Trip Builder/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Back to Quotes/i }));

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand lead Priya Nair" }));
    fireEvent.click(screen.getByRole("button", { name: "Advanced" }));
    const tripBuilderEditPage = screen.getByRole("region", { name: /Edit Trip · QT-101/i });
    expect(
      within(tripBuilderEditPage).getByRole("region", {
        name: "Customer workflow for Priya Nair",
      }),
    ).toBeInTheDocument();
  }, 30000);

  it("moves New lead status to Proposal sent automatically when creating a quote in Edit Lead Quote tab, supports flip cards, Interested status, Convert to Trip, and deleting quotes/bookings inside Lead view/edit", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // Edit New lead LD-102 (Other Guest) -> go to Quote tab -> click New Quote -> opens NewQuoteForm
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Other Guest" }));
    const editLeadPage = screen.getByRole("region", { name: /Edit Lead · Other Guest/i });

    // Top-right status picker has all statuses and starts as New
    const statusGroup = within(editLeadPage).getByRole("group", { name: "Lead status" });
    expect(within(statusGroup).getByRole("button", { name: "New" })).toHaveAttribute(
      "data-active",
      "true",
    );
    expect(within(statusGroup).getByRole("button", { name: "Contacted" })).toBeInTheDocument();
    expect(within(statusGroup).getByRole("button", { name: "Proposal sent" })).toBeInTheDocument();

    // Switch to Quote tab and create a new quote from NewQuoteForm (auto-moves lead to Proposal sent without creating a booking)
    const workflow = within(editLeadPage).getByRole("region", {
      name: "Customer workflow for Other Guest",
    });
    fireEvent.click(within(workflow).getByRole("button", { name: /Quote/i }));
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /^New Quote$/i }));
    expect(within(editLeadPage).getByRole("button", { name: /From Package/i })).toBeInTheDocument();
    expect(
      within(editLeadPage).getByText("Lead moves to Proposal sent after quote creation"),
    ).toBeInTheDocument();

    fireEvent.change(within(editLeadPage).getByLabelText("Trip Title"), {
      target: { value: "Goa Beach Villa" },
    });
    fireEvent.change(within(editLeadPage).getByLabelText("Selling Price (₹)"), {
      target: { value: "72000" },
    });
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /Send Quote/i }));

    // Quote card appears with Sent status and Convert to Trip button; no booking was auto-created
    expect(within(editLeadPage).getByText("Goa Beach Villa")).toBeInTheDocument();
    const bookingStepBtn = within(workflow).getByRole("button", { name: /Booking/i });
    expect(bookingStepBtn).toHaveTextContent("1"); // Still only original SH-9001

    // Mark the newly created quote as Interested via its flip-card status chip
    const newQuoteCard = within(editLeadPage).getByText("Goa Beach Villa").closest("article");
    expect(newQuoteCard).not.toBeNull();
    fireEvent.click(within(newQuoteCard!).getByRole("button", { name: "Interested" }));
    expect(within(newQuoteCard!).getAllByText("Interested").length).toBeGreaterThanOrEqual(1);

    // Lead LD-102 is now automatically in Proposal sent status on Leads tab
    fireEvent.click(within(workflow).getByRole("button", { name: /Leads/i }));
    expect(
      within(within(editLeadPage).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Proposal sent" },
      ),
    ).toHaveAttribute("data-active", "true");

    // Save/Update Lead and verify Other Guest is in Proposal sent column on Kanban board
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /Update Lead/i }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText("Other Guest"),
    ).toBeInTheDocument();

    // Open View Lead for Other Guest -> delete a quote in Quote tab and delete a booking in Booking tab
    fireEvent.click(screen.getByRole("button", { name: "View lead Other Guest" }));
    const viewPage = screen.getByRole("region", { name: "Record Details" });
    const viewWorkflow = within(viewPage).getByRole("region", {
      name: "Customer workflow for Other Guest",
    });

    fireEvent.click(within(viewWorkflow).getByRole("button", { name: /Quote/i }));
    expect(within(viewPage).getByText("Goa Weekend")).toBeInTheDocument();
    fireEvent.click(within(viewPage).getByRole("button", { name: "Delete quote QT-999" }));
    const deleteQuoteDialog = screen.getByRole("dialog");
    fireEvent.click(within(deleteQuoteDialog).getByRole("button", { name: /Delete/i }));
    expect(within(viewPage).queryByText("Goa Weekend")).not.toBeInTheDocument();

    // Delete booking SH-9001 directly from Booking tab inside Lead View
    fireEvent.click(within(viewWorkflow).getByRole("button", { name: /Booking/i }));
    expect(within(viewPage).getByText("SH-9001")).toBeInTheDocument();
    fireEvent.click(within(viewPage).getByRole("button", { name: "Delete booking SH-9001" }));
    const deleteBookingDialog = screen.getByRole("dialog");
    fireEvent.click(within(deleteBookingDialog).getByRole("button", { name: /Delete/i }));
    expect(within(viewPage).queryByText("SH-9001")).not.toBeInTheDocument();

    // Convert remaining Goa Beach Villa quote to Trip -> opens pre-filled Book a Trip form (does NOT auto-create booking)
    fireEvent.click(within(viewWorkflow).getByRole("button", { name: /Quote/i }));
    fireEvent.click(within(viewPage).getAllByRole("button", { name: /Convert to Trip/i })[0]!);
    const bookWizard = screen.getByRole("region", { name: "Book a Trip" });
    expect(within(bookWizard).getByText(/Goa Beach Villa/i)).toBeInTheDocument();
    fireEvent.click(within(bookWizard).getByRole("button", { name: /Next/i }));
    expect(within(bookWizard).getByLabelText("Destination")).toHaveValue("Goa");
    expect(within(bookWizard).getByLabelText(/Total trip price/i)).toHaveValue(72000);
    fireEvent.click(within(bookWizard).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(bookWizard).getByRole("button", { name: /Confirm Booking/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Book a Trip" })).not.toBeInTheDocument();
    });
    expect(screen.getByText("Other Guest")).toBeInTheDocument();
  }, 30000);

  it("renders Booking and Lead tabs as structured summary cards (without form-like view-detail-grid) in Bookings View and Edit", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));

    // View booking SH-1001 -> Booking tab uses card layout with KPIs, collection progress, linked records & payments
    fireEvent.click(screen.getByRole("button", { name: "View booking SH-1001" }));
    const recordPage = screen.getByRole("region", { name: "Record Details" });
    expect(recordPage.querySelector(".view-detail-grid")).toBeNull();
    expect(within(recordPage).getByText("Collection Progress")).toBeInTheDocument();
    expect(within(recordPage).getByText("Linked Records")).toBeInTheDocument();
    expect(within(recordPage).getByText("Recorded Payments")).toBeInTheDocument();

    // Switch to Leads tab inside Bookings View -> uses Lead card layout instead of view-detail-grid
    const workflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });
    fireEvent.click(within(workflow).getByRole("button", { name: /Leads/i }));
    expect(recordPage.querySelector(".view-detail-grid")).toBeNull();
    expect(within(recordPage).getByText("LD-101")).toBeInTheDocument();
    expect(within(recordPage).getByText("Stay, Services & Schedule")).toBeInTheDocument();
    expect(within(recordPage).getByText("Follow-up History")).toBeInTheDocument();

    // Switch back to Booking tab and open Edit -> grouped card sections + Leads tab card view
    fireEvent.click(within(workflow).getByRole("button", { name: /Booking/i }));
    fireEvent.click(within(recordPage).getByRole("button", { name: /^Edit$/i }));
    const editBookingPage = screen.getByRole("region", { name: /Edit Booking · SH-1001/i });
    expect(within(editBookingPage).getByText("Trip & Traveller Details")).toBeInTheDocument();
    expect(within(editBookingPage).getByText("Contract & File Status")).toBeInTheDocument();

    const editWorkflow = within(editBookingPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });
    fireEvent.click(within(editWorkflow).getByRole("button", { name: /Leads/i }));
    expect(editBookingPage.querySelector(".view-detail-grid")).toBeNull();
    expect(within(editBookingPage).getByText("Stay, Services & Schedule")).toBeInTheDocument();
  }, 20000);

  it("separates repeat-client trip quotes by batch (Batch #1 completed vs Batch #2 active) and starts new batches cleanly", async () => {
    const irfanSnapshot: DeskSnapshot = {
      ...makeJourneySnapshot(),
      customers: [
        {
          id: "CU-501",
          name: "Mohamed Irfan",
          initials: "MI",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          city: "Chennai",
          trips: 1,
          spent: 125000,
          nextTrip: "Dubai · 15 Feb",
          leadId: "LD-501",
          members: [],
        },
      ],
      leads: [
        {
          id: "LD-502",
          name: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Dubai",
          travelDate: "15 Feb 2027",
          budget: 145000,
          travellers: 2,
          source: "WhatsApp",
          status: "Proposal sent",
          notes: "Trip 2 enquiry after 2 months",
          createdAt: "01 Feb 2027",
          followUp: "04 Feb 2027",
          customerId: "CU-501",
        },
        {
          id: "LD-501",
          name: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Bali",
          travelDate: "15 Dec 2026",
          budget: 125000,
          travellers: 2,
          source: "Website",
          status: "Won",
          notes: "Trip 1 dec month",
          createdAt: "01 Dec 2026",
          followUp: "—",
          quoteId: "QT-502",
          bookingId: "SH-5001",
          customerId: "CU-501",
        },
      ],
      quotes: [
        {
          id: "QT-501",
          leadId: "LD-501",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Bali",
          travellers: 2,
          travelDate: "15 Dec 2026",
          tripTitle: "Bali 4-Star Option",
          sellingPrice: 110000,
          costTotal: 90000,
          status: "Sent",
          notes: "",
          createdAt: "01 Dec 2026",
        },
        {
          id: "QT-502",
          leadId: "LD-501",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Bali",
          travellers: 2,
          travelDate: "15 Dec 2026",
          tripTitle: "Bali Pool Villa Final",
          sellingPrice: 125000,
          costTotal: 100000,
          status: "Accepted",
          notes: "",
          createdAt: "02 Dec 2026",
          bookingId: "SH-5001",
        },
        {
          id: "QT-503",
          leadId: "LD-501",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Bali",
          travellers: 2,
          travelDate: "15 Dec 2026",
          tripTitle: "Bali Luxury Resort",
          sellingPrice: 155000,
          costTotal: 125000,
          status: "Sent",
          notes: "",
          createdAt: "03 Dec 2026",
        },
        {
          id: "QT-601",
          leadId: "LD-502",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Dubai",
          travellers: 2,
          travelDate: "15 Feb 2027",
          tripTitle: "Dubai City & Desert",
          sellingPrice: 135000,
          costTotal: 110000,
          status: "Sent",
          notes: "",
          createdAt: "01 Feb 2027",
        },
        {
          id: "QT-602",
          leadId: "LD-502",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Dubai",
          travellers: 2,
          travelDate: "15 Feb 2027",
          tripTitle: "Dubai Marina Deluxe",
          sellingPrice: 145000,
          costTotal: 118000,
          status: "Interested",
          notes: "",
          createdAt: "02 Feb 2027",
        },
        {
          id: "QT-603",
          leadId: "LD-502",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 50001",
          destination: "Dubai",
          travellers: 2,
          travelDate: "15 Feb 2027",
          tripTitle: "Dubai Atlantis Stay",
          sellingPrice: 185000,
          costTotal: 150000,
          status: "Sent",
          notes: "",
          createdAt: "03 Feb 2027",
        },
      ],
      bookings: [
        {
          id: "SH-5001",
          customer: "Mohamed Irfan",
          initials: "MI",
          destination: "Bali",
          travelDate: "15 Dec 2026",
          travellers: 2,
          amount: 125000,
          paid: 125000,
          status: "Closed",
          closedAt: "20 Dec 2026",
          customerId: "CU-501",
          leadId: "LD-501",
          quoteId: "QT-502",
        },
      ],
      payments: [],
    };

    const journey = resolveCustomerJourney(
      { kind: "customer", id: "CU-501" },
      {
        leads: irfanSnapshot.leads,
        quotes: irfanSnapshot.quotes,
        customers: irfanSnapshot.customers,
        bookings: irfanSnapshot.bookings,
        payments: irfanSnapshot.payments,
      },
    );
    expect(journey).not.toBeNull();
    expect(journey!.batches).toHaveLength(2);
    expect(journey!.batches[0]!.batchNumber).toBe(2);
    expect(journey!.batches[0]!.status).toBe("Quotes Sent");
    expect(journey!.batches[0]!.quotes.map((q) => q.id)).toEqual(["QT-601", "QT-602", "QT-603"]);
    expect(journey!.batches[1]!.batchNumber).toBe(1);
    expect(journey!.batches[1]!.status).toBe("Trip Completed");
    expect(journey!.batches[1]!.isEnded).toBe(true);
    expect(journey!.batches[1]!.acceptedQuote?.id).toBe("QT-502");
    expect(journey!.batches[1]!.quotes.map((q) => q.id)).toEqual(["QT-501", "QT-502", "QT-503"]);

    mockFetchDeskSnapshot.mockResolvedValueOnce(irfanSnapshot);
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    fireEvent.click(screen.getByRole("button", { name: "View customer Mohamed Irfan" }));

    const recordPage = screen.getByRole("region", { name: "Record Details" });
    const workflow = within(recordPage).getByRole("region", {
      name: "Customer workflow for Mohamed Irfan",
    });

    // Quote tab groups quotes cleanly by Batch #2 (expanded) and Batch #1 (collapsed Trip Completed)
    fireEvent.click(within(workflow).getByRole("button", { name: /Quote/i }));
    const batch2Section = within(recordPage).getByRole("region", {
      name: /Trip Batch #2 · Dubai/i,
    });
    const batch1Section = within(recordPage).getByRole("region", {
      name: /Trip Batch #1 · Bali/i,
    });

    expect(within(batch2Section).getByText("Dubai City & Desert")).toBeInTheDocument();
    expect(within(batch2Section).getByText("Dubai Marina Deluxe")).toBeInTheDocument();
    expect(within(batch2Section).getByText("Dubai Atlantis Stay")).toBeInTheDocument();

    // Batch #1 is collapsed by default since it's Trip Completed
    expect(within(batch1Section).getByText("Trip Completed")).toBeInTheDocument();
    expect(within(batch1Section).queryByText("Bali Pool Villa Final")).not.toBeInTheDocument();

    // Expand Batch #1 to inspect its 3 quotes & finalized booking
    fireEvent.click(within(batch1Section).getByRole("button", { name: /Show 3/i }));
    expect(within(batch1Section).getByText("Bali Pool Villa Final")).toBeInTheDocument();
    expect(within(batch1Section).getByText("Bali 4-Star Option")).toBeInTheDocument();
    expect(within(batch1Section).getByText("Bali Luxury Resort")).toBeInTheDocument();

    // Batch switcher header shows total trip batches and supports Collapse All / Expand All
    expect(within(recordPage).getByText("2 Trip Batches")).toBeInTheDocument();
    fireEvent.click(within(recordPage).getByRole("button", { name: /Collapse All/i }));
    expect(within(batch2Section).queryByText("Dubai City & Desert")).not.toBeInTheDocument();
    fireEvent.click(within(recordPage).getByRole("button", { name: /Expand All/i }));
    expect(within(batch2Section).getByText("Dubai City & Desert")).toBeInTheDocument();
    expect(within(batch1Section).getByText("Bali Pool Villa Final")).toBeInTheDocument();

    // Quotes listing page also supports Batch view toggle
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: "Batch view" }));
    expect(
      screen.getByRole("region", { name: "Mohamed Irfan Batch #2" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Mohamed Irfan Batch #1" }),
    ).toBeInTheDocument();

    // Viewing a lead when the customer has 2 leads immediately shows BOTH Lead #1 and Lead #2 clearly
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    const irfanViewBtns = screen.getAllByRole("button", { name: "View lead Mohamed Irfan" });
    fireEvent.click(irfanViewBtns[0]!);
    const multiLeadPage = screen.getByRole("region", { name: "Record Details" });
    expect(within(multiLeadPage).getByText(/Lead #1 of 2/i)).toBeInTheDocument();
    expect(within(multiLeadPage).getByText(/Lead #2 of 2/i)).toBeInTheDocument();
    expect(within(multiLeadPage).getByRole("button", { name: /Lead #1 · LD-501/i })).toBeInTheDocument();
    expect(within(multiLeadPage).getByRole("button", { name: /Lead #2 · LD-502/i })).toBeInTheDocument();
  }, 20000);

  it("syncs linked lead amount when editing quote amount in Quote module and from Edit Lead Quote tab", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit quote QT-101" }));

    const quotePage = screen.getByRole("region", { name: /Edit Quote · QT-101/i });
    const sellInput = within(quotePage).getByLabelText(/Selling Price/i);
    fireEvent.change(sellInput, { target: { value: "175000" } });
    fireEvent.click(within(quotePage).getByRole("button", { name: /Save Quote/i }));

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(screen.getAllByText(/₹1,75,000/).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "Edit lead Priya Nair" }));
    const editLeadPage = screen.getByRole("region", { name: /Edit Lead · Priya Nair/i });
    expect(within(editLeadPage).getByLabelText(/Budget \(₹\)/i)).toHaveValue(175000);

    // Edit quote from inside Edit Lead -> Quote tab and verify returning to Edit Lead shows the newly updated budget
    const workflow = within(editLeadPage).getByRole("region", {
      name: "Customer workflow for Priya Nair",
    });
    fireEvent.click(within(workflow).getByRole("button", { name: /Quote/i }));
    const quoteCard = within(editLeadPage).getByRole("article", { name: "Quote QT-101" });
    fireEvent.click(within(quoteCard).getAllByRole("button", { name: /Edit/i })[0]!);

    const nestedQuotePage = screen.getByRole("region", { name: /Edit Quote · QT-101/i });
    fireEvent.change(within(nestedQuotePage).getByLabelText(/Selling Price/i), {
      target: { value: "192500" },
    });
    fireEvent.click(within(nestedQuotePage).getByRole("button", { name: /Save Quote/i }));

    const restoredEditLead = screen.getByRole("region", { name: /Edit Lead · Priya Nair/i });
    expect(within(restoredEditLead).getByText("₹1,92,500")).toBeInTheDocument();
  }, 20000);
});
