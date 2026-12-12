import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createEmptyGroupTripForm, GroupTripFormModal } from "@/components/GroupTripFormModal";
import type { DeskSnapshot } from "@/lib/desk-api";
import {
  buildGroupLeadSeatAlertUrl,
  buildGroupTripAnnouncement,
  computeGroupTripStats,
  deriveGroupTripStatus,
  exportGroupTripManifestCsv,
  findMatchingGroupLeads,
} from "@/lib/group-trips";
import { isGroupTripLead } from "@/lib/lead-utils";
import type { GroupTrip, Lead, TravelPackage } from "@/lib/travel-data";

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

describe("group trip lead management", () => {
  it("identifies group trip leads and matches open batch or destination inquiries", () => {
    const trip: GroupTrip = {
      id: "GT-201",
      title: "Kashmir Batch 1",
      destination: "Kashmir",
      departureCity: "Chennai",
      departureDate: "2026-12-20",
      nights: 4,
      days: 5,
      totalSeats: 30,
      pricePerPerson: 25000,
      tokenAmount: 5000,
      status: "Announced",
      createdAt: "04 Dec 2026",
      members: [
        {
          id: "GM-0001",
          name: "Already Joined",
          phone: "9840011111",
          seats: 1,
          totalAmount: 25000,
          paidAmount: 5000,
          status: "Advance Paid",
          joinedAt: "04 Dec 2026",
          leadId: "LD-904",
        },
      ],
    };

    const leads: Lead[] = [
      {
        id: "LD-901",
        name: "Anushuya",
        email: "",
        phone: "9840010001",
        destination: "Kashmir",
        tripType: "Group Tour",
        groupTripId: "GT-201",
        roomPreference: "Twin Sharing",
        budget: 50000,
        travellers: 2,
        source: "Instagram",
        status: "New",
        notes: "",
        createdAt: "04 Dec 2026",
        followUp: "05 Dec 2026",
      },
      {
        id: "LD-902",
        name: "Bala",
        email: "",
        phone: "9840010002",
        destination: "Kashmir",
        tripType: "Group Tour",
        budget: 25000,
        travellers: 1,
        source: "WhatsApp",
        status: "Contacted",
        notes: "",
        createdAt: "04 Dec 2026",
        followUp: "05 Dec 2026",
      },
      {
        id: "LD-903",
        name: "Custom Family",
        email: "",
        phone: "9840010003",
        destination: "Kashmir",
        tripType: "Family",
        budget: 120000,
        travellers: 4,
        source: "Website",
        status: "New",
        notes: "",
        createdAt: "04 Dec 2026",
        followUp: "05 Dec 2026",
      },
      {
        id: "LD-904",
        name: "Already Joined",
        email: "",
        phone: "9840011111",
        destination: "Kashmir",
        tripType: "Group Tour",
        groupTripId: "GT-201",
        budget: 25000,
        travellers: 1,
        source: "Website",
        status: "Contacted",
        notes: "",
        createdAt: "04 Dec 2026",
        followUp: "05 Dec 2026",
      },
      {
        id: "LD-905",
        name: "Closed Lead",
        email: "",
        phone: "9840010005",
        destination: "Kashmir",
        tripType: "Group Tour",
        groupTripId: "GT-201",
        budget: 25000,
        travellers: 1,
        source: "Website",
        status: "Lost",
        notes: "",
        createdAt: "04 Dec 2026",
        followUp: "—",
      },
    ];

    expect(isGroupTripLead(leads[0]!)).toBe(true);
    expect(isGroupTripLead(leads[1]!)).toBe(true);
    expect(isGroupTripLead(leads[2]!)).toBe(false);

    const matched = findMatchingGroupLeads(trip, leads);
    expect(matched).toHaveLength(2);
    expect(matched[0]).toMatchObject({ matchKind: "batch", lead: { id: "LD-901" } });
    expect(matched[1]).toMatchObject({ matchKind: "destination", lead: { id: "LD-902" } });

    const alertUrl = buildGroupLeadSeatAlertUrl(leads[0]!, trip);
    expect(alertUrl).toContain("https://wa.me/919840010001?text=");
    expect(decodeURIComponent(alertUrl)).toContain("29 of 30 seats left");
  });

  it("creates a group trip lead from a batch, filters Group Trips in Leads, and joins to batch", async () => {
    const seededSnapshot = makeSnapshot();
    seededSnapshot.groupTrips = [
      {
        id: "GT-726",
        title: "Kashmir batch 1",
        destination: "Kashmir",
        departureCity: "Chennai",
        departureDate: "2026-12-20",
        returnDate: "2026-12-24",
        nights: 4,
        days: 5,
        totalSeats: 30,
        minSeats: 15,
        pricePerPerson: 25000,
        tokenAmount: 5000,
        status: "Announced",
        createdAt: "04 Dec 2026",
        members: [],
      },
    ];
    seededSnapshot.leads = [
      {
        id: "LD-101",
        name: "Private Client",
        email: "private@test.com",
        phone: "+91 98400 99999",
        destination: "Dubai",
        tripType: "Family",
        budget: 200000,
        travellers: 4,
        source: "Website",
        status: "New",
        notes: "Private inquiry",
        createdAt: "04 Dec 2026",
        followUp: "05 Dec 2026",
      },
    ];
    mockFetchDeskSnapshot.mockResolvedValue(seededSnapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Group Trips" }));

    expect(await screen.findByRole("heading", { name: "Kashmir batch 1" })).toBeInTheDocument();

    // Create a Group Lead directly from the batch
    fireEvent.click(screen.getByRole("button", { name: /Group Lead/i }));
    const leadPage = await screen.findByRole("region", { name: "New lead" });

    expect(within(leadPage).getByLabelText("Strangers trip batch")).toHaveValue("GT-726");
    expect(within(leadPage).getByLabelText(/Destination interest/i)).toHaveValue("Kashmir");

    fireEvent.change(within(leadPage).getByLabelText(/Phone/i), {
      target: { value: "+91 98400 55566" },
    });
    fireEvent.change(within(leadPage).getByLabelText("Full name"), {
      target: { value: "Nawas Group Lead" },
    });
    fireEvent.change(within(leadPage).getByLabelText("Seats needed"), {
      target: { value: "2" },
    });
    fireEvent.change(within(leadPage).getByLabelText("Room sharing"), {
      target: { value: "Triple Sharing" },
    });

    expect(within(leadPage).getByLabelText(/Budget \(₹\)/i)).toHaveValue(50000);
    fireEvent.click(within(leadPage).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New lead" })).not.toBeInTheDocument();
    });

    // Batch Inquiries tab now shows 1 matching lead
    const inquiriesTab = await screen.findByRole("tab", { name: /Inquiries \(1\)/i });
    fireEvent.click(inquiriesTab);
    expect(await screen.findByText("Nawas Group Lead")).toBeInTheDocument();
    expect(screen.getByText("Batch Lead")).toBeInTheDocument();

    // Switch to Leads module and filter by Group Trips
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(await screen.findByText("Private Client")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText(
        "Nawas Group Lead",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Quick view options/i }));
    fireEvent.click(screen.getByRole("button", { name: /Group Trips 1/i }));
    expect(screen.queryByText("Private Client")).not.toBeInTheDocument();
    expect(screen.getByText("Nawas Group Lead")).toBeInTheDocument();

    // Join Batch is hidden in Contacted; move lead to Proposal sent first via Quote
    expect(
      screen.queryByRole("button", { name: /Join batch for lead Nawas Group Lead/i }),
    ).not.toBeInTheDocument();

    const contactedCol = screen.getByRole("region", { name: "Contacted column" });
    const groupCard = within(contactedCol).getByText("Nawas Group Lead").closest("article")!;
    const proposalCol = screen.getByRole("region", { name: "Proposal sent column" });
    const dt = {
      data: {} as Record<string, string>,
      setData(key: string, val: string) {
        this.data[key] = val;
      },
      getData(key: string) {
        return this.data[key] ?? "";
      },
      effectAllowed: "move",
    };
    fireEvent.dragStart(groupCard, { dataTransfer: dt });
    fireEvent.dragOver(proposalCol, { dataTransfer: dt });
    fireEvent.drop(proposalCol, { dataTransfer: dt });

    const quoteFormRegion = await screen.findByRole("region", { name: "New Quote" });
    fireEvent.click(within(quoteFormRegion).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });

    // Join Batch is now visible in Proposal sent -> opens Move to Won modal -> Convert to Trip opens pre-filled Book a Trip
    fireEvent.click(screen.getByRole("button", { name: /Join batch for lead Nawas Group Lead/i }));
    const wonDialog = await screen.findByRole("dialog");
    expect(within(wonDialog).getByText(/Book Trip for Nawas Group Lead/i)).toBeInTheDocument();
    fireEvent.click(within(wonDialog).getByRole("button", { name: /Convert to Trip/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    const bookWizard = await screen.findByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(bookWizard).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(bookWizard).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(bookWizard).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Book a Trip" })).not.toBeInTheDocument();
    });

    // Verify Group Trips batch updated with 2 seats & booking synced
    fireEvent.click(within(nav).getByRole("button", { name: "Group Trips" }));
    expect(await screen.findByText("Nawas Group Lead")).toBeInTheDocument();
    expect(screen.getByText("2 / 30")).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.getByText("Nawas Group Lead")).toBeInTheDocument();
  }, 30000);

  it("creates a group batch quote and auto-joins the batch when converted to a booking", async () => {
    const seededSnapshot = makeSnapshot();
    seededSnapshot.groupTrips = [
      {
        id: "GT-726",
        title: "Kashmir batch 1",
        destination: "Kashmir",
        departureCity: "Chennai",
        departureDate: "2026-12-20",
        returnDate: "2026-12-24",
        nights: 4,
        days: 5,
        totalSeats: 30,
        minSeats: 15,
        pricePerPerson: 25000,
        tokenAmount: 5000,
        status: "Announced",
        createdAt: "04 Dec 2026",
        members: [],
      },
    ];
    mockFetchDeskSnapshot.mockResolvedValue(seededSnapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));

    fireEvent.click(await screen.findByRole("button", { name: /New Quote/i }));
    const quoteRegion = await screen.findByRole("region", { name: "New Quote" });

    // Switch to Group Batch mode and select GT-726
    fireEvent.click(within(quoteRegion).getByRole("button", { name: /Group Batch/i }));
    expect(within(quoteRegion).getByDisplayValue("Kashmir batch 1")).toBeInTheDocument();

    fireEvent.change(within(quoteRegion).getByPlaceholderText(/Search or select client/i), {
      target: { value: "Ramesh Batch Client" },
    });
    fireEvent.change(within(quoteRegion).getByLabelText("Seats"), {
      target: { value: "3" },
    });
    fireEvent.change(within(quoteRegion).getByLabelText("Room Sharing"), {
      target: { value: "Triple Sharing" },
    });

    expect(within(quoteRegion).getByLabelText(/Selling Price \(₹\)/i)).toHaveValue(75000);
    expect(within(quoteRegion).getByLabelText(/Token Deposit \(₹\)/i)).toHaveValue(15000);

    fireEvent.click(within(quoteRegion).getByRole("button", { name: /Send Quote/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });

    expect(await screen.findByText("Ramesh Batch Client")).toBeInTheDocument();
    expect(screen.getByText(/Group Trip · GT-726/i)).toBeInTheDocument();
    expect(screen.getByText("Triple Sharing")).toBeInTheDocument();

    // Convert quote opens pre-filled Booking form -> Confirm Booking auto-joins GT-726
    fireEvent.click(screen.getByRole("button", { name: /Convert to Trip/i }));
    const rameshBook = await screen.findByRole("region", { name: "Book a Trip" });
    fireEvent.change(within(rameshBook).getByLabelText("Phone"), {
      target: { value: "+91 98400 72600" },
    });
    fireEvent.click(within(rameshBook).getByRole("button", { name: /Next/i }));
    expect(within(rameshBook).getByLabelText("Destination")).toHaveValue("Kashmir");
    expect(within(rameshBook).getByLabelText(/Total trip price/i)).toHaveValue(75000);
    fireEvent.click(within(rameshBook).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(rameshBook).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Book a Trip" })).not.toBeInTheDocument();
    });

    fireEvent.click(within(nav).getByRole("button", { name: "Group Trips" }));
    expect(await screen.findByText("Ramesh Batch Client")).toBeInTheDocument();
    expect(screen.getByText("3 / 30")).toBeInTheDocument();
  }, 30000);

  it("reverts a group trip lead from Proposal sent to Contacted when its quote is deleted, and syncs Won reversal", async () => {
    const seededSnapshot = makeSnapshot();
    seededSnapshot.groupTrips = [
      {
        id: "GT-726",
        title: "Kashmir batch 1",
        destination: "Kashmir",
        departureCity: "Chennai",
        departureDate: "2026-12-20",
        returnDate: "2026-12-24",
        nights: 4,
        days: 5,
        totalSeats: 30,
        minSeats: 15,
        pricePerPerson: 25000,
        tokenAmount: 5000,
        status: "Announced",
        createdAt: "04 Dec 2026",
        members: [],
      },
    ];
    seededSnapshot.leads = [
      {
        id: "LD-701",
        name: "Anitha Group Lead",
        email: "anitha@test.com",
        phone: "+91 98400 77788",
        destination: "Kashmir",
        tripType: "Group Tour",
        groupTripId: "GT-726",
        roomPreference: "Twin Sharing",
        budget: 50000,
        travellers: 2,
        source: "Instagram",
        status: "Proposal sent",
        notes: "Group batch quote sent",
        createdAt: "04 Dec 2026",
        followUp: "—",
        quoteId: "QT-701",
      },
    ];
    seededSnapshot.quotes = [
      {
        id: "QT-701",
        leadId: "LD-701",
        customerName: "Anitha Group Lead",
        email: "anitha@test.com",
        phone: "+91 98400 77788",
        destination: "Kashmir",
        travellers: 2,
        travelDate: "20 Dec 2026",
        tripTitle: "Kashmir batch 1",
        sellingPrice: 50000,
        costTotal: 40000,
        status: "Sent",
        notes: "Batch quote",
        createdAt: "04 Dec 2026",
        groupTripId: "GT-726",
        roomPreference: "Twin Sharing",
        pricePerPerson: 25000,
        tokenAmount: 10000,
      },
    ];
    mockFetchDeskSnapshot.mockResolvedValue(seededSnapshot);

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // Confirm lead starts in Proposal sent
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Anitha Group Lead",
      ),
    ).toBeInTheDocument();

    // Delete QT-701 in Quotes -> lead must automatically revert to Contacted
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete quote QT-701" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));

    await waitFor(() => {
      expect(screen.queryByText("QT-701")).not.toBeInTheDocument();
    });

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText(
        "Anitha Group Lead",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).queryByText(
        "Anitha Group Lead",
      ),
    ).not.toBeInTheDocument();

    // Re-quote directly from Group Trips -> Inquiries -> moves lead back to Proposal sent
    fireEvent.click(within(nav).getByRole("button", { name: "Group Trips" }));
    fireEvent.click(await screen.findByRole("tab", { name: /Inquiries \(1\)/i }));
    const inquiryRow = (await screen.findByText("Anitha Group Lead")).closest("tr");
    expect(inquiryRow).not.toBeNull();
    fireEvent.click(within(inquiryRow!).getByRole("button", { name: /^Quote$/i }));

    const quoteRegion = await screen.findByRole("region", { name: "New Quote" });
    fireEvent.click(within(quoteRegion).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Anitha Group Lead",
      ),
    ).toBeInTheDocument();

    // Convert quote -> opens pre-filled Book a Trip form -> Confirm Booking joins batch -> delete booking -> reverts to Proposal sent & clears batch member
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    fireEvent.click(screen.getByRole("button", { name: /Convert to Trip/i }));
    const anithaBook = await screen.findByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(anithaBook).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(anithaBook).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(anithaBook).getByRole("button", { name: /Confirm Booking/i }));

    const bookingDeleteBtn = await screen.findByRole("button", { name: /Delete booking SH-/i });
    fireEvent.click(bookingDeleteBtn);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Anitha Group Lead",
      ),
    ).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Group Trips" }));
    expect(screen.getByText("0 / 30")).toBeInTheDocument();
  }, 35000);
});
