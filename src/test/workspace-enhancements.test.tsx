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
      trips: 2,
      spent: 130000,
      nextTrip: "Bali",
      members: [],
    },
  ],
  leads: [
    {
      id: "LD-101",
      name: "Priya Nair",
      email: "priya@example.com",
      phone: "+91 98111 22334",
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
      phone: "+91 98111 22334",
      destination: "Bali",
      travellers: 2,
      travelDate: "14 Dec 2026",
      tripTitle: "Bali Honeymoon",
      sellingPrice: 135000,
      costTotal: 110000,
      status: "Sent",
      notes: "Pool villa",
      createdAt: "01 Dec 2026",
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

describe("Trip Builder listing page and loading skeleton", () => {
  it("shows skeleton loader while hydrating and replaces it once data arrives", async () => {
    let resolveLoad!: (value: DeskSnapshot) => void;
    mockFetchDeskSnapshot.mockImplementationOnce(
      () =>
        new Promise<DeskSnapshot>((resolve) => {
          resolveLoad = resolve;
        }),
    );

    render(<App />);

    const skeleton = screen.getByRole("status");
    expect(skeleton).toHaveAttribute("aria-busy", "true");
    expect(skeleton.querySelector(".desk-skeleton-header")).not.toBeNull();
    expect(screen.queryByText("Booked Revenue")).not.toBeInTheDocument();

    resolveLoad(sampleSnapshot());

    await waitFor(() => {
      expect(screen.getByText("Booked Revenue")).toBeInTheDocument();
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("hides Trip Builder and Places modules and hides Custom Trip Builder inside Quotes and Bookings while keeping it in Leads", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(nav).queryByRole("button", { name: "Trip Builder" })).not.toBeInTheDocument();
    expect(within(nav).queryByRole("button", { name: "Places" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Trip Builder/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Atlas/i })).not.toBeInTheDocument();

    // Quotes module hides Trip Builder in header, New Quote, Edit Quote, and View Quote
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.queryByRole("button", { name: /Trip Builder/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /New Quote/i }));
    const newQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(newQuotePage).getByRole("button", { name: /From Package/i })).toBeInTheDocument();
    expect(within(newQuotePage).getByRole("button", { name: /Group Batch/i })).toBeInTheDocument();
    expect(
      within(newQuotePage).queryByRole("button", { name: /Custom Trip Builder/i }),
    ).not.toBeInTheDocument();
    expect(
      within(newQuotePage).queryByRole("button", { name: /Customize in Trip Builder/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(newQuotePage).getByRole("button", { name: "Cancel" }));

    fireEvent.click(screen.getByRole("button", { name: "View quote QT-101" }));
    const quoteRecord = screen.getByRole("region", { name: "Record Details" });
    expect(
      within(quoteRecord).queryByRole("button", { name: /Trip Builder/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(quoteRecord).getByRole("button", { name: "Back to Quotes" }));

    // Bookings module hides Custom Trip option in Step 2 of Book a Trip
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: /Add Booking/i }));
    const bookDialog = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.change(within(bookDialog).getByLabelText("Customer name"), {
      target: { value: "Karthik" },
    });
    fireEvent.change(within(bookDialog).getByLabelText("Phone"), {
      target: { value: "+91 98888 77777" },
    });
    fireEvent.click(within(bookDialog).getByRole("button", { name: /Next/i }));
    const tripTypeList = within(bookDialog).getByRole("tablist", { name: "Trip type" });
    expect(within(tripTypeList).getByRole("button", { name: /From Package/i })).toBeInTheDocument();
    expect(within(tripTypeList).getByRole("button", { name: /Group Batch/i })).toBeInTheDocument();
    expect(
      within(tripTypeList).queryByRole("button", { name: /Custom Trip/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(bookDialog).getByRole("button", { name: "Back to Bookings" }));

    // Leads still keeps Custom Trip Builder available inside Lead -> Quote -> New Quote
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Priya Nair" }));
    const leadRecord = screen.getByRole("region", { name: "Record Details" });
    fireEvent.click(within(leadRecord).getByRole("button", { name: /Quote/i }));
    fireEvent.click(within(leadRecord).getByRole("button", { name: /New Quote/i }));
    fireEvent.click(within(leadRecord).getByRole("button", { name: /Custom Trip Builder/i }));

    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Maldives Escape" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Karthik" } });
    fireEvent.change(screen.getByLabelText("Destination"), { target: { value: "Maldives" } });
    fireEvent.change(screen.getByLabelText(/Sell price/i), { target: { value: "195000" } });
    const [sendBtn] = screen.getAllByRole("button", { name: /^Send$/i });
    fireEvent.click(sendBtn!);

    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.getByText("Maldives Escape")).toBeInTheDocument();
  }, 30000);

  it("applies the Packages listing, add, edit, and view theme across Custom Quote Builder, Vendors, Accounts, and Reports", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Custom Trip Builder (via Leads -> View Lead -> Quote -> New Quote) uses Package-style summary banner & pricing summary
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "View lead Priya Nair" }));
    const leadRecord = screen.getByRole("region", { name: "Record Details" });
    fireEvent.click(within(leadRecord).getByRole("button", { name: /Quote/i }));
    fireEvent.click(within(leadRecord).getByRole("button", { name: /New Quote/i }));
    fireEvent.click(within(leadRecord).getByRole("button", { name: /Custom Trip Builder/i }));
    expect(screen.getByLabelText("Trip builder preview")).toBeInTheDocument();
    expect(screen.getByLabelText("Trip pricing summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Back to Record Details/i }));
    fireEvent.click(screen.getByRole("button", { name: "Back to Leads" }));

    // 3. Vendors: Package-style listing (Cards/List), Add, View
    fireEvent.click(within(nav).getByRole("button", { name: "Vendors" }));
    expect(screen.getByLabelText("Vendors summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByText("Island Trails DMC")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));

    fireEvent.click(screen.getByRole("button", { name: /Add Partner DMC/i }));
    const addVendorPage = screen.getByRole("region", { name: /Add International DMC Partner/i });
    expect(within(addVendorPage).getByLabelText("Vendor partner preview")).toBeInTheDocument();
    expect(within(addVendorPage).getByLabelText("Vendor summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Vendors" }));

    // 4. Accounts: Package-style listing (Cards/List), Bank & Transaction forms
    fireEvent.click(within(nav).getByRole("button", { name: "Accounts" }));
    expect(screen.getByLabelText("Accounts summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));
    expect(screen.getByRole("heading", { name: "Cash" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "List view" }));

    fireEvent.click(screen.getByRole("button", { name: /Bank account/i }));
    const addBankPage = screen.getByRole("region", { name: "Add bank account" });
    expect(within(addBankPage).getByLabelText("Account preview")).toBeInTheDocument();
    expect(within(addBankPage).getByLabelText("Account balance summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Accounts" }));

    // 5. Reports: Package-style listing (Cards/List), Create Report, View, Edit, Delete
    fireEvent.click(within(nav).getByRole("button", { name: "Reports" }));
    expect(screen.getByLabelText("Reports summary")).toBeInTheDocument();
    expect(screen.getByText("Bookings & Revenue Summary")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Create Report/i }));
    const addReportPage = screen.getByRole("region", { name: "Create Custom Report" });
    expect(within(addReportPage).getByLabelText("Report preview")).toBeInTheDocument();
    expect(within(addReportPage).getByLabelText("Report live metrics")).toBeInTheDocument();
    fireEvent.change(within(addReportPage).getByLabelText("Report Title"), {
      target: { value: "Bali Q4 Yield Audit" },
    });
    fireEvent.click(within(addReportPage).getByRole("button", { name: /Create Report/i }));
    expect(screen.getByText("Bali Q4 Yield Audit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View report Bali Q4 Yield Audit" }));
    const viewReportPage = screen.getByRole("region", { name: "Record Details" });
    expect(within(viewReportPage).getByLabelText("Report summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Reports" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit report Bali Q4 Yield Audit" }));
    const editReportPage = screen.getByRole("region", { name: /Edit Report/i });
    fireEvent.change(within(editReportPage).getByLabelText("Report Title"), {
      target: { value: "Bali Q4 Final Audit" },
    });
    fireEvent.click(within(editReportPage).getByRole("button", { name: /Save Changes/i }));
    expect(screen.getByText("Bali Q4 Final Audit")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete report Bali Q4 Final Audit" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Bali Q4 Final Audit")).not.toBeInTheDocument();
  }, 45000);
});
