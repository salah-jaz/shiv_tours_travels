import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeskSnapshot } from "@/lib/desk-api";
import {
  addDaysToIsoDate,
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
  customers: [],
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
  it("maps statuses to 4 pipeline columns", () => {
    expect(getPipelineColumn("New")).toBe("New");
    expect(getPipelineColumn("Contacted")).toBe("In progress");
    expect(getPipelineColumn("Qualified")).toBe("In progress");
    expect(getPipelineColumn("Proposal sent")).toBe("In progress");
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
  it("renders 4-column Kanban pipeline, switches to Callbacks reminders, and converts lead to Won booking", async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByText("Loading database records...")).not.toBeInTheDocument();
    });

    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));

    // 4-column Kanban board matching reference image
    const newCol = screen.getByRole("region", { name: "New column" });
    const inProgressCol = screen.getByRole("region", { name: "In progress column" });
    const wonCol = screen.getByRole("region", { name: "Won column" });
    const lostCol = screen.getByRole("region", { name: "Lost column" });

    expect(within(newCol).getByText("Arjun Kapoor")).toBeInTheDocument();
    expect(within(inProgressCol).getByText("Meena Sundaram")).toBeInTheDocument();
    expect(within(wonCol).getByText("Harish Menon")).toBeInTheDocument();
    expect(within(lostCol).getByText("Drop inquiries here")).toBeInTheDocument();

    // Top reminder banner is removed so pipeline cards remain immediately visible; Callbacks tab still surfaces the due count badge
    expect(screen.queryByText(/follow-up reminders? due/i)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("tab", { name: /Callbacks/i })).getByText("2"),
    ).toBeInTheDocument();

    // Log a follow-up on Arjun Kapoor -> moves from New to In progress
    fireEvent.click(screen.getByRole("button", { name: "Follow up lead Arjun Kapoor" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const followUpPage = screen.getByRole("region", { name: "Follow-up & Activity Log" });
    fireEvent.change(within(followUpPage).getByLabelText("Outcome"), {
      target: { value: "Quote Shared" },
    });
    fireEvent.change(within(followUpPage).getByLabelText("Discussion summary"), {
      target: { value: "Sent Bali 5N villa quote on WhatsApp" },
    });
    fireEvent.click(within(followUpPage).getByRole("button", { name: /Log Follow-up/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Follow-up & Activity Log" }),
      ).not.toBeInTheDocument();
    });
    const updatedInProgressCol = screen.getByRole("region", { name: "In progress column" });
    expect(within(updatedInProgressCol).getByText("Arjun Kapoor")).toBeInTheDocument();

    // Switch to Callbacks tab (Reference Image 2)
    fireEvent.click(screen.getByRole("tab", { name: /Callbacks/i }));
    expect(screen.getByText("Callbacks & follow-ups")).toBeInTheDocument();

    // How-to banner toggles open
    fireEvent.click(screen.getByRole("button", { name: /How to schedule new callbacks/i }));
    expect(screen.getByText(/Capture a lead with/i)).toBeInTheDocument();

    // Overdue tab shows Meena Sundaram
    fireEvent.click(screen.getByRole("tab", { name: /Overdue/i }));
    expect(screen.getByText("Meena Sundaram")).toBeInTheDocument();

    // Confirm & Book Meena Sundaram -> converts existing lead LD-202 to Won
    fireEvent.click(screen.getByRole("button", { name: "Confirm and book lead Meena Sundaram" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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
  }, 20000);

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
  }, 15000);

  it("enforces lead lifecycle rules: New -> In progress (quote), In progress -> Won (auto booking), Lost reversal, and Lost -> In progress -> Won", async () => {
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

    // 1. Create a new lead -> starts in New column
    fireEvent.click(screen.getByRole("button", { name: /New Lead/i }));
    const leadFormPage = screen.getByRole("region", { name: "New lead" });
    fireEvent.change(within(leadFormPage).getByLabelText("Full name"), {
      target: { value: "Kaja Moideen" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Phone"), {
      target: { value: "+91 89562 35698" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Destination interest"), {
      target: { value: "Maldives" },
    });
    fireEvent.change(within(leadFormPage).getByLabelText("Budget (₹)"), {
      target: { value: "75000" },
    });
    fireEvent.click(within(leadFormPage).getByRole("button", { name: /Save Lead/i }));

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New lead" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    // 2. New -> Won directly must be blocked
    dragCardToColumn("Kaja Moideen", "New column", "Won column");
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // 3. New -> In progress opens quotation form; canceling keeps it in New
    dragCardToColumn("Kaja Moideen", "New column", "In progress column");
    const canceledQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(canceledQuotePage).getByLabelText("Client Name")).toHaveValue("Kaja Moideen");
    expect(within(canceledQuotePage).getByLabelText("Destination")).toHaveValue("Maldives");
    fireEvent.click(within(canceledQuotePage).getByRole("button", { name: "Cancel" }));
    expect(
      within(screen.getByRole("region", { name: "New column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    // 4. New -> In progress: create quotation -> lead lands in In progress
    dragCardToColumn("Kaja Moideen", "New column", "In progress column");
    const quotePage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.change(within(quotePage).getByLabelText("Selling Price (₹)"), {
      target: { value: "95000" },
    });
    fireEvent.click(within(quotePage).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "In progress column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "New column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // Verify quotation exists in Quotes module
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.getByText("Kaja Moideen")).toBeInTheDocument();

    // 5. In progress -> Won automatically creates booking in Bookings module
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    dragCardToColumn("Kaja Moideen", "In progress column", "Won column");
    const wonCol = screen.getByRole("region", { name: "Won column" });
    expect(within(wonCol).getByText("Kaja Moideen")).toBeInTheDocument();
    const wonCard = within(wonCol).getByText("Kaja Moideen").closest("article");
    expect(wonCard).toHaveTextContent(/Booked · SH-\d+/);

    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.getByText("Kaja Moideen")).toBeInTheDocument();

    // 6. Won -> Lost deletes quotation AND booking
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    dragCardToColumn("Kaja Moideen", "Won column", "Lost column");
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.queryByText("Kaja Moideen")).not.toBeInTheDocument();

    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.queryByText("Kaja Moideen")).not.toBeInTheDocument();

    // 7. Lost -> Won directly is NOT allowed
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    dragCardToColumn("Kaja Moideen", "Lost column", "Won column");
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Won column" })).queryByText("Kaja Moideen"),
    ).not.toBeInTheDocument();

    // 8. Lost -> In progress opens quote form, creates quote -> moves to In progress
    dragCardToColumn("Kaja Moideen", "Lost column", "In progress column");
    const reopenQuotePage = screen.getByRole("region", { name: "New Quote" });
    expect(within(reopenQuotePage).getByLabelText("Client Name")).toHaveValue("Kaja Moideen");
    fireEvent.click(within(reopenQuotePage).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    expect(
      within(screen.getByRole("region", { name: "In progress column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();

    // 9. In progress -> Lost deletes quote
    dragCardToColumn("Kaja Moideen", "In progress column", "Lost column");
    expect(
      within(screen.getByRole("region", { name: "Lost column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    fireEvent.click(within(nav).getByRole("button", { name: "Quotes" }));
    expect(screen.queryByText("Kaja Moideen")).not.toBeInTheDocument();

    // 10. Reopen Lost -> In progress (create quote) -> Won (creates booking)
    fireEvent.click(within(nav).getByRole("button", { name: "Leads" }));
    fireEvent.click(screen.getByRole("button", { name: "Quote and reopen lead Kaja Moideen" }));
    const secondQuotePage = screen.getByRole("region", { name: "New Quote" });
    fireEvent.click(within(secondQuotePage).getByRole("button", { name: /Send Quote/i }));
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "New Quote" })).not.toBeInTheDocument();
    });
    dragCardToColumn("Kaja Moideen", "In progress column", "Won column");
    expect(
      within(screen.getByRole("region", { name: "Won column" })).getByText("Kaja Moideen"),
    ).toBeInTheDocument();
    fireEvent.click(within(nav).getByRole("button", { name: "Bookings" }));
    expect(screen.getByText("Kaja Moideen")).toBeInTheDocument();
  }, 25000);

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

    // Expand per-card details on Arjun Kapoor to reveal readiness score & source
    expect(screen.queryByText(/Score \d+%/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expand details for Arjun Kapoor" }));
    expect(screen.getByText(/Score \d+%/)).toBeInTheDocument();

    // Filter to In Progress stage pill
    const stageBar = screen.getByRole("group", { name: "Stage quick filters" });
    fireEvent.click(within(stageBar).getByRole("button", { name: /In Progress/i }));
    expect(
      within(screen.getByRole("region", { name: "In progress column" })).getByText(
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
  }, 20000);
});
