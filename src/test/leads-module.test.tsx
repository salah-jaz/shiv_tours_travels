import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskSnapshot } from "@/lib/desk-api";
import { QUOTE_BROCHURE_IMAGES } from "@/lib/quote-print";
import { PublicQuoteView } from "@/components/PublicQuoteView";
import {
  addDaysToIsoDate,
  encodeQuoteSharePayload,
  exportLeadsCsv,
  getLeadCallbackInfo,
  getPipelineColumn,
  matchesCallbackRange,
  parseImportedLeadsCsv,
  sortLeadsForCallbacks,
} from "@/lib/lead-utils";
import type { Lead } from "@/lib/travel-data";

function formatDeskLabel(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const YESTERDAY_LABEL = formatDeskLabel(addDaysToIsoDate(TODAY_ISO, -1));
const TODAY_LABEL = formatDeskLabel(TODAY_ISO);
const IN_THREE_DAYS_LABEL = formatDeskLabel(addDaysToIsoDate(TODAY_ISO, 3));

const makeSnapshot = (): DeskSnapshot => ({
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
      id: "CU-201",
      name: "Ravi Shankar",
      initials: "RS",
      email: "ravi@example.com",
      phone: "+91 98400 77777",
      city: "Chennai",
      trips: 1,
      spent: 95000,
      nextTrip: "Bali",
    },
  ],
  leads: [
    {
      id: "LD-201",
      name: "Arjun Kapoor",
      email: "arjun@example.com",
      phone: "+91 98400 10001",
      destination: "Bali",
      nights: 5,
      budget: 130000,
      travellers: 2,
      source: "Instagram",
      priority: "Hot",
      assignedTo: "Irfan",
      status: "New",
      notes: "Honeymoon villa inquiry",
      createdAt: YESTERDAY_LABEL,
      followUp: TODAY_LABEL,
      followUpTime: "11:00",
      followUpType: "Call",
    },
    {
      id: "LD-202",
      name: "Meena Sundaram",
      email: "meena@example.com",
      phone: "+91 98400 10002",
      destination: "Dubai",
      nights: 4,
      budget: 185000,
      travellers: 4,
      source: "Referral",
      priority: "Warm",
      assignedTo: "Mohammed",
      status: "Qualified",
      notes: "Family desert safari",
      createdAt: YESTERDAY_LABEL,
      followUp: YESTERDAY_LABEL,
      followUpTime: "15:00",
      followUpType: "WhatsApp",
      followUps: [
        {
          id: "FU-1",
          date: `${YESTERDAY_LABEL} · 11:00 AM`,
          channel: "Call",
          outcome: "Interested",
          note: "Shared initial Dubai quote",
        },
      ],
    },
    {
      id: "LD-203",
      name: "Harish Menon",
      email: "harish@example.com",
      phone: "+91 98400 10003",
      destination: "Singapore",
      nights: 3,
      budget: 150000,
      travellers: 2,
      source: "Walk-in",
      priority: "Warm",
      assignedTo: "Irfan",
      status: "Won",
      notes: "Confirmed trip",
      createdAt: YESTERDAY_LABEL,
      followUp: "—",
      bookingId: "SH-9001",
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
      createdAt: TODAY_LABEL,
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

describe("lead-utils pipeline & callback helpers", () => {
  it("maps statuses to 5 pipeline columns", () => {
    expect(getPipelineColumn("New")).toBe("New");
    expect(getPipelineColumn("Contacted")).toBe("Contacted");
    expect(getPipelineColumn("Qualified")).toBe("Proposal sent");
    expect(getPipelineColumn("Proposal sent")).toBe("Proposal sent");
    expect(getPipelineColumn("Won")).toBe("Won");
    expect(getPipelineColumn("Lost")).toBe("Lost");
  });

  it("classifies overdue, due today, upcoming, and sorts callbacks by urgency", () => {
    const ref = new Date(`${TODAY_ISO}T12:00:00`);
    const base: Omit<Lead, "id" | "name" | "followUp" | "status"> = {
      email: "",
      phone: "999",
      destination: "Bali",
      budget: 50000,
      travellers: 2,
      source: "Website",
      notes: "",
      createdAt: TODAY_LABEL,
    };

    const overdue: Lead = {
      ...base,
      id: "LD-1",
      name: "Overdue",
      status: "New",
      followUp: YESTERDAY_LABEL,
    };
    const today: Lead = {
      ...base,
      id: "LD-2",
      name: "Today",
      status: "Contacted",
      followUp: TODAY_LABEL,
    };
    const soon: Lead = {
      ...base,
      id: "LD-3",
      name: "Soon",
      status: "Qualified",
      followUp: IN_THREE_DAYS_LABEL,
    };
    const unsched: Lead = { ...base, id: "LD-4", name: "Unsched", status: "New", followUp: "—" };
    const won: Lead = { ...base, id: "LD-5", name: "Won", status: "Won", followUp: TODAY_LABEL };

    expect(getLeadCallbackInfo(overdue, ref).isOverdue).toBe(true);
    expect(getLeadCallbackInfo(today, ref).isToday).toBe(true);
    expect(getLeadCallbackInfo(soon, ref).isThisWeek).toBe(true);
    expect(getLeadCallbackInfo(unsched, ref).isUnscheduled).toBe(true);
    expect(getLeadCallbackInfo(won, ref).isOpen).toBe(false);

    expect(matchesCallbackRange(overdue, "overdue", ref)).toBe(true);
    expect(matchesCallbackRange(today, "today", ref)).toBe(true);
    expect(matchesCallbackRange(soon, "this_week", ref)).toBe(true);
    expect(matchesCallbackRange(unsched, "all_open", ref)).toBe(true);
    expect(matchesCallbackRange(won, "all_open", ref)).toBe(false);

    const sorted = sortLeadsForCallbacks([unsched, soon, today, overdue], ref);
    expect(sorted.map((item) => item.id)).toEqual(["LD-1", "LD-2", "LD-3", "LD-4"]);
  });

  it("parses and exports CSV leads cleanly", () => {
    const csv = `Name,Phone,Destination,Budget,Travellers,Source,Owner,FollowUp,Notes\nKarthik,+91 98000 11111,Dubai,120000,2,Instagram,Irfan,${TODAY_LABEL},Desert safari`;
    const parsed = parseImportedLeadsCsv({
      rawText: csv,
      existingIds: ["LD-201"],
      createdAtLabel: TODAY_LABEL,
      defaultFollowUpLabel: TODAY_LABEL,
    });
    expect(parsed.skipped).toBe(0);
    expect(parsed.leads).toHaveLength(1);
    expect(parsed.leads[0]?.name).toBe("Karthik");
    expect(parsed.leads[0]?.destination).toBe("Dubai");
    expect(parsed.leads[0]?.assignedTo).toBe("Irfan");

    const exported = exportLeadsCsv(parsed.leads);
    expect(exported).toContain("Karthik");
    expect(exported).toContain("Dubai");
  });
});

describe("Leads Pipeline & Callbacks Workflow", () => {
  it("renders 5-column Kanban pipeline, switches to Callbacks reminders, and converts lead to Won booking", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // 5-column Kanban board: New, Contacted, Proposal sent, Won, Lost
    const newCol = screen.getByRole("region", { name: "New column" });
    const contactedCol = screen.getByRole("region", { name: "Contacted column" });
    const proposalSentCol = screen.getByRole("region", { name: "Proposal sent column" });
    const wonCol = screen.getByRole("region", { name: "Won column" });
    const lostCol = screen.getByRole("region", { name: "Lost column" });

    expect(within(newCol).getByText("Arjun Kapoor")).toBeInTheDocument();
    expect(within(contactedCol).getByText("Drop inquiries here")).toBeInTheDocument();
    expect(within(proposalSentCol).getByText("Meena Sundaram")).toBeInTheDocument();
    expect(within(wonCol).getByText("Harish Menon")).toBeInTheDocument();
    expect(within(lostCol).getByText("Drop inquiries here")).toBeInTheDocument();

    // Top reminder banner is removed so pipeline cards remain immediately visible; Callbacks tab still surfaces the due count badge
    expect(screen.queryByText(/follow-up reminders? due/i)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("tab", { name: /Callbacks/i })).getByText("2"),
    ).toBeInTheDocument();

    // Log 1 follow-up on Arjun Kapoor (New) -> automatically moves to Contacted (not Proposal sent)
    fireEvent.click(screen.getByRole("button", { name: "Follow up lead Arjun Kapoor" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const followUpPage = screen.getByRole("region", { name: "Follow-up & Activity Log" });
    expect(
      within(followUpPage).queryByRole("button", { name: /Log & Book Trip/i }),
    ).not.toBeInTheDocument();
    expect(within(followUpPage).getByLabelText("Update lead stage")).toHaveValue("Contacted");
    fireEvent.change(within(followUpPage).getByLabelText("Outcome"), {
      target: { value: "Quote Shared" },
    });
    expect(within(followUpPage).getByLabelText("Update lead stage")).toHaveValue("Contacted");
    fireEvent.change(within(followUpPage).getByLabelText("Discussion summary"), {
      target: { value: "Sent Bali 5N villa quote on WhatsApp" },
    });
    fireEvent.click(within(followUpPage).getByRole("button", { name: /Log Follow-up/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Follow-up & Activity Log" }),
      ).not.toBeInTheDocument();
    });
    const updatedNewCol = screen.getByRole("region", { name: "New column" });
    const updatedContactedCol = screen.getByRole("region", { name: "Contacted column" });
    const updatedProposalSentCol = screen.getByRole("region", { name: "Proposal sent column" });
    expect(within(updatedNewCol).queryByText("Arjun Kapoor")).not.toBeInTheDocument();
    expect(within(updatedContactedCol).getByText("Arjun Kapoor")).toBeInTheDocument();
    expect(within(updatedProposalSentCol).queryByText("Arjun Kapoor")).not.toBeInTheDocument();

    // Switch to Callbacks tab (Reference Image 2)
    fireEvent.click(screen.getByRole("tab", { name: /Callbacks/i }));
    expect(screen.getByText("Callbacks & follow-ups")).toBeInTheDocument();

    // How-to banner toggles open
    fireEvent.click(screen.getByRole("button", { name: /How to schedule new callbacks/i }));
    expect(screen.getByText(/Capture a lead with/i)).toBeInTheDocument();

    // Overdue tab shows Meena Sundaram
    fireEvent.click(screen.getByRole("tab", { name: /Overdue/i }));
    expect(screen.getByText("Meena Sundaram")).toBeInTheDocument();

    // Confirm Meena Sundaram -> opens Move to Won modal -> create quote -> Convert to Trip opens pre-filled Book a Trip
    fireEvent.click(screen.getByRole("button", { name: "Confirm and book lead Meena Sundaram" }));
    const wonModal = screen.getByRole("dialog");
    expect(within(wonModal).getByText(/Book Trip for Meena Sundaram/i)).toBeInTheDocument();
    fireEvent.change(within(wonModal).getByLabelText("Selling Price (₹)"), {
      target: { value: "180000" },
    });
    fireEvent.click(within(wonModal).getByRole("button", { name: /Send Quote/i }));
    fireEvent.click(within(wonModal).getByRole("button", { name: /Convert to Trip/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    const wizardPage = screen.getByRole("region", { name: "Book a Trip" });
    expect(within(wizardPage).getByRole("heading", { name: "Book a Trip" })).toBeInTheDocument();
    fireEvent.click(within(wizardPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(wizardPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(wizardPage).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Book a Trip" })).not.toBeInTheDocument();
    });

    // Navigate back to Leads and verify Meena Sundaram is now in Won column (no duplicate)
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    const updatedWonCol = screen.getByRole("region", { name: "Won column" });
    expect(within(updatedWonCol).getByText("Meena Sundaram")).toBeInTheDocument();
    expect(screen.getAllByText("Meena Sundaram")).toHaveLength(1);
  }, 35000);

  it("supports importing CSV leads via the Import page", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    fireEvent.click(screen.getByRole("button", { name: /Import/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const importPage = screen.getByRole("region", { name: "Import or Export Leads" });
    fireEvent.click(within(importPage).getByRole("button", { name: /Load sample rows/i }));
    fireEvent.click(within(importPage).getByRole("button", { name: /Import 2 Leads/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Import or Export Leads" }),
      ).not.toBeInTheDocument();
    });

    const newCol = screen.getByRole("region", { name: "New column" });
    expect(within(newCol).getByText("Rohan Verma")).toBeInTheDocument();
    expect(within(newCol).getByText("Meera Krishnan")).toBeInTheDocument();
  }, 25000);

  it("enforces lead lifecycle rules: New -> Contacted, Proposal sent (quote), Proposal sent -> Won (auto booking), Lost reversal, and Lost -> Proposal sent -> Won", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    const dragCardToColumn = (cardText: string, sourceColName: string, targetColName: string) => {
      const sourceCol = screen.getByRole("region", { name: sourceColName });
      const card = within(sourceCol).getByText(cardText).closest("article");
      expect(card).not.toBeNull();
      const targetCol = screen.getByRole("region", { name: targetColName });
      const dataTransfer = {
        data: {} as Record<string, string>,
        setData(key: string, val: string) {
          this.data[key] = val;
        },
        getData(key: string) {
          return this.data[key] ?? "";
        },
        effectAllowed: "move",
      };
      fireEvent.dragStart(card!, { dataTransfer });
      fireEvent.dragOver(targetCol, { dataTransfer });
      fireEvent.drop(targetCol, { dataTransfer });
    };

    // 1. Create a new lead with only Name & Phone -> starts in New column (Confirm hidden in New)
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const leadFormPage = screen.getByRole("region", { name: "New lead" });
    expect(within(leadFormPage).getByLabelText("Destination interest")).not.toBeRequired();
    fireEvent.change(within(leadFormPage).getByLabelText("Full name"), {
      target: { value: "Kaja Moideen" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Phone"), {
      target: { value: "+91 89562 35698" },
    });
    fireEvent.click(within(leadFormPage).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New lead" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Confirm and book lead Kaja Moideen" }),
    ).not.toBeInTheDocument();

    // 2. New -> Won directly must be blocked
    dragCardToColumn("Kaja Moideen", "New column", "Won column");
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // 3. Entering other details on New lead automatically moves it to Contacted (Confirm still hidden in Contacted)
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Kaja Moideen" }));
    const editNewLead = screen.getByRole("region", { name: /Edit Lead · Kaja Moideen/i });
    fireEvent.change(within(editNewLead).getByLabelText("Destination interest"), {
      target: { value: "Maldives" },
    });
    fireEvent.change(within(editNewLead).getByLabelText("Budget (₹)"), {
      target: { value: "75000" },
    });
    expect(
      within(within(editNewLead).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Contacted" },
      ),
    ).toHaveAttribute("data-active", "true");
    fireEvent.click(within(editNewLead).getByRole("button", { name: /Update Lead/i }));
    expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Confirm and book lead Kaja Moideen" }),
    ).not.toBeInTheDocument();

    // 4. Contacted -> Won directly must be blocked
    dragCardToColumn("Kaja Moideen", "Contacted column", "Won column");
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // 5. Contacted -> Proposal sent opens quotation form; canceling keeps it in Contacted
    dragCardToColumn("Kaja Moideen", "Contacted column", "Proposal sent column");
    const canceledQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(canceledQuotePage).getByLabelText("Client Name")).toHaveValue("Kaja Moideen");
    expect(within(canceledQuotePage).getByLabelText("Destination")).toHaveValue("Maldives");
    fireEvent.click(within(canceledQuotePage).getByRole("button", { name: "Cancel" }));
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    // 6. Contacted -> Proposal sent: create quotation -> lead lands in Proposal sent
    dragCardToColumn("Kaja Moideen", "Contacted column", "Proposal sent column");
    const quotePage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.change(within(quotePage).getByLabelText("Selling Price (₹)"), {
      target: { value: "95000" },
    });
    fireEvent.click(within(quotePage).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Kaja Moideen",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Confirm and book lead Kaja Moideen" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // Verify quotation exists in Quotes module
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.getByText("Kaja Moideen")).toBeInTheDocument();

    // 7. Proposal sent -> Won with 0 bookings opens popup showing quotations (instead of error toast)
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    dragCardToColumn("Kaja Moideen", "Proposal sent column", "Won column");
    expect(screen.queryByText(/0 bookings found/i)).not.toBeInTheDocument();
    const wonPopup1 = screen.getByRole("dialog");
    expect(within(wonPopup1).getByText(/Book Trip for Kaja Moideen/i)).toBeInTheDocument();
    expect(within(wonPopup1).getByRole("button", { name: /Convert to Trip/i })).toBeInTheDocument();
    expect(within(wonPopup1).getByRole("tab", { name: /New Quote/i })).toBeInTheDocument();
    expect(within(wonPopup1).queryByRole("tab", { name: /Create Custom Trip/i })).not.toBeInTheDocument();
    fireEvent.click(within(wonPopup1).getByRole("button", { name: "Cancel" }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Kaja Moideen",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // Edit Lead -> selecting Won and clicking Update Lead opens the popup; converting moves lead to Won
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Kaja Moideen" }));
    const editProposalLead = screen.getByRole("region", { name: /Edit Lead · Kaja Moideen/i });
    fireEvent.click(
      within(within(editProposalLead).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Won" },
      ),
    );
    expect(
      within(editProposalLead).getByText(
        /0 bookings linked — saving opens a popup to convert a quotation or create a new quote before moving to Won/i,
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(editProposalLead).getByRole("button", { name: /Update Lead/i }));
    expect(screen.queryByRole("region", { name: /Edit Lead · Kaja Moideen/i })).not.toBeInTheDocument();

    // 7b. Convert quotation inside the Won popup -> opens pre-filled Book a Trip form (never auto-creates booking)
    const wonPopup2 = screen.getByRole("dialog");
    expect(within(wonPopup2).getByText(/Book Trip for Kaja Moideen/i)).toBeInTheDocument();
    fireEvent.click(within(wonPopup2).getByRole("button", { name: /Convert to Trip/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const kajaBookPage1 = screen.getByRole("region", { name: "Book a Trip" });
    expect(within(kajaBookPage1).getAllByText(/Kaja Moideen/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(within(kajaBookPage1).getByRole("button", { name: /Next/i }));
    expect(within(kajaBookPage1).getByLabelText("Destination")).toHaveValue("Maldives");
    expect(within(kajaBookPage1).getByLabelText(/Total trip price/i)).toHaveValue(95000);
    fireEvent.click(within(kajaBookPage1).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(kajaBookPage1).getByRole("button", { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Book a Trip" })).not.toBeInTheDocument();
    });
    expect(screen.getByText("Kaja Moideen")).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    const wonCol = screen.getByRole("region", { name: "Won column" });
    expect(within(wonCol).getByText("Kaja Moideen")).toBeInTheDocument();
    const wonCard = within(wonCol).getByText("Kaja Moideen").closest("article");
    expect(wonCard).toHaveTextContent(/Booked · SH-\d+/);

    // 8. Won -> Lost shows confirmation; Cancel keeps lead in Won; Confirm deletes quotation AND booking
    dragCardToColumn("Kaja Moideen", "Won column", "Lost column");
    const wonToLostCancelDialog = screen.getByRole("dialog");
    expect(within(wonToLostCancelDialog).getByText(/Move Won lead to Lost\?/i)).toBeInTheDocument();
    expect(within(wonToLostCancelDialog).getByText(/will be deleted/i)).toBeInTheDocument();
    fireEvent.click(within(wonToLostCancelDialog).getByRole("button", { name: "Cancel" }));
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    dragCardToColumn("Kaja Moideen", "Won column", "Lost column");
    const wonToLostConfirmDialog = screen.getByRole("dialog");
    fireEvent.click(within(wonToLostConfirmDialog).getByRole("button", { name: /Confirm & Delete/i }));
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.queryByText("Kaja Moideen")).not.toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.queryByText("Kaja Moideen")).not.toBeInTheDocument();

    // 9. Lost -> Won directly is NOT allowed
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    dragCardToColumn("Kaja Moideen", "Lost column", "Won column");
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // 10. Lost -> New -> Proposal sent opens quote form, creates quote -> moves to Proposal sent
    dragCardToColumn("Kaja Moideen", "Lost column", "New column");
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    dragCardToColumn("Kaja Moideen", "New column", "Proposal sent column");
    const reopenQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(reopenQuotePage).getByLabelText("Client Name")).toHaveValue("Kaja Moideen");
    fireEvent.click(within(reopenQuotePage).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Kaja Moideen",
      ),
    ).toBeInTheDocument();

    // 11. Proposal sent -> Lost deletes quote
    dragCardToColumn("Kaja Moideen", "Proposal sent column", "Lost column");
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.queryByText("Kaja Moideen")).not.toBeInTheDocument();

    // 12. Reopen Lost -> Proposal sent (create quote) -> Convert to Trip opens pre-filled Booking form -> Confirm Booking -> Won
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "Quote and reopen lead Kaja Moideen" }));
    const secondQuotePage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.click(within(secondQuotePage).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    const reopenedQuoteRow = screen.getByText("Kaja Moideen").closest("tr");
    expect(reopenedQuoteRow).not.toBeNull();
    fireEvent.click(within(reopenedQuoteRow!).getByRole("button", { name: /Convert to Trip/i }));
    const kajaBookPage2 = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(kajaBookPage2).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(kajaBookPage2).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(kajaBookPage2).getByRole("button", { name: /Confirm Booking/i }));
    expect(screen.getByText("Kaja Moideen")).toBeInTheDocument();
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
  }, 60000);

  it("allows moving Proposal sent -> Won via Kanban drag and Edit Lead when a booking already exists, and prints quotes in Quotes module", async () => {
    const printSpy = vi.fn();
    Object.defineProperty(window, "print", {
      value: printSpy,
      writable: true,
      configurable: true,
    });

    const baseSnapshot = makeSnapshot();
    mockFetchDeskSnapshot.mockResolvedValueOnce({
      ...baseSnapshot,
      leads: [
        ...baseSnapshot.leads,
        {
          id: "LD-204",
          name: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 10004",
          destination: "Dubai",
          nights: 5,
          budget: 195200,
          travellers: 2,
          source: "Website",
          priority: "Warm",
          status: "Proposal sent",
          notes: "Dubai holiday",
          createdAt: YESTERDAY_LABEL,
          followUp: TODAY_LABEL,
          quoteId: "QT-772",
        },
        {
          id: "LD-205",
          name: "Sneha Rao",
          email: "sneha@example.com",
          phone: "+91 98400 10005",
          destination: "Bali",
          nights: 4,
          budget: 140000,
          travellers: 2,
          source: "Website",
          priority: "Hot",
          status: "Proposal sent",
          notes: "Has pre-created booking",
          createdAt: YESTERDAY_LABEL,
          followUp: TODAY_LABEL,
          quoteId: "QT-889",
          bookingId: "SH-8889",
        },
      ],
      quotes: [
        {
          id: "QT-772",
          leadId: "LD-204",
          customerName: "Mohamed Irfan",
          email: "irfan@example.com",
          phone: "+91 98400 10004",
          destination: "Dubai",
          travellers: 2,
          travelDate: TODAY_LABEL,
          tripTitle: "Dubai 5 Days Package",
          sellingPrice: 195200,
          costTotal: 155200,
          status: "Sent",
          notes: "Includes Desert Safari",
          createdAt: YESTERDAY_LABEL,
        },
        {
          id: "QT-888",
          leadId: "LD-202",
          customerName: "Meena Sundaram",
          email: "meena@example.com",
          phone: "+91 98400 10002",
          destination: "Dubai",
          travellers: 4,
          travelDate: TODAY_LABEL,
          tripTitle: "Dubai Family Escape",
          sellingPrice: 185000,
          costTotal: 150000,
          status: "Accepted",
          notes: "",
          createdAt: YESTERDAY_LABEL,
          bookingId: "SH-8888",
        },
        {
          id: "QT-889",
          leadId: "LD-205",
          customerName: "Sneha Rao",
          email: "sneha@example.com",
          phone: "+91 98400 10005",
          destination: "Bali",
          travellers: 2,
          travelDate: TODAY_LABEL,
          tripTitle: "Bali Escape",
          sellingPrice: 140000,
          costTotal: 110000,
          status: "Accepted",
          notes: "",
          createdAt: YESTERDAY_LABEL,
          bookingId: "SH-8889",
        },
      ],
      bookings: [
        {
          id: "SH-8888",
          customer: "Meena Sundaram",
          initials: "MS",
          destination: "Dubai",
          travelDate: TODAY_LABEL,
          travellers: 4,
          amount: 185000,
          paid: 50000,
          status: "Confirmed",
          leadId: "LD-202",
          quoteId: "QT-888",
        },
        {
          id: "SH-8889",
          customer: "Sneha Rao",
          initials: "SR",
          destination: "Bali",
          travelDate: TODAY_LABEL,
          travellers: 2,
          amount: 140000,
          paid: 40000,
          status: "Confirmed",
          leadId: "LD-205",
          quoteId: "QT-889",
        },
      ],
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // 1. Proposal sent -> Won via Edit Lead works when a booking exists
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Meena Sundaram" }));
    const editMeena = screen.getByRole("region", { name: /Edit Lead · Meena Sundaram/i });
    expect(within(editMeena).queryByText(/0 bookings linked/i)).not.toBeInTheDocument();
    fireEvent.click(
      within(within(editMeena).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Won" },
      ),
    );
    fireEvent.click(within(editMeena).getByRole("button", { name: /Update Lead/i }));
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Meena Sundaram"),
    ).toBeInTheDocument();

    // 2. Proposal sent -> Won via Kanban drag works when a booking exists
    const proposalCol = screen.getByRole("region", { name: "Proposal sent column" });
    const snehaCard = within(proposalCol).getByText("Sneha Rao").closest("article")!;
    const wonColDrop = screen.getByRole("region", { name: "Won column" });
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
    fireEvent.dragStart(snehaCard, { dataTransfer: dt });
    fireEvent.dragOver(wonColDrop, { dataTransfer: dt });
    fireEvent.drop(wonColDrop, { dataTransfer: dt });
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Sneha Rao"),
    ).toBeInTheDocument();

    // 3. Print quote & Share on WhatsApp in Quotes module
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    fireEvent.click(screen.getByRole("button", { name: "Share quote QT-772 on WhatsApp" }));
    expect(openSpy).toHaveBeenCalledTimes(1);
    const waUrl = String(openSpy.mock.calls[0]?.[0] ?? "");
    const decodedWa = decodeURIComponent(waUrl);
    expect(waUrl).toContain("https://wa.me/");
    expect(decodedWa).toContain("QT-772");
    expect(decodedWa).toContain("Dubai 5 Days Package");
    expect(decodedWa).toContain("/q/QT-772");
    expect(decodedWa).not.toContain("&d=");
    openSpy.mockRestore();

    const printBtn = screen.getByRole("button", { name: "Print quote QT-772" });
    fireEvent.click(printBtn);
    await waitFor(() => {
      const sheet = screen.getByRole("region", { name: "Printable quotation QT-772" });
      expect(sheet).toBeInTheDocument();
      expect(sheet.querySelectorAll(".sh-folio-page")).toHaveLength(8);
      expect(within(sheet).getByRole("heading", { name: "TRIP OVERVIEW" })).toBeInTheDocument();
      expect(within(sheet).getByRole("article", { name: "Trip Summary" })).toBeInTheDocument();
      expect(within(sheet).getAllByRole("heading", { name: "Dubai" })).toHaveLength(2);
      expect(within(sheet).getAllByText("QT-772").length).toBeGreaterThanOrEqual(2);
      expect(within(sheet).getAllByText("Dubai 5 Days Package").length).toBeGreaterThanOrEqual(2);
      expect(within(sheet).queryByRole("heading", { name: "Itinerary" })).not.toBeInTheDocument();
      expect(
        within(sheet).queryByRole("region", { name: "Inclusion and Exclusion" }),
      ).not.toBeInTheDocument();
      expect(within(sheet).queryByText("INCLUSION")).not.toBeInTheDocument();
      expect(within(sheet).queryByText("EXCLUSION")).not.toBeInTheDocument();
      expect(
        within(sheet).queryByText(/Private airport & station pick-up/i),
      ).not.toBeInTheDocument();
      expect(within(sheet).getByRole("heading", { name: "Terms and Conditions" })).toBeInTheDocument();
      expect(within(sheet).getByText(/cancellations requested within 30 days/i)).toBeInTheDocument();
      expect(within(sheet).queryByText("Summary Sheet")).not.toBeInTheDocument();
      expect(within(sheet).queryByText("Package Investment")).not.toBeInTheDocument();
      expect(within(sheet).queryByText("Account Details")).not.toBeInTheDocument();
      expect(within(sheet).queryByText("THE SHIV STANDARD")).not.toBeInTheDocument();
      const brochureImgs = sheet.querySelectorAll<HTMLImageElement>(".sh-folio-brochure-image");
      expect(brochureImgs).toHaveLength(5);
      expect(Array.from(brochureImgs).map((img) => img.getAttribute("src"))).toEqual(
        QUOTE_BROCHURE_IMAGES,
      );
      expect(within(sheet).queryByText(/FEW OF OUR CLIENTS/i)).not.toBeInTheDocument();
      expect(within(sheet).queryByText(/GT HOLIDAYS/i)).not.toBeInTheDocument();
      expect(within(sheet).queryByText(/travel, world class/i)).not.toBeInTheDocument();
      expect(printSpy).toHaveBeenCalled();
    });
    fireEvent(window, new Event("afterprint"));

    // 4. Convert to Trip from Quotes opens pre-filled Booking form (does not auto-create booking); Back cancels cleanly
    const quotesTable = screen.getByRole("table");
    const qt772Row = within(quotesTable).getByText("QT-772").closest("tr");
    expect(qt772Row).not.toBeNull();
    fireEvent.click(within(qt772Row!).getByRole("button", { name: /Convert to Trip/i }));
    const irfanBookCancel = screen.getByRole("region", { name: "Book a Trip" });
    expect(within(irfanBookCancel).getByText(/Dubai 5 Days Package/i)).toBeInTheDocument();
    fireEvent.click(within(irfanBookCancel).getByRole("button", { name: /Back to Bookings/i }));
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(within(screen.getByRole("table")).getByText("QT-772")).toBeInTheDocument();

    // 5. Convert to Trip -> complete pre-filled Booking form -> creates booking and moves lead to Won, then Won -> Lost confirmation via Edit Lead
    const qt772RowAgain = within(screen.getByRole("table")).getByText("QT-772").closest("tr");
    fireEvent.click(within(qt772RowAgain!).getByRole("button", { name: /Convert to Trip/i }));
    const irfanBookConfirm = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(irfanBookConfirm).getByRole("button", { name: /Next/i }));
    expect(within(irfanBookConfirm).getByLabelText("Destination")).toHaveValue("Dubai");
    expect(within(irfanBookConfirm).getByLabelText(/Total trip price/i)).toHaveValue(195200);
    fireEvent.click(within(irfanBookConfirm).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(irfanBookConfirm).getByRole("button", { name: /Confirm Booking/i }));

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Mohamed Irfan"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit lead Mohamed Irfan" }));
    const editWonLead = screen.getByRole("region", { name: /Edit Lead · Mohamed Irfan/i });
    fireEvent.click(
      within(within(editWonLead).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Lost" },
      ),
    );
    fireEvent.click(within(editWonLead).getByRole("button", { name: /Update Lead/i }));
    const wonToLostDialog = screen.getByRole("dialog");
    expect(within(wonToLostDialog).getByText(/Move Won lead to Lost\?/i)).toBeInTheDocument();
    fireEvent.click(within(wonToLostDialog).getByRole("button", { name: /Confirm & Delete/i }));
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Mohamed Irfan"),
    ).toBeInTheDocument();
  }, 30000);

  it("supports Leads Insights drawer, expandable Kanban cards, quick stage filters, and List view bulk updates", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // Insights KPIs remain permanently fixed and visible on the Leads workspace
    expect(screen.queryByRole("button", { name: /Insights/i })).not.toBeInTheDocument();
    expect(screen.getByText("Total Pipeline")).toBeInTheDocument();
    expect(screen.getByText("Won Conversions")).toBeInTheDocument();

    // Expand per-card details on Arjun Kapoor to reveal readiness score, owner, & source
    expect(screen.queryByText(/Score \d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText("Owner: Irfan")).not.toBeInTheDocument();
    expect(screen.queryByText("Instagram")).not.toBeInTheDocument();
    const arjunExpandBtn = screen.getByRole("button", { name: "Expand details for Arjun Kapoor" });
    expect(arjunExpandBtn.closest(".leads-card-footer")).not.toBeNull();
    fireEvent.click(arjunExpandBtn);
    expect(screen.getByText(/Score \d+%/)).toBeInTheDocument();
    expect(screen.getByText("Owner: Irfan")).toBeInTheDocument();
    expect(screen.getByText("Instagram")).toBeInTheDocument();

    // Filter to Proposal Sent stage pill
    fireEvent.click(screen.getByRole("button", { name: /Quick view options/i }));
    const stageBar = screen.getByRole("group", { name: "Stage quick filters" });
    fireEvent.click(within(stageBar).getByRole("button", { name: /Proposal Sent/i }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Meena Sundaram",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "New column" })).queryByText("Arjun Kapoor"),
    ).not.toBeInTheDocument();

    // Reset back to All via Stage bar
    fireEvent.click(within(stageBar).getByRole("button", { name: /^All/i }));
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Arjun Kapoor"),
    ).toBeInTheDocument();

    // Switch to List view & bulk-assign owner
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select lead Arjun Kapoor" }));
    const bulkBar = screen.getByRole("region", { name: "Bulk lead actions" });
    fireEvent.change(within(bulkBar).getByLabelText("Bulk assign owner"), {
      target: { value: "Riya" },
    });
    fireEvent.click(within(bulkBar).getByRole("button", { name: "Assign" }));
    expect(screen.getByText("Owner: Riya")).toBeInTheDocument();
  }, 35000);

  it("allows creating a lead with only Name & Phone in New and auto-moves to Contacted when Destination is entered without Budget (₹)", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const leadFormPage = screen.getByRole("region", { name: "New lead" });

    const budgetInput = within(leadFormPage).getByLabelText("Budget (₹)");
    expect(budgetInput).not.toBeRequired();
    expect(budgetInput).toHaveValue(null);
    expect(within(leadFormPage).getByLabelText("Destination interest")).not.toBeRequired();

    fireEvent.change(within(leadFormPage).getByLabelText("Full name"), {
      target: { value: "Suresh Babu" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Phone"), {
      target: { value: "+91 98400 12345" },
    });
    fireEvent.click(within(leadFormPage).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New lead" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Suresh Babu"),
    ).toBeInTheDocument();

    // Updating only Name keeps Suresh Babu in New
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Suresh Babu" }));
    const renamePage = screen.getByRole("region", { name: /Edit Lead · Suresh Babu/i });
    fireEvent.change(within(renamePage).getByLabelText("Full name"), {
      target: { value: "Suresh B." },
    });
    fireEvent.click(within(renamePage).getByRole("button", { name: /Update Lead/i }));
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Suresh B."),
    ).toBeInTheDocument();

    // Adding Destination (still without Budget) automatically moves to Contacted
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Suresh B." }));
    const editDestPage = screen.getByRole("region", { name: /Edit Lead · Suresh B\./i });
    fireEvent.change(within(editDestPage).getByLabelText("Destination interest"), {
      target: { value: "Singapore" },
    });
    fireEvent.click(within(editDestPage).getByRole("button", { name: /Update Lead/i }));
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText("Suresh B."),
    ).toBeInTheDocument();
  }, 15000);

  it("removes Qualified from top status picker, enforces mandatory name/phone, matches client by phone, supports client dropdown + quick add, and saves unmatched client to DB", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // 1. Edit existing lead -> Qualified is NOT in top status pills
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Arjun Kapoor" }));
    const editLeadPage = screen.getByRole("region", { name: /Edit Lead · Arjun Kapoor/i });
    const statusGroup = within(editLeadPage).getByRole("group", { name: "Lead status" });
    expect(within(statusGroup).queryByRole("button", { name: "Qualified" })).not.toBeInTheDocument();
    expect(within(statusGroup).getByRole("button", { name: "Proposal sent" })).toBeInTheDocument();
    fireEvent.click(within(editLeadPage).getByRole("button", { name: "Cancel" }));

    // 2. Open New lead -> Name & Phone are mandatory, Full name dropdown lists existing clients + Quick Add
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const leadFormPage = screen.getByRole("region", { name: "New lead" });

    const phoneInput = within(leadFormPage).getByLabelText("Phone");
    const nameInput = within(leadFormPage).getByLabelText("Full name");
    expect(phoneInput).toBeRequired();
    expect(nameInput).toBeRequired();

    // Entering an existing client's phone auto-matches and shows client name & details
    fireEvent.change(phoneInput, { target: { value: "9840077777" } });
    expect(nameInput).toHaveValue("Ravi Shankar");
    expect(within(leadFormPage).getByLabelText("Client city")).toHaveValue("Chennai");
    expect(within(leadFormPage).getByText(/Existing client matched:/i)).toBeInTheDocument();

    // Clearing/changing to an unmatched phone resets auto-filled fields and prepares new client
    fireEvent.change(phoneInput, { target: { value: "+91 97777 88888" } });
    expect(nameInput).toHaveValue("");
    expect(
      within(leadFormPage).getByText(/new client will be saved to Clients DB/i),
    ).toBeInTheDocument();

    // Typing partial digits in Phone shows dropdown with matching client names and fills client when selected
    fireEvent.focus(phoneInput);
    fireEvent.change(phoneInput, { target: { value: "984007" } });
    const phoneListbox = within(leadFormPage).getByRole("listbox", {
      name: "Clients matching phone",
    });
    const raviPhoneOption = within(phoneListbox).getByRole("option", { name: /Ravi Shankar/i });
    expect(raviPhoneOption).toBeInTheDocument();
    fireEvent.click(raviPhoneOption);
    expect(nameInput).toHaveValue("Ravi Shankar");
    expect(within(leadFormPage).getByLabelText("Client city")).toHaveValue("Chennai");
    fireEvent.change(phoneInput, { target: { value: "+91 97777 88888" } });
    fireEvent.change(nameInput, { target: { value: "" } });

    // Opening Full name dropdown shows existing clients list
    fireEvent.focus(nameInput);
    const clientListbox = within(leadFormPage).getByRole("listbox", { name: "Existing clients" });
    expect(within(clientListbox).getByRole("option", { name: /Ravi Shankar/i })).toBeInTheDocument();

    // Quick add client button opens popup modal with pre-filled phone
    fireEvent.click(within(leadFormPage).getByRole("button", { name: "Quick add client" }));
    const quickAddModal = screen.getByRole("dialog", { name: "Quick Add Client" });
    expect(within(quickAddModal).getByLabelText("Client Phone")).toHaveValue("+91 97777 88888");
    expect(within(quickAddModal).getByLabelText("Client Phone")).toBeRequired();
    fireEvent.change(within(quickAddModal).getByLabelText("Client Name"), {
      target: { value: "Divya Krishnan" },
    });
    fireEvent.change(within(quickAddModal).getByLabelText("City"), {
      target: { value: "Madurai" },
    });
    fireEvent.click(within(quickAddModal).getByRole("button", { name: /^Add Client$/i }));
    expect(nameInput).toHaveValue("Divya Krishnan");
    fireEvent.click(within(leadFormPage).getByRole("button", { name: "Cancel" }));

    // 3. Create lead with brand-new unmatched phone & name -> auto-adds client into Clients DB
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const secondLeadForm = screen.getByRole("region", { name: "New lead" });
    fireEvent.change(within(secondLeadForm).getByLabelText("Phone"), {
      target: { value: "+91 96666 55555" },
    });
    fireEvent.change(within(secondLeadForm).getByLabelText("Full name"), {
      target: { value: "Anand Kumar" },
    });
    fireEvent.change(within(secondLeadForm).getByLabelText("Client city"), {
      target: { value: "Trichy" },
    });
    fireEvent.change(within(secondLeadForm).getByLabelText("Destination interest"), {
      target: { value: "Thailand" },
    });
    fireEvent.click(within(secondLeadForm).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New lead" })).not.toBeInTheDocument();
    });

    // Verify both quick-added and auto-created clients exist in Clients module
    fireEvent.click(within(nav).getByRole("button", { name: "Clients" }));
    expect(screen.getByText("Divya Krishnan")).toBeInTheDocument();
    expect(screen.getByText("Anand Kumar")).toBeInTheDocument();
  }, 20000);

  it("caps Kanban column height to 3 visible cards initially and expands remaining cards on View more", async () => {
    const baseSnapshot = makeSnapshot();
    const manyNewLeads: Lead[] = [
      ...baseSnapshot.leads,
      {
        id: "LD-204",
        name: "Lead Two",
        email: "",
        phone: "+91 98400 10004",
        destination: "Kerala",
        budget: 45000,
        travellers: 2,
        source: "Website",
        status: "New",
        notes: "",
        createdAt: TODAY_LABEL,
        followUp: TODAY_LABEL,
      },
      {
        id: "LD-205",
        name: "Lead Three",
        email: "",
        phone: "+91 98400 10005",
        destination: "Goa",
        budget: 55000,
        travellers: 2,
        source: "Website",
        status: "New",
        notes: "",
        createdAt: TODAY_LABEL,
        followUp: TODAY_LABEL,
      },
      {
        id: "LD-206",
        name: "Lead Four",
        email: "",
        phone: "+91 98400 10006",
        destination: "Thailand",
        budget: 75000,
        travellers: 2,
        source: "Website",
        status: "New",
        notes: "",
        createdAt: TODAY_LABEL,
        followUp: TODAY_LABEL,
      },
      {
        id: "LD-207",
        name: "Lead Five",
        email: "",
        phone: "+91 98400 10007",
        destination: "Vietnam",
        budget: 85000,
        travellers: 2,
        source: "Website",
        status: "New",
        notes: "",
        createdAt: TODAY_LABEL,
        followUp: TODAY_LABEL,
      },
    ];
    mockFetchDeskSnapshot.mockResolvedValue({ ...baseSnapshot, leads: manyNewLeads });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    const newCol = screen.getByRole("region", { name: "New column" });
    expect(within(newCol).getByText("Arjun Kapoor")).toBeInTheDocument();
    expect(within(newCol).getByText("Lead Two")).toBeInTheDocument();
    expect(within(newCol).getByText("Lead Three")).toBeInTheDocument();
    expect(within(newCol).queryByText("Lead Four")).not.toBeInTheDocument();
    expect(within(newCol).queryByText("Lead Five")).not.toBeInTheDocument();

    const viewMoreBtn = within(newCol).getByRole("button", { name: /View more in New/i });
    expect(viewMoreBtn).toHaveTextContent("View more (2)");
    fireEvent.click(viewMoreBtn);

    expect(within(newCol).getByText("Lead Four")).toBeInTheDocument();
    expect(within(newCol).getByText("Lead Five")).toBeInTheDocument();

    fireEvent.click(within(newCol).getByRole("button", { name: /Show less in New/i }));
    expect(within(newCol).queryByText("Lead Four")).not.toBeInTheDocument();
  }, 20000);

  it("requires quote creation when moving to Proposal sent with 0 quotes via Edit Lead, and skips quote form when >= 1 quote exists via Edit Lead or Kanban drag", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    const dragCardToColumn = (cardText: string, sourceColName: string, targetColName: string) => {
      const sourceCol = screen.getByRole("region", { name: sourceColName });
      const card = within(sourceCol).getByText(cardText).closest("article");
      expect(card).not.toBeNull();
      const targetCol = screen.getByRole("region", { name: targetColName });
      const dataTransfer = {
        data: {} as Record<string, string>,
        setData(key: string, val: string) {
          this.data[key] = val;
        },
        getData(key: string) {
          return this.data[key] ?? "";
        },
        effectAllowed: "move",
      };
      fireEvent.dragStart(card!, { dataTransfer });
      fireEvent.dragOver(targetCol, { dataTransfer });
      fireEvent.drop(targetCol, { dataTransfer });
    };

    // 1. Edit Lead (Arjun Kapoor has 0 quotes) -> change stage to Proposal sent -> Cancel quote keeps lead in New
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Arjun Kapoor" }));
    const editLeadPage = screen.getByRole("region", { name: /Edit Lead · Arjun Kapoor/i });
    const statusGroup = within(editLeadPage).getByRole("group", { name: "Lead status" });
    fireEvent.click(within(statusGroup).getByRole("button", { name: "Proposal sent" }));
    expect(
      within(editLeadPage).getByText(
        /0 quotes linked — saving opens the quote form before moving to Proposal sent/i,
      ),
    ).toBeInTheDocument();
    fireEvent.click(within(editLeadPage).getByRole("button", { name: /Update Lead/i }));

    const quotePage1 = screen.getByRole("region", { name: "New Quote" });
    expect(within(quotePage1).getByLabelText("Client Name")).toHaveValue("Arjun Kapoor");
    fireEvent.click(within(quotePage1).getByRole("button", { name: "Cancel" }));
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Arjun Kapoor"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).queryByText(
        "Arjun Kapoor",
      ),
    ).not.toBeInTheDocument();

    // 2. Edit Lead (0 quotes) -> change stage to Proposal sent -> fill & Send Quote -> moves to Proposal sent
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Arjun Kapoor" }));
    const editLeadPage2 = screen.getByRole("region", { name: /Edit Lead · Arjun Kapoor/i });
    fireEvent.click(
      within(within(editLeadPage2).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Proposal sent" },
      ),
    );
    fireEvent.click(within(editLeadPage2).getByRole("button", { name: /Update Lead/i }));

    const quotePage2 = screen.getByRole("region", { name: "New Quote" });
    fireEvent.change(within(quotePage2).getByLabelText("Selling Price (₹)"), {
      target: { value: "145000" },
    });
    fireEvent.click(within(quotePage2).getByRole("button", { name: /Send Quote/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Arjun Kapoor",
      ),
    ).toBeInTheDocument();

    // 3. Move Arjun Kapoor back to Contacted while keeping his existing quote
    dragCardToColumn("Arjun Kapoor", "Proposal sent column", "Contacted column");
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText("Arjun Kapoor"),
    ).toBeInTheDocument();

    // 4. Edit Lead (>= 1 quote already exists) -> change stage to Proposal sent -> updates directly without opening New Quote
    fireEvent.click(screen.getByRole("button", { name: "Edit lead Arjun Kapoor" }));
    const editLeadPage3 = screen.getByRole("region", { name: /Edit Lead · Arjun Kapoor/i });
    expect(
      within(editLeadPage3).queryByText(/0 quotes linked/i),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(within(editLeadPage3).getByRole("group", { name: "Lead status" })).getByRole(
        "button",
        { name: "Proposal sent" },
      ),
    );
    fireEvent.click(within(editLeadPage3).getByRole("button", { name: /Update Lead/i }));

    expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Arjun Kapoor",
      ),
    ).toBeInTheDocument();

    // 5. Drag Kanban card from Contacted to Proposal sent when >= 1 quote already exists -> moves directly without opening New Quote
    dragCardToColumn("Arjun Kapoor", "Proposal sent column", "Contacted column");
    expect(
      within(screen.getByRole("region", { name: "Contacted column" })).getByText("Arjun Kapoor"),
    ).toBeInTheDocument();

    dragCardToColumn("Arjun Kapoor", "Contacted column", "Proposal sent column");
    expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Arjun Kapoor",
      ),
    ).toBeInTheDocument();
  }, 30000);

  it("opens Custom Trip Builder form inline within Leads when dragging a 0-quote lead to Proposal sent without navigating to the Trip Builder module", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    const dragCardToColumn = (cardText: string, sourceColName: string, targetColName: string) => {
      const sourceCol = screen.getByRole("region", { name: sourceColName });
      const card = within(sourceCol).getByText(cardText).closest("article");
      expect(card).not.toBeNull();
      const targetCol = screen.getByRole("region", { name: targetColName });
      const dataTransfer = {
        data: {} as Record<string, string>,
        setData(key: string, val: string) {
          this.data[key] = val;
        },
        getData(key: string) {
          return this.data[key] ?? "";
        },
        effectAllowed: "move",
      };
      fireEvent.dragStart(card!, { dataTransfer });
      fireEvent.dragOver(targetCol, { dataTransfer });
      fireEvent.drop(targetCol, { dataTransfer });
    };

    // 1. Drag Arjun Kapoor (0 quotes) to Proposal sent -> opens New Quote -> click Custom Trip Builder
    dragCardToColumn("Arjun Kapoor", "New column", "Proposal sent column");
    const newQuotePage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.click(within(newQuotePage).getByRole("button", { name: /Custom Trip Builder/i }));

    // Stays in Leads module and opens Build Custom Trip form inline
    expect(within(nav).getByRole("button", { name: "Leads" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).queryByRole("button", { name: "Trip Builder" })).not.toBeInTheDocument();
    const builderPage = screen.getByRole("region", { name: "Build Custom Trip" });
    expect(within(builderPage).getByLabelText("Name")).toHaveValue("Arjun Kapoor");
    expect(within(builderPage).getByLabelText("Linked pipeline records")).toHaveTextContent(
      /LD-201/,
    );

    // 2. Switching back to From Package stays in Leads New Quote, then back to Custom Trip Builder
    fireEvent.click(within(builderPage).getByRole("button", { name: /From Package/i }));
    const returnedQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(nav).getByRole("button", { name: "Leads" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    fireEvent.click(within(returnedQuotePage).getByRole("button", { name: /Custom Trip Builder/i }));

    const builderPage2 = screen.getByRole("region", { name: "Build Custom Trip" });

    // 3. Preview works inline and Close returns to Build Custom Trip form
    fireEvent.click(within(builderPage2).getByRole("button", { name: /Preview/i }));
    expect(within(builderPage2).getByText(/Proposal Total/i)).toBeInTheDocument();
    fireEvent.click(within(builderPage2).getByRole("button", { name: /^Close$/i }));
    expect(within(builderPage2).getByLabelText("Name")).toHaveValue("Arjun Kapoor");

    // 4. Cancel returns to Leads board with Arjun Kapoor still in New
    fireEvent.click(within(builderPage2).getByRole("button", { name: "Cancel" }));
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Arjun Kapoor"),
    ).toBeInTheDocument();

    // 5. Drag again -> Custom Trip Builder -> fill & Send -> creates quote, moves lead to Proposal sent, stays on Leads
    dragCardToColumn("Arjun Kapoor", "New column", "Proposal sent column");
    const quotePage3 = screen.getByRole("region", { name: "New Quote" });
    fireEvent.click(within(quotePage3).getByRole("button", { name: /Custom Trip Builder/i }));

    const builderPage3 = screen.getByRole("region", { name: "Build Custom Trip" });
    fireEvent.change(within(builderPage3).getByLabelText("Title"), {
      target: { value: "Tokyo Custom Tour" },
    });
    fireEvent.change(within(builderPage3).getByLabelText("Destination"), {
      target: { value: "Japan" },
    });
    fireEvent.change(within(builderPage3).getByLabelText(/Sell price/i), {
      target: { value: "160000" },
    });
    const [sendBtn] = within(builderPage3).getAllByRole("button", { name: /^Send$/i });
    fireEvent.click(sendBtn!);

    expect(within(nav).getByRole("button", { name: "Leads" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText(
        "Arjun Kapoor",
      ),
    ).toBeInTheDocument();
  }, 30000);

  it("keeps Won stage when deleting 1 of 2 bookings, and reverts Won -> Proposal sent when deleting the only remaining booking", async () => {
    const baseSnapshot = makeSnapshot();
    mockFetchDeskSnapshot.mockResolvedValueOnce({
      ...baseSnapshot,
      leads: [
        {
          id: "LD-301",
          name: "Vikram Patel",
          email: "vikram@example.com",
          phone: "+91 98400 30001",
          destination: "Dubai",
          budget: 160000,
          travellers: 2,
          source: "Website",
          status: "Won",
          notes: "Two bookings on one lead",
          createdAt: YESTERDAY_LABEL,
          followUp: "—",
          quoteId: "QT-301",
          bookingId: "SH-3001",
        },
      ],
      quotes: [
        {
          id: "QT-301",
          leadId: "LD-301",
          customerName: "Vikram Patel",
          email: "vikram@example.com",
          phone: "+91 98400 30001",
          destination: "Dubai",
          travellers: 2,
          travelDate: TODAY_LABEL,
          tripTitle: "Dubai Trip One",
          sellingPrice: 80000,
          costTotal: 65000,
          status: "Accepted",
          notes: "",
          createdAt: YESTERDAY_LABEL,
          bookingId: "SH-3001",
        },
        {
          id: "QT-302",
          leadId: "LD-301",
          customerName: "Vikram Patel",
          email: "vikram@example.com",
          phone: "+91 98400 30001",
          destination: "Dubai",
          travellers: 2,
          travelDate: TODAY_LABEL,
          tripTitle: "Dubai Trip Two",
          sellingPrice: 80000,
          costTotal: 65000,
          status: "Accepted",
          notes: "",
          createdAt: YESTERDAY_LABEL,
          bookingId: "SH-3002",
        },
      ],
      bookings: [
        {
          id: "SH-3001",
          customer: "Vikram Patel",
          initials: "VP",
          destination: "Dubai",
          travelDate: TODAY_LABEL,
          travellers: 2,
          amount: 80000,
          paid: 0,
          status: "Awaiting payment",
          leadId: "LD-301",
          quoteId: "QT-301",
        },
        {
          id: "SH-3002",
          customer: "Vikram Patel",
          initials: "VP",
          destination: "Dubai",
          travelDate: TODAY_LABEL,
          travellers: 2,
          amount: 80000,
          paid: 0,
          status: "Awaiting payment",
          leadId: "LD-301",
          quoteId: "QT-302",
        },
      ],
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });

    // 1. Delete 1st of 2 bookings (SH-3001) -> lead stays in Won
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete booking SH-3001" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("SH-3001")).not.toBeInTheDocument();
    expect(screen.getByText("SH-3002")).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Vikram Patel"),
    ).toBeInTheDocument();

    // 2. Delete the last remaining booking (SH-3002) -> lead automatically moves Won -> Proposal sent
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete booking SH-3002" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Delete/i }));
    expect(screen.queryByText("SH-3002")).not.toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    expect(
      within(screen.getByRole("region", { name: "Proposal sent column" })).getByText("Vikram Patel"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Vikram Patel"),
    ).not.toBeInTheDocument();
  }, 20000);

  it("shows all lead quotations in popup on Proposal sent -> Won and converts selected quote to Booking + Won", async () => {
    const baseSnapshot = makeSnapshot();
    mockFetchDeskSnapshot.mockResolvedValueOnce({
      ...baseSnapshot,
      leads: [
        {
          id: "LD-638",
          name: "Riswan Ali",
          email: "riswan@example.com",
          phone: "+91 98400 63800",
          destination: "Ladakh",
          budget: 50000,
          travellers: 2,
          source: "Website",
          priority: "Warm",
          status: "Proposal sent",
          notes: "Comparing batches",
          createdAt: YESTERDAY_LABEL,
          followUp: TODAY_LABEL,
          quoteId: "QT-488",
        },
      ],
      quotes: [
        {
          id: "QT-488",
          leadId: "LD-638",
          customerName: "Riswan Ali",
          email: "riswan@example.com",
          phone: "+91 98400 63800",
          destination: "Kashmir",
          travellers: 2,
          travelDate: "06 Dec 2026",
          tripTitle: "Kashmir batch 1",
          sellingPrice: 50000,
          costTotal: 0,
          status: "Sent",
          notes: "Option 1",
          createdAt: YESTERDAY_LABEL,
        },
        {
          id: "QT-729",
          leadId: "LD-638",
          customerName: "Riswan Ali",
          email: "riswan@example.com",
          phone: "+91 98400 63800",
          destination: "Ladakh",
          travellers: 2,
          travelDate: "10 Dec 2026",
          tripTitle: "LE Ladakh batch",
          sellingPrice: 60000,
          costTotal: 0,
          status: "Sent",
          notes: "Option 2",
          createdAt: TODAY_LABEL,
        },
      ],
      bookings: [],
      payments: [],
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    const dragToColumn = (cardText: string, sourceColName: string, targetColName: string) => {
      const sourceCol = screen.getByRole("region", { name: sourceColName });
      const card = within(sourceCol).getByText(cardText).closest("article");
      expect(card).not.toBeNull();
      const targetCol = screen.getByRole("region", { name: targetColName });
      const dataTransfer = {
        data: {} as Record<string, string>,
        setData(key: string, val: string) {
          this.data[key] = val;
        },
        getData(key: string) {
          return this.data[key] ?? "";
        },
        effectAllowed: "move",
      };
      fireEvent.dragStart(card!, { dataTransfer });
      fireEvent.dragOver(targetCol, { dataTransfer });
      fireEvent.drop(targetCol, { dataTransfer });
    };

    dragToColumn("Riswan Ali", "Proposal sent column", "Won column");
    expect(screen.queryByText(/0 bookings found/i)).not.toBeInTheDocument();

    const popup = screen.getByRole("dialog");
    expect(within(popup).getByText("QT-488")).toBeInTheDocument();
    expect(within(popup).getByText("Kashmir batch 1")).toBeInTheDocument();
    expect(within(popup).getByText("QT-729")).toBeInTheDocument();
    expect(within(popup).getByText("LE Ladakh batch")).toBeInTheDocument();

    const secondQuoteCard = within(popup).getByRole("article", { name: "Quotation QT-729" });
    fireEvent.click(within(secondQuoteCard).getByRole("button", { name: /Convert to Trip/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    const riswanBookPage = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(riswanBookPage).getByRole("button", { name: /Next/i }));
    expect(within(riswanBookPage).getByLabelText("Destination")).toHaveValue("Ladakh");
    expect(within(riswanBookPage).getByLabelText(/Total trip price/i)).toHaveValue(60000);
    fireEvent.click(within(riswanBookPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(riswanBookPage).getByRole("button", { name: /Confirm Booking/i }));
    expect(screen.getByText("Riswan Ali")).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    const wonCol = screen.getByRole("region", { name: "Won column" });
    expect(within(wonCol).getByText("Riswan Ali")).toBeInTheDocument();
    expect(within(wonCol).getByText("Riswan Ali").closest("article")).toHaveTextContent(/Booked · SH-\d+/);
  }, 20000);

  it("allows creating a new quote inside Won popup, shows it in the quotation list, and converts it to Booking + Won", async () => {
    const baseSnapshot = makeSnapshot();
    mockFetchDeskSnapshot.mockResolvedValueOnce({
      ...baseSnapshot,
      packages: [
        ...baseSnapshot.packages,
        {
          id: "PK-102",
          country: "Dubai",
          title: "Dubai 5 Days Package",
          nights: 5,
          days: 6,
          price: 128850,
          bookings: 0,
          status: "Draft",
          image: "/dubai.webp",
          inclusions: ["Flights"],
        },
      ],
      leads: [
        {
          id: "LD-701",
          name: "Karthik Raja",
          email: "karthik@example.com",
          phone: "+91 98400 70100",
          destination: "Vietnam",
          budget: 85000,
          travellers: 2,
          source: "Website",
          priority: "Hot",
          status: "Proposal sent",
          notes: "Wants custom itinerary",
          createdAt: YESTERDAY_LABEL,
          followUp: TODAY_LABEL,
          quoteId: "QT-701",
        },
      ],
      quotes: [
        {
          id: "QT-701",
          leadId: "LD-701",
          customerName: "Karthik Raja",
          email: "karthik@example.com",
          phone: "+91 98400 70100",
          destination: "Vietnam",
          travellers: 2,
          travelDate: "15 Dec 2026",
          tripTitle: "Standard Vietnam",
          sellingPrice: 85000,
          costTotal: 65000,
          status: "Sent",
          notes: "",
          createdAt: YESTERDAY_LABEL,
        },
      ],
      bookings: [],
      payments: [],
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    const dragToColumn = (cardText: string, sourceColName: string, targetColName: string) => {
      const sourceCol = screen.getByRole("region", { name: sourceColName });
      const card = within(sourceCol).getByText(cardText).closest("article");
      expect(card).not.toBeNull();
      const targetCol = screen.getByRole("region", { name: targetColName });
      const dataTransfer = {
        data: {} as Record<string, string>,
        setData(key: string, val: string) {
          this.data[key] = val;
        },
        getData(key: string) {
          return this.data[key] ?? "";
        },
        effectAllowed: "move",
      };
      fireEvent.dragStart(card!, { dataTransfer });
      fireEvent.dragOver(targetCol, { dataTransfer });
      fireEvent.drop(targetCol, { dataTransfer });
    };

    dragToColumn("Karthik Raja", "Proposal sent column", "Won column");
    const popup = screen.getByRole("dialog");
    expect(within(popup).queryByRole("tab", { name: /Create Custom Trip/i })).not.toBeInTheDocument();
    fireEvent.click(within(popup).getByRole("tab", { name: /New Quote/i }));

    expect(within(popup).getByText("Bali Heritage Escape")).toBeInTheDocument();
    expect(within(popup).getByText("Dubai 5 Days Package")).toBeInTheDocument();

    fireEvent.change(within(popup).getByLabelText("Trip Title"), {
      target: { value: "Custom Vietnam Luxury" },
    });
    fireEvent.change(within(popup).getByLabelText("Selling Price (₹)"), {
      target: { value: "95000" },
    });
    fireEvent.click(within(popup).getByRole("button", { name: /Send Quote/i }));

    expect(within(popup).getByRole("tab", { name: /Quotations \(2\)/i })).toBeInTheDocument();
    expect(within(popup).getByText("Custom Vietnam Luxury")).toBeInTheDocument();
    expect(within(popup).getByText("Standard Vietnam")).toBeInTheDocument();

    const newQuoteCard = within(popup).getByText("Custom Vietnam Luxury").closest("article");
    expect(newQuoteCard).not.toBeNull();
    fireEvent.click(within(newQuoteCard!).getByRole("button", { name: /Convert to Trip/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    const karthikBookPage = screen.getByRole("region", { name: "Book a Trip" });
    fireEvent.click(within(karthikBookPage).getByRole("button", { name: /Next/i }));
    expect(within(karthikBookPage).getByLabelText("Destination")).toHaveValue("Vietnam");
    expect(within(karthikBookPage).getByLabelText(/Total trip price/i)).toHaveValue(95000);
    fireEvent.click(within(karthikBookPage).getByRole("button", { name: /Next/i }));
    fireEvent.click(within(karthikBookPage).getByRole("button", { name: /Confirm Booking/i }));
    const bookingRow = screen.getByText("Karthik Raja").closest("tr");
    expect(bookingRow).not.toBeNull();
    expect(within(bookingRow!).getByText("₹95,000")).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    const wonCol = screen.getByRole("region", { name: "Won column" });
    expect(within(wonCol).getByText("Karthik Raja")).toBeInTheDocument();
    expect(within(wonCol).getByText("Karthik Raja").closest("article")).toHaveTextContent(/Booked · SH-\d+/);
  }, 20000);

  it("renders PublicQuoteView from a WhatsApp share link without login", () => {
    const encoded = encodeQuoteSharePayload(
      {
        id: "QT-888",
        leadId: "LD-888",
        customerName: "Ananya Verma",
        email: "ananya@example.com",
        phone: "+91 98111 22334",
        destination: "Bali",
        travellers: 2,
        travelDate: "15 May 2027",
        tripTitle: "Bali Cliffside Villa Escape",
        sellingPrice: 145000,
        costTotal: 112000,
        status: "Sent",
        notes: "Includes airport pickup and floating breakfast.",
        createdAt: "05 Dec 2026",
      },
      {
        id: "PK-101",
        country: "Bali",
        title: "Bali Cliffside Villa",
        nights: 5,
        days: 6,
        price: 72500,
        bookings: 4,
        status: "Published",
        image: "/bali.webp",
        inclusions: ["Private Villa", "Airport Transfers"],
        exclusions: ["Personal shopping"],
        hotelCategory: "5-Star",
        mealPlan: "CP (Breakfast)",
      },
    );

    render(<PublicQuoteView quoteId="QT-888" encodedPayload={encoded} />);
    const region = screen.getByRole("region", { name: "Shared quotation QT-888" });
    expect(within(region).getByText("Bali Cliffside Villa Escape")).toBeInTheDocument();
    expect(within(region).getByText("Ananya Verma")).toBeInTheDocument();
    expect(within(region).getByText("Private Villa")).toBeInTheDocument();
    expect(within(region).getByText("Personal shopping")).toBeInTheDocument();
    expect(within(region).getAllByText("₹1,45,000").length).toBeGreaterThanOrEqual(1);
    expect(within(region).queryByText("₹1,12,000")).not.toBeInTheDocument();
    const printSheet = screen.getByRole("region", { name: "Printable quotation QT-888" });
    expect(printSheet.querySelectorAll(".sh-folio-page")).toHaveLength(9);
    expect(within(printSheet).getByRole("heading", { name: "TRIP OVERVIEW" })).toBeInTheDocument();
    expect(within(printSheet).getByRole("article", { name: "Trip Summary" })).toBeInTheDocument();
    expect(within(printSheet).getAllByRole("heading", { name: "Bali" })).toHaveLength(2);
    expect(within(printSheet).getAllByText("6 Days / 5 Nights")).toHaveLength(2);
    expect(within(printSheet).getByText("Private Villa")).toBeInTheDocument();
    expect(within(printSheet).getByText("Personal shopping")).toBeInTheDocument();
    expect(within(printSheet).getAllByText("₹1,45,000").length).toBeGreaterThanOrEqual(1);
    expect(within(printSheet).getByRole("heading", { name: "Terms and Conditions" })).toBeInTheDocument();
    expect(within(printSheet).queryByText("Account Details")).not.toBeInTheDocument();
    const brochureImgs = printSheet.querySelectorAll<HTMLImageElement>(".sh-folio-brochure-image");
    expect(brochureImgs).toHaveLength(5);
    expect(Array.from(brochureImgs).map((img) => img.getAttribute("src"))).toEqual(
      QUOTE_BROCHURE_IMAGES,
    );
  });

  it("hides Confirm and Join Batch buttons in New and Contacted across Board, List, and Callbacks views, and shows them in Proposal sent", async () => {
    const baseSnapshot = makeSnapshot();
    mockFetchDeskSnapshot.mockResolvedValueOnce({
      ...baseSnapshot,
      leads: [
        {
          id: "LD-901",
          name: "New Regular",
          email: "",
          phone: "+91 98400 90001",
          destination: "",
          budget: 0,
          travellers: 2,
          source: "Website",
          status: "New",
          notes: "",
          createdAt: TODAY_LABEL,
          followUp: TODAY_LABEL,
        },
        {
          id: "LD-902",
          name: "Contacted Group",
          email: "",
          phone: "+91 98400 90002",
          destination: "Kashmir",
          tripType: "Group Tour",
          groupTripId: "GT-900",
          budget: 50000,
          travellers: 2,
          source: "Instagram",
          status: "Contacted",
          notes: "",
          createdAt: TODAY_LABEL,
          followUp: TODAY_LABEL,
        },
        {
          id: "LD-903",
          name: "Proposal Regular",
          email: "prop@example.com",
          phone: "+91 98400 90003",
          destination: "Bali",
          budget: 120000,
          travellers: 2,
          source: "Website",
          status: "Proposal sent",
          notes: "",
          createdAt: TODAY_LABEL,
          followUp: TODAY_LABEL,
        },
        {
          id: "LD-904",
          name: "Proposal Group",
          email: "group@example.com",
          phone: "+91 98400 90004",
          destination: "Kashmir",
          tripType: "Group Tour",
          groupTripId: "GT-900",
          budget: 75000,
          travellers: 3,
          source: "Instagram",
          status: "Proposal sent",
          notes: "",
          createdAt: TODAY_LABEL,
          followUp: TODAY_LABEL,
        },
      ],
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // 1. Board view: hidden for New & Contacted, visible for Proposal sent
    expect(
      screen.queryByRole("button", { name: "Confirm and book lead New Regular" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Join batch for lead Contacted Group" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Confirm and book lead Proposal Regular" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Join batch for lead Proposal Group" }),
    ).toBeInTheDocument();

    // 2. List view: expand each row and verify hidden for New & Contacted, visible for Proposal sent
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand lead New Regular" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand lead Contacted Group" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand lead Proposal Regular" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand lead Proposal Group" }));

    const newExpandRow = screen.getByText("New Regular").closest("tr")!.nextElementSibling as HTMLElement;
    const contactedExpandRow = screen.getByText("Contacted Group").closest("tr")!.nextElementSibling as HTMLElement;
    const proposalRegularExpandRow = screen.getByText("Proposal Regular").closest("tr")!.nextElementSibling as HTMLElement;
    const proposalGroupExpandRow = screen.getByText("Proposal Group").closest("tr")!.nextElementSibling as HTMLElement;

    expect(
      within(newExpandRow).queryByRole("button", { name: /Confirm/i }),
    ).not.toBeInTheDocument();
    expect(
      within(contactedExpandRow).queryByRole("button", { name: /Join Batch/i }),
    ).not.toBeInTheDocument();
    expect(
      within(proposalRegularExpandRow).getByRole("button", { name: /Confirm/i }),
    ).toBeInTheDocument();
    expect(
      within(proposalGroupExpandRow).getByRole("button", { name: /Join Batch/i }),
    ).toBeInTheDocument();

    // 3. Callbacks view: hidden for New & Contacted, visible for Proposal sent
    fireEvent.click(screen.getByRole("tab", { name: /Callbacks/i }));
    expect(
      screen.queryByRole("button", { name: "Confirm and book lead New Regular" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Join batch for lead Contacted Group" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Confirm and book lead Proposal Regular" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Join batch for lead Proposal Group" }),
    ).toBeInTheDocument();
  }, 20000);

  it("keeps New Lead form open and avoids duplicate customer creation when using Quick Add Client", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));

    const leadPage = screen.getByRole("region", { name: "New lead" });
    fireEvent.click(within(leadPage).getByRole("button", { name: /Quick add client/i }));

    const quickDialog = screen.getByRole("dialog", { name: /Quick Add Client/i });
    fireEvent.change(within(quickDialog).getByLabelText("Client Name"), {
      target: { value: "Siddiq" },
    });
    fireEvent.change(within(quickDialog).getByLabelText("Client Phone"), {
      target: { value: "7854218545" },
    });
    fireEvent.click(within(quickDialog).getByRole("button", { name: /Add Client/i }));

    // Quick Add dialog closes, New Lead page MUST stay open, and client is NOT duplicated
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("region", { name: "New lead" })).toBeInTheDocument();
    expect(within(leadPage).getByLabelText("Full name")).toHaveValue("Siddiq");
    expect(within(leadPage).getByLabelText("Phone")).toHaveValue("7854218545");

    // Verify customer was created only once and lead was NOT prematurely saved
    const lastSaveCall = mockSaveDeskSnapshot.mock.calls.at(-1)?.[0] as DeskSnapshot | undefined;
    expect(lastSaveCall).toBeDefined();
    const siddiqMatches = lastSaveCall!.customers.filter(
      (c) => c.phone.replace(/\D/g, "") === "7854218545",
    );
    expect(siddiqMatches).toHaveLength(1);
    expect(lastSaveCall!.leads.some((l) => l.name === "Siddiq")).toBe(false);
  }, 20000);

  it("opens New Lead with all manual entry fields blank and no pre-filled trip defaults", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));

    const leadPage = screen.getByRole("region", { name: "New lead" });

    expect(within(leadPage).getByLabelText("Phone")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Full name")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Destination interest")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Duration (Nights)")).toHaveValue(null);
    expect(within(leadPage).getByLabelText("Adults (12+ yrs)")).toHaveValue(null);
    expect(within(leadPage).getByLabelText("Children")).toHaveValue(null);
    expect(within(leadPage).getByLabelText("Budget (₹)")).toHaveValue(null);
    expect(within(leadPage).getByLabelText("Follow-up date")).toHaveValue("");
    expect(within(leadPage).getByLabelText(/Follow-up time/i)).toHaveValue("");
    expect(within(leadPage).getByLabelText("Source")).toHaveValue("");

    const priorityGroup = within(leadPage).getByRole("group", { name: "Lead priority" });
    for (const label of ["Hot", "Warm", "Cold"]) {
      expect(within(priorityGroup).getByRole("button", { name: label })).toHaveAttribute(
        "data-active",
        "false",
      );
    }

    fireEvent.click(
      within(leadPage).getByRole("button", { name: /Package, Stay & Travel Preferences/i }),
    );
    expect(within(leadPage).getByLabelText("Trip type / occasion")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Infants")).toHaveValue(null);
    expect(within(leadPage).getByLabelText("Hotel category")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Meal plan")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Flights")).toHaveValue("");
    expect(within(leadPage).getByLabelText("Visa")).toHaveValue("");

    fireEvent.click(within(leadPage).getByRole("button", { name: /\+ Basis & Channel/i }));
    expect(within(leadPage).getByLabelText("Budget basis")).toHaveValue("Total Trip");
    expect(within(leadPage).getByLabelText("Next follow-up via")).toHaveValue("");
  }, 15000);
});
