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

  it("shows Trip Builder listing page first with View, Edit, Delete and opens form on Build Trip", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Trip Builder" }));

    // Listing page renders with summary KPIs, all trips, and View/Edit/Delete buttons
    const summaryStrip = screen.getByLabelText("Trip builder summary");
    expect(within(summaryStrip).getByText("Total Trips")).toBeInTheDocument();
    expect(within(summaryStrip).getByText("Total Value")).toBeInTheDocument();

    expect(screen.getByText("Bali Honeymoon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View trip Bali Honeymoon" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit trip Bali Honeymoon" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete trip Bali Honeymoon" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Sell price")).not.toBeInTheDocument();

    // Switch to List view and back to Cards view
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByText("Bali Honeymoon")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));

    // View trip opens Record Details and Back returns to listing
    fireEvent.click(screen.getByRole("button", { name: "View trip Bali Honeymoon" }));
    expect(
      within(screen.getByRole("region", { name: "Record Details" })).getByText("QT-101"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Trip Builder" }));
    expect(screen.getByText("Bali Honeymoon")).toBeInTheDocument();

    // Build Trip opens the Trip Builder form; Back returns to listing
    fireEvent.click(screen.getByRole("button", { name: /Build Trip/i }));
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Maldives Escape" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Karthik" } });
    fireEvent.change(screen.getByLabelText("Destination"), { target: { value: "Maldives" } });
    fireEvent.change(screen.getByLabelText(/Sell price/i), { target: { value: "195000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));

    fireEvent.click(screen.getByRole("button", { name: "Back to Trip Builder" }));
    expect(screen.getByText("Maldives Escape")).toBeInTheDocument();

    // Edit opens the Trip Builder form prefilled with that trip
    fireEvent.click(screen.getByRole("button", { name: "Edit trip Maldives Escape" }));
    expect(screen.getByLabelText("Title")).toHaveValue("Maldives Escape");
    fireEvent.click(screen.getByRole("button", { name: "Back to Trip Builder" }));

    // Delete removes the trip from the listing
    fireEvent.click(screen.getByRole("button", { name: "Delete trip Maldives Escape" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("Maldives Escape")).not.toBeInTheDocument();
  }, 15000);

  it("applies the Packages listing, add, edit, and view theme across Trip Builder, Places, Vendors, Accounts, and Reports", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Trip Builder Add form uses Package-style summary banner & pricing summary
    fireEvent.click(within(nav).getByRole("button", { name: "Trip Builder" }));
    fireEvent.click(screen.getByRole("button", { name: /Build Trip/i }));
    expect(screen.getByLabelText("Trip builder preview")).toBeInTheDocument();
    expect(screen.getByLabelText("Trip pricing summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Trip Builder" }));

    // 2. Places: Package-style listing (Cards/List), Add Place, View, Edit
    fireEvent.click(within(nav).getByRole("button", { name: "Places" }));
    expect(screen.getByLabelText("Database destination summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByText("Ubud")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cards view" }));

    fireEvent.click(screen.getByRole("button", { name: /Add Place/i }));
    const addPlacePage = screen.getByRole("region", { name: "Add New Place" });
    expect(within(addPlacePage).getByLabelText("Destination preview")).toBeInTheDocument();
    fireEvent.change(within(addPlacePage).getByLabelText("Country / Destination"), {
      target: { value: "Switzerland" },
    });
    fireEvent.change(within(addPlacePage).getByLabelText("Primary City"), {
      target: { value: "Interlaken" },
    });
    fireEvent.change(within(addPlacePage).getByLabelText("Starting Rate (₹)"), {
      target: { value: "145000" },
    });
    fireEvent.click(within(addPlacePage).getByRole("button", { name: /Create Place/i }));
    expect(screen.getByText("Interlaken")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View destination Interlaken" }));
    const viewPlacePage = screen.getByRole("region", { name: "Record Details" });
    expect(within(viewPlacePage).getByLabelText("Destination summary")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to Places" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit destination Interlaken" }));
    const editPlacePage = screen.getByRole("region", { name: /Edit Destination/i });
    expect(within(editPlacePage).getByLabelText("Featured Program Title")).toBeInTheDocument();
    expect(within(editPlacePage).getByLabelText("Typical Nights")).toBeInTheDocument();
    expect(within(editPlacePage).getByLabelText("Starting Rate (₹)")).toHaveValue(145000);
    expect(within(editPlacePage).getByLabelText("Destination Notes")).toBeInTheDocument();
    fireEvent.change(within(editPlacePage).getByLabelText("Starting Rate (₹)"), {
      target: { value: "152000" },
    });
    fireEvent.click(within(editPlacePage).getByRole("button", { name: /Save Destination/i }));
    expect(screen.getByText("₹1,52,000")).toBeInTheDocument();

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
