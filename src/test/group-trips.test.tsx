import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createEmptyGroupTripForm, GroupTripFormModal } from "@/components/GroupTripFormModal";
import type { DeskSnapshot } from "@/lib/desk-api";
import {
  buildGroupTripAnnouncement,
  computeGroupTripStats,
  deriveGroupTripStatus,
  exportGroupTripManifestCsv,
} from "@/lib/group-trips";
import type { GroupTrip, TravelPackage } from "@/lib/travel-data";

const makeSnapshot = (): DeskSnapshot => ({
  packages: [
    {
      id: "PK-204",
      country: "Dubai",
      title: "The city, after hours",
      nights: 4,
      days: 5,
      price: 68500,
      bookings: 5,
      status: "Published",
      image: "/dubai.webp",
      inclusions: ["Flights", "4-star stay", "Desert Safari"],
    },
  ],
  vendors: [],
  customers: [],
  leads: [],
  quotes: [],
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

describe("group-trips pure helpers", () => {
  const sampleTrip: GroupTrip = {
    id: "GT-101",
    title: "Dubai Strangers Trip — Dec 27",
    destination: "Dubai",
    departureCity: "Chennai",
    departureDate: "2026-12-27",
    returnDate: "2026-12-31",
    nights: 4,
    days: 5,
    totalSeats: 50,
    minSeats: 15,
    pricePerPerson: 68500,
    tokenAmount: 15000,
    highlights: ["Desert Safari", "Burj Khalifa"],
    status: "Announced",
    createdAt: "02 Dec 2026",
    members: [
      {
        id: "GM-1",
        name: "Karthik",
        phone: "9840111223",
        gender: "Male",
        seats: 1,
        roomPreference: "Twin Sharing",
        totalAmount: 68500,
        paidAmount: 68500,
        status: "Confirmed",
        joinedAt: "02 Dec 2026",
      },
      {
        id: "GM-2",
        name: "Divya & Priya",
        phone: "9840244556",
        gender: "Female",
        seats: 2,
        roomPreference: "Twin Sharing",
        totalAmount: 137000,
        paidAmount: 30000,
        status: "Advance Paid",
        joinedAt: "02 Dec 2026",
      },
      {
        id: "GM-3",
        name: "Waitlist Guest",
        phone: "9840300000",
        seats: 1,
        roomPreference: "Single Supplement",
        totalAmount: 68500,
        paidAmount: 0,
        status: "Waitlist",
        joinedAt: "02 Dec 2026",
      },
    ],
  };

  it("computes seat counts, rooming split, and financials accurately", () => {
    const stats = computeGroupTripStats(sampleTrip);
    expect(stats.filledSeats).toBe(3);
    expect(stats.availableSeats).toBe(47);
    expect(stats.waitlistSeats).toBe(1);
    expect(stats.totalExpectedRevenue).toBe(205500);
    expect(stats.totalCollected).toBe(98500);
    expect(stats.totalPending).toBe(107000);
    expect(stats.roomCounts["Twin Sharing"]).toBe(3);
    expect(stats.genderCounts.Male).toBe(1);
    expect(stats.genderCounts.Female).toBe(2);
    expect(stats.seatsToQuorum).toBe(12);
  });

  it("derives Full status when all seats are filled", () => {
    const smallTrip: GroupTrip = {
      ...sampleTrip,
      totalSeats: 3,
      minSeats: 2,
    };
    expect(deriveGroupTripStatus(smallTrip)).toBe("Full");
  });

  it("builds WhatsApp announcement and CSV manifest", () => {
    const message = buildGroupTripAnnouncement(sampleTrip);
    expect(message).toContain("Dubai Strangers Trip — Dec 27");
    expect(message).toContain("47 of 50 seats left");
    expect(message).toContain("Desert Safari");

    const csv = exportGroupTripManifestCsv(sampleTrip);
    expect(csv).toContain("Member ID,Name,Phone");
    expect(csv).toContain("Karthik");
    expect(csv).toContain("Divya & Priya");
  });
});

describe("Strangers Trips Module UI", () => {
  it("creates a 50-seat Dubai Strangers Trip, joins a member with synced booking & payment, and manages batch", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Group Trips" }));

    expect(screen.getByRole("heading", { name: "Strangers Trips" })).toBeInTheDocument();

    // 1. Announce a new 50-seat Dubai Strangers Trip
    fireEvent.click(screen.getAllByRole("button", { name: /New Strangers Trip/i })[0]!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const tripPage = screen.getByRole("region", { name: "Announce Strangers Trip" });

    fireEvent.change(within(tripPage).getByLabelText("Batch Title"), {
      target: { value: "Dubai Strangers Trip — Dec 27" },
    });
    fireEvent.change(within(tripPage).getByLabelText("Destination"), {
      target: { value: "Dubai" },
    });
    fireEvent.change(within(tripPage).getByLabelText("Departure City"), {
      target: { value: "Chennai" },
    });
    fireEvent.change(within(tripPage).getByLabelText("Departure Date"), {
      target: { value: "2026-12-27" },
    });
    fireEvent.click(within(tripPage).getByRole("button", { name: "50" }));
    fireEvent.change(within(tripPage).getByLabelText(/Price Per Seat/i), {
      target: { value: "68500" },
    });
    fireEvent.change(within(tripPage).getByLabelText(/Token \/ Advance Per Seat/i), {
      target: { value: "15000" },
    });
    fireEvent.click(within(tripPage).getByRole("button", { name: /Announce Strangers Trip/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Dubai Strangers Trip — Dec 27" })).toBeInTheDocument();
    });

    // 2. Join a stranger member with 15,000 advance + synced booking
    fireEvent.click(screen.getByRole("button", { name: /Join Member/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const joinPage = screen.getByRole("region", { name: "Join Strangers Trip" });

    fireEvent.change(within(joinPage).getByLabelText("Traveller Name"), {
      target: { value: "Ananya Rao" },
    });
    fireEvent.change(within(joinPage).getByLabelText(/Phone/i), {
      target: { value: "+91 98400 99887" },
    });
    fireEvent.change(within(joinPage).getByLabelText("City"), {
      target: { value: "Chennai" },
    });
    fireEvent.change(within(joinPage).getByLabelText(/Gender/i), {
      target: { value: "Female" },
    });
    fireEvent.click(within(joinPage).getByRole("button", { name: /Add to Batch/i }));

    await waitFor(() => {
      expect(screen.getByText("Ananya Rao")).toBeInTheDocument();
    });
    expect(screen.getByText("1 / 50")).toBeInTheDocument();

    // 3. Collect remaining payment via linked booking payment page
    fireEvent.click(screen.getByRole("button", { name: "Pay" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const payPage = screen.getByRole("region", { name: /Payment/i });
    expect(within(payPage).getByLabelText(/Amount/i)).toHaveValue(53500);
    fireEvent.click(within(payPage).getByRole("button", { name: /Record/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: /Payment/i })).not.toBeInTheDocument();
    });

    // Status should now be Confirmed and settled
    expect(screen.getByLabelText("Status for Ananya Rao")).toHaveValue("Confirmed");

    // 4. Switch to Rooming & Split and Announce & Share tabs
    fireEvent.click(screen.getByRole("tab", { name: /Rooming & Split/i }));
    expect(screen.getByText("Room Sharing Split (Seats)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Announce & Share/i }));
    const inviteBox = screen.getByLabelText("Announcement invite message") as HTMLTextAreaElement;
    expect(inviteBox.value).toContain("49 of 50 seats left");

    // 5. Verify synced Booking exists in Bookings section
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.getByText("Ananya Rao")).toBeInTheDocument();
  }, 30000);

  it("refills all package details when switching from one linked package to another", () => {
    const samplePackages: TravelPackage[] = [
      {
        id: "PK-101",
        country: "Hogenakkal",
        title: "Hogenakkal Weekend",
        nights: 3,
        days: 3,
        price: 194220,
        bookings: 2,
        status: "Published",
        image: "/hogenakkal.webp",
        departureCity: "Delhi",
        inclusions: ["flight", "room stays"],
      },
      {
        id: "PK-204",
        country: "Dubai",
        title: "The city, after hours",
        nights: 4,
        days: 5,
        price: 68500,
        bookings: 5,
        status: "Published",
        image: "/dubai.webp",
        departureCity: "Chennai",
        inclusions: ["Flights", "4-star stay", "Desert Safari"],
      },
      {
        id: "PK-305",
        country: "Bali",
        title: "Island Escape",
        nights: 5,
        days: 6,
        price: 52000,
        bookings: 1,
        status: "Published",
        image: "/bali.webp",
        inclusions: [],
      },
    ];

    function Wrapper() {
      const [form, setForm] = useState(() => createEmptyGroupTripForm("2026-12-02"));
      return (
        <GroupTripFormModal
          form={form}
          setForm={setForm}
          editingTrip={null}
          packages={samplePackages}
          destinationSuggestions={["Hogenakkal", "Dubai", "Bali"]}
          onSubmit={(e) => e.preventDefault()}
          onCancel={() => {}}
        />
      );
    }

    render(<Wrapper />);

    // Open "+ Package, Highlights & Copy" drawer
    fireEvent.click(screen.getByRole("button", { name: /\+ Package, Highlights & Copy/i }));

    const packageSelect = screen.getByLabelText(/Link Package \(Optional\)/i);

    // Select first package
    fireEvent.change(packageSelect, { target: { value: "PK-101" } });
    expect(screen.getByLabelText("Batch Title")).toHaveValue("Hogenakkal Strangers Trip");
    expect(screen.getByLabelText("Destination")).toHaveValue("Hogenakkal");
    expect(screen.getByLabelText("Departure City")).toHaveValue("Delhi");
    expect(screen.getByLabelText("Nights")).toHaveValue(3);
    expect(screen.getByLabelText("Days")).toHaveValue(3);
    expect(screen.getByLabelText(/Price Per Seat/i)).toHaveValue(194220);
    expect(screen.getByLabelText(/Trip Highlights/i)).toHaveValue("flight, room stays");

    // Switch to second package — all details should update
    fireEvent.change(packageSelect, { target: { value: "PK-204" } });
    expect(screen.getByLabelText("Batch Title")).toHaveValue("Dubai Strangers Trip");
    expect(screen.getByLabelText("Destination")).toHaveValue("Dubai");
    expect(screen.getByLabelText("Departure City")).toHaveValue("Chennai");
    expect(screen.getByLabelText("Nights")).toHaveValue(4);
    expect(screen.getByLabelText("Days")).toHaveValue(5);
    expect(screen.getByLabelText(/Price Per Seat/i)).toHaveValue(68500);
    expect(screen.getByLabelText(/Trip Highlights/i)).toHaveValue(
      "Flights, 4-star stay, Desert Safari",
    );

    // Switch to third package without departureCity/inclusions — old values should clear
    fireEvent.change(packageSelect, { target: { value: "PK-305" } });
    expect(screen.getByLabelText("Batch Title")).toHaveValue("Bali Strangers Trip");
    expect(screen.getByLabelText("Destination")).toHaveValue("Bali");
    expect(screen.getByLabelText("Departure City")).toHaveValue("");
    expect(screen.getByLabelText("Nights")).toHaveValue(5);
    expect(screen.getByLabelText("Days")).toHaveValue(6);
    expect(screen.getByLabelText(/Price Per Seat/i)).toHaveValue(52000);
    expect(screen.getByLabelText(/Trip Highlights/i)).toHaveValue("");
  });
});
